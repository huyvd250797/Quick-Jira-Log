# Quick Jira Log V1.41.2 — Light Mode Banner Harmony

## Nội dung

- Bổ sung 19 ảnh banner light riêng, nền pastel theo mã màu light của từng chủ đề. Banner Tết đổi từ nền đỏ tối sang hồng kem; các chủ đề còn lại cũng được chỉnh nền, ánh sáng và vùng mép.
- Giữ nguyên toàn bộ file ảnh dark, video gốc, màu nền/chữ/card và cặp ảnh 20/11. Các họa tiết nhỏ trên thẻ không thuộc phạm vi thay đổi.
- Chuyển ảnh tĩnh theo data-theme tại trang chính, splash và xem trước. Các chủ đề collection dùng ảnh light độc lập, cùng hệ tọa độ panorama với bản dark.
- Hiệu ứng WebGL lấy texture light riêng. Khi không có WebGL ở light, dùng ảnh light tĩnh và các lớp CSS đang có; không phát video dark phủ lên ảnh light.
- Cập nhật service worker cache V1.41.2, lưu sẵn đủ 19 ảnh light để hỗ trợ offline.

## Nâng cấp

Baseline: ZIP V1.41.1 Boss cung cấp. Không cần chạy migration mới. Giữ biến môi trường và dữ liệu hiện tại, cập nhật đầy đủ source rồi triển khai theo cấu hình Vercel đang dùng. Sau deploy, xác nhận footer V1.41.2 và chấp nhận cập nhật PWA nếu có.

## Chạy và kiểm tra

Node.js 24.x. Trong thư mục Quick-Jira-Log, chạy `npm ci` rồi `npm test`. Đây là app HTML/CSS/JS và API Node; không có bước build frontend hoặc script npm run build. Chạy local đầy đủ theo hướng dẫn Vercel/API và biến môi trường trong README.

- `npm test`: đạt toàn bộ bộ kiểm thử hiện có, bao gồm chủ đề, motion, palette, collection, FIFO và lịch ngày nghỉ.
- `python3 tests/seasonal-gpu-render.py`: đạt biên dịch/link GLSL và 57 frame ở 19 tổ hợp chủ đề/chế độ; test gắn texture light riêng và xác minh ảnh light sáng hơn ảnh dark.
- Đã xem trực tiếp đủ 19 ảnh light dưới dạng bảng ảnh để kiểm tra màu nền và đối tượng.
- Đối chiếu ảnh/video gốc và frame GPU dark với baseline để bảo toàn dark mode.
- Có bài kiểm tra browser `npm run test:light-banners` cho 20 chủ đề ở PC/mobile, nhưng chưa chạy được ở môi trường bàn giao: thiếu Chromium; tải browser không thành công, browser bên ngoài không kết nối được server local. Cần nghiệm thu hình ảnh thực trên PC/iPhone sau deploy; không coi kiểm tra GPU là kiểm tra layout browser.

## Trạng thái và tiếp theo

Đã hoàn thiện source. Chưa push GitHub hoặc deploy production. V1.41.3 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng kế tiếp, chưa triển khai. Nghiệm thu ưu tiên bản này: chuyển light/dark tại từng chủ đề, bật/tắt hiệu ứng, xem splash/xem trước, PC/mobile và offline.
