# Phiên 2026-12-26 · 06 · Chọn giọng Anh Anh hoặc Anh Mỹ

- Mục tiêu: người học chọn một giọng; giọng đọc và phiên âm ưu tiên giọng đó, không có mới lấy giọng còn lại.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `4547eb5` (phiên 05, đã gộp vào `main`).
- Status: đã gộp vào `main` theo yêu cầu (`3575ce7`).

## Kết quả

- Một cài đặt "Giọng đọc, phiên âm" (`cfg.accent`) ở trang Tôi và ngay trên form thêm từ, lưu theo tài khoản. Đổi giọng trên form thì tra lại phiên âm của từ đang nhập và đọc thử.
- Phiên âm: lấy bản của giọng đã chọn; không có thì lấy bản còn lại và báo trên form.
- Giọng đọc: giọng đã chọn, rồi giọng còn lại, rồi giọng tiếng Anh bất kỳ của thiết bị.
- API: `GET /api/library/suggestions` trả thêm `americanIpa`; `ipa` vẫn là bản Anh Anh khi nguồn có. Scandict cung cấp cả hai bản ([ADR 0007](../../decisions/0007-pronunciation-and-meaning-suggestions.md)).
- Sửa lỗi có từ trước, tìm thấy khi kiểm thử: danh sách gợi ý từ đóng ngay lúc nhấn xuống làm các nút bên dưới nhảy lên, cú bấm trượt ra ngoài. Nay đóng sau 200 ms.

## Giới hạn

- Từ đã lưu giữ phiên âm cũ. Từ thêm từ kho có sẵn và lộ trình chỉ có phiên âm Anh Mỹ.
- Giọng đọc phụ thuộc giọng cài trên thiết bị và trình duyệt.
- Kết quả tra chỉ nhớ trong tab đang mở, không nằm trong tài khoản.

## Kiểm tra

- API 213/213, Vitest 59/59, E2E 62/62 (`Pronunciation__Provider=none`); `accent.spec.ts` lặp 6 lần đạt 24/24. eslint, prettier, tsc, `next build` đạt.
- Tra thử bằng Scandict thật: schedule /ˈʃedjuːl/ và /ˈskedʒuːl/, vase /vɑːz/ và /veɪs/. Chưa kiểm chứng `dictionaryapi.dev` và MyMemory (mạng của môi trường chặn), chưa nghe giọng trên thiết bị thật.

## Việc còn lại và vướng mắc

- Chủ dự án nghe thử hai giọng trên thiết bị thật.

## Bàn giao

- Thay đổi đi cùng commit của phiên này, đẩy lên nhánh phiên.
