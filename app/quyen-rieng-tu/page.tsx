import type { Metadata } from "next";
export const metadata: Metadata = { title: "Quyền riêng tư" };
export default function Page() {
  const s: [string, string[]][] = [
    ["TunMoon lưu những gì?", ["Phụ huynh: họ tên, email hoặc số điện thoại. Mật khẩu và mã PIN được lưu ở dạng mã hóa một chiều.", "Bé: tên gọi, lớp, kết quả bài làm, thời gian học, số sao và phụ kiện.", "TunMoon không hỏi ngày sinh, trường, ảnh hay địa chỉ của bé."]],
    ["Giọng nói của bé", ["Micro chỉ bật khi phụ huynh đồng ý. Phụ huynh có thể tắt bất cứ lúc nào.", "Khi bé luyện nói, trình duyệt nhận diện giọng nói và có thể gửi âm thanh tới hãng làm trình duyệt (ví dụ Google, Apple, Microsoft) để xử lý.", "TunMoon không nhận và không lưu bản thu, chỉ lưu bé nói đạt hay chưa đạt."]],
    ["TunMoon không làm gì?", ["Không quảng cáo, không bán hay chia sẻ dữ liệu của bé, không công khai hồ sơ, không có trò chuyện giữa người dùng."]],
    ["Phụ huynh có quyền gì?", ["Xem, sửa, tải về hoặc xóa dữ liệu của con trong Góc Phụ huynh. Khi xóa, dữ liệu bị xóa hẳn khỏi hệ thống đang chạy.", "Liên hệ HT-Edu, Ms Quoc Dung, điện thoại 0946582194."]],
    ["Học thử không cần tài khoản", ["Kết quả học thử chỉ nằm trên máy đang dùng, không gửi về TunMoon."]],
  ];
  return <article className="card mx-auto max-w-3xl space-y-6"><h1 className="text-3xl font-black text-brand-dark">Quyền riêng tư</h1>{s.map(([t, l]) => <section key={t}><h2 className="text-xl font-black text-brand-dark">{t}</h2><ul className="mt-2 list-disc space-y-1.5 pl-6 font-medium text-slate-700">{l.map((x) => <li key={x}>{x}</li>)}</ul></section>)}</article>;
}
