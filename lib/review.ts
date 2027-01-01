import "server-only";
import type { PoolClient } from "pg";
import { ApiError } from "./api";
import { needText } from "./contact";
import { q, tx } from "./db";
import type { Access, Exercise } from "./types";

export type ReviewState = "new" | "edited" | "returned" | "approved";
export const STATE_SQL = "CASE WHEN u.reviewed_at IS NOT NULL THEN 'approved' WHEN u.returned_at IS NOT NULL THEN 'returned' WHEN u.edited_at IS NOT NULL THEN 'edited' ELSE 'new' END";
const day = (c: string) => `to_char(${c} AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY HH24:MI')`;

/** Thông tin duyệt bài, chỉ dùng cho trang của giáo viên và quản trị. */
export async function reviewOf(extId: string) {
  const [r] = await q<{ state: ReviewState; version: number; access: Access; note: string | null; editedAt: string | null; editedBy: string | null; returnedAt: string | null; returnedBy: string | null; reviewedAt: string | null; reviewedBy: string | null }>(
    `SELECT ${STATE_SQL} AS state, u.content_version AS version, u.access_mode AS access, u.review_note AS note,
       ${day("u.edited_at")} AS "editedAt", e.full_name AS "editedBy", ${day("u.returned_at")} AS "returnedAt", t.full_name AS "returnedBy", ${day("u.reviewed_at")} AS "reviewedAt", r.full_name AS "reviewedBy"
     FROM units u LEFT JOIN accounts e ON e.id = u.edited_by LEFT JOIN accounts t ON t.id = u.returned_by LEFT JOIN accounts r ON r.id = u.reviewed_by WHERE u.ext_id = $1`, [extId]);
  return r ?? null;
}

async function lines(c: PoolClient, unit: number, state: "draft" | "approved") {
  for (const t of ["vocabularies", "dialogue_lines", "exercises"]) await c.query(`UPDATE ${t} SET review_status = $2 WHERE unit_id = $1`, [unit, state]);
}
export async function approve(c: PoolClient, unit: number, by: number) {
  await c.query("UPDATE units SET status = 'published', reviewed_by = $2, reviewed_at = now(), returned_by = NULL, returned_at = NULL, review_note = NULL WHERE id = $1", [unit, by]);
  await lines(c, unit, "approved");
}
export async function giveBack(c: PoolClient, unit: number, by: number, note: string, hide: boolean) {
  await c.query("UPDATE units SET status = CASE WHEN $4 THEN 'draft' ELSE status END, reviewed_by = NULL, reviewed_at = NULL, returned_by = $2, returned_at = now(), review_note = $3 WHERE id = $1", [unit, by, note, hide]);
  await lines(c, unit, "draft");
}

export type EditBody = {
  version: number; approve?: boolean;
  title: string; titleVi: string; activity: string; valueEn: string; valueVi: string;
  phonics: { letter: string; sound: string; tipVi: string } | null; chant: { en: string; vi: string }[];
  vocab: { id: string; word: string; ipa: string; meaning: string; example: string; exampleVi: string }[];
  patterns: { en: string; vi: string }[]; dialogue: { speaker: string; en: string; vi: string }[];
  /** Câu trắc nghiệm theo từ: id các từ làm đáp án sai. */
  wrong: Record<string, string[]>;
  replies: { id: string; text: string; options: string[]; answer: number }[];
};
const bad = (m: string): never => { throw new ApiError(400, m); };
const sameSize = <T>(given: unknown, n: number, what: string): T[] => Array.isArray(given) && given.length === n && given.every((x) => x && typeof x === "object") ? given : bad(`${what}: số mục không khớp. Hãy tải lại trang.`);
const unique = (a: string[], what: string) => { if (new Set(a.map((x) => x.toLowerCase())).size !== a.length) bad(`${what} bị trùng nhau trong bài.`); };
const clean = (v: unknown, max: number, label: string) => needText(typeof v === "string" ? v.normalize("NFC").replace(/\s+/g, " ") : "", max, label);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mix = <T>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
/** Trộn, nhưng tránh để nguyên thứ tự đúng. */
function scramble(a: string[]) {
  let b = a;
  for (let i = 0; i < 20 && b.join("|") === a.join("|"); i++) b = mix(a);
  return b;
}

type Word = { id: string; pk: number; word: string; meaning: string; example: string; exampleVi: string };
type Row = { pk: number; id: string; type: string; vocabId: number | null; payload: Exercise["payload"] };

