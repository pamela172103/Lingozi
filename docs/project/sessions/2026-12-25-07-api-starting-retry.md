# Phiên 2026-12-25 · 07 · Trang thư viện chờ API khởi động

- Mục tiêu: chủ dự án báo trang Từ vựng trên Render hiện "Không tải được thư viện." sau khi deploy.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `02bfd51`.
- Status: PARTIAL. Phần thử lại chỉ giúp khi API đang khởi động; **chưa sửa được nguyên nhân chính** (API ngủ, xem bên dưới).

## Kết quả

- Lúc kiểm tra, API và danh sách trên trang thật chạy bình thường. Lần gọi đầu tiên tới API mất 19,7 giây; ngay sau lần deploy trước API trả 502.
- Server web gọi API một lần, nên gặp lúc API đang khởi động là báo lỗi. Nay `apiGet` thử lại khi mất kết nối hoặc gặp 502, 503, 504, trong tối đa khoảng 30 giây; các mã khác (401, 404, 500) trả về ngay.
- Log của web ghi loại lỗi hoặc mã trạng thái, không ghi địa chỉ, cookie hay dữ liệu người dùng.

## Nguyên nhân chính (đo trên trang thật, 2026-12-25)

- API gói miễn phí của Render ngủ sau khoảng 15 phút không có yêu cầu. Khi đó yêu cầu từ máy chủ web (cũng nằm trên Render) nhận 502 ngay và **không đánh thức API**: gọi qua trang web liên tục 198 giây vẫn lỗi.
- Ngay sau đó gọi thẳng `lingozi-api.onrender.com` từ bên ngoài, với cùng header như máy chủ web, thì API dậy sau 20,5 giây.
- Mọi lệnh gọi API của người dùng đều đi qua máy chủ web, nên không ai đánh thức được API nếu không mở thẳng địa chỉ API.
- Phương án chờ chủ dự án chọn: (A) trình duyệt gọi thẳng `/health/live` của API khi mở trang để đánh thức, không kèm cookie hay dữ liệu, là một ngoại lệ của ADR 0001; (B) nâng gói API để không ngủ.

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

- Chưa nên gộp riêng phần này: khi API ngủ, trang chỉ chờ thêm 30 giây rồi vẫn báo lỗi. Gộp cùng phương án A hoặc B.
- Lệnh gọi từ trình duyệt (gợi ý, lưu) chưa tự thử lại.
- Thay đổi đi cùng commit của phiên này.
