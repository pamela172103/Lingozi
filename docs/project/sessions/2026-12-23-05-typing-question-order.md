# Phiên 2026-12-23 · 05 · Thứ tự luyện gõ

- Mục tiêu: cho chọn bộ từ và chế độ ngẫu nhiên hoặc theo thứ tự trong game Luyện gõ.
- Nhánh và commit nền: `work`, `39cf735`.

## Kết quả

- Chọn **Ngẫu nhiên** hoặc **Theo thứ tự A–Z** trong phần thiết lập. A–Z theo tên từ, cùng thứ tự với danh sách trong bộ. Từ trùng tên được sắp theo ID. Nguồn có thể là toàn bộ thư viện hoặc một bộ từ của người dùng.
- API luyện gõ nhận và trả `order` với giá trị `random` hoặc `ordered`. Các yêu cầu tạo lượt cũ mặc định dùng ngẫu nhiên. Migration Practice `PracticeQuestionOrder` lưu chế độ theo lượt và đặt giá trị mặc định cho lượt cũ. Tải lại và **Luyện lượt mới** giữ lựa chọn chế độ.

## Bàn giao

Bản thử Cloud đã áp dụng migration. Thay đổi trong workspace, chưa commit hoặc push.

## Kiểm tra

- Build API và web, kiểm tra model EF, ESLint, kiểm tra kiểu E2E và Vitest 132/132 đều đạt.
- Playwright desktop và mobile đạt 2/2. Hai chế độ xuất hiện, lượt theo A–Z giữ lựa chọn sau khi tải lại và có thể đổi sang ngẫu nhiên khi bắt đầu lượt mới.
- API Cloud với SQL Server xác nhận giới hạn nguồn, sắp A–Z trước khi lấy số câu, khôi phục lượt, mặc định ngẫu nhiên và từ chối giá trị chế độ không hợp lệ. Testcontainers dừng ở bước khởi động SQL Server riêng.