/** Dựng lại câu hỏi từ từ vựng, để đề bài và đáp án luôn khớp với từ vừa sửa. */
function rebuild(e: Row, old: Word[], now: Word[], wrong: string[] | undefined): Exercise["payload"] {
  const p = e.payload;
  const v = now.find((x) => x.pk === e.vocabId);
  const was = old.find((x) => x.pk === e.vocabId);
  const options = (key: "word" | "meaning") => {
    if (!wrong) return p.options!.map((o) => { const i = old.findIndex((x) => x[key] === o); return i < 0 ? o : now[i][key]; });
    if (!Array.isArray(wrong) || wrong.length !== p.options!.length - 1 || new Set(wrong).size !== wrong.length || wrong.includes(v!.id)) bad(`Bài tập về từ "${v!.word}": các đáp án sai phải khác nhau và khác đáp án đúng.`);
    return mix([v!, ...wrong.map((id) => now.find((x) => x.id === id) ?? bad("Đáp án sai phải là từ trong bài."))]).map((x) => x[key]);
  };
  if (e.type === "match") return { ...p, pairs: p.pairs!.map((x) => { const i = old.findIndex((o) => o.word === x.left); return i < 0 ? x : { left: now[i].word, right: now[i].meaning }; }) };
  if (!v || !was) return p;
  switch (e.type) {
    case "listen_choose": return { ...p, audioText: v.word, answer: v.word, options: options("word") };
    case "choose_meaning": return { ...p, text: v.word, answer: v.meaning, options: options("meaning") };
    case "fill_blank": return { ...p, answer: v.word, hintVi: v.exampleVi, options: options("word"),
      text: v.example === was.example && v.word === was.word ? p.text : v.example.replace(new RegExp(`(?<![\\p{L}\\p{N}])${esc(v.word)}(?![\\p{L}\\p{N}])`, "iu"), "_____") };
    case "order_words": return { ...p, answer: v.example, hintVi: v.exampleVi, tokens: v.example === was.example ? p.tokens : scramble(v.example.split(" ")) };
    case "spell":
      if (v.word !== was.word && !/^[a-z]{2,}$/i.test(v.word)) bad(`Từ "${v.word}" có bài ghép chữ cái nên chỉ được gồm chữ cái, không có khoảng trắng.`);
      return { ...p, answer: v.word, text: v.meaning, letters: v.word === was.word ? p.letters : scramble([...v.word]).join("") };
  }
  return p;
}

