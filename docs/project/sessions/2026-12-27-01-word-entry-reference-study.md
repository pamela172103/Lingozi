# Phiên 2026-12-27 · 01 · Nghiên cứu cách nhập từ mới của một app tham khảo

- Mục tiêu do người dùng yêu cầu: phân tích logic một app học từ vựng (file chủ dự án gửi), chủ yếu là cách trả nghĩa, phiên âm và ví dụ khi nhập từ mới.
- Nhánh và commit nền đã kiểm tra: `claude/magical-thompson-khpk2i`, từ `3575ce7`.
- Status: PASS trong phạm vi nghiên cứu. Không sửa code.

## Kết quả và file liên quan

- Báo cáo chi tiết gửi riêng cho chủ dự án, không lưu trong repo vì repo công khai và nội dung là phân tích sản phẩm của bên khác. Không chép mã nguồn, danh sách từ hay khóa truy cập.
- Đối chiếu với `apps/web/public/app/js/add.js`, `store.js` và `apps/api/src/Modules/Library/Lingozi.Library/Suggestions/`.

## Quyết định và giả định

Đề xuất, chưa được duyệt:

1. Mở rộng gợi ý khi gõ: ô gợi ý của web chỉ dùng kho trong web (tối đa khoảng 735 từ), trong khi API đã có 40.196 mục từ Langle kèm nghĩa.
2. Cho chọn câu ví dụ: API trả tối đa 5 câu, web chỉ dùng câu đầu có bản dịch.
3. Chỉ tra khi người học đã chốt từ, thay vì sau 0,8 giây ngừng gõ, để không gửi từ gõ dở tới dịch vụ ngoài.
4. Nghĩa theo ngữ cảnh ở "Đọc đoạn văn" bằng AI: cần chủ dự án quyết định nhà cung cấp, chi phí và giới hạn lượt.

## Kiểm tra

- Đếm số mục Langle và số từ trong kho của web bằng script. Không chạy build hay test vì không đổi code.

## Database/API/UI

Không áp dụng.

## Security checks

Không gọi máy chủ của app tham khảo. Không áp dụng cho Lingozi.

## Việc còn lại và vướng mắc

- Chờ chủ dự án chọn đề xuất. ADR 0007 vẫn `Proposed`.

## Bàn giao

- Việc tiếp theo: nếu được duyệt, làm đề xuất 1 đến 3 trước.
- Thay đổi đi cùng commit của phiên này, đẩy lên nhánh phiên. Chưa gộp vào `main`.
