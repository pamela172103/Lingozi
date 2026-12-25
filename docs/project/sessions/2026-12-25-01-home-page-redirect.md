# Phiên 2026-12-25 · 01 · Trang chủ dẫn vào thư viện

- Mục tiêu: xử lý lỗi deploy trên Render, rồi đổi trang chủ theo yêu cầu của chủ dự án.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `854517c`.
- Status: PASS trong phạm vi trang chủ; đăng nhập trên Render chưa được kiểm chứng.

## Kết quả

- Render: backend dừng khi khởi động do tài khoản Atlas thiếu quyền tạo index. Tái hiện ở local: tài khoản chỉ có quyền trên collection `users` gây đúng lỗi này; `readWrite` trên cả database thì chạy. Chủ dự án đã cấu hình lại, backend trả `ok`.
- Render: web trả 508 (vòng lặp) khi gọi `/api/*`, dấu hiệu `API_ORIGIN` trỏ về chính web. Sau khi chủ dự án cấu hình lại, `/api/system/status` qua web trả 200.
- `/` chuyển tới `/library`. Người chưa đăng nhập được đưa tới `/auth/login`.
- Trang "Trạng thái hệ thống" chuyển sang `/status` (`apps/web/src/app/status/page.tsx`).
- Cập nhật E2E `walking-skeleton.spec.ts`, README của web và hướng dẫn chạy local.

## Quyết định và giả định

Chủ dự án duyệt việc đổi trang chủ và dời trang trạng thái. `/status` vẫn công khai như trước.

## Kiểm tra

- `tsc --noEmit`, `eslint --max-warnings 0`, `prettier --check`, `next build`: đạt.
- Vitest: lần đầu 131/132, không ghi lại được tên test thất bại; chạy lại đạt 132/132. `code-entry.test.tsx`, test không ổn định đã biết, chạy riêng 3 lần đều đạt.
- Playwright `walking-skeleton.spec.ts`: 10/10 (desktop và mobile) với web, API Production và MongoDB 8 ở local. Chưa chạy các spec E2E khác.

## Database/API/UI

Chỉ đổi route của web. Database và API không đổi.

## Security checks

Không đổi kiểm tra quyền; thư viện vẫn chuyển người chưa đăng nhập tới trang đăng nhập.

## Bàn giao

- Gộp nhánh vào `main` để Render deploy (cần chủ dự án đồng ý).
- Xác minh SMTP của `lingozi-api` và thử đăng nhập bằng email thật.
- README của API ghi database `lingozi`, còn bản đang chạy dùng `Lingozi`; tên phân biệt hoa thường, cần thống nhất.
- Biến môi trường liên quan: `API_ORIGIN`, `ConnectionStrings__MongoDb`, `Database__MongoName`, `Auth__LoginCodeHmacKey`, `Email__SmtpHost`.
- Thay đổi đi cùng commit của phiên này.
