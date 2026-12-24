# Phiên 2026-12-23 · 04 · Mở form tạo bộ bằng nút Tạo mới

- Mục tiêu: chỉ mở form tạo bộ từ khi bấm nút.
- Nhánh và commit nền: `work`, `39cf735`.

## Kết quả

- Nút **Tạo mới** nằm cạnh ô chọn bộ trong **Thêm từ vựng** và **Thêm nhiều từ**. Hộp thoại chỉ xuất hiện khi bấm. Người dùng có thể hủy, hoặc lưu và quay lại cùng nội dung từ vựng đang nhập với bộ mới đã được chọn.
- Trang danh sách vẫn dùng nút **Tạo bộ từ** để mở cùng hộp thoại. API và schema giữ theo phiên trước.

## Kiểm tra

- Build web, ESLint, kiểm tra kiểu Playwright và Vitest 132/132 đạt.
- Playwright đạt 6/6 trên desktop và mobile. Kiểm tra hộp thoại mở theo nút, hủy và mở lại, tự chọn bộ mới, giữ từ đã nhập, lưu từ và luyện theo bộ.

## Bàn giao

Bản thử đã cập nhật trên Cloud. Thay đổi trong workspace, chưa commit hoặc push.
