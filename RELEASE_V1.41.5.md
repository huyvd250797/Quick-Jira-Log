# Quick Jira Log V1.41.5 — Update Modal & Event Countdown

## Nội dung nâng cấp

1. Thông báo có phiên bản mới chuyển thành dialog giữa màn hình. Lớp phủ đen alpha 62% nhìn xuyên phủ toàn app; native dialog đặt popup ở top layer, giữ focus trong popup và khôi phục khi đóng. Để sau ở trái, Cập nhật ở phải. Escape đóng như Để sau khi chưa yêu cầu kích hoạt bản mới. Không tự tải lại app.
2. Thêm dòng nguyên văn `© 2026 HuyVo. All rights reserved.` ngay dưới dòng Quick Jira Log · Version 1.41.5 / Icon ứng dụng. Font, cỡ chữ, độ đậm và màu kế thừa footer; không dùng màu nhấn riêng.
3. Dashboard có dòng sự kiện gần nhất: `Giáng sinh: Còn N ngày X giờ Y phút Z giây nữa`. Số thay đổi realtime mỗi giây, không gọi API mỗi giây.

## Quy tắc ngày và đồng hồ

- Dùng ngày lễ chính thay vì khoảng bật chủ đề: Giáng sinh 25/12, Halloween 31/10, 20/11 đúng 20/11, Trung thu 15/8 âm lịch, Tết Nguyên đán mùng 1/1 âm lịch. Các ngày khác lấy từ cùng dữ liệu chủ đề và danh sách ngày lễ hiện có, bổ sung Quốc tế Lao động 1/5 và Thương binh – Liệt sĩ 27/7 từ lịch nghỉ của app. Không đổi quy tắc nghỉ hoặc phân bổ logwork.
- Sinh nhật/Nghỉ mát chỉ tham gia khi có lịch đã lưu hợp lệ và được bật. Lấy ngày bắt đầu lịch cho các sự kiện cá nhân này. Không dùng bản cấu hình đang chỉnh nhưng chưa lưu. Tắt chủ đề trang trí của ngày lễ không xóa ngày lễ khỏi lịch đếm ngược.
- Lấy sự kiện hôm nay hoặc tương lai gần nhất; các sự kiện cùng ngày được ghép tên. Đến ngày lễ hiển thị `Hôm nay`, không đếm số âm; sau nửa đêm chọn ngày lễ tiếp theo. Tự chuyển năm, tính âm lịch Việt Nam UTC+7 và bỏ 29/2 nếu năm không nhuận.
- Mốc đích là 00:00 ngày sự kiện theo giờ Việt Nam (UTC+7), không phụ thuộc timezone hệ điều hành.
- API GET `/api?action=clock` trả giờ UTC máy chủ, không lấy thông tin tài khoản, không gọi Jira, không ghi dữ liệu. Response no-store, các method khác bị chặn 405.
- Khi online: lấy mốc giờ máy chủ và bù nửa thời gian round-trip; dùng performance.now làm đồng hồ chạy liên tục để chống sai đồng hồ thiết bị/thay đổi giờ máy. Đồng bộ lại khi trở về foreground/focus/online và định kỳ 15 phút. Trường hợp mạng lỗi được thử lại theo nhịp phút, không chặn giao diện.
- Nếu chưa đồng bộ được, dùng giờ thiết bị và mô tả trong tooltip. Nếu đã đồng bộ rồi mất mạng, tiếp tục từ mốc đã có. Độ chính xác phụ thuộc đồng hồ máy chủ và độ trễ mạng; không phải dịch vụ chuẩn giờ NTP.
- Mỗi tick tính lại `target - now`, không trừ dần 1 giây. Khi tab/dashboard ẩn thì dừng timer từng giây; quay lại tính lại ngay để bắt kịp.

## Popup cập nhật và dữ liệu đang làm

