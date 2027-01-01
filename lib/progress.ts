import "server-only";
import type { PoolClient } from "pg";
import { ApiError } from "./api";
import { KINDS } from "./activities";
import { q, tx, TODAY } from "./db";
import type { Answer, Round, RoundResult } from "./types";

const DAILY_CAP = 50;
const STAR_ROUND = 5;
const STAR_UNIT = 10;
const STAR_STREAK = 10;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GRADED = new Set(["nghe-chon", "noi-tu", "bai-tap", "on-tap"]);

/** Ghi một lượt học. Máy chủ tự chấm và tự tính sao; gửi lại cùng một lượt thì không tính thêm. */
export async function recordRound(studentId: number, r: Round): Promise<RoundResult> {
  if (!UUID.test(r.id) || !Array.isArray(r.answers) || r.answers.length > 60) throw new ApiError(400, "Kết quả không hợp lệ.");
  if (r.kind === "on-tap" ? r.unit !== null : !KINDS.includes(r.kind)) throw new ApiError(400, "Hoạt động không hợp lệ.");
  if (GRADED.has(r.kind) && !r.answers.length) throw new ApiError(400, "Chưa có câu trả lời nào.");

  return tx(async (c) => {
    const { rows: [st] } = await c.query(
      `SELECT stars, streak_days, last_study_date, streak_rest_date, ${TODAY}::text AS today FROM student_profiles WHERE id = $1 FOR UPDATE`, [studentId]);
    if (!st) throw new ApiError(404, "Không tìm thấy hồ sơ.");
    let unitPk: number | null = null;
    if (r.unit) {
      const { rows } = await c.query("SELECT id FROM units WHERE ext_id = $1 AND status = 'published'", [r.unit]);
      if (!rows[0]) throw new ApiError(404, "Không tìm thấy bài học.");
      unitPk = rows[0].id;
    } else if (r.kind !== "on-tap") throw new ApiError(400, "Thiếu bài học.");

    const ins = await c.query("INSERT INTO activity_rounds (id, student_id, unit_id, kind) VALUES ($1,$2,$3,$4) ON CONFLICT (id) DO NOTHING", [r.id, studentId, unitPk, r.kind]);
    if (!ins.rowCount) return { gained: 0, stars: st.stars, unitDone: false, streak: st.streak_days, capped: false };

    const { correct, total } = r.kind === "luyen-noi"
      ? await speaking(c, studentId, unitPk!, r.answers)
      : await grade(c, studentId, unitPk, r);
    await c.query("UPDATE activity_rounds SET correct = $2, total = $3 WHERE id = $1", [r.id, correct, total]);

    // Chuỗi ngày học
    let streak = st.streak_days;
    let bonus = 0;
    if (st.last_study_date !== st.today) {
      const gap = st.last_study_date ? days(st.last_study_date, st.today) : 99;
      let rest = st.streak_rest_date;
      if (gap === 1) streak += 1;
      else if (gap === 2 && (!rest || monday(rest) !== monday(addDays(st.today, -1)))) {
        streak += 1;
        rest = addDays(st.today, -1);
      } else streak = 1;
      await c.query("UPDATE student_profiles SET streak_days = $2, last_study_date = $3, streak_rest_date = $4 WHERE id = $1", [studentId, streak, st.today, rest]);
      if (streak % 7 === 0) bonus = await give(c, studentId, STAR_STREAK, "streak", `streak:${st.today}`);
    }

    // Sao
    const { rows: [{ used }] } = await c.query(
      `SELECT coalesce(sum(amount), 0)::int AS used FROM star_transactions
       WHERE student_id = $1 AND reason IN ('exercise','speaking','lesson') AND (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = $2`, [studentId, st.today]);
    let room = DAILY_CAP - used;
    let gained = 0;
    const add = async (amount: number, reason: string, key: string) => {
      const got = room > 0 ? await give(c, studentId, Math.min(amount, room), reason, key) : 0;
      room -= got;
      gained += got;
    };
    await add(STAR_ROUND, r.kind === "luyen-noi" ? "speaking" : "exercise", `${r.kind}:${r.unit ?? "tat-ca"}:${st.today}`);
    let unitDone = false;
    if (unitPk) {
      const { rows } = await c.query("SELECT DISTINCT kind FROM activity_rounds WHERE student_id = $1 AND unit_id = $2", [studentId, unitPk]);
      if (KINDS.every((k) => rows.some((x) => x.kind === k))) {
        const before = gained;
        await add(STAR_UNIT, "lesson", `lesson:${r.unit}`);
        unitDone = gained > before;
      }
    }
    gained += bonus;
    const { rows: [p] } = await c.query("UPDATE student_profiles SET stars = stars + $2 WHERE id = $1 RETURNING stars", [studentId, gained]);
    await c.query(
      `INSERT INTO study_logs (student_id, study_date, stars_gained) VALUES ($1,$2,$3)
       ON CONFLICT (student_id, study_date) DO UPDATE SET stars_gained = study_logs.stars_gained + EXCLUDED.stars_gained`, [studentId, st.today, gained]);
    return { gained, stars: p.stars, unitDone, streak, capped: room <= 0 };
  });
}

