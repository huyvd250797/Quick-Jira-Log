# V1.50.4 — Validation

Baseline: ZIP V1.50.3 Boss gửi ngày19/12/2026.

npm ci và npm test: thành công: tổng102 chương trình, gồm101 hồi quy và unified-experience-tests.cjs mới.

Test mới dùng hàm estimate thực: tăng đơn điệu ở mốc chờ, chặn99, xác nhận100. DOM fixture kiểm tra dialog thành công auto-close1s/X; kiểm tra guard trạng thái lỗi, loại trừ progress tỷ lệ giờ, stylesheet light ngoài seasonal preview, asset offline và gate thành công sau result validation.

Bộ trước kiểm tra HTTP/CSRF/auth, write/readback, OT, idempotency, rollback, unknown-result, hủy, tiến độ và scope popup; không thay đổi backend/schema. Backend/lib và migration đã đối chiếu nguyên byte với nguồn. Syntax/HTML IDs/asset references/ZIP CRC đã kiểm tra khi đóng gói. Sau chỉnh cuối, chạy lại progress DOM, stats DOM, inline-stop và stop-popup-scope đều đạt.

Giới hạn: không chạy Jira production, không đo tốc độ thật, không push/deploy. Không có build script riêng (static + Node API). Chưa chạy visual browser vì thiếu binary Chromium; việc kiểm tra bảng màu tĩnh không thay thế kiểm chứng mọi màn hình thực tế.
