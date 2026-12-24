# Phiên 2026-12-23 · 03 · Tạo bộ và nhập nhiều từ

- Mục tiêu: tham khảo luồng tạo bộ và thêm từ của Luyện Từ cho Lingozi.
- Nhánh và commit nền: `work`, `39cf735`.

## Kết quả

- Quan sát Luyện Từ trên Cloud Desktop. Hộp tạo bộ ở danh sách có tên, mô tả và biểu tượng. Màn thêm nhiều từ chọn bộ đích, cho tạo bộ tại chỗ và hỗ trợ nhập theo dòng. Chỉ mở biểu mẫu tham khảo.
- Lingozi dùng hộp tạo bộ với tên và mô tả, cùng trang **Thêm nhiều từ** từ danh sách hoặc chi tiết bộ. Bộ mới được chọn sau khi tạo và các từ đang nhập được giữ trong form.
- `POST /api/library/items/batch` kiểm tra các dòng và quyền với bộ, rồi lưu từ và liên kết trong một giao dịch. Mỗi lượt tối đa 50 từ. Mã gửi lại của từng dòng giúp tránh lưu trùng khi phản hồi bị mất. Dùng schema hiện có.
- Phạm vi là nhập theo dòng và tạo bộ trong lúc nhập. Nhập file, đề xuất bằng AI và tùy chọn biểu tượng không thuộc lượt này.

## Kiểm tra

- Build API và web đạt. ESLint, kiểm tra kiểu Playwright và Vitest 132/132 đạt.
- Playwright desktop và mobile xác nhận tạo bộ khi đang nhập, chọn tự động bộ vừa tạo, giữ từ đang nhập và lưu thêm từ vào bộ đã có.
- Kiểm tra trực tiếp API Cloud với SQL Server đạt cho dòng thiếu nghĩa, quyền sở hữu, lưu nguyên lô và gửi lại. Testcontainers không khởi động được container SQL Server riêng để chạy `WordCollectionTests`.

## Bàn giao

Bản thử chạy trên Cloud. Thay đổi ở workspace, chưa commit hoặc push.
