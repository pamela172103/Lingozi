# Phiên 2026-12-25 · 04 · Gợi ý nghĩa theo loại từ chính

- Mục tiêu: chủ dự án báo từ `mouse` gợi ý nghĩa bóng và nghĩa động từ thay cho nghĩa chính.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `4d6dfa3`.
- Status: PARTIAL. Đã xếp đúng loại từ; chưa có nghĩa ngắn kiểu "con chuột".

## Kết quả

- Nguyên nhân: trang Scandict ghi loại từ chính ở tiêu đề, nhưng liệt kê nhóm động từ trước và nghĩa ngắn thường lấy từ động từ. `ScandictProvider` đọc theo thứ tự trang và giữ 5 nghĩa đầu.
- Sửa `ScandictProvider`: nghĩa của loại từ chính đứng trước. Nghĩa ngắn vẫn đứng đầu khi từ chính là động từ hoặc trang chỉ có một loại từ; nếu không, nó đứng sau tối đa 3 định nghĩa của loại từ chính.

## Giới hạn của nguồn

Trang Scandict không có nghĩa danh từ ngắn cho nhiều từ (`mouse`, `cat`, `dog`, `book`), chỉ có câu định nghĩa dài dịch từ tiếng Anh. `water` chỉ có nghĩa động từ. Muốn có nghĩa ngắn cần nguồn khác, thuộc phạm vi ADR 0007.

## Kiểm tra

- `dotnet build -warnaserror` đạt; integration test 171/171 trên SQL Server.
- Chạy bộ đọc trên 26 trang Scandict tải ngày 2026-12-25 và xem kết quả bằng mắt. Trang tải về không lưu vào repo.

## Database/API/UI

Chỉ đổi thứ tự và lựa chọn trong 5 nghĩa gợi ý; hợp đồng API không đổi.

## Security checks

Không đổi cách gọi nguồn hoặc dữ liệu gửi đi.

## Bàn giao

- Chủ dự án quyết định có thêm nguồn nghĩa ngắn Anh–Việt hay không, sau khi kiểm tra giấy phép.
- Thay đổi đi cùng commit của phiên này.
