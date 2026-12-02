# Quick Jira Log V1.45.0 — Shared Company Calendar & Working-Day Reminders

Nâng cấp từ ZIP V1.44.2 Boss cung cấp. Giữ nguyên Tổng hợp chi tiết full-screen, lịch tháng đọc nhanh, các chủ đề và chức năng Jira hiện có.

## Thay đổi phiên bản

- Cài đặt → **Lịch làm việc công ty**: xem ngày nghỉ mặc định theo năm; thêm/sửa ngày hoặc khoảng ngày nghỉ bổ sung/nghỉ bù, làm bù; xóa điều chỉnh để trở về lịch mặc định.
- Chỉ username Jira **HuyVD** được sửa mặc định. Biến Vercel `APP_ADMIN_JIRA_USERS=HuyVD` được đọc phía server, không phải quyền admin Jira. Backend lấy danh tính từ cookie mã hóa và xác thực lại `/myself` trước khi ghi. Bảng/RPC không cho anon/authenticated ghi trực tiếp.
- Một lịch chung cho mọi tài khoản trên **cùng app/Supabase project**. Không bao gồm nghỉ phép cá nhân. Lịch khác công ty cần project riêng hoặc thiết kế tenant riêng; phiên bản này không trộn nhiều công ty.
- Đồng bộ khi đăng nhập, mở Cài đặt, quay lại app và mỗi 60 giây khi app đang hiển thị. Trước các luồng tính toán quan trọng kiểm tra lịch không cũ quá 30 giây. Không phải Supabase Realtime. Không tự thay nội dung hoặc vị trí worklog đã xác nhận trên Jira.
- Giờ mục tiêu ngày/tuần/tháng và tự phân bổ dùng lịch chung; tuần có làm bù T7/CN sẽ tính cả ngày đó. Thông báo được tính trực tiếp trong database, không phụ thuộc app đang mở.
- Giữ đúng **7 quy tắc nghỉ mặc định đang có trong source**: 01/01, Giỗ Tổ Hùng Vương 10/3 âm lịch, 30/04, 01/05, 27/07, 02/09, 24/11. Không tự bổ sung/bỏ ngày hay suy diễn nghỉ bù. Đây là lịch hiện có của app, không phải tuyên bố về danh sách nghỉ theo luật. Các sự kiện/chủ đề khác không mặc nhiên được coi là ngày nghỉ.
- Hỗ trợ năm 1900–2199, mỗi lần điều chỉnh tối đa 366 ngày; ghi chú tối đa 160 ký tự. Có revision chống lưu đè và nhật ký thay đổi server. Một ngày chỉ có một điều chỉnh; cấu hình làm bù ưu tiên trên cuối tuần/ngày nghỉ mặc định.

## Quy tắc thông báo — giờ Việt Nam

| Lựa chọn duy nhất của thiết bị | 17:30 |
| --- | --- |
| Hằng ngày (mặc định) | Mỗi ngày làm việc |
| Hằng tuần | Ngày làm việc cuối tuần, tuần T2–CN |
| Hằng tháng | Ngày làm việc cuối tháng |

Ngày nghỉ không gửi nhắc theo lịch. T7/CN làm bù là ngày làm việc. Tuần/tháng không có ngày làm việc thì bỏ lượt tương ứng. Tuần được tính đầy đủ cả khi đi qua ranh giới tháng/năm.

Nội dung: ngày làm việc cuối tháng ưu tiên chốt tháng; sau đó ngày làm việc cuối tuần dùng nội dung tuần; các ngày thường dùng nội dung hôm nay. Lịch tuần vẫn chỉ gửi khi đến ngày làm việc cuối tuần; ngày chốt tháng nằm giữa tuần không tự sinh thêm lượt 17:30 cho lựa chọn tuần.

**21:00 ngày làm việc cuối tháng** gửi nhắc bổ sung cho tất cả thiết bị đã bật, bất kể radio ngày/tuần/tháng:

> ⚠️ Hoàn tất logwork tháng 11/2026
> Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️

Tháng/năm động. Nhắc chung dù log đủ hay chưa. Mỗi thiết bị tối đa một lịch 17:30/ngày; 21:00 là lượt riêng. Giữ lease/retry/expiry, không catch-up 17:30 lúc 21:00 ngày chốt, không tạo cron thứ hai. Khi sửa lịch, hủy các lượt chưa gửi không còn hợp lệ, cập nhật nội dung và vô hiệu hóa lease cũ; cron tính lượt kế tiếp theo lịch mới. Thay đổi lịch sau khi một mốc đã qua có thể tạo lượt trong cửa sổ gửi còn hiệu lực; không phát lại lượt đã được dịch vụ push chấp nhận. Lượt đã chuyển tới dịch vụ push không thể thu hồi; không bảo đảm tuyệt đối exactly-once khi mất ACK mạng.

## Nâng cấp từ V1.44.2 đang chạy

