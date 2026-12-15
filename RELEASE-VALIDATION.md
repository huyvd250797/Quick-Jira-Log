# V1.50.2 — Release validation

Baseline: Quick-Jira-Log-V1.50.1-Calendar-Save-Performance-and-Inline-Stop(1).zip.

## Kiểm tra bản vá
- npm ci thành công. Không thêm dependency ứng dụng.
- npm test: 97 chương trình kiểm thử, bao gồm hồi quy của các bản trước và stop-popup-scope-tests.cjs mới.
- Kiểm thử DOM/VM dùng HTML và controller thực: mọi dialog ngoài phạm vi, bao gồm appUpdateBanner, không bị thêm/chuyển nút khi đồng thời có history/subtask/statistics GET đang chờ.
- Mỗi nút có đúng một popup chủ sở hữu cố định; popup logwork chỉ hiện nút khi tiến trình active.
- Biểu đồ: nút ẩn khi chưa tải, hoàn tất, đã ngưng hoặc đóng popup. Hủy truy vấn giữ kết quả trước đó, không hủy thống kê chính; phản hồi trả muộn sau hủy không ghi đè dữ liệu.
- operation-ui-tests, analytics-ui-tests và inline-stop-dialog-tests giữ kiểm tra abort, request ID, unknown-write lock và khả năng hiện nút khi thu gọn filter.
- Không sửa API, lịch làm việc công ty, quy tắc ngày/giờ, OT hoặc migration.

## Giới hạn
Chưa kiểm thử giao diện bằng browser: môi trường không có executable Chromium. DOM/VM không thay thế kiểm chứng bố cục trên Safari/iPhone thực tế.

Chưa tạo/sửa/xóa worklog trên Jira production; chưa push/deploy Vercel. Source static + Node API không có build command riêng. Không chạy SQL production.
