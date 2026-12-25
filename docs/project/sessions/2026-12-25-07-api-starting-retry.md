# Phiên 2026-12-25 · 07 · Trang thư viện chờ API khởi động

- Mục tiêu: chủ dự án báo trang Từ vựng trên Render hiện "Không tải được thư viện." sau khi deploy.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `02bfd51`.
- Status: PASS ở mức mô phỏng; cần đo lại trên Render sau khi gộp.

## Kết quả

- Lúc kiểm tra, API và danh sách trên trang thật chạy bình thường. Lần gọi đầu tiên tới API mất 19,7 giây; ngay sau lần deploy trước API trả 502.
- Server web gọi API một lần, nên gặp lúc API đang khởi động là báo lỗi. Nay `apiGet` thử lại khi mất kết nối hoặc gặp 502, 503, 504, trong tối đa khoảng 30 giây; các mã khác (401, 404, 500) trả về ngay.
- Log của web ghi loại lỗi hoặc mã trạng thái, không ghi địa chỉ, cookie hay dữ liệu người dùng.

## Nguyên nhân chính (đo trên trang thật, 2026-12-25)

- API gói miễn phí của Render ngủ sau khoảng 15 phút không có yêu cầu. Khi đó yêu cầu từ máy chủ web (cũng nằm trên Render) nhận 502 ngay và **không đánh thức API**: gọi qua trang web liên tục 198 giây vẫn lỗi.
- Ngay sau đó gọi thẳng `lingozi-api.onrender.com` từ bên ngoài, với cùng header như máy chủ web, thì API dậy sau 20,5 giây.
- Mọi lệnh gọi API của người dùng đều đi qua máy chủ web, nên không ai đánh thức được API nếu không mở thẳng địa chỉ API.
- Chủ dự án chọn cho trình duyệt đánh thức API: `ApiWaker` gọi `/health/live` khi mở trang và ở thao tác đầu tiên sau 10 phút, rồi làm mới trang khi API dậy. Xem bổ sung ADR 0001.

## Bẫy đã gặp

- React ghi nhớ các `fetch` giống nhau trong một lần dựng trang, kể cả lỗi, nên thử lại phải truyền `signal` riêng cho mỗi lần. Unit test với `fetch` giả không phát hiện được; phát hiện khi chạy `next start` thật.

## Kiểm tra

- `tsc`, `eslint`, `prettier`, `next build` đạt; Vitest 149/149; API 181/181.
- Mô phỏng API ngủ (chỉ dậy khi trình duyệt gọi, mất 8 giây): trang tự hiện danh sách sau 8,7 giây, yêu cầu đánh thức không có cookie.
- `next start` thật: API bật sau 7 giây thì trang hiện danh sách sau 7,2 giây; API tắt hẳn thì báo lỗi sau 27 giây.

## Database/API/UI

Không đổi database và giao diện. API mở CORS cho riêng `/health/live`. Khung chờ hiện lâu hơn khi API chưa sẵn sàng.

## Security checks

Chỉ thử lại yêu cầu GET, không thử lại thao tác ghi. Yêu cầu đánh thức không kèm cookie, referrer hay dữ liệu; có test xác nhận `/api/*` không mở CORS.

## Bàn giao

- Gộp vào `main`, rồi để API ngủ và mở trang bằng trình duyệt để đo lại.
- Lệnh gọi từ trình duyệt (gợi ý, lưu) chưa tự thử lại.
- Thay đổi đi cùng commit của phiên này.
