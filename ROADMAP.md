# V1.50.13 — Yearly Summary

Bổ sung kỳ Năm trong Tổng hợp bên cạnh Tuần và Tháng.
- Chọn Năm để đọc toàn bộ worklog từ 01/01 đến 31/12 của năm chứa ngày đang chọn. Chọn một ngày thuộc năm khác để đổi năm.
- Mũi tên lùi/tiến đổi một năm; Hiện tại trở về năm hiện tại. Ngày 29/02 chuyển sang năm thường được giữ ở 28/02.
- Tổng giờ thường, OT, tổng giờ, mục tiêu theo lịch công ty, dự án, Sub-task Type và modal chi tiết dùng cùng kỳ năm.
- Đọc các khoảng liên tiếp tối đa 31 ngày, tối đa hai lượt đồng thời. Lỗi/thiếu dữ liệu tiếp tục hiển thị cảnh báo hoặc tạm tính. Năm có nhiều dữ liệu có thể mất thời gian tải lâu hơn tháng.
- Không cần chạy migration mới. Cấu hình môi trường giữ nguyên. Cập nhật đầy đủ source lên GitHub/Vercel và tải lại tab/PWA để nhận phiên bản mới.
- Giữ giao diện màu, media và cơ chế logwork của V1.50.12. Chưa push/deploy. Kiểm tra local với Jira giả lập.

# V1.50.12 — Global Theme & Instant Logwork Feedback

- Xác nhận logwork đổi ngay sang “Đang logwork…” với vòng xoay, khóa nút và chặn click/Enter lặp. Áp dụng Log đơn, Log & Next, xác nhận Bulk và lịch xem trước.
- Màu chủ đề dùng chung cho màn Tra cứu, Thống kê dự án, Tổng hợp, Lịch, form, bộ lọc, Cài đặt và popup trong cả chế độ sáng/tối. Giữ màu ý nghĩa trạng thái Jira, lỗi/cảnh báo/thành công và màu phân biệt dự án.
- Giữ ảnh, video và hiệu ứng V1.50.11. Không dùng bộ 17 ảnh/clip preview đã hủy.
- Giữ chuẩn bị 0–79%, cho phép ngưng trước khi ghi. Khóa Ngưng từ 80%, hoàn tất 100% sau xác nhận dữ liệu.
- Không cần chạy migration mới. Cập nhật toàn bộ source và tải lại các tab/PWA để nhận CSS/script và cache mới.
- Kiểm tra local bằng Jira giả lập, chưa ghi Jira sản xuất. Không có thay đổi API/database.

# Quick Jira Log

- V1.50.11 — Safe Logwork Submission. Hoàn thành chuẩn bị dưới 80%, khóa Ngưng trước khi ghi, tiến độ theo giai đoạn và xử lý cảnh báo lưu một phần.

- V1.50.10 — High Resolution Seasonal Motion. Hoàn thành phục dựng chín bộ ảnh nguồn rộng hơn 2100 px, ảnh/video 1536 × 536 ở 60 fps cho cả hai chế độ, giữ nhịp 12/16 giây.

- V1.50.9 — Unified Seasonal Motion. Hoàn thành áp dụng chín bộ ảnh và hiệu ứng mới cho chế độ tối, chuyển chế độ không phát lại video.

- V1.50.8 — Gentle Motion & Christmas HD. Chín chủ đề sáng, hiệu ứng 60 fps và hai ảnh Giáng sinh độ phân giải cao.
- V1.50.7 — Christmas & Smooth Motion. Giáng sinh hai chế độ và tối ưu chuyển động Vía Thần Tài, Ông Công Ông Táo.
- Đề xuất V1.50.14 — Live Jira Performance Diagnostics. Đo riêng thời gian chờ Jira, thời gian ghi và bước xác minh để xác định nguyên nhân chậm. Chưa triển khai.
