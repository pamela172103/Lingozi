# ADR 0007 — Nguồn phiên âm IPA và gợi ý nghĩa

- **Trạng thái:** Proposed. **Chủ dự án chọn phương án B (API từ điển miễn phí).** Chưa được chuyển sang Accepted: phải kiểm tra điều khoản sử dụng và giới hạn gọi của nhà cung cấp, xem mục "Cổng kiểm tra trước khi Accepted".
- **Ngày:** 2026-11-08.
- **Liên quan:** [FEAT-02](../features/knowledge-items/README.md), `BR-LIB-013`, `BR-LIB-014`, `BR-LIB-015`, [ERD](../architecture/erd.md) (cột `Ipa`, `IpaSource`).

## Bối cảnh

Yêu cầu của chủ dự án (2026-11-08):

- Với từ vựng, hệ thống tự điền phiên âm IPA. Người dùng sửa được hoặc tự thêm nếu không có.
- Nghĩa được gợi ý khi nhập và không bắt buộc.

Repository chưa có nguồn dữ liệu từ điển nào. Chưa kiểm tra điều khoản sử dụng, giấy phép và giới hạn gọi API của bất kỳ nguồn nào, nên **không khẳng định** tính năng này hoạt động được cho đến khi có quyết định.

## Yêu cầu đối với nguồn (đề xuất)

1. Có phiên âm IPA cho tiếng Anh (tối thiểu giọng Anh-Anh hoặc Anh-Mỹ; chọn một).
2. Có nghĩa tiếng Anh hoặc tiếng Việt để làm gợi ý.
3. Giấy phép cho phép lưu trữ kết quả trong database của Lingozi, và ghi nguồn khi hiển thị. **Bắt buộc kiểm tra trước khi chọn.**
4. Chi phí và hạn mức phù hợp với quy mô MVP.
5. Chỉ gửi **từ cần tra** tới nguồn. Không gửi `UserId`, email hay nội dung khác của người dùng.

## Phương án

| Phương án | Ưu điểm | Nhược điểm / việc cần kiểm tra |
| --- | --- | --- |
| **A. Bộ dữ liệu mở (ví dụ Wiktionary, nạp offline)** | Không phụ thuộc mạng khi dùng; có thể lưu trữ; không gửi dữ liệu người dùng ra ngoài | Giấy phép CC BY-SA có yêu cầu ghi nguồn và chia sẻ lại; phải viết bộ nạp dữ liệu; chất lượng phiên âm không đều giữa các từ |
| **B. API từ điển miễn phí bên thứ ba, gọi lúc người dùng nhập** | Triển khai nhanh; có phiên âm và nghĩa | Điều khoản và giới hạn gọi cần kiểm tra; phụ thuộc dịch vụ bên ngoài; mỗi lần gõ là một lần gọi nếu không có bộ nhớ đệm |
| **C. API thương mại (từ điển có bản quyền)** | Chất lượng cao, ổn định | Có phí; thường cấm lưu đệm lâu dài; cần hợp đồng |

**Đề xuất của tôi:** phương án A cho MVP, vì lưu được lâu dài và không gửi dữ liệu người dùng ra ngoài. Cần chủ dự án xác nhận. Trong thời gian chờ, mọi phần khác của FEAT-02 vẫn làm được, và phiên âm được nhập tay.

## Quyết định

