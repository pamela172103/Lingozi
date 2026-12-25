# Phiên 2026-12-25 · 06 · Nghĩa ngắn từ Langle

- Mục tiêu: chủ dự án muốn gợi ý nghĩa ngắn gọn ("chuột" cho `mouse`); đã chọn dữ liệu Langle sau khi so sánh các nguồn.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `26b3d5a`.
- Status: PASS trong phạm vi yêu cầu; giấy phép còn chờ xem xét pháp lý.

## Kết quả

- Dữ liệu `@langle/en-vi` 2026.1223.1 nằm trong API (`Suggestions/Data/langle-en-vi`), nạp vào bộ nhớ khi khởi động, không lưu database.
- Gợi ý theo thứ tự: nghĩa của người dùng, Langle, Scandict. Scandict vẫn cung cấp phiên âm và ví dụ. Scandict lỗi thì nghĩa Langle vẫn hiện.
- Form ghi nguồn và giấy phép CC BY-SA 4.0. Tắt bằng `Pronunciation__LangleMeanings=false`; Render không cần cấu hình gì thêm.
- Cập nhật ADR 0007 (so sánh nguồn), US-LIB-09 AC-08, TC-LIB-057, W-LIB-33.

## Quyết định và giả định

- Từ viết hoa (Monday, March) tra được bằng chữ thường; từ viết tắt không trộn vào từ thường (`us` không ra nghĩa của `US`).
- Đại từ, mạo từ, số từ được xếp vào "Khác". Chọn "Cụm từ" thì không lọc, vì từ điển xếp cụm theo chức năng (`give up` là động từ).

## Kiểm tra

- `dotnet build -warnaserror` đạt; integration test 180/180.
- Web: `tsc`, `eslint`, `prettier`, `next build` đạt; Vitest 139/139 trong 3 lần liên tiếp. Trước đó một lần chạy song song với test API có 1 lỗi ở test "'Hủy' and Esc" (US-LIB-02), không lặp lại, chưa rõ nguyên nhân.
- Chạy trình duyệt với API Production, MongoDB 8 và Scandict thật: `mouse`, `give up`, `light`, `water`, `friends`. API dùng khoảng 195 MB bộ nhớ sau khi tra.
- CI lần đầu (`5c3fce5`) thất bại ở `library-save.spec.ts` AC-02: danh sách gợi ý vẫn mở sau khi gõ nghĩa và che nút "+ Thêm ví dụ". Đã sửa ở `suggestion-input.tsx`: tự gõ thì danh sách đóng, phím mũi tên xuống hoặc xóa trống ô thì mở lại. Không sửa bài test.

## Database/API/UI

Không đổi schema. `meanings[].source` có thêm giá trị `langle`.

## Security checks

Không có yêu cầu mới ra ngoài. Dữ liệu là JSON, không có mã thực thi.

## Còn tồn tại

- Dạng chia và số nhiều (`friends`, `went`) thường không có trong Langle.
- Ở form ngữ pháp, API vẫn trả nghĩa của nguồn ngoài, trái với US-LIB-09 AC-01; có từ trước, chưa sửa.
- Phạm vi share-alike của CC BY-SA 4.0 cần pháp lý xem trước khi mở cho người dùng thật.

## Bàn giao

- Gộp vào `main` khi chủ dự án đồng ý. Thay đổi đi cùng commit của phiên này.
