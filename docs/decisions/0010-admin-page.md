# ADR 0010 — Trang quản trị và thống kê người học

- Ngày: 2026-12-26.
- Trạng thái: Accepted cho hướng đi (chủ dự án yêu cầu "trang quản trị riêng có đường dẫn riêng, thống kê tài khoản người học"). Chi tiết dưới đây là lựa chọn khi triển khai, chờ chủ dự án xem lại.

## Quyết định

1. **Địa chỉ riêng `/admin`**, là trang Next.js, cùng màu và phông với web học. Không có liên kết từ web học; công cụ tìm kiếm được yêu cầu không lập chỉ mục. Dùng chung tài khoản và trang đăng nhập.
2. **Quyền xem** nằm ở biến môi trường `Auth__AdminEmails` của API (nhiều email cách nhau bằng dấu phẩy, mặc định không ai có quyền). API đọc lại tài khoản và kiểm tra ở mỗi request; tài khoản phải có mật khẩu.
3. **Không ai chiếm được email quản trị.** Đăng ký không chứng minh chủ hộp thư, nên email trong danh sách mà chưa có mật khẩu thì không đăng ký và không đặt mật khẩu được, trừ khi nhập mã gửi tới email. Vì vậy phải đăng ký trước, thêm biến sau.
4. **Chỉ có số lượng.** `GET /api/admin/overview` và `GET /api/admin/learners` trả email, tên hiển thị, ngày và các con số. Không trả từ, nghĩa, ghi chú hay ngữ pháp.

## Khóa và xóa (bổ sung 2026-12-26 theo yêu cầu chủ dự án)

- **Khóa:** `BlockedAt` trên tài khoản. Mọi phiên hết hiệu lực ngay; mật khẩu, mã email và chế độ demo đều không mở được (`ERR-AUTH-403-04`). Dữ liệu giữ nguyên. Quản trị viên mở khóa bất cứ lúc nào, người học đăng nhập lại bằng mật khẩu cũ. Khác với khóa tạm 15 phút do nhập sai mật khẩu (`LockedUntil`).
- **Xóa:** xóa vĩnh viễn, không có thùng rác. Tài khoản bị khóa trước, dữ liệu từng module bị xóa, tài khoản bị xóa cuối cùng; nếu lỗi giữa chừng thì tài khoản vẫn còn trong danh sách để xóa lại. Module mới có dữ liệu người dùng phải cài đặt `IAccountData`.
- Email trong `Auth__AdminEmails` không thể bị khóa hay xóa (`ERR-ADMIN-409-01`). Muốn làm vậy phải bỏ email khỏi biến trước.
- Người đã bị xóa đăng ký lại được bằng email cũ. Muốn chặn hẳn thì dùng Khóa.

## Cách tính

- "Học" trong một ngày: có trả lời câu hỏi, chơi xong một lượt hoặc thêm từ. Ngày dùng đồ đóng băng không tính.
- Ngày đăng ký theo giờ Việt Nam. Ngày học theo lịch trên máy người học; ngày ở tương lai bị bỏ qua.
- "Đã thuộc": từ có mức từ 3 trở lên, giống web học.
- Mọi tài khoản đều được đếm, kể cả tài khoản quản trị (có nhãn).

## Hệ quả

- Số liệu do trình duyệt người học ghi, nên người cố ý sửa có thể làm sai số của chính họ.
- Mỗi lần mở trang, API đọc bộ đếm của mọi tài khoản. Phù hợp với quy mô hiện tại; khi có hàng chục nghìn tài khoản cần bảng tổng hợp sẵn.
- Chỉ chạy trên MongoDB, như module Study.
- Chính sách quyền riêng tư (US-AUTH-10) cần nêu việc quản trị viên xem được email và số liệu học.