- **Đã chọn (chủ dự án, 2026-11-08):** phương án B, API từ điển miễn phí, gọi lúc người dùng nhập từ. Lý do: triển khai nhanh.
- **Nhà cung cấp:** dictionaryapi.dev (endpoint `https://api.dictionaryapi.dev/api/v2/entries/en/{từ}`, theo tài liệu thứ cấp; chưa xác nhận trực tiếp).
- **Giọng: Anh-Anh (chủ dự án chọn, 2026-11-08).** API không gắn nhãn giọng trong trường text; chỉ file âm thanh có hậu tố `-uk.mp3` / `-us.mp3`. Quy tắc: chỉ tự điền phiên âm đi kèm file `-uk.mp3` (BR-LIB-013). Không có thì để trống.
- **Độ phủ đo được (2026-11-08, 13 từ mẫu):** có phiên âm Anh-Anh cho 6 từ (water, tomato, hello, book, apple, beautiful); không có cho 7 từ (learn, improve, vocabulary, pronunciation, run, schedule, give up). Khoảng một nửa từ vựng sẽ phải nhập tay. Thiết kế đã xử lý bằng ô nhập tay; cần đo trên bộ từ thật của người dùng.
- **Giấy phép đã xác minh từ phản hồi API:** `license = CC BY-SA 3.0`, `source = en.wiktionary.org`. Yêu cầu: ghi nguồn khi hiển thị (đã thiết kế). **Chưa được luật sư hoặc chủ dự án xem xét** về việc lưu phiên âm vào database của Lingozi có thuộc phạm vi "chia sẻ lại theo cùng điều kiện" (share-alike) của CC BY-SA 3.0 hay không. Đây là câu hỏi pháp lý cần quyết định trước khi Accepted.
- **Giới hạn gọi (từ header phản hồi):** `x-ratelimit-limit: 450`, kèm `x-ratelimit-reset`. Đơn vị thời gian của giới hạn chưa được ghi rõ; cần đo.
- **Điều khoản sử dụng:** trang chủ không có mục điều khoản hay giấy phép riêng ngoài thông tin trong phản hồi API; chưa tìm được trang ToS. Chưa xác minh được.
- **Chỉ gửi từ cần tra** tới nhà cung cấp. Không gửi `UserId`, email, IP người dùng do server gọi, hay ngữ cảnh khác.

## Cổng kiểm tra trước khi Accepted

Chưa được xác minh (môi trường cloud của phiên này không truy cập được `dictionaryapi.dev`; kết quả tìm kiếm chỉ là thông tin thứ cấp). Trước khi Accepted, chủ dự án hoặc nhóm phải ghi kết quả kiểm tra trực tiếp:

| Mục | Cần xác nhận | Kết quả |
| --- | --- | --- |
| Điều khoản sử dụng | Có cho phép dùng trong sản phẩm thương mại và đăng ký tài khoản không | Chưa tìm được trang điều khoản; cần hỏi nhà cung cấp hoặc chủ dự án đánh giá |
| Giấy phép dữ liệu | Có được hiển thị phiên âm và nghĩa cho người dùng; có ghi nguồn bắt buộc không | Phản hồi API ghi CC BY-SA 3.0 (Wiktionary): ghi nguồn bắt buộc; **share-alike cần pháp lý xem xét** |
| Lưu đệm | Có được lưu kết quả trong database của Lingozi, và trong bao lâu | Chưa kiểm tra — **mặc định của thiết kế: không lưu đệm lâu dài**, chỉ dùng kết quả đã được người dùng chấp nhận (nằm trong `KnowledgeItems.Ipa`) |
| Giới hạn gọi | Số request tối đa mỗi phút/ngày, có cần API key không | Header `x-ratelimit-limit: 450`, đơn vị thời gian chưa rõ; không cần key (quan sát) |
| Độ sẵn sàng | Tài liệu thứ cấp ghi nhận dịch vụ đôi khi không khả dụng | Các lần thử từ máy cloud đều trả 200; cần đo trong staging. Thiết kế có timeout 3 giây và `sourceAvailable = false` |
| Độ phủ Anh-Anh | Tỷ lệ từ vựng có phiên âm Anh-Anh | ~6/13 từ mẫu; cần đo trên bộ từ thật |

Nếu điều khoản không cho phép một trong các điểm trên, quay lại chọn phương án A hoặc C.

## Ràng buộc kỹ thuật (áp dụng mọi phương án)