1. Sao lưu database và giữ ZIP/biến môi trường của bản đang chạy.
2. Trong **Supabase → SQL Editor**, chạy toàn bộ **`migrations/008_company_work_calendar.sql`** hoặc file TXT tương ứng, một lần. Đây là migration tăng dần sau 006 (hoặc sau bản sửa Unicode 007 nếu Boss đã chạy). **Không chạy lại 001–006/007, không reset bảng/thiết bị.** Có thể chạy lại 008 an toàn; dữ liệu điều chỉnh và revision được giữ. File SQL dùng ASCII với biểu thức `U&` và mã Unicode: đây là cú pháp đúng, copy nguyên nội dung, không sửa các dấu gạch chéo/mã ký tự.
3. Trên **Vercel → Settings → Environment Variables**, thêm `APP_ADMIN_JIRA_USERS` = `HuyVD`, giữ nguyên `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (hoặc key service_role cũ), `APP_PUBLIC_URL`, VAPID và cron secret hiện có. Các khóa đặc quyền chỉ ở server; không thêm vào frontend hay Git.
4. Push source mới vào repo đang dùng rồi deploy lại Vercel. Root Directory là thư mục chứa `package.json`. Node **24.x**, cài `npm ci`; **không có frontend build command/output directory riêng**. Không tự thêm `npm run build` vì dự án static + `/api/index.js` không khai báo script đó. Vercel cấu hình giữ trong `vercel.json`.
5. Migration trước deploy để app mới đọc được lịch và `scheduleVersion=5`. Nếu chưa migrate, UI báo lỗi và không âm thầm tính lịch công ty bằng dữ liệu mặc định cũ.
6. Đăng nhập `HuyVD` → Cài đặt → Lịch làm việc công ty. Thêm nghỉ hoặc làm bù, bấm **Lưu lịch chung**. Tài khoản khác chỉ xem. Nút **Xóa** trong danh sách chỉ điền thao tác khôi phục; bấm **Lưu lịch chung** mới thực sự xóa điều chỉnh.
7. Kiểm tra trên tài khoản khác sau **Tải lại** hoặc trong 60 giây, rồi gửi thử thông báo. Thông báo thử là thao tác thủ công nên vẫn dùng được ngày nghỉ, không thuộc lịch tự động.
8. Cron cũ tiếp tục mỗi phút; không đổi tên/job, không tạo thêm scheduler. `PUSH_REMINDERS_ENABLED=false` chỉ dừng gửi push; chức năng lịch công ty vẫn lưu/đọc độc lập nếu Supabase đã cấu hình.

### Cài dependency và kiểm tra source

```bash
npm ci
npm test
npm run test:company-calendar
```

Chạy lệnh trong thư mục `Quick-Jira-Log`. Frontend có thể xem qua HTTP server local; các thao tác Jira/Supabase cần API Vercel và biến môi trường thật (không dùng file://). Hướng dẫn chạy local/API, GitHub và triển khai nền tảng đầy đủ nằm trong các phần hướng dẫn gốc bên dưới. Không force push để ghi đè lịch sử repo.

Nếu lịch không tải: kiểm tra migration 008, khóa server, URL Supabase, log Function. Nếu lưu lỗi phiên Jira: đăng nhập lại Jira; quyền chỉ hiện ở UI chưa đủ, backend còn xác thực lại khi lưu. Nếu báo lịch thay đổi: tải lại rồi kiểm tra điều chỉnh trước khi lưu lại. Nếu app cũ bị cache: chấp nhận bản cập nhật/reload, shell cache V1.45.0.

**Rollback:** ưu tiên rollback source V1.45.0 chỉ sau khi đã sao lưu và quyết định lịch gửi cần dùng. Rollback frontend không tự rollback database/cron. Nếu muốn trở về hoàn toàn hành vi V1.44.2, tắt `PUSH_REMINDERS_ENABLED`, khôi phục bộ hàm push từ backup đã xác minh (giữ sửa Unicode nếu có), kiểm tra queue rồi mới bật lại; không xóa subscriptions hay tự chạy ngược các migration lịch sử trên production.

## Xác minh và trạng thái

Kiểm thử tự động gồm PostgreSQL WASM (PGlite) chạy SQL thật, phân quyền, lịch mặc định/âm lịch, nghỉ nối cuối tuần, T7/CN làm bù, tháng nhuận, tuần/tháng toàn ngày nghỉ, queue pending/leased và chống phát lại, revision, UI lifecycle và hồi quy toàn app. Chưa chạy migration trên Supabase thật, chưa kiểm tra giao diện trực quan bằng browser hoặc gửi thông báo thật trong phiên nâng cấp này; Chromium thực thi không có trong môi trường. Không tuyên bố đã deploy/push.

Phiên bản kế tiếp đề xuất **V1.45.1 — Company Calendar Import & Review**: nhập lịch từ CSV, xem trước xung đột trước khi lưu. Chưa được Boss duyệt và chưa xây dựng.

---

