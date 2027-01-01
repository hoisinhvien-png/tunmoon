import { api, ApiError } from "@/lib/api";
import { needAdmin, needTeacher } from "@/lib/auth";
import { needText } from "@/lib/contact";
import { tx } from "@/lib/db";
import { approve, giveBack, saveUnit } from "@/lib/review";
type Ctx = { params: Promise<{ id: string }> };

/** Giáo viên: approve, return. Quản trị: thêm access để khóa hoặc mở riêng một bài. */
export const PATCH = api<Ctx>(async (b, ctx) => {
  const s = await needTeacher();
  if (b.action === "access") await needAdmin();
  const ext = (await ctx.params).id;
  return tx(async (c) => {
    const { rows: [u] } = await c.query("SELECT id, content_version AS version FROM units WHERE ext_id = $1 FOR UPDATE", [ext]);
    if (!u) throw new ApiError(404, "Không tìm thấy bài.");
    if (b.action === "approve") {
      // Chỉ duyệt đúng bản mà giáo viên đang xem
      if (b.version !== u.version) throw new ApiError(409, "Bài vừa được sửa. Hãy tải lại trang và xem lại trước khi duyệt.");
      await approve(c, u.id, s.accountId);
    } else if (b.action === "return") await giveBack(c, u.id, s.accountId, needText(b.note, 1000, "ghi chú cần sửa gì"), b.hide === true);
    else if (b.action === "access" && ["auto", "locked", "account", "all"].includes(b.mode)) await c.query("UPDATE units SET access_mode = $2 WHERE id = $1", [u.id, b.mode]);
    else throw new ApiError(400, "Thao tác không hợp lệ.");
    return { ok: true };
  });
});
/** Sửa nội dung bài. */
export const PUT = api<Ctx>(async (b, ctx) => {
  const s = await needTeacher();
  return saveUnit((await ctx.params).id, b, s.accountId);
});
