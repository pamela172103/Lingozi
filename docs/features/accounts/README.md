# FEAT-01 — Tài khoản và thư viện riêng tư

- Module: `AUTH` (backend: module `Accounts`, schema `accounts`).
- Vòng: 1 (2026-11-08 → 2026-11-21).
- Trạng thái: thiết kế v0.3 (2026-11-09). **Từ 2026-12-26, cách đăng nhập đang chạy là email và mật khẩu** ([ADR 0004](../../decisions/0004-authentication.md), sửa đổi 2026-12-26). SRS, wireframe và test case của v0.3 còn mô tả đăng nhập bằng mã, chưa viết lại.
- Nguồn:
  - [PRD](../../product/prd.md) FEAT-01, NFR-PRIV-001, NFR-SEC-001/002.
  - [MVP](../../product/mvp-scope.md).
  - [ADR 0004](../../decisions/0004-authentication.md), bản sửa đổi 2026-11-09.
  - [ERD](../../architecture/erd.md) §3.1.
  - Tham khảo luồng đăng nhập không mật khẩu của một ứng dụng học từ vựng đang chạy (chỉ tham khảo cấu trúc luồng; không sao chép giao diện, văn bản hay tài sản).

## Phạm vi

**Có trong vòng này:**

- Đăng ký, đăng nhập, đổi và đặt lại mật khẩu bằng email (từ 2026-12-26). Mã 6 số chỉ còn dùng để đặt lại mật khẩu.
- Đăng nhập bằng Google và Facebook. Facebook được xác minh bằng mã email trước khi tạo hoặc liên kết tài khoản.
- Liên kết Google/Facebook trong Cài đặt tài khoản.
- Giữ phiên đăng nhập, đăng xuất, bảo vệ thư viện riêng tư.
- Trang chính sách quyền riêng tư và hướng dẫn xóa dữ liệu (`Q-12`).

**Không có:** xác thực email khi đăng ký, xác thực hai lớp, đăng nhập bằng Apple hoặc nhà cung cấp khác, đổi email, xóa tài khoản tự phục vụ.

## Thay đổi so với v0.2

| Mục | v0.2 | v0.3 |
| --- | --- | --- |
| Đăng nhập email | Email và mật khẩu | Mã 6 số gửi qua email |
| Đăng ký | Email, mật khẩu, xác thực bằng link | Cùng luồng với đăng nhập; mã xác minh email |
| Quên mật khẩu | Có | Bỏ; thay bằng "Không nhận được mã?" (US-AUTH-07) |
| Facebook | Tạo tài khoản chưa xác thực, phải xác thực bằng link | Phải nhập mã gửi tới email trước khi tạo hoặc liên kết |
| Google | Không đổi | Không đổi |

## Trạng thái triển khai

| Story | Trạng thái | Ghi chú |
| --- | --- | --- |
| US-AUTH-01 | **Đã code (2026-11-10), chờ chủ dự án duyệt** | Backend, frontend theo ảnh Figma, test. Còn thiếu để chạy thật ở production: `MAIL-01` (nhà cung cấp email); khi đó trạng thái là `integration ready` (gửi được tới Mailpit, chưa gửi tới hộp thư thật). Chưa có: xác minh mã (US-AUTH-02), gửi lại mã (US-AUTH-07), nút Google/Facebook (US-AUTH-04/05), trang pháp lý (US-AUTH-10). |
| US-AUTH-02 | **Đã code (2026-11-10), chờ chủ dự án duyệt** | Xác minh mã, tạo tài khoản lần đầu, cookie phiên, chuyển tới trang chủ. Test: 9 integration, 61 Vitest, E2E. Chưa có: gửi lại mã (US-AUTH-07). |
| Email và mật khẩu (chưa có mã story) | **Đã code (2026-12-26), chờ chủ dự án duyệt** | Đăng ký, đăng nhập, đổi mật khẩu, quên mật khẩu. Quên mật khẩu cần SMTP (`MAIL-01`). Thay màn hình nhập mã của US-AUTH-01, 02 |
| US-AUTH-08 | **Đã code (2026-12-26), chờ chủ dự án duyệt** | Nút Đăng xuất ở "Của tôi", `POST /api/auth/logout`; chưa đối chiếu từng AC và wireframe |
| US-AUTH-09 | Một phần (2026-12-26) | Chưa đăng nhập thì về trang đăng nhập và quay lại đúng trang sau khi vào; chưa đối chiếu từng AC |
| US-AUTH-03 → 07, 10 | Chưa code | |

Ảnh Figma dùng để code nằm ở [design-assets/](design-assets/). Quyết định và giả định khi triển khai nằm ở [nhật ký phiên 20](../../project/sessions/2026-11-10-20-code-us-auth-01.md) (US-AUTH-01) và [nhật ký phiên 21](../../project/sessions/2026-11-10-21-code-us-auth-02.md) (US-AUTH-02).

## Hồ sơ

| Loại | Tài liệu |
| --- | --- |
| User story và AC | [requirements/user-stories.md](requirements/user-stories.md) |
| SRS: danh mục chung (FR, BR, ERR, NFR, quy ước API) | [srs/README.md](srs/README.md) |
| SRS theo story (luồng, wireframe, API, AC) | [US-AUTH-01](srs/US-AUTH-01-request-email-code.md), [02](srs/US-AUTH-02-verify-email-code.md), [03](srs/US-AUTH-03-keep-session.md), [04](srs/US-AUTH-04-google-sign-in.md), [05](srs/US-AUTH-05-facebook-sign-in.md), [06](srs/US-AUTH-06-link-providers.md), [07](srs/US-AUTH-07-code-not-received.md), [08](srs/US-AUTH-08-sign-out.md), [09](srs/US-AUTH-09-protect-library.md), [10](srs/US-AUTH-10-legal-pages.md) |
| Test case và RTM | [testing/test-cases.md](testing/test-cases.md) |

## Definition of Ready

| Điều kiện | Trạng thái |
| --- | --- |
| User story có ID và AC Gherkin | Có (39 AC), chờ duyệt |
| BR và mã lỗi | Có (BR-AUTH-001 → 013), chờ duyệt |
| Màn hình đã duyệt | Wireframe (ảnh Figma cho W-AUTH-01 → 08, SVG sinh bằng `tools/wireframes/` cho các màn hình còn lại) đủ mọi màn hình và trạng thái của AC, trong SRS từng story (W-AUTH-01 → 23); Figma chưa dựng màn hình (`DES-01`) |
| API contract và ERD | Có; ERD cần bảng `EmailLoginCodes` (đã ghi, chờ duyệt) |
| Test case truy vết về AC | Có (43 TC) |
| Quyết định bảo mật của mã | Đã xác nhận 2026-11-09: 6 số, 10 phút, dùng một lần, 5 lần sai, giới hạn gửi (BR-AUTH-001, 002, 009) |

## Phụ thuộc bên ngoài

| ID | Phụ thuộc | Ảnh hưởng nếu thiếu |
| --- | --- | --- |
| Google OAuth client | Chủ dự án tạo trong Google Cloud Console | Google ở trạng thái `integration ready` |
| `FB-01` | Meta App (Facebook Login), URL chính sách quyền riêng tư, cách xóa dữ liệu | Facebook ở trạng thái `integration ready` |
| `MAIL-01` | Nhà cung cấp email production | Mã đăng nhập chỉ gửi được trên Mailpit (local/CI) |
| Nội dung pháp lý | Chủ dự án duyệt chính sách và hướng dẫn xóa dữ liệu | Không bật Facebook ở staging/production |
