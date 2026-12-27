# Xác minh V1.50.18

npm test hồi quy. summary-speed-tests.cjs xác minh giảm đọc lặp giữa hai tháng, batch metadata, bounded parallelism và chính xác tổng giờ.
summary-page-tests.cjs xác minh raw page chỉ dùng một upstream call, metadata batch trả đúng loại và response có bộ đếm.
stats-timesheet-tests.cjs/stats-overtime-tests.js giữ xác minh author, schema, permission, ID/BOOL OT, fallback.
Browser summary-year.cjs tại 1440, 390, 320 px xác minh năm, tháng, partial/error, retry tháng lỗi, adaptive timeout, OT-only và không hiện số trước hoàn tất.
Không thử trên tài khoản Jira production hoặc thiết bị iPhone thật. Không dùng số thời gian fixture như cam kết tốc độ thực.
