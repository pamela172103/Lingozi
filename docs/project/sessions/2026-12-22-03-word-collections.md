# 2026-12-22 · 03 · Bộ từ cá nhân

- Thêm mục **Bộ từ** trong thư viện. Người học có thể tạo bộ, sửa tên và mô tả, tìm từ đã lưu để thêm vào bộ, gỡ từ và xóa bộ.
- Một từ có thể nằm trong nhiều bộ. Gỡ từ hoặc xóa bộ chỉ xóa liên kết. Các bộ và từ đều được giới hạn theo chủ tài khoản.
- **Luyện bộ này** mở game Gõ từ với bộ đã chọn. Trong game có thể chọn một bộ hoặc toàn bộ thư viện. Lượt đang luyện tiếp tục sử dụng các câu đã lưu khi bộ nguồn bị xóa.
- Migration Library `WordCollections` thêm `library.Collections` và `library.CollectionItems`.

## Kiểm tra

- Build API và web đạt. EF Core xác nhận model Library khớp migration, API Development báo đã áp dụng đủ migration.
- API đạt 165/165 khi chạy thành hai nhóm, gồm 164 test chính và 1 test Mailpit. Lần chạy chung gặp lỗi khởi động container SQL Server. Vitest đạt 131/131.
- Playwright đạt 2/2 trên desktop và mobile với luồng tạo, thêm từ, luyện theo bộ, tiếp tục sau khi tải lại, đổi tên, gỡ từ và xóa bộ. Từ đã lưu vẫn hiện trong thư viện sau khi xóa bộ.
