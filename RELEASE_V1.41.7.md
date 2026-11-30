# Quick Jira Log V1.41.7 — Countdown Display Names

## Nội dung

Chuẩn hóa riêng text đếm ngược thành `Tên đầy đủ - DD/MM: Còn N ngày X giờ Y phút Z giây nữa`. Ngày âm dùng `DD/MM âm lịch`. Ngày lễ chính, thời điểm đích, đồng hồ server và dữ liệu lịch giữ nguyên.

Ví dụ:
- Ngày Giải phóng Miền Nam, thống nhất đất nước - 30/04: Còn 2 ngày 3 giờ 4 phút 5 giây nữa
- Ngày Nhà giáo Việt Nam - 20/11: Còn 2 ngày 3 giờ 4 phút 5 giây nữa
- Tết Nguyên đán - 01/01 âm lịch: Còn 2 ngày 3 giờ 4 phút 5 giây nữa
- Lễ Giáng sinh - 25/12: Hôm nay

Các số thời gian trên chỉ là dữ liệu mẫu để nghiệm thu text. App vẫn tính realtime. Sinh nhật/Kỳ nghỉ mát hiển thị ngày đã cấu hình, không tự thêm ngày giả hoặc dùng ngày sinh cá nhân từ cuộc trò chuyện. Các sự kiện cùng ngày vẫn ghép đầy đủ từng tên/ngày bằng dấu ·. Không sửa tên trong bộ chọn chủ đề, chỉ đổi phần hiển thị đếm ngược.

## Chạy và nâng cấp

Baseline V1.41.6 đã bàn giao. Node.js 24.x; vào Quick-Jira-Log, chạy `npm ci`, `npm test` hoặc `npm run test:release-experience`. Frontend tĩnh/API Node không có bước build frontend riêng.

Không cần chạy migration mới. Giữ biến môi trường/dữ liệu, cập nhật đầy đủ source và deploy theo Vercel hiện tại. Xác nhận footer V1.41.7 và cập nhật PWA. Chưa push GitHub hoặc deploy production trong lần này.

## Kiểm tra

- release-experience-tests: PASS, gồm text 30/04 đúng nguyên văn yêu cầu, tên đầy đủ 20/11, ngày âm, định dạng toàn bộ sự kiện, hồi quy mốc giờ/ngày và popup.
- countdown-controller-tests: PASS, dùng nhãn mới trong controller realtime, server sync, timer trễ, background/resume và cấu hình sự kiện.
- tests/run-tests.js: PASS, gồm version và hồi quy chính. Syntax check JS thay đổi đạt.
- Đã xuất bảng text từ formatter thực để rà nội dung. Chưa kiểm tra layout trên trình duyệt/thiết bị thật. CSS hiện cho phép tên dài xuống dòng; không dùng dấu ba chấm để cắt tên.

## Tiếp theo

V1.41.8 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng, chưa triển khai.
