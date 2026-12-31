# ADR 0009 — Giao diện học mới và module Study

- Ngày: 2026-12-26.
- Trạng thái: Accepted cho hướng đi (chủ dự án yêu cầu thay giao diện, lưu MongoDB Atlas và giữ phần ngữ pháp). Chi tiết kỹ thuật dưới đây là lựa chọn khi triển khai, chờ chủ dự án xem lại.

## Bối cảnh

Chủ dự án đã có sẵn web học từ "Nhặt Từ": HTML, CSS, JavaScript thuần, không cần build, lưu mọi thứ trong trình duyệt. Chủ dự án muốn web này thay giao diện của Lingozi, dữ liệu nằm trong MongoDB Atlas và có thêm phần lưu ngữ pháp của Lingozi cũ.

## Quyết định

1. **Giữ nguyên dạng của web học**, đặt trong `apps/web/public/app/`. Next.js trả `/` về `app/index.html`; các trang trong web dùng địa chỉ `#/...`. Next.js vẫn giữ `/auth/login`, `/auth/code`, `/status` và chuyển tiếp `/api/*`. Viết lại bằng React sẽ tốn nhiều công và dễ làm hỏng các game đang chạy tốt.
2. **Máy chủ là nơi lưu duy nhất.** Module `Study` có ba collection: `studyProfiles` (xu, chuỗi ngày, cài đặt, tiến độ game và số phiên bản), `studySets`, `studyWords`. Trình duyệt chỉ giữ tạm danh sách đang chờ duyệt trong `sessionStorage`.
3. **Chỉ gửi phần thay đổi**, kèm số phiên bản và mã yêu cầu. `GET /api/study` tải dữ liệu, `POST /api/study/changes` lưu. Gửi lại cùng một yêu cầu không ghi hai lần. Nếu máy khác đã lưu trước, API trả 409; web tải bản mới, gộp rồi lưu lại. Khi gộp: xu và số câu trả lời được cộng, từ thêm ở cả hai nơi đều giữ, mục đã xóa thì vẫn xóa, còn cùng một ô thì lấy thay đổi đang chờ lưu.
4. **Ngữ pháp dùng API thư viện sẵn có** (`/api/library/items`, `kind=grammar`), nên ngữ pháp đã lưu trước đây vẫn còn.
5. **Từ vựng cũ được chép sang một lần**, lúc tài khoản mở web mới lần đầu: mỗi bộ từ cũ thành một bộ, từ không thuộc bộ nào vào "Từ đã lưu trước đây". Dữ liệu gốc không bị sửa hay xóa.

## Hệ quả

- Giao diện cũ của Từ vựng, Bộ từ và Luyện gõ đã gỡ khỏi web. API và dữ liệu của chúng vẫn còn; sửa từ ở web mới không đổi bản gốc cũ.
- Module Study chỉ có trên MongoDB. Chạy API bằng SQL Server thì web mới không tải được dữ liệu, nên môi trường local và CI E2E chuyển sang MongoDB.
- Web học không có TypeScript và không theo design system hiện tại. Phần gộp và lưu có unit test, các luồng chính có E2E.
- Khi tra từ, trình duyệt gọi thẳng `dictionaryapi.dev`, và gọi MyMemory khi từ điển của Lingozi không có nghĩa hoặc cần dịch câu ví dụ. Hai dịch vụ này nhận từ hoặc câu ví dụ cùng địa chỉ IP của người dùng; tắt được ở "Của tôi". Đọc chữ trong ảnh tải thư viện từ `cdn.jsdelivr.net`, ảnh được xử lý trong trình duyệt. Điều khoản các nguồn này chưa được duyệt cho người dùng thật ([ADR 0007](0007-pronunciation-and-meaning-suggestions.md)).

## Bổ sung 2026-12-27 — tiến độ ngữ pháp, liên kết và sổ lỗi sai

Theo yêu cầu chủ dự án (ôn ngữ pháp ngắt quãng, bài tập tự sinh, sổ lỗi sai, liên kết từ với cấu trúc):

- Hai collection mới, tạo lúc API khởi động, không đổi dữ liệu cũ: `studyGrammar` (mã mục ngữ pháp, cấp, ngày ôn, danh sách từ liên kết) và `studyMistakes` (bản chép câu hỏi, câu đã trả lời, đáp án). Nội dung ngữ pháp vẫn chỉ ở `knowledgeItems`.
- Hai danh sách này đi cùng `GET /api/study` và `POST /api/study/changes` (`grammar`, `mistakes`, `removedGrammar`, `removedMistakes`), dùng chung số phiên bản và cách gộp hai máy. Giới hạn: 10.000 cấu trúc, 50 từ mỗi cấu trúc, 1.000 lỗi (web giữ 300).
- `GET /api/study/grammar` trả mọi cấu trúc kèm ví dụ của chính tài khoản, không có ghi chú. Bài tập sinh ở trình duyệt; đáp án là câu người học tự lưu nên không cần giấu.
- Liên kết nằm ở phía cấu trúc để tab đang mở bản cũ, khi lưu từ, không làm mất liên kết.
- Xóa tài khoản xóa cả hai collection.

## Bổ sung 2026-12-31 — tất cả từ và thư mục bộ từ

- Trang `#/tu` hiển thị từ trong mọi bộ của tài khoản, có tìm theo từ/nghĩa, mở chi tiết và thêm từ qua luồng hiện có. Danh sách tải từng 100 dòng, từ trùng giữa các bộ giữ thành các dòng riêng kèm tên bộ.
- Thư mục rỗng lưu dưới dạng danh sách tên `profile.folders` trong `studyProfiles`. Bộ từ tiếp tục dùng trường `folder` hiện có. Tên cũ được lấy từ các bộ từ để tương thích dữ liệu trước đây.
- Khi hai máy cùng tạo thư mục, gộp danh sách tên để giữ cả hai. Tạo thư mục có thể chọn bộ từ để chuyển vào. Tạo bộ mới khi đang lọc theo thư mục sẽ tự đưa bộ đó vào thư mục nếu chưa nhập thư mục khác.
