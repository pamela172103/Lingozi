# Phiên 2026-12-23 · 07 · Backend MongoDB cho Lingozi

- Mục tiêu: chuyển Accounts, Library và Practice sang MongoDB Atlas với dữ liệu khởi đầu trống.
- Nhánh và commit nền: `work`, `39cf735`.

## Kết quả

- Backend chọn MongoDB khi có `Database__Provider=MongoDb` hoặc chuỗi kết nối MongoDB. Các collection và index cần thiết được khởi tạo khi ứng dụng chạy.
- Dữ liệu gồm tài khoản, mã email, outbox, khóa bảo vệ phiên, mục thư viện, bộ từ và lượt luyện. Từ và ví dụ được lưu cùng document. Việc tạo nhiều từ và ghi các thay đổi cần đồng bộ chạy trong transaction của replica set.
- Dockerfile .NET 10 dùng cổng 10000 và cung cấp health check `/health/ready`. Cấu hình Render nằm trong [README của API](../../../apps/api/README.md).

## Kiểm tra

- Build .NET đạt. 13 integration test đăng nhập, outbox và luyện gõ đạt trên cấu hình SQL Server cũ.
- Playwright API đạt trên MongoDB 8.0 replica set và Mailpit thực, gồm đăng nhập bằng mã email, quyền sở hữu bộ, lưu nhiều từ, chống gửi lặp, sửa theo phiên bản và chấm lượt luyện.
- Image Release được dựng với CA của proxy Cloud chỉ gắn trong bước build kiểm thử. Container chạy bằng user `app` ở môi trường Production, health check đạt và Playwright API chạy qua với HTTPS do proxy báo. Dockerfile trong repo dùng kho chứng chỉ chuẩn của image SDK.

## Bàn giao

Chờ `ConnectionStrings__MongoDb` trên Render và quyền kết nối Atlas để xác minh môi trường đích. Các thay đổi chưa được đẩy lên GitHub. Atlas khởi đầu với dữ liệu trống theo lựa chọn của chủ dự án.
