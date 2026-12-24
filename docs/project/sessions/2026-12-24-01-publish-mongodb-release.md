# Phiên 2026-12-24 · 01 · Đưa bản MongoDB lên main

- Mục tiêu: đưa bản đang làm của Lingozi lên `pamela172103/Lingozi:main` để chủ dự án triển khai bằng Render.
- Commit nền khi kiểm tra GitHub: `39cf735`. Cập nhật nhánh bằng fast-forward.
- Bản phát hành gồm backend MongoDB và Dockerfile, cùng các thay đổi web và thư viện cần thiết đã được thực hiện trong những phiên trước.

## Kiểm tra

- Build .NET, kiểm tra tài liệu, kiểm tra wireframe, kiểu TypeScript, ESLint, Prettier và Vitest đạt.
- Kiểm thử HTTP cho backend MongoDB đạt trên image Docker Production và MongoDB replica set cục bộ. Đã đồng bộ lại Gherkin với yêu cầu và cập nhật bộ chọn nút tiếp tục cho bài kiểm tra đăng nhập.

## Bàn giao

Render dùng cấu hình trong [README của API](../../../apps/api/README.md). Kết nối Atlas thực cần secret và quyền mạng trên Render. Database đích khởi đầu trống theo lựa chọn của chủ dự án.
