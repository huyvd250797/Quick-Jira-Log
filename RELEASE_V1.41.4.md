# Quick Jira Log V1.41.4 — Dashboard Day & Night Themes

## Phạm vi và hành vi

Baseline: Quick Jira Log V1.41.1 — FIFO Auto Logwork & Holiday Calendar, ZIP (3) Boss cung cấp. Theo lựa chọn của Boss, khi app ở light mode, toàn bộ dashboard của nhóm cảnh đêm dùng bảng màu dark (nền, thẻ, chữ, icon/input/nút) và banner gốc dark. Không ghi đè lựa chọn light/dark đã lưu của app.

Các thay đổi màu và banner mới chỉ áp dụng cho dashboard: vùng header, trạng thái phiên, tiến độ giờ, danh sách Subtask và taskbar. Dialog cấu hình chủ đề/xem trước nhỏ, splash, Tra cứu, Tổng hợp, Lịch và các màn công cụ tiếp tục dùng chế độ đã chọn cùng cách hiển thị của baseline. Nút xem trước toàn dashboard trong cấu hình vẫn thể hiện dashboard mới để Boss nghiệm thu.

## Phân loại đủ 20 chủ đề

| Chủ đề | Cách hiển thị trên dashboard khi app ở light |
| --- | --- |
| Halloween | Giữ ảnh dark gốc; toàn dashboard dùng bảng màu dark |
| Trung thu | Giữ mặt trăng và đèn ông sao của ảnh dark gốc; bảng màu dark |
| Tết Nguyên Tiêu | Giữ cảnh phố Hội, trăng và đèn lồng của ảnh dark gốc; bảng màu dark |
| Vu Lan | Giữ cảnh hồ/chùa và nến của ảnh dark gốc; bảng màu dark |
| Tết Dương lịch | Giữ cảnh pháo hoa ban đêm của ảnh dark gốc; bảng màu dark |
| Giáng sinh | Giữ cảnh tuyết/đèn trang trí của ảnh dark gốc; bảng màu dark |
| Sinh nhật | Bổ sung vào nhóm đêm vì banner lấy nến cháy làm điểm nhấn; giữ ảnh dark gốc và bảng màu dark |
| Tết Nguyên đán | Ảnh light nền hồng kem, giữ hoa mai/bao lì xì |
| Nghỉ mát | Ảnh light nền xanh ngọc nhạt và bờ biển sáng |
| 30/4 | Ảnh light nền sáng, giữ Dinh Độc Lập/cờ |
| Quốc tế Thiếu nhi | Ảnh light nền xanh nhạt, diều/bong bóng |
| Khai giảng | Ảnh light nền xanh ngọc nhạt, giữ trống/hoa phượng/sách |
| 8/3 | Ảnh light nền hồng nhạt, hoa tulip |
| Giỗ Tổ Hùng Vương | Ảnh light nền kem, đền và trống đồng |
| Tết Đoan Ngọ | Ảnh light xanh nhạt với bánh/hoa quả, phù hợp hoạt động ban ngày |
| Gia đình Việt Nam | Ảnh light xanh kem nhạt với gia đình đọc sách |
| Quốc khánh | Ảnh light nền hồng kem nhạt, giữ quảng trường/cột cờ |
| 20/10 | Ảnh light nền hồng nhạt, hoa và nón lá |
| Văn hóa Việt Nam | Ảnh light nền kem, trống đồng/quạt/nón; không xếp đêm chỉ vì có hiệu ứng ánh đèn |
| 20/11 | Giữ nguyên cặp ảnh sáng/tối đã có trong baseline |

Nghỉ mát có thể diễn ra ban ngày, dù banner gốc có hoàng hôn; Đoan Ngọ cũng được xếp ban ngày thay vì giữ mặt trăng từ ảnh dark. Các chủ đề Quốc khánh/Văn hóa/Giỗ Tổ lấy cảnh kiến trúc, vật thể văn hóa làm chính nên không bắt buộc cảnh đêm.

## Kỹ thuật

- `lib/dashboard-seasonal.js`: phân loại 7 đêm/12 ban ngày; xác định mode theo scope canvas, không đổi data-theme hoặc localStorage.
- `seasonal-dashboard.css`: chỉ đổi palette cho các vùng dashboard; không sửa token global của dialog/công cụ.
- `dashboard-light/`: 12 ảnh light WebP độc lập 1536×512. Không thay ảnh gốc của 20 chủ đề.
- WebGL chọn texture light chỉ cho canvas ban ngày trên dashboard; nhóm đêm dùng mode dark. Splash/xem trước nhỏ tiếp tục đường texture cũ. Cờ Quốc khánh giữ sprite gốc, chỉ thay ảnh nền sáng.
- Video dự phòng dark không phủ lên ảnh light mới của dashboard. Khi WebGL không có, nhóm ban ngày dùng ảnh light tĩnh và lớp CSS hiện hữu; nhóm đêm giữ fallback cũ.
- Service worker cache V1.41.4 bao gồm policy/CSS và 12 ảnh light.

## Chạy, nâng cấp và triển khai

Node.js 24.x. Giải nén, vào thư mục Quick-Jira-Log, chạy `npm ci`, `npm test`. Đây là frontend tĩnh và API Node, không có bước build frontend riêng. Giữ biến môi trường/cấu hình Jira và hướng dẫn local/GitHub/Vercel của README phía dưới.

Không cần chạy migration mới. Cập nhật toàn bộ source, deploy theo Vercel hiện tại; sau deploy, xác nhận footer V1.41.4 và cập nhật PWA khi có thông báo. Chưa push GitHub hoặc deploy production trong lần này.

## Xác minh

- Bộ `npm test` hiện có đạt; test phân loại/scope riêng cũng đạt và đã thêm vào script test.
- `node tests/dashboard-seasonal-tests.js`: 20 chủ đề, 30 trường hợp renderer theo scope, tải texture chậm và đổi light–dark–light. Splash/xem trước không tải texture light mới.
- `python3 tests/dashboard-seasonal-gpu.py`: 80 frame GPU thực trên 10 chủ đề có shader; nhóm đêm tại dashboard light trùng pixel với bản dark; đường dark không đổi.
- `python3 tests/seasonal-gpu-render.py`: 27 frame baseline; so sánh cả 27 frame ngoài dashboard trùng với V1.41.1.
- 80 file ảnh/video/vector gốc trùng byte với ZIP baseline; chỉ bổ sung 12 ảnh light, không thay ảnh dark.
- Đã rà trực quan ảnh và phân loại. Chưa chạy nghiệm thu layout trên trình duyệt/PC/iPhone thật: môi trường thiếu Chromium; lần thử tải và kết nối browser trước đó không thành công. Kiểm tra GPU/scope không thay cho kiểm tra layout thực.

## Phiên bản tiếp theo

V1.41.5 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng, chưa triển khai. Ưu tiên nghiệm thu V1.41.4: bật light, thử 7 chủ đề đêm và 12 chủ đề sáng, chuyển dark/light, bật/tắt hiệu ứng, mở Lịch/Tra cứu/cấu hình để kiểm tra scope.