async function give(c: PoolClient, id: number, amount: number, reason: string, key: string) {
  const r = await c.query("INSERT INTO star_transactions (student_id, amount, reason, ref_key) VALUES ($1,$2,$3,$4) ON CONFLICT (student_id, ref_key) DO NOTHING", [id, amount, reason, key]);
  return r.rowCount ? amount : 0;
}

async function grade(c: PoolClient, studentId: number, unitPk: number | null, r: Round) {
  const words = new Map<number, boolean>(); // từ -> đúng hết các câu hay chưa
  const mark = (id: number | null, ok: boolean) => { if (id) words.set(id, (words.get(id) ?? true) && ok); };
  let correct = 0;
  let total = 0;
  const seen = new Set<string>();
  for (const a of r.answers) {
    if (a.exercise) {
      if (seen.has(a.exercise)) continue; // chỉ tính lần trả lời đầu
      seen.add(a.exercise);
      const { rows: [e] } = await c.query(
        `SELECT e.id, e.vocab_id, e.payload, e.unit_id FROM exercises e JOIN units u ON u.id = e.unit_id
         WHERE e.ext_id = $1 AND u.status = 'published' AND u.access_mode <> 'locked' AND (e.unit_id = $2 OR ($2::int IS NULL AND EXISTS (SELECT 1 FROM vocab_progress p WHERE p.student_id = $3 AND p.vocab_id = e.vocab_id)))`, [a.exercise, unitPk, studentId]);
      if (!e) throw new ApiError(400, "Câu hỏi không thuộc bài học này.");
      let ok = true;
      if (Array.isArray(a.pairs)) {
        const { rows: vs } = await c.query("SELECT id, word FROM vocabularies WHERE unit_id = $1", [e.unit_id]);
        for (const p of (e.payload.pairs ?? []) as { left: string; right: string }[]) {
          const chosen = a.pairs.find((x) => x[0] === p.left)?.[1];
          const good = chosen === p.right;
          total++;
          if (good) correct++; else ok = false;
          mark(vs.find((v) => v.word === p.left)?.id ?? null, good);
        }
      } else {
        ok = a.answer === e.payload.answer;
        total++;
        if (ok) correct++;
        mark(e.vocab_id, ok);
      }
      await c.query("INSERT INTO exercise_attempts (student_id, exercise_id, is_correct, answer) VALUES ($1,$2,$3,$4)", [studentId, e.id, ok, JSON.stringify(a.pairs ?? a.answer ?? null)]);
    } else if (a.vocab && a.ok === false) {
      // Flashcard: bé tự chọn "Cần ôn lại"
      const { rows: [v] } = await c.query("SELECT id FROM vocabularies WHERE ext_id = $1 AND unit_id = $2", [a.vocab, unitPk]);
      if (v) mark(v.id, false);
    }
  }
  for (const [id, ok] of words) await updateWord(c, studentId, id, ok);
  return { correct, total };
}

