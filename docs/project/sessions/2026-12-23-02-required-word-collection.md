# Phiên 2026-12-23 · 02 · Chọn bộ khi thêm từ

- Ngày và múi giờ: 2026-12-23 UTC.
- Mục tiêu: bắt buộc chọn bộ từ khi tạo từ vựng.
- Nhánh và commit nền: `work`, `39cf735`.

## Kết quả

Form **Thêm từ vựng** yêu cầu chọn một bộ từ của người học. Người học có thể tạo bộ đầu tiên ngay trên trang và giữ các nội dung từ vựng đang nhập. API `POST /api/library/items` nhận `collectionId`, kiểm tra chủ sở hữu và lưu từ cùng liên kết trong một giao dịch. Các yêu cầu gửi lại cùng mã giữ nguyên kết quả lần lưu đầu tiên.

Quy tắc áp dụng khi tạo từ. Việc sửa từ cũ, quản lý thành viên của bộ và lưu ngữ pháp dùng luồng hiện có. Không cần migration.

## Kiểm tra

- Build API và web đạt. Vitest đạt 132/132. Kiểm tra kiểu Playwright đạt.
- Playwright đạt 4/4 trên desktop và mobile. Đã thử bỏ trống bộ, tạo bộ tại chỗ, chọn bộ, kiểm tra từ xuất hiện trong bộ, luyện từ và chọn nghĩa tiếng Việt từ Scandict.
- Kiểm tra trực tiếp API Cloud bằng hai tài khoản thử nghiệm đạt. API từ chối bộ bị thiếu và bộ của người khác, lưu liên kết đúng một lần khi gửi lại. Hai lượt Testcontainers dừng ở khởi động SQL Server.
- Hai luồng sửa từ và chọn nghĩa từng lưu đạt 4/4 khi chạy lại với bộ chọn Playwright đã sửa. Kiểm tra thư viện mở rộng còn báo lỗi ARIA có sẵn của ô Nghĩa và ca kiểm tra tắt từ điển ngoài chạy trong cấu hình Scandict đang bật.

## Bàn giao

Bản thử chạy trên Cloud. Thay đổi chưa commit hoặc push.
