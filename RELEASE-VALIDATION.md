# V1.50.6 — Seasonal Celebration

Bản gốc là V1.50.5. Kiểm tra bằng npm ci và npm test, bao gồm lịch âm, ngày thứ 256 trong năm nhuận và năm thường, chuyển năm lúc 00:00 giờ Việt Nam, hai biến thể của mỗi chủ đề và độ tương phản màu.

Kiểm tra Chromium với API mô phỏng ở độ rộng 390 px và 1366 px. Kiểm tra ảnh tải được, kích thước hiển thị, trạng thái hoạt động của animation cho 7 banner × 2 hiệu ứng × 2 chế độ × 2 độ rộng. Kiểm tra đăng nhập phản hồi ngay và sau 700 ms, nội dung popup và tự đóng. Kịch bản nằm trong tests/browser/celebrations.mjs, cần Playwright và Chromium khi chạy độc lập.

Chưa kiểm tra trên Jira thật, iPhone thật hoặc đo tốc độ khung hình trên thiết bị. Trước khi đưa vào sử dụng, kiểm tra cập nhật PWA từ V1.50.5 và chế độ Giảm chuyển động trên điện thoại.

# V1.50.5 — Validation

Baseline: Quick Jira Log V1.50.4 — Unified Progress & Theme Consistency(1).zip, Boss đính kèm.

- npm ci thành công, không thêm dependency. npm test103 chương trình gồm102 trước và people-autocomplete-tests.cjs; toàn bộ đều đạt; sau chỉnh reset cuối, kiểm tra lại autocomplete và filter/scroll đều đạt.
- DOM fixture mới: delegated input300ms, tên+username, chọn đúngidentity, chỉnh query làm mất xác nhận cũ, tùy chọn rỗng hợp lệ, bỏ lookup sau đổi account; nhãn, primary class và tiến trình hoàn tất ẩn.
- Giữ các picker có endpoint phù hợp quyền assignee/reporter của Jira; guard stale query bổ sung cho create reporter/assignee, edit assignee, search/tree people. Request chờ bị bỏ khi đóng modal/account/query thay đổi.
- Quy tắc filter reset và scroll lock, create/reporter permission, fallback, giá trị mặc định, readback, unknown-write và hủy được kiểm tra bởi hồi quy cũ.
- Syntax, IDs/asset, version và ZIP CRC/source bytes kiểm tra trước bàn giao. Backend/lib/migration không thay đổi.

Giới hạn: chỉ xác minh source/DOM/VM và HTTP Jira giả lập; chưa gọi Jira production, chưa test visual browser/Safari vì thiếu binary Chromium; chưa push/deploy. Không có build script riêng cho static + Node API. Không cần migration mới.
