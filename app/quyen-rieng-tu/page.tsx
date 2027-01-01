import type { Metadata } from "next";
export const metadata: Metadata = { title: "Quyền riêng tư" };
export default function Page() {
  const s: [string, string[]][] = [
    ["TunMoon lưu những gì?", ["Phụ huynh: họ tên, email hoặc số điện thoại. Mật khẩu và mã PIN được lưu ở dạng mã hóa một chiều.", "Bé: tên gọi, lớp, kết quả bài làm, thời gian học, số sao và phụ kiện.", "Tài khoản: ngày tạo, lần đăng nhập gần nhất và tình trạng khóa.", "Lượt truy cập: chỉ lưu số đếm chung theo ngày và theo trang. Để không đếm trùng máy, app dùng một mã băm từ địa chỉ mạng và loại trình duyệt; mã này đổi mỗi ngày và bị xóa khi có lượt truy cập của ngày kế tiếp.", "TunMoon không hỏi ngày sinh, trường, ảnh hay địa chỉ của bé."]],
    ["Giọng nói của bé", ["Micro chỉ bật khi phụ huynh đồng ý. Phụ huynh có thể tắt bất cứ lúc nào.", "Khi bé luyện nói, trình duyệt nhận diện giọng nói và có thể gửi âm thanh tới hãng làm trình duyệt (ví dụ Google, Apple, Microsoft) để xử lý.", "TunMoon không nhận và không lưu bản thu, chỉ lưu bé nói đạt hay chưa đạt."]],
    ["TunMoon không làm gì?", ["Không quảng cáo, không bán hay chia sẻ dữ liệu của bé, không công khai hồ sơ, không có trò chuyện giữa người dùng."]],
    ["Ai xem được dữ liệu?", ["Giáo viên chỉ xem và sửa bài học, không thấy tài khoản hay kết quả của bé.", "Quản trị viên thấy họ tên, email hoặc số điện thoại của tài khoản và số hồ sơ bé, không thấy tên gọi hay kết quả của bé.", "Xếp hạng trong khối: mỗi bé chỉ thấy thứ hạng của chính mình và số bạn cùng khối, không thấy tên hay số sao của bạn khác."]],
    ["Phụ huynh có quyền gì?", ["Xem, sửa, tải về hoặc xóa dữ liệu của con trong Góc Phụ huynh. Khi xóa, dữ liệu bị xóa hẳn khỏi hệ thống đang chạy.", "Liên hệ HT-Edu, Ms Quoc Dung, điện thoại 0946582194."]],
    ["Học thử không cần tài khoản", ["Kết quả học thử chỉ nằm trên máy đang dùng, không gửi về TunMoon."]],
  ];
  return <article className="card mx-auto max-w-3xl space-y-6"><h1 className="text-3xl font-black text-brand-dark">Quyền riêng tư</h1>{s.map(([t, l]) => <section key={t}><h2 className="text-xl font-black text-brand-dark">{t}</h2><ul className="mt-2 list-disc space-y-1.5 pl-6 font-medium text-slate-700">{l.map((x) => <li key={x}>{x}</li>)}</ul></section>)}</article>;
}
