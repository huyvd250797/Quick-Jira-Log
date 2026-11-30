# Quick Jira Log V1.41.3 — Daylight Festival Banners

## Nội dung

- Trung thu (light): bỏ mặt trăng, giữ đèn ông sao và cành lá trên nền trời lavender sáng #f3f3fc. Đèn giấy được chiếu sáng tự nhiên, giảm cảm giác phát sáng ban đêm.
- Rằm tháng Giêng (light): bỏ mặt trăng trên phố Hội, chuyển ánh sáng và phản chiếu mặt nước sang cảnh ban ngày, nền peach ivory #fff0e9. Giữ móc treo trống để lớp đèn lồng động hoạt động như trước.
- Đã rà ảnh light của 19 chủ đề. Chỉ hai banner nêu trên có mặt trăng cần đổi; Vu Lan và Đoan Ngọ bản light hiện tại không có mặt trăng.
- Giữ nguyên tất cả asset dark, cặp 20/11, 17 ảnh light còn lại và hệ thống hiệu ứng. Tăng cache PWA V1.41.3 để nhận ảnh mới.

## Nâng cấp và chạy

Baseline: source V1.41.2 vừa bàn giao. Không cần chạy migration mới. Giữ nguyên biến môi trường và dữ liệu, cập nhật đầy đủ source rồi deploy bằng cấu hình Vercel hiện tại. Xác nhận footer V1.41.3, chấp nhận cập nhật PWA khi có thông báo.

Node.js 24.x. Chạy `npm ci`, `npm test`; kiểm tra shader bằng `python3 tests/seasonal-gpu-render.py` (cần Python, Pillow và EGL/GLES). Đây là frontend tĩnh và API Node, không có bước build frontend riêng.

## Kiểm tra và giới hạn

Đã xem trực tiếp hai ảnh mới để xác nhận không còn mặt trăng và nền vẫn hòa tông light. Kiểm thử tự động và GPU được chạy lại trước đóng gói; kết quả chi tiết nằm trong TESTING.md. Đối chiếu toàn bộ ảnh dark và 17 ảnh light không thuộc phạm vi với ZIP V1.41.2. Chưa nghiệm thu browser/PC/iPhone thực hoặc deploy production; giới hạn browser của môi trường trước đó vẫn còn.

## Tiếp theo

V1.41.4 — Work Holiday Settings: đề xuất cấu hình ngày nghỉ riêng, chưa triển khai. Ưu tiên nghiệm thu banner sáng/tối trên bản này trước.
