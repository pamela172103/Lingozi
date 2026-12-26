# API Lingozi

ASP.NET Core Minimal APIs trên .NET 10 LTS. Backend hỗ trợ MongoDB Atlas qua MongoDB .NET Driver ([ADR 0008](../../docs/decisions/0008-mongodb-atlas.md)) và cấu hình SQL Server để chạy môi trường cũ ([ADR 0002](../../docs/decisions/0002-backend-stack.md)). Kiến trúc Modular Monolith theo [ADR 0001](../../docs/decisions/0001-system-architecture-and-repo-layout.md).

| Đường dẫn | Nội dung |
| --- | --- |
| `src/Lingozi.Api/` | Host: cấu hình, health check, OpenAPI (`/openapi/v1.json` ở Development), endpoint |
| `src/Modules/Accounts/Lingozi.Accounts/` | Module Accounts, schema `accounts`: `DataProtectionKeys`, `EmailLoginCodes`, `EmailOutbox` (US-AUTH-01) |
| `src/Modules/Study/Lingozi.Study/` | Bộ từ, tiến độ, xu và cài đặt của giao diện học; chỉ chạy với MongoDB ([ADR 0009](../../docs/decisions/0009-study-app.md)) |
| `tests/Lingozi.Api.IntegrationTests/` | Integration test với SQL Server 2025 và MongoDB 8 thật qua Testcontainers |

| Endpoint | Mục đích |
| --- | --- |
| `GET /health/live` | API đang chạy |
| `GET /health/ready` | API và database sẵn sàng |
| `GET /api/system/status` | Trạng thái API, database, số migration chưa áp dụng (trang kiểm tra của walking skeleton) |
| `GET /api/auth/antiforgery` | Cấp token antiforgery (cookie `XSRF-TOKEN`) |
| `POST /api/auth/register`, `/login` | Đăng ký, đăng nhập bằng email và mật khẩu |
| `POST /api/auth/password` | Đổi mật khẩu; các phiên khác bị đăng xuất |
| `POST /api/auth/password/forgot`, `/password/reset` | Gửi mã tới email và đặt mật khẩu mới; trả 503 khi chưa có SMTP hoặc đang bật mã bất kỳ |
| `GET /api/auth/me` | Email đang đăng nhập và tài khoản đã có mật khẩu chưa |
| `POST /api/auth/email-code/request`, `/verify` | Đăng nhập bằng mã 6 số; web không còn dùng |
| `POST /api/auth/logout` | Đăng xuất (US-AUTH-08) |
| `GET /api/admin/overview`, `/learners` | Thống kê người học; chỉ email trong `Auth__AdminEmails` ([ADR 0010](../../docs/decisions/0010-admin-page.md)) |
| `POST /api/admin/learners/{id}/block`, `/unblock`, `DELETE /api/admin/learners/{id}` | Khóa, mở khóa, xóa vĩnh viễn tài khoản |
| `GET /api/study?since=` | Toàn bộ dữ liệu học của tài khoản; 204 nếu chưa có gì mới |
| `POST /api/study/changes` | Lưu phần thay đổi; 409 nếu máy khác đã lưu trước |

- Cấu hình MongoDB gồm `Database__Provider=MongoDb`, `ConnectionStrings__MongoDb` và `Database__MongoName` (mặc định `lingozi`). SQL Server dùng `ConnectionStrings__Lingozi` và `Database__ApplyMigrationsOnStartup` (mặc định `false`, Development là `true`).
- Đăng nhập cần `Auth__LoginCodeHmacKey` (base64, ≥ 32 byte). Cấu hình gửi mã qua `Email__SmtpHost`, `Email__SmtpPort`, `Email__SmtpUseTls`, `Email__SmtpUsername`, `Email__SmtpPassword` và `Email__FromAddress`. Khi chưa có SMTP, thư chờ trong outbox.
- **Tạm thời cho demo:** `Auth__AllowAnyCodeForDemo=true` cho phép vào tài khoản **chưa có mật khẩu** bằng 6 chữ số bất kỳ ở mọi môi trường. Khi bật, đăng ký bằng email của tài khoản đó sẽ đặt mật khẩu và giữ dữ liệu; quên mật khẩu không dùng được. Mặc định tắt; phải tắt và xóa dữ liệu demo, gồm `dataProtectionKeys` để hủy các phiên cũ, trước khi có người dùng thật.
- `Auth__AdminEmails`: email được mở `/admin`, cách nhau bằng dấu phẩy. Đăng ký tài khoản trước rồi mới thêm biến này.
- Phiên bản gói được quản lý tập trung trong `Directory.Packages.props`, có ghim phụ thuộc gián tiếp để vá lỗ hổng.
- Lệnh chạy và kiểm tra: xem [hướng dẫn chạy local](../../docs/guides/local-development.md).

## Backend MongoDB Atlas trên Render

| Mục | Giá trị |
| --- | --- |
| Language | Docker |
| Root Directory | `apps/api` |
| Dockerfile Path | `./Dockerfile` |
| Health Check Path | `/health/ready` |
| `Database__Provider` | `MongoDb` |
| `Database__MongoName` | `lingozi` |
| `Proxy__ForwardedProtoOnly` | `true` khi HTTPS đi qua ingress Render |
| `ConnectionStrings__MongoDb` | URI `mongodb+srv://` của Atlas, lưu trong Environment Variables của backend |
| `Auth__LoginCodeHmacKey` | Secret tạo bằng `openssl rand -base64 32` |

Cho phép địa chỉ kết nối của backend trong Atlas Network Access và cấp quyền `readWrite` cho database user trên database `lingozi`. API tự tạo collection và index khi khởi động. Sau khi health check đạt, đặt `API_ORIGIN` của service web thành URL gốc của backend rồi build lại web.

Nếu backend dùng gói Free của Render, cấu hình SMTP qua một cổng được nhà cung cấp email hỗ trợ và Render cho phép, ví dụ 2525 nếu nhà cung cấp có cổng này. Các cổng 25, 465 và 587 bị chặn trên gói Free. [Giới hạn Render Free](https://render.com/docs/free)

Để thử đầy đủ với MongoDB replica set và Mailpit đang chạy, đặt `MONGO_TEST_API_URL` và `MAILPIT_URL` rồi chạy `pnpm --filter @lingozi/e2e exec playwright test specs/mongo-api.spec.ts --project=desktop-chromium`. Bài kiểm tra dùng mã email thật qua Mailpit.
