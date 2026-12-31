# ADR 0011 — Nghĩa, phiên âm và ví dụ do AI soạn

- **Trạng thái:** Accepted cho hướng đi 2026-12-31 (chủ dự án yêu cầu); model, hạn mức và chất lượng chờ xem lại.
- **Liên quan:** [ADR 0007](0007-pronunciation-and-meaning-suggestions.md), [ADR 0009](0009-study-app.md).

## Bối cảnh

Từ điển hiện có thiếu nhiều cụm từ (ví dụ `temperature drop`), và nhiều từ có nghĩa nhưng không có câu ví dụ kèm bản dịch. Khi thiếu, web dùng MyMemory dịch máy: hay sai và hết lượt miễn phí. Chủ dự án muốn có thêm nguồn AI trả đủ nghĩa, loại từ, phiên âm và ví dụ.

## Quyết định

- API mới `POST /api/library/suggestions/ai` (đăng nhập, antiforgery), thân `{ "term": "..." }`. Trả `meaning`, `partOfSpeech`, `britishIpa`, `americanIpa`, `example`, `exampleTranslation`; `204` khi AI tắt, không biết từ hoặc lỗi; `429` (`ERR-LIB-429-01`) khi hết lượt.
- Gọi Claude bằng SDK chính thức `Anthropic`, trả JSON theo schema cố định, sau interface `IAiWordProvider`.
- **Chỉ gọi khi thiếu.** Thứ tự: kho trong máy → Langle/Scandict → AI (khi thiếu nghĩa hoặc ví dụ) → MyMemory (khi AI cũng không có nghĩa). Nghĩa của từ điển không bị AI thay. Form ghi rõ phần nào do AI soạn; nghĩa người học khác đã lưu vẫn được đưa ra để chọn.
- **Mặc định tắt.** Bật bằng biến môi trường `AiSuggestions__ApiKey` trên máy chủ API. Khóa không bao giờ xuống trình duyệt.

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `AiSuggestions__ApiKey` | trống (tắt) | Khóa Claude API |
| `AiSuggestions__Model` | `claude-opus-5-6` | Model; đổi được mà không sửa code |
| `AiSuggestions__PerUserPerDay` | 100 | Số từ mới mỗi tài khoản mỗi ngày (UTC) |
| `AiSuggestions__PerDay` | 1000 | Số từ mới của toàn hệ thống mỗi ngày (UTC) |

## Bảo mật và chi phí

- Chỉ gửi từ cần tra: tối đa 80 ký tự, chỉ chữ cái Latin không dấu, số và dấu câu thường gặp. Không gửi tài khoản, email, ghi chú. Không ghi từ vào log.
- Kết quả được kiểm tra lại (độ dài, ký tự phiên âm, loại từ) rồi mới trả; web thoát ký tự khi hiển thị.
- Kết quả nhớ trong RAM 7 ngày, tối đa 10.000 từ, dùng chung cho mọi người.
- **Giới hạn đã biết:** bộ nhớ và bộ đếm mất khi API khởi động lại (Render bản miễn phí khởi động lại thường xuyên), và mỗi tiến trình đếm riêng. Vì vậy phải đặt thêm hạn mức chi tiêu ở Claude Console.

## Chưa kiểm chứng

- Chưa gọi Claude thật: môi trường phát triển không có khóa. Chất lượng nghĩa, phiên âm, thời gian trả lời và chi phí thực tế cần đo sau khi có khóa.
