# Kiểm thử hành trình người dùng (E2E)

Playwright 1.65.0 cộng `@axe-core/playwright` 4.14.0. Chạy với hai cấu hình: desktop 1440 px và mobile (Pixel 7).

- `specs/walking-skeleton.spec.ts`: luồng web → API → database, rewrite `/api`, accessibility (WCAG 2.2 AA, không có vi phạm serious/critical), không cuộn ngang.
- `specs/study-app.spec.ts`: bộ từ và tiến độ lưu theo tài khoản, hai tab cùng sửa, mất kết nối, máy chủ đang khởi động, khôi phục bản sao lưu, một lượt luyện, accessibility.
- `specs/grammar.spec.ts`: thêm, sửa, xóa ngữ pháp, mục trùng, xung đột phiên bản.
- Test cần web, API và MongoDB đang chạy; `BASE_URL` mặc định là `http://localhost:3000`. Xem [hướng dẫn chạy local](../../docs/guides/local-development.md).
- Chỉ dùng dữ liệu giả lập, không dùng tài khoản hoặc dữ liệu người học thật.

- Suite chạy API với `Pronunciation__Provider=none` và chặn mọi địa chỉ ngoài trong trình duyệt, nên không phụ thuộc từ điển hay dịch vụ dịch.
