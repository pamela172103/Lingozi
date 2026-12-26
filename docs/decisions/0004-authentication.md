# ADR 0004 — Xác thực: ASP.NET Core Identity, cookie cùng site, Google, Facebook

- **Trạng thái:** Accepted (2026-11-08), **được sửa đổi 2026-11-09** — xem mục "Sửa đổi 2026-11-09" ở cuối. Mật khẩu trở lại từ 2026-12-26 — xem mục "Sửa đổi 2026-12-26". Quy tắc liên kết tài khoản Google (`Q-04`) theo phương án mặc định trong ADR này. **Bổ sung 2026-11-08:** chủ dự án yêu cầu thêm đăng nhập Facebook (mục "Bổ sung: Facebook Login" ở cuối).
- **Ngày:** 2026-11-08.
- **Liên quan:** FEAT-01, [PRD](../product/prd.md) NFR-PRIV-001, NFR-SEC-001; [brainstorm](../product/brainstorms/personal-english-knowledge.md) `Q-04`.

## Bối cảnh

Thư viện của mỗi người phải hoàn toàn riêng tư. Có hai stack: Next.js ở frontend và ASP.NET Core ở backend. Cần chọn nơi giữ danh tính người dùng và cách truyền phiên đăng nhập giữa trình duyệt và API, sao cho an toàn trước XSS và CSRF.

## Phương án

1. **ASP.NET Core Identity ở API + cookie HttpOnly cùng site.** Danh tính nằm ở backend; trình duyệt gọi API qua rewrite `/api/*` của Next.js, nên chỉ có một origin.
2. **Auth.js ở Next.js, API tin token do Next.js cấp.** Danh tính bị chia ở hai nơi; Next.js phải giữ secret và có thể phải truy cập database.
3. **JWT access token lưu trong trình duyệt** (localStorage). Bị XSS là lộ token; thu hồi phiên cũng khó.
4. **Nhà cung cấp danh tính bên ngoài** (Entra External ID, Auth0…). Ít code nhưng tốn phí và phụ thuộc bên thứ ba; chưa cần ở quy mô hiện tại.

## Quyết định

Chọn **phương án 1**.

- **Lưu trữ:** ASP.NET Core Identity với EF Core, đặt trong schema `accounts`. Mật khẩu băm bằng `PasswordHasher` mặc định của Identity (PBKDF2). Không tự viết thuật toán băm.
- **Phiên đăng nhập:** cookie authentication của ASP.NET Core với các thuộc tính:
  - `HttpOnly`, `Secure`, `SameSite=Lax`.
  - Tiền tố `__Host-` để cookie gắn chặt với đúng một host.
  - Phiên hết hạn trượt sau 14 ngày không hoạt động; ngưỡng là đề xuất.
  - Đăng xuất hoặc đổi mật khẩu thì vô hiệu hóa phiên bằng security stamp.
- **CSRF:** ngoài `SameSite=Lax`, mọi request thay đổi dữ liệu phải gửi kèm token antiforgery của ASP.NET Core trong header.
- **Email + mật khẩu:**
  - Bắt buộc xác thực email trước khi dùng thư viện.
  - Đặt lại mật khẩu bằng token một lần, hết hạn sau 60 phút.
  - Khóa tài khoản sau 5 lần đăng nhập sai liên tiếp, trong 15 phút.
  - Thông báo lỗi không tiết lộ email có tồn tại hay không.
- **Google:**
  - Dùng `Microsoft.AspNetCore.Authentication.Google` 10.0.14 theo luồng OAuth 2.0 authorization code, callback về API.
  - Chỉ liên kết với tài khoản email/mật khẩu sẵn có khi email phía Google đã được xác minh và email ở Lingozi cũng đã được xác thực. Ngược lại, yêu cầu người dùng đăng nhập bằng mật khẩu rồi mới liên kết. Đây là phương án mặc định của `Q-04`, chờ chủ dự án xác nhận.
- **Phân quyền dữ liệu:**
  - Mọi truy vấn của module lấy `UserId` từ phiên đăng nhập. Không bao giờ nhận `UserId` từ client.
  - Truy cập tài nguyên của người khác trả về 404.
  - Có integration test kiểm tra truy cập chéo cho mọi endpoint (NFR-PRIV-001).
- **Rate limiting:** giới hạn riêng cho các endpoint đăng ký, đăng nhập, quên mật khẩu và gửi lại email.

## Hệ quả

