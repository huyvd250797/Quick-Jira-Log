# V1.50.16 — Compact Summary & Targeted Recovery

- Ba thẻ Tổng hợp nhỏ gọn hơn trên PC và mobile. Số giờ PC tối đa 30px, giảm khoảng đệm và giữ chữ đậm, màu OT riêng.
- Thiếu worklog/task hoặc Jira cắt kết quả vẫn chặn tổng cuối. Hiện từng khoảng ngày gặp lỗi, các mã task bị ảnh hưởng khi có, và số task/worklog xác định được. Nếu Jira không trả số bị thiếu thì ghi chưa xác định, không suy đoán.
- Đủ worklog nhưng chưa xác minh OT vẫn hiện tổng giờ. Phần Chưa xác định OT được ghi riêng, không gán thành giờ thường hoặc OT. Thiếu metadata/loại công việc giữ giờ trong nhóm Chưa xác định.
- Nút Tải lại phần gặp lỗi đọc lại riêng các khoảng ngày có lỗi/thiếu hoặc cần xác minh. Giữ các trang đã hoàn tất trong cùng tài khoản, kỳ, chế độ và revision lịch sử. Chuyển kỳ/tài khoản hoặc log/sửa/xóa làm thay đổi revision thì tạo lượt mới. Nút ↻ vẫn tải mới toàn bộ.
- Giữ loading % đến khi toàn bộ phần đã xử lý. Chỉ hiện tổng khi đã đủ worklog, cảnh báo riêng nếu phân loại còn chưa xác minh.
- Không cần chạy migration mới. Biến môi trường không đổi. Cập nhật toàn bộ source rồi tải lại các tab/PWA.
- Giữ media và API timesheet nhanh hiện tại. Kiểm tra local dùng Jira giả lập, chưa xác minh bằng tài khoản production đang gặp lỗi.
- Source đã đóng gói, chưa push GitHub/deploy Vercel.

# V1.50.15 — Complete Summary & Loading Progress

- Tổng hợp theo Tuần, Tháng, Năm chỉ hiển thị số giờ và biểu đồ sau khi toàn bộ các phần đã tải và kiểm tra đầy đủ.
- Thanh loading riêng hiển thị phần trăm theo số phần đã xử lý. Kỳ năm ghi số tháng đã tải. Chưa hoàn thiện chỉ tối đa 99%; hoàn tất đầy đủ mới lên 100%.
- Kết quả xuất hiện đồng thời khi hoàn tất, thanh loading tự ẩn sau 0,9 giây. Các lần lọc dự án tiếp theo không phát lại thanh loading.
- Lỗi hoặc dữ liệu bị cắt/thiếu/không xác minh OT thì báo rõ và cho phép Tải lại bằng nút ↻, không hiển thị tổng một phần như kết quả cuối.
- Refresh khi đang mở modal chi tiết giữ dữ liệu cũ của modal kèm thông báo đang cập nhật, không đưa kết quả từng phần vào chi tiết.
- Giữ truy vấn timesheet nhanh theo tháng và cache trong phiên tối đa 2 phút của V1.50.14. Bấm ↻ bỏ qua cache. Không cần chạy migration mới.
- Cập nhật toàn bộ source rồi tải lại tab/PWA để nhận cache giao diện mới. Không thay đổi env, ảnh/video hoặc cơ chế ghi logwork.
- Kiểm tra local với Jira giả lập. Chưa push GitHub/deploy Vercel.

# V1.50.14 — Faster Yearly Summary

Tăng tốc Tổng hợp theo năm từ baseline V1.50.13.
- Ưu tiên timesheet WorklogPRO theo tháng, lấy worklog của tài khoản hiện tại kèm OT nếu có. Tái sử dụng trình đọc đã xác minh của Thống kê dự án. Không đọc lại toàn bộ lịch sử từng task khi timesheet đầy đủ.
- Chia đúng 12 tháng (bao gồm tháng 2 năm nhuận), hai tháng tải đồng thời. Năm trước chia mỗi 31 ngày có thể đọc lại task ở hai trang lân cận, nay không cắt ngang tháng.
- Hiện kết quả từng phần ngay khi tháng đầu tiên hoàn tất, luôn có nhãn tạm tính trong lúc tiếp tục tải. Mục tiêu hoàn thành và ngày thiếu giờ chỉ được xác nhận sau khi tải xong.
- Bộ nhớ đệm riêng trong phiên trình duyệt tối đa 2 phút cho dữ liệu năm đầy đủ. Bấm Làm mới để đọc Jira lại ngay. Log/sửa/xóa trong app tiếp tục xóa cache hiện có. Thay đổi từ Jira hoặc người dùng khác có thể cần Làm mới để thấy ngay.
- Nếu timesheet không có quyền, không hỗ trợ hoặc sai dữ liệu, dùng trình đọc lịch sử cũ. Nếu OT thiếu thì đọc bổ sung, nếu vẫn chưa xác minh thì báo tạm tính. Không bỏ giờ chỉ để giảm thời gian.
- Không cần chạy migration mới. Giữ biến môi trường, ảnh/video và các chức năng logwork hiện có. Cập nhật toàn bộ source và tải lại các tab/PWA.
- Đã kiểm tra local bằng Jira giả lập. Tốc độ thật phụ thuộc Jira, mạng và quyền timesheet. Chưa push/deploy.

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
- Đề xuất V1.50.17 — Live Jira Performance Diagnostics. Đo riêng thời gian chờ Jira, thời gian ghi và bước xác minh để xác định nguyên nhân chậm. Chưa triển khai.
