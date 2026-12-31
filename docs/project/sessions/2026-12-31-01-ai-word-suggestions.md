# Phiên 2026-12-31 · 01 · Gợi ý từ do AI soạn

- Mục tiêu: thêm nguồn AI trả nghĩa, loại từ, phiên âm và ví dụ khi thêm từ mới.
- Nhánh và commit nền: `claude/ai-word-suggestions`, từ `4609b67`.
- Status: PARTIAL — integration ready, chưa gọi Claude thật vì chưa có khóa API.

## Kết quả

- API `POST /api/library/suggestions/ai` và cờ `aiEnabled` trong `GET /api/library/suggestions`; xem [ADR 0011](../../decisions/0011-ai-word-suggestions.md).
- Web chỉ hỏi AI khi từ điển thiếu nghĩa hoặc ví dụ; MyMemory lùi xuống sau AI. Form ghi "Nghĩa do AI soạn" hoặc "Câu ví dụ do AI soạn".
- Không đặt `AiSuggestions__ApiKey` thì tắt và web chạy như trước.

## Kiểm tra

- API 221/221, Vitest 76/76, E2E 72/72. `dotnet build -warnaserror`, eslint, prettier, tsc, `next build` và ba script kiểm tra tài liệu đạt.
- Test dùng nguồn AI giả hoặc thay phần mạng; không test nào gọi Claude thật.

## Việc còn lại và vướng mắc

- Chủ dự án: tạo khóa, đặt `AiSuggestions__ApiKey` trên Render, đặt hạn mức chi tiêu ở Claude Console, chọn model.
- Sau khi có khóa: thử khoảng 30 từ và cụm từ, xem nghĩa, phiên âm, thời gian và chi phí.
- Bộ nhớ và bộ đếm nằm trong RAM; nếu tốn lượt vì khởi động lại thì chuyển sang MongoDB.

## Bàn giao

- Đã commit và đẩy lên nhánh phiên; chưa gộp vào `main`, chờ chủ dự án đồng ý.