- Sau interface `IWordReferenceProvider` (một hàm tra từ, trả phiên âm và nghĩa gợi ý), với implementation theo cấu hình environment.
- Timeout 3 giây. Lỗi nhà cung cấp không làm hỏng form: UI chỉ hiện gợi ý "Không lấy được phiên âm tự động" (`BR-LIB-015`).
- Lưu đệm kết quả theo từ đã chuẩn hóa để không gọi lặp lại (chỉ khi giấy phép cho phép).
- Log không ghi nội dung tra cứu gắn với người dùng.
- Test tự động dùng provider giả, chỉ có trong project test. Không dùng dữ liệu giả trong môi trường production.

## Trạng thái hiện tại

- **2026-11-11 (cập nhật):** đã code provider `dictionaryapi` sau cấu hình `Pronunciation:Provider`, **mặc định `none`** (không có yêu cầu nào ra ngoài). Đã kiểm tra từ môi trường làm việc: `api.dictionaryapi.dev` trả 200, `water` có `-uk.mp3`, `learn` không có bản Anh-Anh, `give up` không có kết quả; dữ liệu ghi giấy phép CC BY-SA 3.0. Đã chạy luồng tự điền với nguồn thật một lần trên máy phát triển. **ADR vẫn Proposed**: cổng điều khoản, pháp lý share-alike và đo độ phủ chưa đạt.

Theo `AGENTS.md` §6: US-LIB-08 và US-LIB-09 có trạng thái **integration ready** khi đã code abstraction và test với provider giả; **không** được ghi là hoạt động cho tới khi cổng kiểm tra ở trên đạt và provider thật được cấu hình. Form vẫn dùng được đầy đủ với phiên âm nhập tay.

## Bổ sung 2026-11-12 — nguồn Scandict theo yêu cầu chủ dự án

Chủ dự án yêu cầu dùng `scandict.com` lấy phiên âm, nghĩa và ví dụ với dropdown. Adapter `scandict` đã được triển khai sau `IWordReferenceProvider`, giữ provider cũ để tương thích. Development bật Scandict; production mặc định `none`, bật bằng `Pronunciation__Provider=scandict`. Đây là lựa chọn mới theo yêu cầu trực tiếp, không tự chuyển trạng thái các quyết định cũ về dictionaryapi.dev.

Quan sát thực tế: `GET /api/autocomplete?q=abandon` trả 500; `GET /search-redirect?q=abandon` chuyển tới `/dictionary/abandon-o2Qj3`, trả HTML có IPA Anh–Anh, nghĩa Việt và ví dụ song ngữ. Không tìm thấy API JSON công khai cho dữ liệu chi tiết trong các tài nguyên đã kiểm tra. Implementation đọc HTML công khai bằng AngleSharp, không thực thi script và không tải subresource. Giới hạn 1 MiB, timeout 3 giây, chỉ theo tối đa 3 redirect HTTPS cùng host tới trang tra từ/tìm kiếm. Chỉ gửi từ cần tra; lỗi nguồn không chặn nhập tay/lưu mục.

Bằng chứng: tra thật `abandon`, `water`, từ không có; parser/HTTP tests; E2E desktop/mobile nhận nguồn thật, chọn nghĩa/ví dụ, sửa, lưu và tải lại từ SQL Server. Đây là bằng chứng hành vi hiện tại; không mô tả adapter HTML là API JSON chính thức hoặc cam kết giao diện website ổn định. Không thêm cache, không thực hiện crawl hàng loạt. Cột IPA hiện chỉ lưu dictionary/user nên tên provider chỉ chính xác ở response gợi ý mới; màn chi tiết dùng nhãn nguồn chung.

## Bổ sung 2026-12-25 — nhớ tạm kết quả tra trong bộ nhớ

