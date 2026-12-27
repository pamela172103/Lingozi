# Phiên 2026-12-27 · 02 · Luyện ngữ pháp và sổ lỗi sai

- Mục tiêu: chủ dự án yêu cầu A1 ôn ngữ pháp ngắt quãng 5 cấp, A2 bài tập tự sinh từ ví dụ đã lưu, A3 sổ lỗi sai, A4 liên kết từ với cấu trúc.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `5824498` (phiên 01, đã gộp vào `main`).
- Status: xong trên nhánh, chưa gộp vào `main`.

## Kết quả

- **A1:** mỗi cấu trúc có cấp nhớ và ngày ôn, cùng khoảng cách 1, 3, 7, 14 ngày và cấp 5 theo cài đặt như từ vựng. Khung ôn ở trang Ngữ pháp và trang Ôn tập; trang chủ và Luyện tập nhắc khi đến hạn.
- **A2:** điền chỗ trống, xếp câu, dịch Việt sang Anh, hoặc trộn cả ba. Chỗ trống chọn theo công thức (`W.grammarGap`). Khi ôn, cấp thấp ưu tiên xếp câu, cấp cao ưu tiên dịch cả câu; cấu trúc không có ví dụ dùng được thì hỏi bằng thẻ tự chấm. Từ vựng có thêm kiểu "Điền chỗ trống".
- **A3:** câu trả lời sai ở các kiểu trắc nghiệm, gõ, nghe, điền, xếp, dịch tự vào `#/loi`, kèm câu đã trả lời và đáp án. Làm đúng lại thì chuyển sang "Đã sửa được". Giữ 300 câu, bỏ câu đã sửa trước. Thẻ ghi nhớ, phát âm và các game không ghi.
- **A4:** liên kết từ trang cấu trúc hoặc từ hộp thoại của từ, tối đa 50 từ mỗi cấu trúc. Một câu có cả hai: đúng thì cả hai được tính, sai thì chỉ mục đang luyện bị tính.
- Thiết kế dữ liệu và API: [ADR 0009](../../decisions/0009-study-app.md), mục bổ sung 2026-12-27.

## Kiểm tra

- API 215/215, Vitest 72/72, E2E 70/70 (có `grammar-practice.spec.ts`, desktop và mobile). eslint, prettier, tsc, `next build`, `dotnet build -warnaserror` đạt.

## Việc còn lại và vướng mắc

- Bài điền và dịch chỉ chấp nhận câu giống câu đã lưu (bỏ qua hoa thường, dấu câu; bài dịch cho lệch một ký tự). Cách viết khác nhưng đúng ngữ pháp vẫn bị chấm sai.
- Chưa viết yêu cầu và SRS cho nhóm tính năng này.
- Gộp vào `main` khi chủ dự án đồng ý.

## Bàn giao

- Thay đổi đi cùng commit của phiên này, đẩy lên nhánh phiên.
