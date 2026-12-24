# ADR 0008 — Chuyển lưu trữ Lingozi sang MongoDB Atlas

- Ngày: 2026-12-23.
- Trạng thái: đã chốt MongoDB Atlas và bắt đầu bằng dữ liệu trống. Backend đã triển khai và kiểm thử với MongoDB replica set cục bộ. Kết nối Atlas trên Render còn cần cấu hình secret và quyền mạng.

## Phạm vi

MongoDB Atlas sẽ lưu tài khoản, từ vựng, ngữ pháp, bộ từ và lượt luyện. Giữ Next.js, ASP.NET Core và hợp đồng HTTP hiện tại. Người dùng chọn bắt đầu với database trống, nên không cần nhập dữ liệu SQL Server vào Atlas. Dùng database `lingozi` và tên collection đầu tiên `users` khi tạo thủ công trong Atlas.

Quyết định này thay hướng lưu trữ SQL Server trong [ADR 0002](0002-backend-stack.md) và phần cơ sở dữ liệu của [ADR 0006](0006-hosting-and-ci.md) đối với triển khai Atlas. Backend chọn MongoDB qua `Database__Provider=MongoDb`. Cấu hình SQL Server vẫn phục vụ các môi trường cũ trong thời gian chuyển đổi.

## Thiết kế triển khai

1. Dùng MongoDB .NET Driver cho tầng lưu trữ. Cấu hình chuỗi kết nối thông qua secret `ConnectionStrings__MongoDb`, với tài khoản giới hạn quyền trong database `lingozi`. Xác minh kết nối Atlas và khả năng sử dụng transaction trước khi kiểm thử các luồng ghi dữ liệu.
2. Chuyển ba module theo ranh giới hiện tại. Với Accounts, xác minh định danh email duy nhất, mã đăng nhập dùng một lần, outbox và kho khóa bảo vệ phiên. Với Library, bảo đảm quyền sở hữu, kiểm tra phiên bản, chống tạo trùng khi thử lại và lưu từ cùng liên kết bộ trong một transaction. Với Practice, lưu phiên và câu hỏi đã chọn, giữ nguồn bộ và chế độ luyện khi tải lại.
3. Khởi tạo collection và chỉ mục bằng mã có thể chạy lại. Kiểm thử đăng nhập, tạo và sửa từ, bộ từ, thêm nhiều từ và luyện gõ với MongoDB thật. Sau khi các luồng và health check đạt trên Atlas, cập nhật cấu hình chạy và kiểm thử tự động cho database mới.

## Việc cần có để thử kết nối

Cluster Atlas phải cho phép backend Cloud kết nối. Cần cấu hình database user và gắn chuỗi `mongodb+srv://` làm secret của môi trường. Tránh đưa URI chứa thông tin xác thực vào Git, tài liệu hoặc chat.