- Web và API phải được triển khai sao cho trình duyệt chỉ thấy một origin (rewrite qua web), xem ADR 0006.
- **Credential cần có trước khi FEAT-01 hoạt động thật:**
  - Google OAuth client ID và secret, tạo trong Google Cloud Console bằng tài khoản của chủ dự án.
  - Thông tin dịch vụ email (ADR 0005).
  - Chỉ lưu qua secret store hoặc biến môi trường, không commit. Nếu thiếu, trạng thái của FEAT-01 là `PARTIAL`/`integration ready`, không được coi là hoạt động đầy đủ.
- Trong test tự động, luồng Google được thay bằng handler giả, chỉ có ở project test.

## Bổ sung: Facebook Login (2026-11-08)

**Trạng thái:** Accepted. Chủ dự án đồng ý các quy tắc dưới đây và phương án xóa dữ liệu `Q-12` ngày 2026-11-08.

Chủ dự án yêu cầu thêm đăng nhập bằng Facebook vào FEAT-01. Cách triển khai giống Google (external login của ASP.NET Core Identity, callback về API, lưu trong `accounts.UserLogins`), nhưng có ba điểm khác cần quy tắc riêng.

**Triển khai:**

- Dùng `Microsoft.AspNetCore.Authentication.Facebook` 10.0.14 (đã kiểm tra trên NuGet ngày 2026-11-08), cùng phiên bản với các gói ASP.NET Core khác.
- Chỉ xin hai quyền `public_profile` và `email`. Không xin thêm quyền nào khác.

**Email từ Facebook:**

Email từ Facebook có thể **không có** (tài khoản Facebook đăng ký bằng số điện thoại, hoặc người dùng từ chối chia sẻ email). Lingozi **không coi email từ Facebook là đã xác minh**. Quy tắc:

| Trường hợp | Xử lý |
| --- | --- |
| Facebook trả email, email chưa có tài khoản Lingozi | Tạo tài khoản với `EmailConfirmed = 0`, gửi email xác thực. Người dùng phải xác thực rồi mới dùng được thư viện, giống tài khoản mật khẩu |
| Facebook không trả email | Yêu cầu người dùng nhập email, rồi xác thực như trên. `accounts.Users.Email` vẫn bắt buộc (ERD không đổi) |
| Email trùng tài khoản Lingozi đã có | **Không tự liên kết**, vì email Facebook chưa được xác minh nên tự liên kết có nguy cơ chiếm tài khoản. Yêu cầu người dùng đăng nhập tài khoản cũ, rồi liên kết Facebook từ phần cài đặt tài khoản |

**Yêu cầu của Meta, cần chủ dự án chuẩn bị trước khi bật ở staging/production:**

- Tạo Meta App có sản phẩm Facebook Login, bằng tài khoản Meta for Developers của chủ dự án.
- Cung cấp URL chính sách quyền riêng tư công khai.
- Cung cấp cách xóa dữ liệu người dùng: URL hướng dẫn xóa dữ liệu, hoặc data deletion callback. Hiện ERD chưa có tính năng xóa tài khoản (`ERD-05` để sau MVP), nên cần chốt phương án ở `Q-12`.
- Chuyển app sang chế độ Live. Meta có thể yêu cầu xác minh doanh nghiệp hoặc App Review tùy loại tài khoản và quyền; phải kiểm tra trên trang Meta for Developers lúc đăng ký, không giả định trước.

**Credential cần thêm:** Facebook App ID và App Secret. Chỉ lưu trong secret store hoặc biến môi trường. Nếu thiếu, trạng thái đăng nhập Facebook là `integration ready`, không được coi là đã hoạt động.

**Giao diện:** nút "Tiếp tục với Facebook" và "Tiếp tục với Google" làm theo hướng dẫn thương hiệu chính thức của Meta và Google. Đây là trường hợp được phép dùng logo theo điều khoản của nhà cung cấp, không phải sao chép tài sản của sản phẩm khác.

**Kiểm thử:** luồng Facebook trong test tự động dùng handler giả, đặt trong project test, giống luồng Google. Ba trường hợp trong bảng trên đều phải có integration test.

## Sửa đổi 2026-11-09: đăng nhập bằng mã email, không mật khẩu

Chủ dự án yêu cầu FEAT-01 theo luồng không mật khẩu (đăng nhập bằng mã 6 số gửi qua email), thay cho Apple bằng Facebook. Quyết định này thay thế các mục sau của bản gốc:

- Mục "Lưu trữ" và "Email + mật khẩu": không còn `PasswordHasher`, đặt lại mật khẩu, khóa do sai mật khẩu.
- Mục "Email từ Facebook" của phần bổ sung: thay bằng quy tắc mã email (dưới đây).

