# Quick Jira Log V1.42.0 — Month-End Logwork Push Reminders

## Kết quả

Bổ sung nhắc logwork chung lúc **17:30 ngày cuối cùng mỗi tháng, giờ Việt Nam**, gửi tới các thiết bị đã bật nhận trước thời điểm đến hạn. Không kiểm tra đã log đủ hay chưa, không dời theo cuối tuần/ngày lễ.

- Cài đặt → Nhắc logwork cuối tháng: Bật/Tắt trên thiết bị này, Gửi thử và trạng thái đăng ký/gửi gần nhất.
- Web Push qua service worker; handshake chặn đăng ký khi worker cũ chưa hỗ trợ push. Bấm thông báo mở đúng tháng cần kiểm tra, giữ intent qua đăng nhập, không ép reload tab đang có bản nháp.
- Supabase lưu thiết bị và hàng đợi; Cron gọi backend mỗi phút. Unique campaign, khóa lease, kiểm tra active/owner, retry tối đa 5 lần và dọn đăng ký 404/410. Khóa server/cron chỉ ở backend/Vault.
- Giữ layout/countdown/footer và ảnh V1.41.6 Boss cung cấp. Mang theo bảng tên đếm ngược đầy đủ đã duyệt ở V1.41.7 để không đưa lại nhãn ngắn 30/04, 20/11.

## Cấu hình bắt buộc trước khi gửi thật

Xem **PUSH-SETUP.md** để làm từng bước. Cần Supabase project, khóa server, cặp VAPID, PUSH_CRON_SECRET và URL HTTPS của app. Không cần cung cấp mật khẩu Jira cho tác vụ gửi.

1. Chạy migrations/001_month_end_push.sql (TXT số 01) trong Supabase SQL Editor.
2. Node.js 24.x: trong Quick-Jira-Log chạy `npm ci`, `npm run push:keys`; đặt biến môi trường như .env.example, giữ PUSH_REMINDERS_ENABLED=false rồi deploy source.
3. Tạo hai secret trong Supabase Vault theo hướng dẫn; chạy migrations/002_month_end_push_cron.sql (TXT số 02).
4. Đặt PUSH_REMINDERS_ENABLED=true rồi redeploy. Mở từng thiết bị, cập nhật PWA, cấp quyền và bấm Gửi thử.

Bản này **cần migration mới**. Hai TXT đính kèm giữ nguyên nội dung SQL, chạy theo thứ tự 01 → cấu hình/deploy/Vault → 02. Không reset database hoặc chạy lại migration không liên quan. Đây vẫn là frontend tĩnh/API Node; không có npm run build frontend riêng. Các hướng dẫn GitHub/Vercel/biến Jira cũ nằm phía dưới.

## Kiểm thử và trạng thái thực

- npm test: đạt bộ hồi quy hiện có cùng các test mới.
- push-tests: config/endpoint/key validation, encrypted payload + giải mã thật trong test, HTTP result, múi giờ/cuối tháng, API auth/CSRF, owner, cron secret và secret key Supabase mới/cũ.
- push-sql-tests: chạy migration thật hai lần trên PostgreSQL WASM; tháng 28/29/30/31 ngày đúng 17:30, enqueue trùng, kích hoạt muộn, owner, cooldown, lease/recovery/retry/ack và quyền anon/service_role.
- push-worker-tests: thông báo hiển thị, URL same-origin, tag tháng, handshake, focus tab, tiếp tục sau login, bảo vệ draft/in-flight.
- push-ui-tests: permission từ thao tác người dùng, bật/thử/tắt, đổi tài khoản không tự opt-in, unsubscribe local khi server lỗi, logout, trạng thái bị chặn.
- Chưa gửi Web Push tới thiết bị thật, chưa chạy migration/cron trên Supabase production, chưa push GitHub hoặc deploy. Cấu hình thiếu thì UI báo Chưa cấu hình; lịch nhắc chưa hoạt động thật cho đến khi hoàn tất các bước trên.

## Phiên bản tiếp theo

Đề xuất V1.42.1 — Notification Diagnostics & Device Management: xem/quản lý nhiều thiết bị và lịch sử đợt nhắc rõ hơn. Chưa triển khai.
