# Phiên 2026-11-26 · 01 · Đăng nhập development không cần Mailpit, hợp nhất main

- Ngày / múi giờ: 2026-11-26, UTC+7.
- Yêu cầu: tạm bỏ gửi Mailpit khi đăng nhập, cho nhập sáu số bất kỳ, email để phase sau; merge tất cả vào main và commit.
- Nền: `feat/scandict-suggestions` tại `cef7154`; checkout sạch. Đã fetch tất cả branch: `origin/main` tại `f59c4af`, nhánh `claude/friendly-brahmagupta-yzqxik` tại `00e531f`; cả hai đều là ancestor của nhánh Scandict, nên hợp nhất nhánh này bao gồm toàn bộ công việc đã biết.
- Status: PASS cho phạm vi development; kết quả Git cuối cùng đối chiếu bằng lịch sử/remote sau commit và merge.

## Kết quả

- Development mặc định bật `Auth:AllowAnyDevelopmentCode=true`. API không tạo mã/outbox, worker mail không chạy; chấp nhận đúng sáu chữ số ASCII, không dùng Mailpit. Kiểm tra email, antiforgery và rate limit IP vẫn giữ.
- Xác thực phát hành cookie phiên thật và tạo/tìm user trong SQL Server dưới transaction/khóa email. Không đánh dấu EmailConfirmed=true từ mã development. Xác thực email thật sau này có thể xác nhận user đã tạo ở development.
- Guard cấu hình từ chối startup nếu bật flag ở Production/Staging; `DevelopmentLoginMode` chỉ hoạt động trên host Development. Luồng email thật được giữ để phase sau; Testing/CI tiếp tục dùng flag false.
- API request trả `development-code`; UI hiển thị hướng dẫn nhập bất kỳ 6 số, không tuyên bố đã gửi email hoặc đếm hạn mã. `mode=development` ở URL chỉ điều khiển hiển thị, không quyết định quyền backend. Nút bước email đổi thành Tiếp tục, selector test được cập nhật.
- `scripts/dev.ps1` bỏ khởi động/cảnh báo Mailpit mặc định; chỉ dùng khi flag false. Không có schema/migration mới.
- Bổ sung wireframe W-AUTH-24, đặc tả ngoại lệ development, hướng dẫn local và .env.example. Không ghi secret vào repo.

## Kiểm tra

- `dotnet build --no-restore -warnaserror`: đạt, 0 warning/error.
- Full API test trên SQL Server thật: **161/161 đạt**, gồm 11 ca mới: ba mã bất kỳ, năm mã sai hình dạng, guard Production/Staging, và luồng bình thường vẫn yêu cầu đúng mã email. Kiểm chứng không có code/outbox và EmailConfirmed=false trong DB.
- Full Vitest **131/131 đạt**; lint, typecheck/production build, Prettier đạt. Sửa test focus đã biết để đợi effect focus thực thi thay vì kiểm tra quá sớm; không bỏ assertion.
- E2E mới với Mailpit không chạy: **2/2 đạt** desktop/mobile. Năm số chưa xác nhận được, sáu số 999999 đăng nhập, reload giữ phiên, gọi API thư viện trả 200 và cookie HttpOnly tồn tại. Lượt đầu chỉ sai locator heading vì tên heading gồm số lượng; đã sửa selector và thêm assertion API có xác thực, lượt cuối đạt.
- E2E typecheck và kiểm tra tài liệu/wireframe build/sync/diff đạt. Không chạy full E2E email suite trong phiên này; full API giữ kiểm thử gửi/xác thực email và CI giữ flag false.
- PowerShell script được đọc/kiểm tra diff; chưa chạy trên Windows trong môi trường Linux này.

## Bàn giao

- Chủ dự án cho phép commit và merge vào main; bàn giao đi cùng commit thay đổi. Không force push, không xóa nhánh hoặc thay lịch sử. Kết quả push/merge được xác minh và báo ở phản hồi cuối.
- Development chỉ dùng dữ liệu phát triển; mã bất kỳ không chứng minh sở hữu email. Production vẫn phải sử dụng xác thực thật.
- Muốn quay về luồng email: đặt Auth__AllowAnyDevelopmentCode=false và cấu hình SMTP/Mailpit theo hướng dẫn local. Không publish cấu hình môi trường trong task này.
