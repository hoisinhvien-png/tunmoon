import "server-only";
import { q } from "./db";
import type { Unit, UnitCard } from "./types";

export async function gradeCounts(): Promise<Record<number, number>> {
  const rows = await q("SELECT grade_id, count(*)::int AS n FROM units WHERE status = 'published' GROUP BY 1");
  return Object.fromEntries(rows.map((r) => [r.grade_id, r.n]));
}

export async function listUnits(grade: number): Promise<UnitCard[]> {
  return q<UnitCard>(
    `SELECT u.ext_id AS id, u.unit_number AS number, u.title, u.title_vi AS "titleVi", u.is_extra AS "isExtra", u.access_mode AS access,
       (array_agg(v.image_url ORDER BY v.order_index))[1] AS image, array_agg(v.word ORDER BY v.order_index) AS words
     FROM units u JOIN vocabularies v ON v.unit_id = u.id
     WHERE u.grade_id = $1 AND u.status = 'published' GROUP BY u.id ORDER BY u.unit_number`, [grade]);
}

export async function getUnit(extId: string, withDraft = false): Promise<Unit | null> {
  const [u] = await q(
    `SELECT id AS pk, ext_id AS id, grade_id AS grade, unit_number AS number, title, title_vi AS "titleVi", is_extra AS "isExtra",
       book_ref AS "bookRef", status, reviewed_at IS NOT NULL AS reviewed, activity_vi AS activity, value_en AS "valueEn", value_vi AS "valueVi", extra_content AS extra
     FROM units WHERE ext_id = $1 AND (status = 'published' OR $2)`, [extId, withDraft]);
  if (!u) return null;
  const { pk, extra, ...rest } = u;
  const [vocab, patterns, dialogue, exercises] = await Promise.all([
    q(`SELECT ext_id AS id, word, ipa, meaning_vi AS meaning, example_en AS example, example_vi AS "exampleVi", image_url AS image, emoji
       FROM vocabularies WHERE unit_id = $1 ORDER BY order_index`, [pk]),
    q("SELECT pattern_en AS en, pattern_vi AS vi FROM sentence_patterns WHERE unit_id = $1 ORDER BY order_index", [pk]),
    q("SELECT speaker_name AS speaker, content_en AS en, content_vi AS vi FROM dialogue_lines WHERE unit_id = $1 ORDER BY dialogue_no, order_index", [pk]),
    q(`SELECT e.ext_id AS id, e.type, e.prompt_vi AS prompt, v.word, e.payload FROM exercises e LEFT JOIN vocabularies v ON v.id = e.vocab_id
       WHERE e.unit_id = $1 ORDER BY e.order_index`, [pk]),
  ]);
  return { ...rest, phonics: extra.phonics ?? null, chant: extra.chant ?? [], vocab, patterns, dialogue, exercises };
}

export async function doneKinds(studentId: number): Promise<Record<string, string[]>> {
  const rows = await q(
    `SELECT u.ext_id AS id, array_agg(DISTINCT r.kind) AS kinds FROM activity_rounds r JOIN units u ON u.id = r.unit_id
     WHERE r.student_id = $1 GROUP BY 1`, [studentId]);
  return Object.fromEntries(rows.map((r) => [r.id, r.kinds]));
}

export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