export async function saveUnit(extId: string, b: EditBody, by: number) {
  return tx(async (c) => {
    const { rows: [u] } = await c.query("SELECT id, content_version AS version, extra_content AS extra FROM units WHERE ext_id = $1 FOR UPDATE", [extId]);
    if (!u) throw new ApiError(404, "Không tìm thấy bài.");
    if (u.version !== b.version) throw new ApiError(409, "Người khác vừa sửa bài này. Hãy tải lại trang rồi sửa lại.");
    const { rows: old } = await c.query<Word>(`SELECT id AS pk, ext_id AS id, word, meaning_vi AS meaning, example_en AS example, example_vi AS "exampleVi" FROM vocabularies WHERE unit_id = $1 ORDER BY order_index`, [u.id]);
    const { rows: pats } = await c.query("SELECT id FROM sentence_patterns WHERE unit_id = $1 ORDER BY order_index", [u.id]);
    const { rows: talk } = await c.query("SELECT id FROM dialogue_lines WHERE unit_id = $1 ORDER BY dialogue_no, order_index", [u.id]);
    const { rows: exs } = await c.query<Row>(`SELECT id AS pk, ext_id AS id, type, vocab_id AS "vocabId", payload FROM exercises WHERE unit_id = $1 ORDER BY order_index`, [u.id]);

    const given = sameSize<EditBody["vocab"][number]>(b.vocab, old.length, "Từ vựng");
    const ipa: (string | null)[] = [];
    const now = old.map((o, i): Word => {
      const g = given[i];
      if (g.id !== o.id) bad("Từ vựng không khớp. Hãy tải lại trang.");
      const word = clean(g.word, 100, `từ số ${i + 1}`);
      const x = { ...o, word, meaning: clean(g.meaning, 150, `nghĩa của "${word}"`), example: clean(g.example, 255, `câu ví dụ của "${word}"`), exampleVi: clean(g.exampleVi, 255, `nghĩa câu ví dụ của "${word}"`) };
      if ((x.word !== o.word || x.example !== o.example) && !new RegExp(`(?<![\\p{L}\\p{N}])${esc(word)}(?![\\p{L}\\p{N}])`, "iu").test(x.example)) bad(`Câu ví dụ của "${word}" phải chứa đúng từ này, vì bài điền từ lấy từ câu đó.`);
      if (x.example !== o.example && x.example.split(" ").length < 2) bad(`Câu ví dụ của "${word}" cần từ hai chữ trở lên.`);
      ipa.push(String(g.ipa ?? "").trim() ? clean(g.ipa, 100, `phiên âm của "${word}"`) : null);
      return x;
    });
    unique(now.map((x) => x.word), "Từ vựng");
    unique(now.map((x) => x.meaning), "Nghĩa của từ");
    for (const [i, x] of now.entries())
      await c.query("UPDATE vocabularies SET word = $2, ipa = $3, meaning_vi = $4, example_en = $5, example_vi = $6 WHERE id = $1", [x.pk, x.word, ipa[i], x.meaning, x.example, x.exampleVi]);

    for (const [i, p] of sameSize<{ en: string; vi: string }>(b.patterns, pats.length, "Mẫu câu").entries())
      await c.query("UPDATE sentence_patterns SET pattern_en = $2, pattern_vi = $3 WHERE id = $1", [pats[i].id, clean(p.en, 255, "mẫu câu"), clean(p.vi, 255, "nghĩa mẫu câu")]);
    for (const [i, d] of sameSize<EditBody["dialogue"][number]>(b.dialogue, talk.length, "Hội thoại").entries())
      await c.query("UPDATE dialogue_lines SET speaker_name = $2, content_en = $3, content_vi = $4 WHERE id = $1", [talk[i].id, clean(d.speaker, 50, "tên người nói"), clean(d.en, 500, "câu hội thoại"), clean(d.vi, 500, "nghĩa câu hội thoại")]);

    const replies = Array.isArray(b.replies) ? b.replies : [];
    for (const e of exs) {
      let payload: Exercise["payload"];
      if (e.type === "choose_reply") {
        const r = replies.find((x) => x?.id === e.id);
        if (!r) continue;
        if (!Array.isArray(r.options) || r.options.length !== e.payload.options!.length) bad("Câu trả lời: số mục không khớp. Hãy tải lại trang.");
        const options = r.options.map((o) => clean(o, 255, "câu trả lời"));
        unique(options, "Câu trả lời");
        if (!options[r.answer]) bad("Hãy chọn câu trả lời đúng.");
        const text = clean(r.text, 255, "câu hỏi");
        payload = { ...e.payload, text, audioText: text, options, answer: options[r.answer] };
      } else payload = rebuild(e, old, now, b.wrong?.[e.id]);
      await c.query("UPDATE exercises SET payload = $2 WHERE id = $1", [e.pk, JSON.stringify(payload)]);
    }

    const extra = { ...u.extra };
    if (extra.phonics) {
      const f = b.phonics ?? bad("Thiếu phần phát âm.");
      extra.phonics = { ...extra.phonics, letter: clean(f.letter, 50, "chữ cái luyện âm"), sound: clean(f.sound, 50, "âm"), tipVi: clean(f.tipVi, 300, "mẹo phát âm"),
        ...(extra.phonics.words && { words: extra.phonics.words.map((w: string) => { const i = old.findIndex((o) => o.word === w); return i < 0 ? w : now[i].word; }) }) };
    }
    if (extra.chant) extra.chant = sameSize<{ en: string; vi: string }>(b.chant, extra.chant.length, "Vần điệu").map((l) => ({ en: clean(l.en, 255, "câu vần điệu"), vi: clean(l.vi, 255, "nghĩa câu vần điệu") }));
    await c.query(
      `UPDATE units SET title = $2, title_vi = $3, activity_vi = $4, value_en = $5, value_vi = $6, extra_content = $7, content_version = content_version + 1,
         edited_by = $8, edited_at = now(), reviewed_by = NULL, reviewed_at = NULL, returned_by = NULL, returned_at = NULL WHERE id = $1`,
      [u.id, clean(b.title, 150, "tên bài"), clean(b.titleVi, 150, "tên bài tiếng Việt"), clean(b.activity, 1000, "hoạt động cùng bố mẹ"), clean(b.valueEn, 500, "việc tốt (tiếng Anh)"), clean(b.valueVi, 500, "việc tốt (tiếng Việt)"), JSON.stringify(extra), by]);
    await lines(c, u.id, "draft");
    if (b.approve === true) await approve(c, u.id, by);
    return { ok: true };
  });
}
