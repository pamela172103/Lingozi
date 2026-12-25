# SRS US-LIB-09 — Gợi ý nghĩa khi nhập

- Tính năng: FEAT-02 Mục kiến thức (`knowledge-items`).
- User story: [US-LIB-09](../requirements/user-stories.md#us-lib-09--gợi-ý-nghĩa-khi-nhập).
- Phiên bản 0.5 (2026-11-11). Trạng thái: **chờ duyệt**.
- Tài liệu chung: [README.md](README.md) (danh mục FR, BR, ERR, NFR, quy ước API, ngữ cảnh).
- Test case: [testing/test-cases.md](../testing/test-cases.md).
- Skill OpenBA áp dụng: `srs` (FR, BR, ERR, NFR), `user-flow`, `sequence`, wireframe SVG (`tools/wireframes/`), `api-design`, `ac`.

## 1. Giới thiệu

Là người học, tôi muốn được gợi ý nghĩa để nhanh hơn, nhưng gợi ý không tự điền vào form.

Gợi ý áp dụng cho ô "Nghĩa" của từ vựng (bắt buộc) và ô "Ý nghĩa" của ngữ pháp (không bắt buộc). Gợi ý không thay thế việc tự nhập: với từ vựng, người dùng vẫn phải bấm chọn hoặc tự nhập nghĩa.

**Trong phạm vi:**

- Gợi ý nghĩa dưới ô "Nghĩa" cho cả Từ vựng và Ngữ pháp.
- Nguồn gợi ý: mục của chính người dùng, từ điển nghĩa ngắn Langle đi kèm API và nguồn từ điển ngoài.
- Gợi ý chỉ điền khi người dùng bấm.

**Ngoài phạm vi:**

- Gợi ý từ dữ liệu của người dùng khác.
- Tự điền nghĩa bằng AI.

## 2. Yêu cầu áp dụng

### 2.1 Yêu cầu chức năng (FR)

**`FR-LIB-ITEM-009` — Gợi ý nghĩa từ mục của người dùng và nguồn từ điển**

- Input: `term`, `kind`.
- Xử lý: Lấy nghĩa từ mục của **chính người dùng** có cùng `NormalizedTerm` và từ nguồn từ điển (BR-LIB-014). Không lấy dữ liệu của người dùng khác. Không ghi gì vào database.
- Output: API trả tối đa 5 nghĩa của người dùng, rồi tối đa 5 nghĩa mỗi loại từ của Langle (chỉ `kind = word`) và của nguồn ngoài; mỗi nghĩa có `text`, `source` (`own`, `langle` hoặc `dictionary`) và `partOfSpeech` (null khi chưa rõ). Form lọc theo "Loại từ" đang chọn và hiện tối đa 5 gợi ý.

### 2.2 Quy tắc nghiệp vụ (BR)

Phát biểu theo dạng KHI, THÌ, NGOẠI LỆ (`rules/02`). Nội dung chính thức nằm ở [README.md](README.md); bảng dưới là bản sao các quy tắc áp dụng cho story này.

| Mã BR | Quy tắc | KHI | THÌ | NGOẠI LỆ |
| --- | --- | --- | --- | --- |
| `BR-LIB-014` | Gợi ý nghĩa và phiên âm | Gọi gợi ý | Gợi ý chỉ lấy từ (a) mục của **chính người dùng** có cùng `NormalizedTerm`, và (b) từ điển nghĩa ngắn Langle đi kèm API (chỉ từ vựng) và (c) nguồn từ điển ngoài được cấu hình (ADR 0007), theo thứ tự đó. Không bao giờ lấy dữ liệu của người dùng khác. Gợi ý chỉ điền vào form khi người dùng bấm; API không tự ghi gợi ý vào mục. Khi đã chọn loại từ, form chỉ gợi ý nghĩa thuộc loại từ đó và nghĩa của người dùng chưa có loại từ | Không có nghĩa phù hợp: chỉ gợi ý nghĩa chưa rõ loại từ, không gợi ý nghĩa đã biết thuộc loại từ khác. Chọn "Cụm từ" thì không lọc |
| `BR-LIB-015` | Lỗi nguồn từ điển | Gọi nguồn | Timeout 3 giây. Lỗi hoặc timeout của nguồn **không phải lỗi nghiệp vụ**: API trả 200 với danh sách gợi ý rỗng kèm `sourceAvailable = false`, UI hiện dòng "Không lấy được phiên âm tự động" và cho phép nhập tay. Log ghi tên nguồn và loại lỗi, không ghi từ tra cứu gắn với người dùng | — |
| `BR-LIB-017` | Hai thư viện tách nhau | Mở, liệt kê, tạo, xem, sửa, xóa, gợi ý | Từ vựng (`/library/vocabulary`, `kind` = `word`) và Ngữ pháp (`/library/grammar`, `kind` = `grammar`) là hai mục riêng trong menu. Danh sách, form, gợi ý mục tương tự và gợi ý nghĩa chỉ dùng mục cùng loại. Mục mở bằng route của thư viện kia thì web hiện "Không tìm thấy" như ERR-LIB-404-01. Giới hạn 10.000 mục (BR-LIB-005) tính chung cả hai thư viện | — |

### 2.3 Ma trận lỗi (ERR)

Story này không phát sinh mã lỗi riêng.

### 2.4 Yêu cầu phi chức năng (NFR)

- `NFR-A11Y-001`: Form có nhãn hiển thị; thêm và xóa ví dụ bằng bàn phím; xóa ví dụ thì focus chuyển sang ví dụ kế bên; dialog giữ focus bên trong; gợi ý cập nhật có `aria-live="polite"`.
- `NFR-PERF-001`: GET danh sách và chi tiết, POST, PUT có P95 ≤ 300 ms với 5.000 mục mỗi người; đo trên staging. Index (`UserId`, `CreatedAt` DESC) và (`UserId`, `NormalizedTerm`) theo ERD.

## 3. Luồng

### 3.1 User flow

_Skill `user-flow`: màn hình và chuyển đổi, kèm các trạng thái giao diện._

```mermaid
flowchart TD
    A[Nhập Từ hoặc Tên cấu trúc, rời ô] --> B[GET /suggestions?term&kind]
    B --> C{Có gợi ý nghĩa?}
    C -- Không --> D[Không hiện gì, nghĩa vẫn không bắt buộc]
    C -- Có --> E[Danh sách thả xuống gợi ý: Từ mục của bạn, Từ từ điển]
    E --> F{Chọn một gợi ý?}
    F -- Có --> G[Điền ô Nghĩa, vẫn sửa được]
    F -- Không --> H[Ô Nghĩa giữ nguyên trống]
```

| Trạng thái | Hiển thị |
| --- | --- |
| Bình thường | Danh sách thả xuống gợi ý dưới ô "Nghĩa", mỗi lựa chọn có nhãn nguồn. |
| Đang tải | Không chặn form; dropdown xuất hiện khi ô có focus khi có kết quả. |
| Trống | Không có gợi ý: không hiện dropdown và không có thông báo. |
| Lỗi | Nguồn lỗi: chỉ còn gợi ý từ mục của người dùng (nếu có); không hiện lỗi đỏ. |
| Mất kết nối | Không hỗ trợ ngoại tuyến. Hiện "Mất kết nối" và nút "Thử lại"; không mất dữ liệu đã nhập. |

### 3.2 Sequence

_Skill `sequence`: tương tác giữa các thành phần; nhánh lỗi ghi mã `ERR-xxx`._

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng
    participant W as Web (Next.js)
    participant A as API (Library)
    participant DB as SQL Server
    participant D as Nguồn từ điển (ADR 0007)
    U->>W: Nhập "give up", rời ô
    W->>A: GET /api/library/suggestions?term=give up&kind=word
    A->>DB: Nghĩa của mục cùng NormalizedTerm WHERE UserId = người dùng
    A->>D: Tra nghĩa (timeout 3 giây, chỉ gửi từ cần tra)
    A-->>W: 200 {meanings: [{text, source: own}, {text, source: dictionary}]}
    W-->>U: Danh sách thả xuống gợi ý
    U->>W: Chọn gợi ý
    W-->>U: Điền ô Nghĩa (người dùng vẫn sửa được)
```

## 4. Acceptance criteria

_Skill `ac`. Văn bản Gherkin trùng với [user story](../requirements/user-stories.md) (nguồn chính thức); sửa ở đó rồi cập nhật lại đây. Script `tools/feature-docs/check_feature_docs.py` kiểm tra hai bản khớp nhau._

```gherkin
Scenario: AC-01 Gợi ý từ mục của chính tôi
  Given tôi đã lưu từ vựng "give up" với nghĩa "từ bỏ"
  When tôi nhập "give up" ở form thêm từ vựng
  Then ô nghĩa hiện gợi ý "từ bỏ" với nhãn "Từ mục của bạn"
  And ở form thêm ngữ pháp, ô "Ý nghĩa" chỉ gợi ý từ các mục ngữ pháp của chính tôi (không từ từ vựng, không từ từ điển)
  And ô nghĩa vẫn trống cho tới khi tôi bấm gợi ý

Scenario: AC-02 Gợi ý từ nguồn từ điển
  Given từ điển Anh–Việt trả về nghĩa "từ bỏ" cho "give up"
  When tôi nhập "give up"
  Then gợi ý "từ bỏ" hiện với nhãn "Từ từ điển"

Scenario: AC-03 Không gợi ý dữ liệu của người khác
  Given người dùng B đã lưu "give up" với nghĩa "bỏ cuộc"
  When tôi (người dùng A, chưa có mục nào) nhập "give up"
  Then không có gợi ý "bỏ cuộc"

Scenario: AC-04 Bấm gợi ý mới điền
  When tôi bấm gợi ý "từ bỏ"
  Then ô nghĩa được điền "từ bỏ" và tôi vẫn sửa được

Scenario: AC-05 Không có gợi ý
  When không có nguồn nào trả nghĩa cho từ tôi nhập
  Then không hiện gợi ý, không có thông báo lỗi, và ô nghĩa vẫn trống để tôi tự nhập (nghĩa của từ vựng là bắt buộc, BR-LIB-001)

Scenario: AC-06 Gợi ý nghĩa theo loại từ đã chọn
  Given từ điển có nghĩa danh từ và nghĩa động từ cho từ "mouse"
  When tôi nhập "mouse", chọn "Loại từ" là "Danh từ" rồi chuyển sang ô "Nghĩa"
  Then danh sách chỉ gợi ý nghĩa danh từ và nghĩa tôi đã lưu mà chưa chọn loại từ, mỗi gợi ý có nhãn loại từ khi biết
  And khi tôi đổi "Loại từ", danh sách đổi theo mà không xóa nghĩa tôi đã nhập

Scenario: AC-07 Không có nghĩa thuộc loại từ đã chọn
  Given tôi đã chọn một loại từ mà nguồn không có nghĩa tương ứng
  When tôi chuyển sang ô "Nghĩa"
  Then danh sách chỉ gợi ý các nghĩa chưa rõ loại từ (nếu có), không gợi ý nghĩa đã biết thuộc loại từ khác

Scenario: AC-08 Nghĩa ngắn từ từ điển có sẵn
  Given từ điển Langle đi kèm hệ thống có nghĩa "chuột" cho từ "mouse"
  When tôi nhập "mouse" ở form thêm từ vựng rồi chuyển sang ô "Nghĩa"
  Then gợi ý "chuột" hiện với nhãn "Nguồn: Langle", sau nghĩa của tôi và trước nghĩa của nguồn từ điển ngoài
  And dưới ô "Nghĩa" có dòng ghi nguồn Langle và giấy phép CC BY-SA 4.0
  And khi nguồn từ điển ngoài lỗi, gợi ý từ Langle vẫn hiện
```

| AC | Nội dung | FR | BR | ERR | Wireframe | Test case |
| --- | --- | --- | --- | --- | --- | --- |
| AC-01 | Gợi ý từ mục của chính tôi | `FR-LIB-ITEM-009` | `BR-LIB-014` | — | W-LIB-32 | TC-LIB-045 |
| AC-02 | Gợi ý từ nguồn từ điển | `FR-LIB-ITEM-009` | `BR-LIB-014` | — | W-LIB-33 | TC-LIB-046 |
| AC-03 | Không gợi ý dữ liệu của người khác | `FR-LIB-ITEM-009` | `BR-LIB-014` | — | W-LIB-34 | TC-LIB-047 |
| AC-04 | Bấm gợi ý mới điền | `FR-LIB-ITEM-009` | `BR-LIB-014` | — | W-LIB-35 | TC-LIB-048 |
| AC-05 | Không có gợi ý | `FR-LIB-ITEM-009` | `BR-LIB-015` | — | W-LIB-34 | TC-LIB-049 |
| AC-06 | Gợi ý nghĩa theo loại từ đã chọn | `FR-LIB-ITEM-009` | `BR-LIB-014`, `BR-LIB-016` | — | W-LIB-33 | TC-LIB-055 |
| AC-07 | Không có nghĩa thuộc loại từ đã chọn | `FR-LIB-ITEM-009` | `BR-LIB-014` | — | W-LIB-33 | TC-LIB-056 |
| AC-08 | Nghĩa ngắn từ từ điển có sẵn | `FR-LIB-ITEM-009` | `BR-LIB-014`, `BR-LIB-015` | — | W-LIB-33 | TC-LIB-057 |

## 5. Wireframe

_Wireframe mức thấp (khung xám, đúng bố cục màn hình thật) vẽ bằng script `tools/wireframes/` và lưu ở [wireframes/](../wireframes/); sửa script rồi chạy `python3 tools/wireframes/build.py` và `python3 tools/wireframes/sync_docs.py`, không sửa tay file SVG. Quy tắc: vẽ đủ mọi màn hình, hộp thoại và trạng thái mà AC của story nhắc tới._

### W-LIB-32 — Gợi ý nghĩa: từ mục của bạn

![W-LIB-32 Gợi ý nghĩa: từ mục của bạn](../wireframes/W-LIB-32.svg)

- Dropdown gợi ý xuất hiện khi focus ô nghĩa, có nhãn nguồn bằng chữ; ô "Nghĩa" vẫn trống cho tới khi chọn gợi ý. Vùng gợi ý có `aria-live="polite"`.
- Người dùng tự gõ thì danh sách đóng để không che các ô bên dưới; nhấn mũi tên xuống hoặc xóa trống ô thì mở lại.
- Chỉ gợi ý từ mục cùng loại của chính người dùng (ở form từ vựng thì từ thư viện Từ vựng).
- Form Ngữ pháp dùng cùng thành phần cho ô "Ý nghĩa": chỉ gợi ý từ mục ngữ pháp của chính người dùng, không có gợi ý từ điển.

### W-LIB-33 — Gợi ý nghĩa: từ mục của bạn và từ điển

![W-LIB-33 Gợi ý nghĩa: từ mục của bạn và từ điển](../wireframes/W-LIB-33.svg)

- Tối đa 5 gợi ý, theo thứ tự: nghĩa của chính người dùng, nghĩa ngắn từ Langle, nguồn từ điển ngoài.
- Khi có nghĩa từ Langle: dưới ô "Nghĩa" có dòng ghi nguồn Langle và giấy phép CC BY-SA 4.0, kèm liên kết. Danh sách thả xuống đang mở có thể che dòng này.
- Khi đã chọn "Loại từ": chỉ hiện nghĩa thuộc loại từ đó và nghĩa của người dùng chưa chọn loại từ. Nếu không có, chỉ hiện nghĩa chưa rõ loại từ. Chọn "Cụm từ" thì không lọc. Đổi loại từ thì danh sách đổi theo, không xóa nghĩa đã nhập.
- Mỗi gợi ý có nhãn loại từ (khi biết) và nhãn nguồn.

### W-LIB-34 — Gợi ý nghĩa: không có gợi ý

![W-LIB-34 Gợi ý nghĩa: không có gợi ý](../wireframes/W-LIB-34.svg)

- Không hiện dropdown và không có thông báo lỗi; ô "Nghĩa" vẫn trống để người dùng tự nhập (nghĩa của từ vựng là bắt buộc).
- Gợi ý của người dùng khác không bao giờ xuất hiện: người dùng chưa có mục nào thì không có gợi ý "Từ mục của bạn".

### W-LIB-35 — Gợi ý nghĩa: sau khi bấm một gợi ý

![W-LIB-35 Gợi ý nghĩa: sau khi bấm một gợi ý](../wireframes/W-LIB-35.svg)

- Chọn gợi ý mới điền vào ô "Nghĩa"; người dùng vẫn sửa được. Danh sách đóng sau khi chọn; ArrowUp/ArrowDown, Enter, Escape được hỗ trợ.

## 6. API

_Skill `api-design`; lỗi theo Problem Details (RFC 9457) như ADR 0002. Quy ước chung ở [README.md](README.md)._

| Method và path | Body | Thành công | Lỗi |
| --- | --- | --- | --- |
| `GET /api/library/suggestions?term=&kind=` | — | `200 { ipa: { value, source: "dictionary" } \| null, sourceAvailable: bool, meanings: [{ text, source: "own" \| "langle" \| "dictionary", partOfSpeech: string \| null }] }` (tối đa 5 nghĩa của người dùng và 5 nghĩa mỗi loại từ của từng từ điển; `ipa` chỉ khi `kind = word`) | 400-01 |

```http
GET /api/library/suggestions?term=give%20up&kind=word
```

Phản hồi:

```json
{ "ipa": null, "sourceAvailable": true,
  "meanings": [ { "text": "từ bỏ", "source": "own", "partOfSpeech": "Động từ" }, { "text": "bỏ cuộc", "source": "dictionary", "partOfSpeech": null } ] }
```

Nguồn lỗi hoặc quá 3 giây: `sourceAvailable = false`, `meanings` chỉ còn các mục `own` và `langle`; vẫn là `200`.

## 7. Truy vết test case

| TC | Loại | Bước chính | Kết quả mong đợi |
| --- | --- | --- | --- |
| `TC-LIB-045` | INT + E2E | Có mục "give up"/"từ bỏ" của A; A nhập "give up" ở loại grammar | `suggestions.meanings` có `{source: own}`; dropdown hiện khi focus ô nghĩa; ô nghĩa trống cho tới khi bấm |
| `TC-LIB-046` | INT | Provider trả nghĩa | Gợi ý có `source=dictionary` |
| `TC-LIB-047` | INT | B có "give up"/"bỏ cuộc"; A không có mục nào, gọi suggestions | Không có "bỏ cuộc" trong kết quả của A; SQL truy vấn có điều kiện `UserId` |
| `TC-LIB-048` | E2E | Chọn gợi ý "từ bỏ" | Ô nghĩa điền "từ bỏ"; sửa được |
| `TC-LIB-049` | UNIT (Vitest) | Suggestions rỗng | Không có dropdown và không có thông báo lỗi |
| `TC-LIB-055` | INT + UNIT (Vitest) | Nguồn có nghĩa danh từ và động từ; chọn "Danh từ" rồi đổi "Động từ" | API trả `partOfSpeech` cho từng nghĩa; danh sách chỉ còn nghĩa đúng loại từ và nghĩa của người dùng chưa có loại từ; không gọi lại API |
| `TC-LIB-056` | UNIT (Vitest) | Chọn loại từ không có nghĩa tương ứng | Chỉ gợi ý nghĩa chưa rõ loại từ; không có nghĩa thuộc loại từ khác |
| `TC-LIB-057` | INT + UNIT (.NET, Vitest) | Tra "water" khi đã lưu "nước uống"; tra "mouse" khi nguồn ngoài lỗi; tra ở form ngữ pháp | Thứ tự: nghĩa của tôi, Langle, nguồn ngoài; nguồn ngoài lỗi vẫn có "chuột"; ngữ pháp không có nghĩa Langle; form ghi nguồn và giấy phép |

## 8. Lịch sử sửa đổi

| Phiên bản | Ngày | Thay đổi |
| --- | --- | --- |
| 0.3 | 2026-11-09 | Tách từ `srs.md` và `design/` thành file riêng cho story; thêm FR chi tiết, sequence, state, bảng AC → FR/BR/ERR/TC. |
| 0.4 | 2026-11-11 | Theo quyết định của chủ dự án (2026-11-11): bỏ "Nguồn" khỏi chi tiết và form sửa; thêm loại từ, công thức, ý nghĩa theo loại; gợi ý nghĩa vẫn có; sửa nhãn "Nghĩa" thành bắt buộc khi là từ vựng. |
| 0.5 | 2026-11-11 | Gợi ý theo thư viện: ô "Nghĩa" (từ vựng) lấy từ mục từ vựng của người dùng và từ điển; ô "Ý nghĩa" (ngữ pháp) chỉ từ mục ngữ pháp của người dùng; thay wireframe ASCII bằng SVG (W-LIB-32 → 35). |
| 0.6 | 2026-12-25 | Theo yêu cầu của chủ dự án: ô "Loại từ" đứng ngay dưới "Phiên âm"; gợi ý nghĩa theo loại từ đã chọn (AC-06, AC-07). |
| 0.7 | 2026-12-25 | Theo yêu cầu của chủ dự án: thêm nghĩa ngắn từ từ điển Langle đi kèm API (AC-08); chọn "Cụm từ" không lọc bớt gợi ý. |
