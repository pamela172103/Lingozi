# Phiên 2026-12-26 · 04 · Khóa và xóa tài khoản

- Mục tiêu: chủ dự án yêu cầu "admin cho phép xóa tài khoản người dùng hoặc khóa lại (cho phép admin mở ra)".
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `7e4a771` (đã gộp trang quản trị vào `main` theo yêu cầu).
- Status: đã làm xong trên nhánh, đã gộp vào `main` (`9030d33`).

## Kết quả

- Danh sách ở `/admin` có nút Khóa, Mở khóa, Xóa. Xóa phải nhập lại email. Có nhãn "Đã khóa" và cách sắp xếp "Đang bị khóa trước".
- Người bị khóa bị đăng xuất ngay, không đăng nhập hay đặt lại mật khẩu được, và thấy lý do khi nhập đúng mật khẩu.
- Xóa dọn dữ liệu ở mọi module (`IAccountData`) cùng mã đăng nhập và thư đang chờ. Email được đăng ký lại, bắt đầu từ trống.
- Sửa lỗi có từ phiên 02: chữ gõ vào form đăng nhập, đăng ký trước khi trang tải xong mã bị mất; bấm Enter lúc đó có thể đưa mật khẩu lên thanh địa chỉ. Nút gửi nay chỉ bật khi mã đã chạy.

## Quyết định và giả định

Xem [ADR 0010](../../decisions/0010-admin-page.md), mục "Khóa và xóa".

## Kiểm tra

- API: `dotnet build -warnaserror` đạt; 212/212 test.
- Web: `tsc`, `eslint`, `prettier`, `next build` đạt; Vitest 59/59.
- E2E: 58/58 trên desktop và mobile. Sau đó chỉ sửa cách xuống dòng của nhãn; CI chạy lại toàn bộ.

## Database/API/UI

- Thêm trường `BlockedAt` cho người dùng. MongoDB không cần làm gì; SQL Server có migration `AddUserBlockedAt` (chỉ thêm cột).
- `POST /api/admin/learners/{id}/block`, `/unblock`, `DELETE /api/admin/learners/{id}`.

## Security checks

- Có test: khách, người học và yêu cầu thiếu mã chống giả mạo đều bị từ chối; tài khoản quản trị không bị khóa hay xóa; dữ liệu người khác giữ nguyên khi xóa; khóa có hiệu lực cả ở chế độ demo và khi dùng mã email.
- Nhật ký máy chủ ghi ID quản trị viên, việc đã làm và ID tài khoản, không ghi email.

## Việc còn lại và vướng mắc

- Bản sao lưu của MongoDB Atlas (nếu bật) còn giữ dữ liệu đã xóa cho tới khi hết hạn.
- Chưa có hồ sơ yêu cầu (user story, SRS, wireframe) cho trang quản trị.

## Bàn giao

- Thay đổi đi cùng commit của phiên này, đẩy lên nhánh phiên.