/** Quy tắc 5 hộp: 1, 2, 4, 7, 14 ngày. */
async function updateWord(c: PoolClient, studentId: number, vocabId: number, ok: boolean) {
  const next = (box: string) => `((${TODAY} + (ARRAY[1,2,4,7,14])[${box}])::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')`;
  if (!ok) {
    await c.query(
      `INSERT INTO vocab_progress (student_id, vocab_id, status, box, wrong_count, next_review_at) VALUES ($1,$2,'review',1,1,${next("1")})
       ON CONFLICT (student_id, vocab_id) DO UPDATE SET status = 'review', box = 1, wrong_count = vocab_progress.wrong_count + 1, next_review_at = ${next("1")}, updated_at = now()`, [studentId, vocabId]);
    return;
  }
  await c.query(
    `INSERT INTO vocab_progress (student_id, vocab_id, status, box, correct_count, next_review_at) VALUES ($1,$2,'learning',1,1,${next("1")})
     ON CONFLICT (student_id, vocab_id) DO UPDATE SET correct_count = vocab_progress.correct_count + 1, updated_at = now()`, [studentId, vocabId]);
  // Chỉ lên hộp khi đã đến hạn ôn
  await c.query(
    `UPDATE vocab_progress SET box = least(box + 1, 5), status = CASE WHEN box + 1 >= 4 THEN 'mastered' ELSE 'learning' END, next_review_at = ${next("least(box + 1, 5)")}
     WHERE student_id = $1 AND vocab_id = $2 AND next_review_at <= now()`, [studentId, vocabId]);
}

async function speaking(c: PoolClient, studentId: number, unitPk: number, answers: Answer[]) {
  let correct = 0;
  let total = 0;
  const { rows: vs } = await c.query("SELECT id, ext_id FROM vocabularies WHERE unit_id = $1", [unitPk]);
  const { rows: [consent] } = await c.query("SELECT 1 FROM consents WHERE student_id = $1 AND purpose = 'voice_basic' AND revoked_at IS NULL", [studentId]);
  if (!consent) return { correct, total }; // chưa có đồng ý thì không lưu gì về giọng nói
  for (const a of answers) {
    const v = vs.find((x) => x.ext_id === a.vocab);
    if (!v) continue;
    const target = a.target === "example" ? "example" : "word";
    // Chỉ lưu đạt hay chưa, không lưu bản thu và không lưu chữ máy nghe được
    await c.query("INSERT INTO speaking_attempts (student_id, vocab_id, target_kind, mode, accuracy_score) VALUES ($1,$2,$3,'basic',$4)",
      [studentId, v.id, target, a.ok == null ? null : a.ok ? 100 : 0]);
    if (a.ok == null) continue;
    total++;
    if (a.ok) correct++;
    else {
      const { rows } = await c.query("SELECT accuracy_score AS s FROM speaking_attempts WHERE student_id = $1 AND vocab_id = $2 AND accuracy_score IS NOT NULL ORDER BY id DESC LIMIT 3", [studentId, v.id]);
      if (rows.length === 3 && rows.every((x) => x.s === 0)) await updateWord(c, studentId, v.id, false);
    }
  }
  return { correct, total };
}

const DAY = 86400000;
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const addDays = (d: string, n: number) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const monday = (d: string) => addDays(d, -((new Date(d).getUTCDay() + 6) % 7));

export async function notebook(studentId: number) {
  return q<{ id: string; word: string; meaning: string; image: string | null; status: string; box: number; due: boolean; unit: string; exercise: string; options: string[] }>(
    `SELECT v.ext_id AS id, v.word, v.meaning_vi AS meaning, v.image_url AS image, p.status, p.box, p.next_review_at <= now() AS due, u.ext_id AS unit,
       e.ext_id AS exercise, e.payload->'options' AS options
     FROM vocab_progress p JOIN vocabularies v ON v.id = p.vocab_id JOIN units u ON u.id = v.unit_id AND u.status = 'published' AND u.access_mode <> 'locked'
     JOIN exercises e ON e.vocab_id = v.id AND e.type = 'listen_choose'
     WHERE p.student_id = $1 ORDER BY p.next_review_at, v.id`, [studentId]);
}
