# Xác minh V1.50.13

- Hồi quy npm test.
- Chromium tại 1440, 390, 320 px. Mở Tổng hợp, chọn năm, kiểm tra tổng xuyên tháng và hai biên 01/01, 31/12. Loại dữ liệu ngoài năm.
- Lọc dự án, modal chi tiết và phạm vi năm, chuyển năm trước/sau/hiện tại, 29/02, quay lại tháng, cảnh báo thiếu dữ liệu.
- Mọi request đọc tối đa 31 ngày, giữ hai worker, không gửi request nguyên năm vượt giới hạn API.
- Không kiểm tra với Jira sản xuất hoặc iPhone thật. Không tạo worklog trong lần nâng cấp này.
