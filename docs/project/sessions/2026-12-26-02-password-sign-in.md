# Phiên 2026-12-26 · 02 · Đăng ký, đăng nhập bằng mật khẩu

- Mục tiêu: chủ dự án yêu cầu làm đăng ký, đăng nhập bình thường, lưu dữ liệu học theo tài khoản; đăng nhập bằng Gmail làm sau.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `aa6ceb4`.
- Status: PARTIAL. Chức năng đã chạy trên máy thử; quên mật khẩu trên Render chờ SMTP; đã gộp vào `main` (`50be3f8`).

## Kết quả

- Web: `/auth/login`, `/auth/register`, `/auth/forgot`; nút **Mật khẩu** ở "Của tôi". Gỡ màn hình nhập mã; `/auth/code` chuyển về đăng nhập.
- API: `register`, `login`, `password`, `password/forgot`, `password/reset`, `me`.
- Giao diện ba trang này dùng màu, phông và kiểu nút của web học theo yêu cầu tiếp theo của chủ dự án; tối hay sáng theo máy.
- Dữ liệu học (module Study) vốn đã theo tài khoản; thêm test hai tài khoản trên cùng một máy.

## Quyết định và giả định

Xem [ADR 0004](../../decisions/0004-authentication.md), mục "Sửa đổi 2026-12-26". Hiểu "bình thường" là email và mật khẩu. Chưa bắt xác thực email khi đăng ký vì Render chưa gửi được thư.

## Kiểm tra

- API: `dotnet build -warnaserror` đạt; 204/204 test (15 test mới).
- Web: `tsc`, `eslint`, `prettier`, `next build` đạt; Vitest 49/49 (test của màn hình nhập mã đã gỡ cùng màn hình).
- E2E trên MongoDB, máy chủ standalone, mã thật qua Mailpit, desktop và mobile: 54/54. Lần chạy trước đó có lỗi do bài kiểm tra điền ô Email trước khi trang đăng ký mở; đã sửa bài kiểm tra.
- Chưa kiểm tra: `scripts/dev.ps1` trên Windows; gửi thư thật trên Render.

## Database/API/UI

Thêm cột `FailedPasswordAttempts`, `LockedUntil` vào `accounts.Users` (migration `AddPasswordSignIn`, chỉ thêm cột). MongoDB không cần chuyển đổi dữ liệu.

## Security checks

- Có test cho: khóa sau 5 lần sai, câu trả lời giống nhau khi sai email hoặc mật khẩu, antiforgery, hết phiên khác sau khi đổi mật khẩu, cờ "mã bất kỳ" không mở được tài khoản có mật khẩu.
- Mật khẩu không ghi vào log; chỉ lưu dạng băm.

## Việc còn lại và vướng mắc

- Trên Render: đăng ký lại bằng email cũ để đặt mật khẩu, rồi xóa `Auth__AllowAnyCodeForDemo`.
- Cấu hình SMTP để dùng Quên mật khẩu.
- Viết lại SRS, wireframe và test case của FEAT-01 cho mật khẩu.
- Đăng nhập Google (US-AUTH-04).

## Bàn giao

- Thay đổi đi cùng commit của phiên này, đẩy lên nhánh phiên.
