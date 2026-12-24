# Phiên 2026-12-22 · 02 · Mục Game trên thanh bên

- Mục tiêu: đưa Luyện gõ vào mục **Game** ngay dưới **Ngữ pháp**.
- Nền: nhánh `work` tại `39cf735` cùng thay đổi Luyện gõ chưa commit từ [phiên 01](2026-12-22-01-typing-practice.md).
- Status: PASS.

## Kết quả

- `apps/web/src/components/library/library-shell.tsx` hiển thị Từ vựng, Ngữ pháp và Game theo thứ tự. Game được đánh dấu là trang hiện tại khi mở Luyện gõ.
- Dùng lại `/library/vocabulary/practice` để URL của các lượt cũ tiếp tục hoạt động.
- Build web đạt. ESLint cho các trang liên quan và typecheck E2E đạt. Hai lượt Playwright desktop/mobile đạt với SQL Server, bao gồm đi từ Ngữ pháp sang Game và mở lại lượt sau khi tải lại.

## Bàn giao

- Máy chủ web trên Cloud đã nạp bản build mới. Tải lại tab Chromium để xem menu.
- Thay đổi nằm trong workspace, chưa commit hoặc push.