**Quyết định mới:**

- **Mã đăng nhập:** 6 chữ số, sinh bằng bộ sinh ngẫu nhiên an toàn, hiệu lực 10 phút, dùng một lần. Lưu HMAC-SHA256 của mã với khóa từ biến môi trường, không lưu mã thô (`accounts.EmailLoginCodes`).
- **Sai mã:** 5 lần sai thì vô hiệu mã đó. Mã mới chỉ cấp khi yêu cầu lại, và mã mới vô hiệu mã cũ.
- **Giới hạn gửi:** 1 mã mỗi 60 giây và 5 mã mỗi giờ cho mỗi email; giới hạn theo IP ở BR-AUTH-013.
- **Đăng ký và đăng nhập là một luồng:** mã đúng với email mới thì tạo tài khoản (`EmailConfirmed = 1`), với email cũ thì đăng nhập.
- **Google:** không đổi. Tin cậy khi `email_verified = true`.
- **Facebook:** không tin email từ Facebook. Luôn gửi mã tới email đó trước khi tạo hoặc liên kết tài khoản. Nếu email đã có tài khoản thì không liên kết trước khi có mã.
- **Phiên:** cookie HttpOnly, như bản gốc.

**Rủi ro và giảm thiểu:**

- Brute force mã 6 số: giảm bằng 5 lần sai, hiệu lực 10 phút, giới hạn theo email và theo IP.
- Lộ mã trong log hoặc database: mã lưu dạng HMAC, không ghi log.
- Phụ thuộc vào email: người dùng mất quyền truy cập email thì mất đăng nhập. Chấp nhận ở MVP; xem xét thêm phương thức dự phòng sau MVP.
- Nhà cung cấp email production (`MAIL-01`) chưa chọn; mã chỉ gửi được trên Mailpit cho đến khi có nhà cung cấp.

**Trạng thái:** Accepted (chủ dự án yêu cầu 2026-11-09 và xác nhận các con số bảo mật cùng ngày: mã 6 số, hiệu lực 10 phút, dùng một lần; sai 5 lần thì vô hiệu; tối đa 1 mã mỗi 60 giây và 5 mã mỗi giờ cho một email).

## Sửa đổi 2026-12-26: đăng ký và đăng nhập bằng email, mật khẩu

Chủ dự án yêu cầu "đăng ký, đăng nhập bình thường", đăng nhập bằng Gmail làm sau. Mục này thay quyết định "không mật khẩu" ngày 2026-11-09. Mã 6 số chỉ còn dùng để đặt lại mật khẩu.

- **Mật khẩu:** 8 đến 128 ký tự, không trùng email, không nằm trong danh sách quá phổ biến. Băm bằng `PasswordHasher` của Identity (PBKDF2, HMAC-SHA512, 210.000 vòng).
- **Sai mật khẩu:** 5 lần liên tiếp thì khóa 15 phút. Email không tồn tại và mật khẩu sai nhận cùng một câu trả lời. Trang đăng ký có báo email đã có tài khoản.
- **Phiên:** cookie mang theo security stamp và được kiểm tra ở mỗi request. Đặt, đổi hoặc đặt lại mật khẩu thì các phiên khác hết hiệu lực.
- **Tài khoản cũ chưa có mật khẩu:** khi cờ "mã bất kỳ" còn bật, đăng ký bằng đúng email đó sẽ đặt mật khẩu và giữ dữ liệu, vì lúc này ai cũng vào được tài khoản. Khi cờ tắt, phải xác nhận qua mã gửi tới email.
- **Cờ "mã bất kỳ"** (`Auth__AllowAnyCodeForDemo`, `Auth__AllowAnyDevelopmentCode`) không mở được tài khoản đã có mật khẩu.
- **Giới hạn theo IP:** 100 request mỗi 10 phút cho đăng ký, đăng nhập và đổi mật khẩu. Trên Render, API thấy mọi người dùng chung một IP nên ngưỡng này không đặt thấp hơn.

**Chưa có:** xác thực email khi đăng ký. `EmailConfirmed` chỉ là đúng sau khi nhập mã gửi tới email. Vì vậy, khi làm đăng nhập Google, **không được tự liên kết** với tài khoản có `EmailConfirmed = 0`.

**Trạng thái:** Accepted (chủ dự án yêu cầu 2026-12-26). Các con số (độ dài, 5 lần, 15 phút) là mặc định, chờ chủ dự án xác nhận.
