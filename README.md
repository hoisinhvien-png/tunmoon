# TunMoon English

Web app học tiếng Anh miễn phí cho học sinh lớp 1 đến lớp 5, học và luyện tập ở nhà. Có 96 bài. Next.js, React, Tailwind CSS, PostgreSQL.

## Chạy trên máy

```
npm ci
npm run cau-hinh
npm run db:cai
npm run dev
```

## Đưa lên Vercel

`vercel.json` đã chọn Next.js và máy chủ Singapore. Đặt biến trong *Settings > Environment Variables*:

| Biến | Việc |
|---|---|
| `DATABASE_URL` | Địa chỉ PostgreSQL. Bắt buộc. Máy chủ phải nhận kết nối từ Internet, vì IP của Vercel thay đổi |
| `MA_QUAN_TRI` | Mã tự đặt, từ 12 ký tự, để đặt quản trị viên đầu tiên ở trang `/kich-hoat-quan-tri`. Dùng xong thì xóa |
| `MA_XEM_THU` | Mã xem thử. Khi có biến này, trang hỏi mã trước khi vào (ô tên để gì cũng được). Bỏ biến và deploy lại để mở cho mọi người |

Mỗi lần Vercel dựng bản chính thức (nhánh `main`), app tự tạo bảng nếu chưa có và nạp bài học nếu nội dung đổi; không xóa bảng, gặp bảng trùng tên thì dừng. Nếu không nối được cơ sở dữ liệu hoặc cập nhật bảng bị lỗi, Vercel dừng dựng và giữ bản đang chạy; xem lý do trong *Build Logs*. Mở `/api/suc-khoe` để xem app đã nối được cơ sở dữ liệu chưa.

## Bảo mật

Không đưa tệp `.env`, mật khẩu hay token lên GitHub. `.gitignore` đã chặn `.env` khi dùng Git, nhưng **không chặn khi kéo thả tệp trên trang GitHub**.

## Mức mở bài

Khách học thử 2 bài đầu của mỗi lớp. Người đã đăng nhập học tối đa 60% số bài của mỗi lớp, làm tròn xuống (lớp 1: 10 trên 17 bài). Giáo viên và quản trị xem được mọi bài. Quản trị viên đổi hai số này ở *Quản trị > Cấu hình*, và khóa hoặc mở riêng từng bài ở trang của bài đó.

## Tải lên GitHub

Trang GitHub nhận tối đa 100 tệp mỗi lần kéo thả. Thư mục `Tai_len_Git` có app và lớp 1; lớp 2 đến 5 nằm ở `Tai_len_Git_lop_2-5`, tải lên hai lần: `Lan-1-giong-doc` rồi `Lan-2-bai-hoc`.

## Nội dung

Câu ví dụ, hội thoại, vần điệu và bài tập là tự soạn. Đây là sản phẩm độc lập, không phải của Nhà xuất bản Giáo dục Việt Nam hay Macmillan. Giấy phép hình, giọng đọc và phông chữ: `GIAY-PHEP-BEN-THU-BA.md`.
