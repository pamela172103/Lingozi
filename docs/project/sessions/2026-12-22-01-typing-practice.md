# Phiên 2026-12-22 · 01 · Luyện gõ từ vựng

- Mục tiêu: người học nhìn nghĩa tiếng Việt và gõ đáp án tiếng Anh bằng kho từ của mình.
- Nền: nhánh `work`, commit `39cf735`, checkout sạch lúc bắt đầu.
- Status: PASS cho lượt luyện từ thư viện cá nhân.
- Phạm vi: FEAT-05 theo [MVP](../../product/mvp-scope.md) và [ERD](../../architecture/erd.md#33-schema-practice--vòng-3-feat-05).

## Kết quả

- Thư viện Từ vựng có lối vào `/library/vocabulary/practice`. Chọn tối đa 5, 10 hoặc 20 từ theo thứ tự ngẫu nhiên. Mỗi câu có phản hồi, gợi ý chữ đầu, ví dụ che đáp án nếu có và nút bỏ qua.
- API chấm theo Q-08. Bỏ qua hoa thường và khoảng trắng hai đầu. Giữ nguyên dấu câu, khoảng trắng bên trong và biến thể từ. Màn cuối hiển thị tỷ lệ đúng và từ cần luyện lại.
- SQL Server lưu ảnh chụp câu hỏi, đáp án và tiến độ theo từng tài khoản. URL của lượt đã bắt đầu có thể mở lại sau khi tải lại. Câu đã chấm trả kết quả cũ nếu gửi lại.
- Dữ liệu lấy từ toàn bộ thư viện cá nhân. Các bộ lọc bộ sưu tập hoặc thẻ phụ thuộc FEAT-03. Lượt hiện tại học theo nhịp người dùng và chấm theo số câu đúng.

## Database, API và UI

- `apps/api/src/Modules/Practice/Lingozi.Practice` quản lý schema và nghiệp vụ Practice. Migration `InitialPractice` cần migration Accounts chạy trước.
- `apps/api/src/Lingozi.Api/Endpoints/PracticeEndpoints.cs` đăng ký API tạo lượt, mở lại lượt, xem gợi ý và nộp câu ở `/api/practice/typing`.
- `apps/web/src/components/practice/typing-game.tsx` triển khai các trạng thái của lượt với hệ màu và bố cục sẵn có.

## Kiểm tra

- Build API với `-warnaserror`, đối chiếu migration Practice, build production web, lint, format, typecheck web/E2E và Vitest (131/131) đạt.
- API: `dotnet test --no-build --project tests/Lingozi.Api.IntegrationTests` đạt 163/163 với SQL Server 2025. Lần chạy đầu container SQL thoát khi khởi tạo. Lần chạy lại sau khi xác nhận SQL Server khởi động đạt toàn bộ.
- Playwright: `playwright test specs/typing-practice.spec.ts` đạt 2/2 trên desktop và mobile với API và SQL Server thật. Kiểm tra vào bài từ thư viện, chưa lộ đáp án, gợi ý, ví dụ, chấm và tải lại cả trong lẫn sau lượt.
- Kiểm tra tài liệu, wireframe và `git diff --check` đạt.

## Bảo mật

- API giới hạn phiên luyện theo ID người dùng lấy từ cookie, dùng token antiforgery với thao tác ghi và chỉ trả đáp án đầy đủ của câu đã nộp. Phiên khác tài khoản trả 404.
- Kiểm tra tích hợp trong `TypingPracticeTests.cs`. Luồng trình duyệt nằm trong `typing-practice.spec.ts`.

## Bàn giao

- Áp dụng migration Practice khi đưa bản thay đổi lên môi trường đã có dữ liệu.
- Thay đổi nằm trong workspace, chưa commit hoặc push.
