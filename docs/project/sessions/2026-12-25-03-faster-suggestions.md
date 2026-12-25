# Phiên 2026-12-25 · 03 · Gợi ý từ điển nhanh hơn

- Mục tiêu: chủ dự án báo phiên âm hiện chậm và duyệt 4 thay đổi tăng tốc.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `dd2d708`.
- Status: PASS trong phạm vi code; E2E với nguồn thật chưa chạy.

## Kết quả

- Bản trên Render ban đầu không có gợi ý vì `Pronunciation__Provider` mặc định `none`. Chủ dự án đã bật `scandict`; tra thử trên Render có phiên âm và nghĩa.
- Tra ngay khi rời ô "Từ" (hoàn tất phần còn thiếu của US-LIB-08 AC-01); thời gian chờ ngừng gõ giảm từ 500 xuống 250 ms.
- API tra từ điển song song với mục của người dùng, và nhớ tạm kết quả trong RAM (`WordReferenceCache`, xem ADR 0007).

## Kiểm tra

- `dotnet build -warnaserror`: đạt. Integration test: 170/170 trên SQL Server, gồm test nhớ tạm và thử lại khi nguồn lỗi.
- Web: `tsc`, `eslint`, `prettier` đạt; Vitest 133/133, gồm test rời ô "Từ".
- Kiểm tra tài liệu và wireframe: đạt. Chưa chạy Playwright cho thay đổi này.
- Trước thay đổi, API gợi ý trên Render mất khoảng 0,6–0,8 giây mỗi lần tra (có lượt hơn 1 giây).

## Database/API/UI

Không đổi schema hoặc hợp đồng API.

## Security checks

Chỉ gửi từ cần tra ra ngoài như trước. Bộ nhớ tạm dùng chung giữa người dùng nhưng chỉ chứa kết quả từ điển.

## Bàn giao

- Xác nhận điều khoản dùng Scandict trước khi có người dùng thật.
- Xem region của web, API và Atlas trên Render nếu vẫn chậm.
- Thay đổi đi cùng commit của phiên này.
