# Phiên 2026-12-27 · 01 · Gợi ý từ người học khác

- Mục tiêu: kiểm tra dictionaryapi.dev và MyMemory; khi kho có sẵn và các API không có từ, gợi ý nghĩa và ví dụ người học khác đã lưu bằng danh sách xổ xuống.
- Nhánh và commit nền: `claude/peaceful-dirac-35fhcz`, từ `3575ce7` (phiên 2026-12-26 · 06, đã gộp vào `main`).
- Status: xong trên nhánh, chưa gộp vào `main`.

## Kết quả

- API mới `GET /api/study/shared?term=` (cần đăng nhập): tối đa 6 nghĩa và 6 ví dụ của tài khoản khác, nghĩa nhiều người dùng xếp trước. Không trả người lưu, không trả ghi chú; bỏ tài khoản bị khóa và nội dung có email, liên kết hoặc số dài như số điện thoại. Tra đúng từ (không phân biệt hoa thường) bằng index `term` mới trên `studyWords`, tạo lúc API khởi động.
- Form thêm từ: nút "Người học khác đã lưu (n)" dưới ô nghĩa và ô câu ví dụ. Chọn bằng chuột, chạm hoặc bàn phím; chọn nghĩa thì điền loại từ, chọn ví dụ thì điền câu dịch.
- Chỉ hỏi phần còn thiếu. Nghĩa do MyMemory dịch máy không tính là "có trong từ điển": vẫn điền, vẫn đưa danh sách để chọn.
- Form và trang Tôi ghi rõ từ người học lưu có thể được gợi ý cho người khác, không kèm tên. Tắt "Tự tra từ trên mạng" thì không hỏi.
- Sửa lỗi có từ trước: chuyển trang khi dữ liệu tài khoản chưa tải xong làm trang vẽ hai lần, mất chữ vừa gõ.
- Kết quả kiểm tra hai API ghi ở [ADR 0007](../../decisions/0007-pronunciation-and-meaning-suggestions.md).

## Kiểm tra

- API 214/214, Vitest 59/59, E2E 64/64; `shared-words.spec.ts` lặp đạt 28/28. eslint, prettier, tsc, `next build`, `dotnet build -warnaserror` đạt.

## Việc còn lại và vướng mắc

- Chủ dự án quyết định: có cho người học tắt việc chia sẻ từ của mình không; có ưu tiên phiên âm và ví dụ Scandict trước dictionaryapi.dev không.
- Chưa có bước duyệt nội dung: nghĩa sai của một người vẫn được gợi ý.
- Gộp vào `main` khi chủ dự án đồng ý.

## Bàn giao

- Thay đổi đi cùng commit của phiên này, đẩy lên nhánh phiên.
