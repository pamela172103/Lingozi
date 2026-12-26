# Phiên 2026-12-26 · 05 · Nhãn "Đã khóa" hiện sai

- Mục tiêu: chủ dự án báo mọi tài khoản ở `/admin` hiện "Đã khóa" nhưng vẫn đăng nhập và dùng web được.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `9030d33` (phiên 04, đã gộp vào `main` theo yêu cầu).
- Status: đã sửa trên nhánh, chưa gộp vào `main`.

## Nguyên nhân

Tài khoản tạo trước phiên 04 không có trường `BlockedAt`. Danh sách so sánh `BlockedAt != null` ngay trong truy vấn MongoDB, và MongoDB coi trường bị thiếu là khác null, nên báo nhầm là đã khóa. Phần chặn đăng nhập đọc tài khoản theo cách khác và đúng: không ai bị khóa thật. Test cũ không thấy lỗi vì tài khoản mới tạo luôn có trường này.

## Kết quả

- API so sánh sau khi đọc dữ liệu. Không cần sửa dữ liệu trong database.
- Lưu ý cho lần sau: khi thêm trường mới vào tài liệu MongoDB, viết test với tài liệu cũ không có trường đó.

## Kiểm tra

- Test mới `AnOlderAccountIsNotShownAsBlocked` hỏng với bản cũ, đạt với bản sửa; toàn bộ API 213/213. Web không đổi.

## Việc còn lại và vướng mắc

- Gộp vào `main` khi chủ dự án đồng ý, rồi xem lại danh sách trên web thật.

## Bàn giao

- Thay đổi đi cùng commit của phiên này, đẩy lên nhánh phiên.
