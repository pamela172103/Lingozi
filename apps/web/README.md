# Ứng dụng web Lingozi

Next.js 16.4.5 (App Router), React 19.3.1, TypeScript 6.0.3 strict, Tailwind CSS 4.3.5, next-intl 4.14.9 ([ADR 0003](../../docs/decisions/0003-frontend-stack.md)).

Trang chủ `/` là web học trong `public/app/`: HTML, CSS và JavaScript thuần, không qua build ([ADR 0009](../../docs/decisions/0009-study-app.md)). Next.js phục vụ `/auth/login`, `/auth/register`, `/auth/forgot`, `/admin`, `/status`, `/config.js` và chuyển tiếp `/api/*`.

| Đường dẫn               | Nội dung                                                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `public/app/js/`        | Web học. `store.js` giữ dữ liệu, `cloud.js` tải và lưu lên máy chủ, `grammar.js` là phần ngữ pháp; thứ tự script trong `index.html` quan trọng |
| `src/study/`            | Unit test cho phần gộp và lưu của `cloud.js`                                                                                                   |
| `src/app/`              | Route App Router; `layout.tsx` đặt font, `data-theme`, `data-decor`                                                                            |
| `src/components/`       | Component và unit test (`*.test.tsx`)                                                                                                          |
| `src/lib/`              | Gọi API phía server; `API_ORIGIN` đọc từ môi trường                                                                                            |
| `src/styles/tokens.css` | **Sinh tự động** từ `docs/architecture/design-tokens.json`; không sửa tay                                                                      |
| `messages/vi.json`      | Chuỗi giao diện tiếng Việt                                                                                                                     |

- Biến môi trường: `API_ORIGIN`, là origin của API mà server Next.js gọi tới. Next.js rewrite `/api/*` sang origin này, nên trình duyệt không bao giờ gọi API trực tiếp.
- Lệnh chạy và kiểm tra: xem [hướng dẫn chạy local](../../docs/guides/local-development.md).