Chủ dự án yêu cầu gợi ý hiện nhanh hơn. API nhớ kết quả tra trong RAM của tiến trình tối đa 1 giờ và 2.000 từ (`WordReferenceCache`), không ghi vào database, không gắn với người dùng và mất khi khởi động lại. Kết quả "không có từ này" cũng được nhớ; lỗi và timeout thì không. Quyết định này thay câu "Không thêm cache" ở bổ sung 2026-11-12. Điều khoản của nguồn từ điển vẫn chưa được xác nhận.

## Bổ sung 2026-12-25 — nghĩa ngắn từ Langle, đi kèm API

Chủ dự án chọn dữ liệu `@langle/en-vi` cho nghĩa ngắn; Scandict vẫn cung cấp phiên âm, ví dụ và nghĩa dự phòng. Dữ liệu (khoảng 47.000 mục, 4 MB) nằm trong mã nguồn API tại `Suggestions/Data/langle-en-vi`, nạp vào bộ nhớ khi khởi động, không lưu vào database và không có yêu cầu nào ra ngoài. Tắt bằng `Pronunciation__LangleMeanings=false`.

| Nguồn đã xem | Kết quả 2026-12-25 |
| --- | --- |
| `@langle/en-vi` | Có nghĩa cho 22/23 từ thử; phủ 88% trong 1.000 từ thông dụng nhất, 78% trong 2.000 từ tiếp theo |
| FreeDictionaryAPI | Miễn phí, 1.000 lượt/giờ mỗi IP; chỉ 14/23 từ thử có nghĩa Việt (thiếu `mouse`, `cat`, `learn`) |
| dict.minhqnd.com | Ngừng chạy: mọi yêu cầu trả 402 `DEPLOYMENT_DISABLED` |
| Azure Translator Dictionary Lookup | Chưa thử; cần tài khoản và khóa; phiên bản API 2026-06-06 đã bỏ chức năng này |

**Giấy phép:** CC BY-SA 4.0, bắt buộc ghi nguồn (form có dòng ghi nguồn và liên kết giấy phép). Phạm vi share-alike đối với nghĩa người dùng lưu lại **chưa được pháp lý xem xét**; cần làm trước khi mở cho người dùng thật. Khoảng 53% số mục trong hai file từ thường có nghĩa do AI viết (14–16% trong 3.000 từ thông dụng nhất); chất lượng mới được xem ngẫu nhiên 30 từ.

## Bổ sung 2026-12-26 — ưu tiên phiên âm theo giọng người học chọn

Theo yêu cầu chủ dự án, người học chọn Anh Anh hoặc Anh Mỹ cho cả giọng đọc và phiên âm; chỉ dùng bản còn lại khi thiếu bản đã chọn, và form báo rõ điều đó. API trả `ipa` (Anh Anh khi nguồn có) cùng `americanIpa`; web chọn theo cài đặt. Hiện chỉ provider `scandict` cung cấp `americanIpa`. Trạng thái của ADR và mặc định `none` không đổi.

## Bổ sung 2026-12-27 — kiểm tra nguồn ngoài và gợi ý từ người học khác

Gọi thật ngày 2026-12-27: `dictionaryapi.dev` trả dữ liệu cho 111/112 từ thông dụng (0,2–0,5 giây), phiên âm ghi rõ Anh Anh cho 64 từ và Anh Mỹ cho 104 từ; một số phiên âm bị cụt (`environment` → `/-mɪnt/`, `believe` → `/bi-/`) hoặc quá chi tiết (`tomato`). MyMemory dịch được (0,6–1,2 giây) nhưng 6/17 lượt báo hết lượt miễn phí trong ngày từ mạng dùng chung.

Theo yêu cầu chủ dự án, khi kho có sẵn và các nguồn trên không có nghĩa hoặc ví dụ, form gợi ý bản người học khác đã lưu (`GET /api/study/shared`). Không kèm người lưu, không có ghi chú, bỏ tài khoản bị khóa và nội dung giống thông tin liên hệ. Nghĩa chỉ do máy dịch vẫn được coi là "không có trong từ điển". Chưa có duyệt nội dung và chưa có lựa chọn không chia sẻ.
