# Xác minh V1.50.17

- npm test hồi quy ứng dụng.
- summary-resume-tests.cjs đọc 3.500 task từ 2.105 task chính và 1.500 task bổ sung có giao nhau. Không cắt ở trần cũ; loại trùng. Lỗi tại task thứ tư giữ ba task đầu, lần tiếp theo không đọc lại discovery hoặc ba task đã xong.
- Kiểm tra chia tháng thành các khoảng <=7 ngày sau timeout giả lập, khoảng con liên tục phủ đủ tháng và không đọc lại phần hoàn tất.
- Task có 1.001 worklog, lỗi ở offset 1.000: retry chỉ đọc offset đó, giữ đúng tổng 1.001 giây.
- Từ chối trang lặp và phiên đã ngưng/đổi. Tổng thay đổi không được xem là đủ dữ liệu.
- summary-page-tests.cjs gọi HTTP qua API app với Jira giả lập. Quyền/session/đầu vào, ngày giờ/seconds, các phase, timesheet không hỗ trợ không gọi ngay fallback, timesheet timeout chỉ 1 upstream attempt và trả 504 riêng. Deadline thực abort trước timeout đơn lẻ.
- Chromium 1440, 390 và 320 px. Tổng năm, hai biên/năm nhuận, filter/detail, OT warning, giữ các tháng đã xong, retry chỉ trong tháng lỗi, adaptive split sau 504 giữ tổng đúng.
- API khác và luồng ghi logwork giữ nguyên. Media/migrations không đổi. Không đo tốc độ production hoặc iPhone thật.
