// Tạo bảng và nạp nội dung học. Chạy lại nhiều lần đều an toàn: không xóa bảng, không đụng tới tiến độ của bé.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { connect, root } from "./env.mjs";

// Khi Vercel dựng app: chỉ bản chính thức mới chạm vào cơ sở dữ liệu, bản xem trước thì bỏ qua.
const onVercel = Boolean(process.env.VERCEL);
if (onVercel && process.env.VERCEL_ENV !== "production") {
  console.log("Bản xem trước: không chạm vào cơ sở dữ liệu.");
  process.exit(0);
}
const db = await connect();
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, "data", f), "utf8"));
try {
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(20261230)");
  await migrate();
  // Vercel dựng lại nhiều lần: dữ liệu không đổi thì không nạp lại.
  const mark = "data:" + dataHash();
  if (onVercel && (await db.query("SELECT 1 FROM tunmoon_migrations WHERE name = $1", [mark])).rowCount) {
    console.log("Nội dung học không đổi, không nạp lại.");
  } else {
    console.log("Đang nạp nội dung học, có thể mất vài phút nếu máy chủ ở xa...");
    await seed();
    await db.query("INSERT INTO tunmoon_migrations (name) VALUES ($1) ON CONFLICT (name) DO UPDATE SET applied_at = now()", [mark]);
  }
  await db.query("COMMIT");
  console.log("Xong. Cơ sở dữ liệu đã sẵn sàng.");
} catch (e) {
  await db.query("ROLLBACK");
  console.error("\nĐã dừng, chưa thay đổi gì:", e.message);
  if (e.code === "42501")
    console.error("Tài khoản chưa có quyền tạo bảng. Người quản trị cần chạy trong cơ sở dữ liệu này:\n  GRANT USAGE, CREATE ON SCHEMA public TO <tên tài khoản>;");
  process.exitCode = 1;
} finally {
  await db.end();
}

function dataHash() {
  const h = createHash("sha256");
  for (const f of fs.readdirSync(path.join(root, "data")).filter((f) => f.endsWith(".json")).sort()) h.update(f).update(fs.readFileSync(path.join(root, "data", f)));
  return h.digest("hex").slice(0, 16);
}

