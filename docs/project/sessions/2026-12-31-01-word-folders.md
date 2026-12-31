# Phiên 2026-12-31 · 01 · Tất cả từ và thư mục bộ từ

- Mục tiêu do người dùng yêu cầu gồm danh sách mọi từ có nút thêm từ và tạo thư mục nhóm các bộ từ trên màn hình Bộ từ.
- Commit nền đã kiểm tra `4609b6798418f04914e9ec71f01e9a28257a5884`.
- Status PASS cho chức năng và build production. Người dùng đã yêu cầu commit, push và triển khai Render trong lượt tiếp theo.

## Kết quả và file liên quan

- `apps/web/public/app/js/pages.js` thêm liên kết Tất cả từ, trang `#/tu` có tìm kiếm, mở chi tiết, tên bộ và hiển thị thêm từng 100 từ. Thêm hộp tạo thư mục, chọn bộ từ chuyển vào, lọc bộ theo thư mục. Tạo bộ từ mới trong thư mục đang chọn được gán vào thư mục đó.
- `store.js` lưu tên thư mục rỗng trong profile, đọc được các thư mục cũ từ bộ từ. `cloud.js` giữ các thư mục được tạo đồng thời trên nhiều máy.
- Test mới trong `apps/web/src/study/cloud.test.ts` và `tests/e2e/specs/word-folders.spec.ts`.
- Chi tiết lưu dữ liệu trong ADR 0009. Chọn một cấp thư mục, mỗi bộ nằm trong một thư mục theo trường dữ liệu sẵn có. Từ trùng ở các bộ vẫn hiển thị riêng kèm tên bộ.

## Kiểm tra

- Vitest đạt 73/73, ESLint, TypeScript web/E2E và Prettier đạt.
- `next build` ban đầu bị chặn Google Fonts. Sau khi quyền mạng được áp dụng, chạy lại thành công với build production và TypeScript.
- Playwright `word-folders.spec.ts` và `study-app.spec.ts` đạt 24/24 trên Chromium desktop và mobile với API thật, MongoDB và Mailpit cục bộ. Đã xác minh tạo thư mục rỗng, lưu qua tải lại trang, chuyển bộ vào thư mục, lọc thư mục, tìm mọi từ và xem chi tiết.
- Script kiểm tra feature docs, wireframes và `git diff --check` đạt.

## Database/API/UI

Thư mục lưu trong `studyProfiles` qua cơ chế đồng bộ tài khoản hiện có, bộ từ dùng trường `folder` hiện có. Giao diện dùng escaping HTML sẵn có, kiểm tra tên rỗng/trùng và giới hạn độ dài. Test kiểm tra tên và dữ liệu qua giao diện, lưu và tải lại từ máy chủ.

## Bàn giao

- Người dùng đã cho phép commit và push lên `main` để Render tự triển khai theo cấu hình đã ghi nhận trong phiên 2026-12-26. Kết quả push và kiểm tra bản triển khai sẽ báo trong phản hồi của phiên.
- Kiểm tra website Render từ máy Cloud hiện bị proxy từ chối HTTP CONNECT 403 với `lingozi.onrender.com`. Đã lưu đề xuất quyền mạng cho website và API Render để kiểm tra sau khi áp dụng.
