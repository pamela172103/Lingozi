# Phiên 2026-12-25 · 07 · Trang thư viện chờ API khởi động

- Mục tiêu: chủ dự án báo trang Từ vựng trên Render hiện "Không tải được thư viện." sau khi deploy.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `02bfd51`.
- Status: PASS trong phạm vi thay đổi web; không xem được log của Render.

## Kết quả

- Lúc kiểm tra, API và danh sách trên trang thật chạy bình thường. Lần gọi đầu tiên tới API mất 19,7 giây; ngay sau lần deploy trước API trả 502.
- Server web gọi API một lần, nên gặp lúc API đang khởi động là báo lỗi. Nay `apiGet` thử lại khi mất kết nối hoặc gặp 502, 503, 504, trong tối đa khoảng 30 giây; các mã khác (401, 404, 500) trả về ngay.
- Log của web ghi loại lỗi hoặc mã trạng thái, không ghi địa chỉ, cookie hay dữ liệu người dùng.

## Bẫy đã gặp

- React ghi nhớ các `fetch` giống nhau trong một lần dựng trang, kể cả lỗi, nên thử lại phải truyền `signal` riêng cho mỗi lần. Unit test với `fetch` giả không phát hiện được; phát hiện khi chạy `next start` thật.

## Kiểm tra

- `tsc`, `eslint`, `prettier`, `next build` đạt; Vitest 145/145.
- `next start` thật: API bật sau 7 giây thì trang hiện danh sách sau 7,2 giây; API tắt hẳn thì báo lỗi sau 27 giây.

## Database/API/UI

Không đổi database, API và giao diện. Khung chờ hiện lâu hơn khi API chưa sẵn sàng.

## Security checks

Chỉ thử lại yêu cầu GET, không thử lại thao tác ghi.

## Bàn giao

- Gộp vào `main` khi chủ dự án đồng ý.
- Lệnh gọi từ trình duyệt (gợi ý, lưu) chưa tự thử lại.
- Gói miễn phí của Render vẫn làm lần mở đầu tiên chậm; muốn hết hẳn cần gói trả phí cho API.
- Thay đổi đi cùng commit của phiên này.