async function migrate() {
  const { rows: tables } = await db.query("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = current_schema()");
  const have = new Set(tables.map((r) => r.t));
  if (!have.has("tunmoon_migrations")) {
    const wanted = fs.readdirSync(path.join(root, "db")).filter((f) => f.endsWith(".sql"))
      .flatMap((f) => [...fs.readFileSync(path.join(root, "db", f), "utf8").matchAll(/CREATE TABLE (\w+)/g)].map((m) => m[1]));
    const clash = wanted.filter((t) => have.has(t));
    if (clash.length)
      throw new Error(`cơ sở dữ liệu đã có sẵn bảng trùng tên (${clash.join(", ")}) không do app này tạo. Hãy dùng một cơ sở dữ liệu trống hoặc hỏi lại trước khi tiếp tục.`);
    if (have.size) console.log(`Cơ sở dữ liệu đang có ${have.size} bảng khác, được giữ nguyên.`);
    await db.query("CREATE TABLE tunmoon_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
  }
  for (const f of fs.readdirSync(path.join(root, "db")).filter((f) => f.endsWith(".sql")).sort()) {
    const done = await db.query("SELECT 1 FROM tunmoon_migrations WHERE name = $1", [f]);
    if (done.rowCount) continue;
    await db.query(fs.readFileSync(path.join(root, "db", f), "utf8"));
    await db.query("INSERT INTO tunmoon_migrations (name) VALUES ($1)", [f]);
    console.log("Đã áp dụng", f);
  }
}

async function seed() {
  const colors = ["sky", "amber", "emerald", "rose", "purple"];
  for (let g = 1; g <= 5; g++)
    await db.query("INSERT INTO grades (id, name, color_theme) VALUES ($1, $2, $3) ON CONFLICT (id) DO NOTHING", [g, `Lớp ${g}`, colors[g - 1]]);
  for (const [name, slot, icon, cost] of [["Vương miện", "head", "ui-crown", 50], ["Kính râm", "eyes", "ui-glasses", 80], ["Tên lửa", "side", "ui-rocket", 120]])
    await db.query("INSERT INTO shop_items (name, slot, icon_or_image, star_cost) VALUES ($1, $2, $3, $4) ON CONFLICT (name) DO NOTHING", [name, slot, icon, cost]);

  for (let g = 1; g <= 5; g++) {
    if (!fs.existsSync(path.join(root, "data", `lop-${g}.json`))) continue;
    const extraFile = `bo-sung-lop-${g}.json`;
    const extra = fs.existsSync(path.join(root, "data", extraFile)) ? read(extraFile) : {};
    let n = 0;
    for (const u of read(`lop-${g}.json`).units) {
      const ex = extra[u.id] ?? {};
      // Bài đã được giáo viên duyệt thì không bị tệp dữ liệu ghi đè.
      const old = await db.query("SELECT reviewed_at FROM units WHERE ext_id = $1", [u.id]);
      if (old.rows[0]?.reviewed_at) continue;
      // Lớp 1 mở sẵn để học thử; lớp 2 đến 5 nạp ở dạng bản nháp.
      const { rows: [{ id: unitId }] } = await db.query(
        `INSERT INTO units (ext_id, grade_id, unit_number, title, title_vi, is_extra, book_ref, pronunciation_focus, activity_vi, value_en, value_vi, extra_content, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (ext_id) DO UPDATE SET title = EXCLUDED.title, title_vi = EXCLUDED.title_vi, book_ref = EXCLUDED.book_ref,
           pronunciation_focus = EXCLUDED.pronunciation_focus, activity_vi = EXCLUDED.activity_vi, value_en = EXCLUDED.value_en,
           value_vi = EXCLUDED.value_vi, extra_content = EXCLUDED.extra_content
         RETURNING id`,
        [u.id, g, u.order, u.title, u.titleVi, u.isExtra, u.reference.globalSuccess, u.pronunciationFocus, u.activityVi, u.valueOrFact.en, u.valueOrFact.vi,
          JSON.stringify({ phonics: ex.phonics, chant: ex.chant }), g === 1 ? "published" : "draft"]);
      const vocabId = {};
      for (const [i, w] of u.vocabulary.entries()) {
        const r = await db.query(
          `INSERT INTO vocabularies (ext_id, unit_id, order_index, word, ipa, meaning_vi, example_en, example_vi, emoji, image_url)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (ext_id) DO UPDATE SET word = EXCLUDED.word, ipa = EXCLUDED.ipa, meaning_vi = EXCLUDED.meaning_vi,
             example_en = EXCLUDED.example_en, example_vi = EXCLUDED.example_vi, emoji = EXCLUDED.emoji, image_url = EXCLUDED.image_url
           RETURNING id`,
          [w.id, unitId, i + 1, w.word, ex.ipa?.[w.word] ?? null, w.meaningVi, w.example, w.exampleVi, w.emoji, g === 1 ? `/hinh.svg#${w.word.replace(/ /g, "_")}` : null]);
        vocabId[w.id] = r.rows[0].id;
      }
      for (const [i, p] of u.patterns.entries())
        await db.query(`INSERT INTO sentence_patterns (unit_id, order_index, pattern_en, pattern_vi) VALUES ($1,$2,$3,$4)
          ON CONFLICT (unit_id, order_index) DO UPDATE SET pattern_en = EXCLUDED.pattern_en, pattern_vi = EXCLUDED.pattern_vi`, [unitId, i + 1, p.en, p.vi]);
      for (const [i, d] of u.dialogue.entries())
        await db.query(`INSERT INTO dialogue_lines (unit_id, order_index, speaker_name, content_en, content_vi) VALUES ($1,$2,$3,$4,$5)
          ON CONFLICT (unit_id, dialogue_no, order_index) DO UPDATE SET speaker_name = EXCLUDED.speaker_name, content_en = EXCLUDED.content_en, content_vi = EXCLUDED.content_vi`,
          [unitId, i + 1, d.speaker, d.en, d.vi]);
      for (const [i, e] of u.exercises.entries()) {
        const { id, type, skill, promptVi, wordId, ...payload } = e;
        await db.query(`INSERT INTO exercises (ext_id, unit_id, vocab_id, order_index, type, skill, prompt_vi, payload) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          ON CONFLICT (ext_id) DO UPDATE SET vocab_id = EXCLUDED.vocab_id, type = EXCLUDED.type, skill = EXCLUDED.skill, prompt_vi = EXCLUDED.prompt_vi, payload = EXCLUDED.payload`,
          [id, unitId, wordId ? vocabId[wordId] : null, i + 1, type, skill, promptVi, JSON.stringify(payload)]);
      }
      n++;
    }
    console.log(`Lớp ${g}: nạp ${n} bài${g === 1 ? " (mở để học thử)" : " (bản nháp, bé chưa thấy)"}`);
  }
}