Giữ cơ chế service worker hiện tại. Có bản mới không đồng nghĩa tự kích hoạt. Chặn cập nhật trong lúc ghi log/bulk/move; thông báo lý do bên trong popup. Nếu còn bản nháp hoặc form logwork đang mở, vẫn hỏi trước khi tải lại. Bấm Cập nhật mới gửi SKIP_WAITING; chờ controllerchange rồi reload. Kích hoạt lỗi cho phép thử lại/để sau; cùng worker đã chọn Để sau không tự bật popup lại ở mỗi lần kiểm tra, worker mới hơn vẫn có thể thông báo.

Popup giao diện mới có hiệu lực khi đang chạy source V1.41.5; một tab còn chạy code V1.41.4 có thể vẫn dùng thông báo kiểu cũ cho lần nâng cấp lên V1.41.5.

## Chạy, nâng cấp và triển khai

Baseline: ZIP Quick-Jira-Log-V1.41.4-Dashboard-Day-and-Night-Themes(1).zip Boss cung cấp. Giữ nguyên 92 asset ảnh/video/vector và phân loại màu day/night V1.41.4.

Node.js 24.x. Giải nén vào thư mục Quick-Jira-Log, chạy `npm ci` rồi `npm test`. Kiểm tra riêng: `npm run test:release-experience`. Frontend HTML/CSS/JS tĩnh và API Node không có bước npm run build riêng; giữ các hướng dẫn local/GitHub/Vercel và biến môi trường trong README phía dưới.

Không cần chạy migration mới. Cập nhật đầy đủ source frontend/API, giữ biến môi trường và dữ liệu hiện tại, deploy theo cấu hình Vercel đang dùng. Sau deploy, xác nhận footer V1.41.5, chấp nhận cập nhật PWA nếu có. Không chỉ upload file HTML vì widget cần handler clock cùng các JS/CSS mới. Chưa push GitHub hoặc deploy production trong lần này.

## Kiểm tra thực tế đã chạy

- Bộ npm test hiện có đạt sau khi thêm chức năng. Các test mới được chạy riêng và đưa vào script npm test.
- release-experience-tests: ngày lễ chính, ranh giới nửa đêm Việt Nam/cuối năm/năm nhuận, ngày âm, ngày cá nhân, API clock, mốc monotonic và lifecycle popup (chặn khi đang ghi, bảo vệ draft, Để sau, worker mới, SKIP_WAITING, lỗi kích hoạt/thử lại, Escape).
- countdown-controller-tests: controller realtime dùng giờ server dù thiết bị lệch 2h, timer chậm 5 phút vẫn bắt kịp, tạm ngưng khi ẩn, tiếp tục sau 2h, đổi cấu hình/tài khoản và ẩn/hiện dashboard.
- Syntax check các JS thay đổi đạt. 92 asset ảnh/video/vector gốc trùng byte với baseline.
- Chưa chạy nghiệm thu layout/browser/Safari/iPhone thật. Môi trường hiện không có Chromium thực thi; các lần thử tải/kết nối browser trước đó không thành công. Kiểm tra logic bằng DOM fixture không được coi là kiểm tra focus, vị trí giữa màn hình hoặc backdrop qua browser thực.

## Tham chiếu xác minh âm lịch

Lịch âm Việt Nam dùng UTC+7; Intl Chinese calendar có thể lệch một ngày ở tháng Giêng 2027 do mốc trăng mới UTC+8. Giữ thuật toán lịch Việt của source. Kiểm tra mùng 1 Tết 2027 = 06/02/2027 và Nguyên Tiêu = 20/02/2027; nguồn đối chiếu:
- https://xaydungchinhsach.chinhphu.vn/lich-nghi-tet-nghi-le-2027-119261115134738791.htm
- https://vov.vn/doi-song/tet-nguyen-dan-2027-duoc-nghi-may-ngay-roi-vao-ngay-nao-duong-lich-post1353342.vov

## Tiếp theo

V1.41.6 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng, chưa triển khai. Nghiệm thu ưu tiên V1.41.5: popup khi có worker mới, Để sau/ESC/cập nhật khi có draft, footer trên mobile, countdown khi ẩn/quay lại tab, offline/online và ngày lễ âm lịch.
