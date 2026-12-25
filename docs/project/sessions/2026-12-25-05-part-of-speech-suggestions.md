# Phiên 2026-12-25 · 05 · Chọn loại từ trước, gợi ý nghĩa theo loại từ

- Mục tiêu: chủ dự án yêu cầu đưa "Loại từ" xuống ngay dưới "Phiên âm" và gợi ý nghĩa theo loại từ đã chọn.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `e2f9b1a`.
- Status: PASS trong phạm vi yêu cầu.

## Kết quả

- Form thêm và sửa từ vựng: Từ, Phiên âm, Loại từ, Nghĩa, Ví dụ, Ghi chú. Thứ tự này thay quy ước 2026-11-11.
- API gợi ý trả thêm `partOfSpeech` cho từng nghĩa, tối đa 5 nghĩa từ điển mỗi loại từ. Web lọc tại chỗ khi đổi loại từ, không gọi lại API.
- Cập nhật SRS, user story (US-LIB-09 AC-06, AC-07), test case TC-LIB-055, TC-LIB-056, wireframe và `AGENTS.md` §15.

## Quyết định và giả định

- Chưa chọn loại từ: gợi ý như cũ, loại từ chính trước.
- Đã chọn: chỉ nghĩa đúng loại từ và nghĩa người dùng đã lưu mà chưa chọn loại từ. Không có thì chỉ hiện nghĩa chưa rõ loại từ (giả định của người triển khai).
- Form nhập nhiều từ không có gợi ý nghĩa nên giữ nguyên thứ tự.

## Kiểm tra

- `dotnet build -warnaserror` đạt; integration test 171/171 trên SQL Server.
- Web: `tsc`, `eslint`, `prettier`, `next build` đạt; Vitest 137/137.
- Chạy trên trình duyệt với API Production, MongoDB 8 và Scandict thật: `mouse`, `light`, `water`; nghĩa tự lưu trên MongoDB trả đúng loại từ.
- Kiểm tra tài liệu và wireframe đạt. Đã sửa E2E `library-save.spec.ts` theo thứ tự mới nhưng chưa chạy ở local; CI sẽ chạy.

## Database/API/UI

Không đổi schema. API thêm một trường, không bỏ trường cũ.

## Security checks

Nghĩa tự lưu vẫn lọc theo người dùng; dữ liệu gửi tới Scandict không đổi.

## Bàn giao

- Gộp vào `main` khi chủ dự án đồng ý.
- Nghĩa ngắn kiểu "con chuột" vẫn cần nguồn khác (xem phiên 04).
- Thay đổi đi cùng commit của phiên này.
