# Quick Jira Log V1.46.1 — Desktop Dashboard Footer Alignment

Nâng cấp từ ZIP V1.46.0 Boss cung cấp. Chỉ chỉnh trên PC (viewport từ 900px): số ngày làm việc của thẻ Tuần này/Tháng này nằm cùng hàng với Còn thiếu và căn lề phải. Khi đã đủ giờ và dòng Còn thiếu ẩn, số ngày làm việc vẫn nằm bên phải. Dòng dài được phép xuống dòng để không chồng chữ.

Mobile dưới 900px giữ bố cục hiện tại: footer dùng display:contents, các phần tử tiếp tục tham gia flex layout cũ. Không đổi thẻ Hôm nay, công thức tính giờ, mục tiêu/lịch nghỉ, số liệu Jira hay thông báo.

**Không cần chạy migration mới.** Giữ toàn bộ database, biến môi trường, VAPID và cron. Deploy source, cập nhật app/PWA để dùng cache/worker V1.46.1.

Trong thư mục Quick-Jira-Log, dùng Node 24.x: `npm ci`, `npm test` hoặc `npm run test:dashboard-progress`. Stack static + Node API không có script frontend build riêng; giữ vercel.json và kết nối GitHub → Vercel hiện tại. Không force push.

Kiểm tra phiên bản/cấu trúc và controller dashboard hiện có; chưa nghiệm thu hình học bằng browser vì thiếu executable Chromium. Chưa push GitHub/deploy. Có thể rollback source về V1.46.0 mà không đổi database.

Đề xuất kế tiếp V1.46.2 — Company Calendar Import & Review (CSV + xem trước), chưa duyệt/chưa xây dựng.

---

