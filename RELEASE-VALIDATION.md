# Xác minh V1.50.14

- npm test cho hồi quy toàn ứng dụng.
- tests/summary-fast-tests.cjs dùng HTTP thật với API app và upstream Jira giả lập. 1.001 worklog đọc trong tối đa 5 lượt gọi, không đọc worklog từng task/OT từng dòng khi timesheet đủ. Giữ giây, author, ngày/giờ Việt Nam, loại công việc, OT. Timesheet không hỗ trợ quay về trình đọc đầy đủ.
- tests/stats-timesheet-tests.cjs xác minh schema, thiếu metadata, trùng ID, sai author, từ chối quyền, khoảng tháng, unknown OT.
- tests/browser/summary-year.cjs ở 1440, 390, 320 px. Số liệu tạm tính hiện trước khi tải đủ. Tổng năm, lọc dự án, chi tiết, biên năm, năm nhuận, chuyển tháng và cảnh báo partial.
- Kiểm tra cú pháp JS, ZIP CRC. Không kiểm tra tốc độ Jira production hoặc iPhone thật. Không push/deploy.
