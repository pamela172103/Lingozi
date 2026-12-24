# Phiên 2026-12-23 · 06 · Chuẩn bị chuyển sang MongoDB Atlas

- Mục tiêu: chuyển cơ sở dữ liệu Lingozi sang MongoDB Atlas.
- Quyết định của chủ dự án: bắt đầu với cơ sở dữ liệu trống.
- Nhánh và commit nền: `work`, `39cf735`.
- Trạng thái: PARTIAL. Đã chốt phạm vi, ứng dụng vẫn dùng SQL Server.

## Kết quả

Đã kiểm tra các module Accounts, Library, Practice và quá trình khởi động API. [ADR 0008](../../decisions/0008-mongodb-atlas.md) ghi thiết kế triển khai, các hành vi cần bảo toàn và cấu hình Atlas cần có. Kiểm tra API hiện tại báo SQL Server hoạt động và đã áp dụng đủ migration.

## Việc tiếp theo

Cấu hình quyền kết nối cluster và secret `ConnectionStrings__MongoDb` cho backend, sau đó triển khai và chạy các luồng với MongoDB thật. Phiên này chưa kiểm thử kết nối Atlas. Thay đổi tài liệu chưa commit hoặc push.
