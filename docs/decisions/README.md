# Quyết định kỹ thuật (ADR)

Mỗi quyết định quan trọng dùng file `NNNN-short-title.md`, ví dụ `0001-web-framework.md` sau khi thực sự lựa chọn công nghệ.

Nội dung gồm: trạng thái, ngày, bối cảnh, các phương án, quyết định, lý do và hệ quả. Quyết định bị thay thế vẫn được giữ lại và liên kết tới bản thay thế. ## Danh sách

| ADR | Chủ đề | Trạng thái |
| --- | --- | --- |
| [0001](0001-system-architecture-and-repo-layout.md) | Kiến trúc tổng thể (Modular Monolith) và cấu trúc repository | Accepted 2026-11-08 |
| [0002](0002-backend-stack.md) | Backend: .NET 10 LTS, ASP.NET Core Minimal APIs, EF Core 10, SQL Server 2025 | Accepted 2026-11-08 |
| [0003](0003-frontend-stack.md) | Frontend: Next.js 16, React 19, TypeScript strict, Tailwind 4, next-intl | Accepted 2026-11-08 |
| [0004](0004-authentication.md) | Xác thực: cookie cùng site, Google, Facebook; sửa 2026-12-26: đăng ký, đăng nhập bằng email và mật khẩu | Accepted 2026-11-08; sửa đổi 2026-11-09 và 2026-12-26 |
| [0005](0005-email-delivery.md) | Gửi email giao dịch | Accepted 2026-11-08; nhà cung cấp production chưa chọn |
| [0006](0006-hosting-and-ci.md) | Hosting trên máy chủ riêng + SQL Server, môi trường, CI GitHub Actions | Accepted 2026-11-08; còn HOST-01–05 |
| [0007](0007-pronunciation-and-meaning-suggestions.md) | Nguồn phiên âm IPA và gợi ý nghĩa | Proposed — chọn API từ điển miễn phí (B); chờ kiểm tra điều khoản |
| [0008](0008-mongodb-atlas.md) | Chuyển lưu trữ sang MongoDB Atlas, bắt đầu với dữ liệu trống | Đã triển khai backend và kiểm thử MongoDB cục bộ; chờ cấu hình Atlas trên Render |
| [0009](0009-study-app.md) | Giao diện học mới (`public/app`) và module Study trên MongoDB | Accepted cho hướng đi 2026-12-26; chi tiết chờ xem lại |
| [0010](0010-admin-page.md) | Trang quản trị `/admin`: thống kê, khóa và xóa tài khoản | Accepted cho hướng đi 2026-12-26; chi tiết chờ xem lại |
| [0011](0011-ai-word-suggestions.md) | Nghĩa, phiên âm và ví dụ do AI soạn (Claude) | Accepted cho hướng đi 2026-12-31; chưa gọi thật, chờ khóa API |

`Proposed` nghĩa là chờ chủ dự án duyệt; khi duyệt đổi thành `Accepted` kèm ngày.
