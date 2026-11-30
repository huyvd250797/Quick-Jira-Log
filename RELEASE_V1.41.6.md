# Quick Jira Log V1.41.6 — Status Bar Countdown & Plain Footer

## Thay đổi

- Di chuyển duy nhất dòng đếm ngược vào thanh trạng thái Jira đã đăng nhập, ngay trước nút Đăng xuất, căn phải trên PC như vị trí Boss đánh dấu. Bỏ dòng cũ dưới Tiến độ giờ thường.
- Ở chiều rộng <=899px, đếm ngược xuống hàng trong cùng thanh trạng thái, căn trái, tránh chen lên tên tài khoản hoặc nút Đăng xuất. Khi có chủ đề, chừa vùng họa tiết của thanh trạng thái.
- Dòng `© 2026 HuyVo. All rights reserved.` ở footer dùng class `app-footer-copyright` riêng thay vì `app-copyright` của phần Cài đặt. Bỏ hoàn toàn nền, viền, bo góc, bóng đổ và padding khung. Font/cỡ/độ đậm/màu kế thừa cùng footer phiên bản, chỉ cách dòng trên 2px.
- Giữ nguyên đồng hồ server, đếm ngược realtime, lịch âm/dương, popup cập nhật và 92 asset cùng cách phối màu của V1.41.5. Cập nhật version/cache lên V1.41.6.

## Nâng cấp và triển khai

Baseline: source V1.41.5 vừa bàn giao trong cuộc trò chuyện này. Node.js 24.x. Trong Quick-Jira-Log chạy `npm ci`, `npm test`; kiểm tra riêng bằng `npm run test:release-experience`. Frontend tĩnh/API Node, không có script build frontend riêng.

Không cần chạy migration mới. Giữ dữ liệu/biến môi trường, cập nhật đầy đủ source rồi deploy theo cấu hình Vercel hiện tại; xác nhận footer V1.41.6 và cập nhật PWA khi có thông báo. Chưa push GitHub hoặc deploy production trong lần này.

## Xác minh

- Kiểm tra DOM bằng parser: countdown chỉ xuất hiện một lần, là con của statusCard, không còn trong dashboardCard; bản quyền footer dùng class riêng không còn khớp CSS khung của Cài đặt.
- release-experience-tests và countdown-controller-tests: PASS, giữ đồng hồ/server/timezone/timer bị trì hoãn và lifecycle popup.
- dashboard-seasonal-tests: PASS, giữ phân loại day/night và scope.
- tests/run-tests.js: PASS, gồm kiểm tra version và hồi quy nghiệp vụ chính. Syntax check app/controller/service worker đạt.
- Chưa nghiệm thu layout trên browser/PC/iPhone thật. Môi trường không có Chromium thực thi; giới hạn browser của các lần trước vẫn còn. Kiểm tra DOM không thay cho đo tọa độ/va chạm thực trên browser.

## Phiên bản tiếp theo

V1.41.7 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng, chưa triển khai. Ưu tiên nghiệm thu thanh trạng thái/copyright ở PC/mobile, light/dark và các chủ đề ngày/đêm.
