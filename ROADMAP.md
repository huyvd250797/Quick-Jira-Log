# V1.50.18 — Faster Summary & Shared Reads

- Luồng dự phòng đọc hai task song song trong mỗi khoảng, giới hạn tối đa bốn request đọc qua bộ điều phối dùng chung cho cả lượt thống kê. Khi nhận HTTP 429/503 giảm còn một; chỉ thử lại một lần lỗi tạm thời khi Retry-After cho phép (tối đa 3 giây).
- Metadata task lấy theo nhóm tối đa 100. Các trang worklog thô của tài khoản đang đăng nhập được dùng chung giữa các tháng trong cùng lượt đọc, sau đó lọc ngày ở client. Không bỏ trang, không bỏ giây hoặc suy đoán author.
- OT xác minh theo nhóm tối đa 25 ID chưa biết. Tái sử dụng kết quả OT đã xác minh và định nghĩa thuộc tính OT (cache schema server 30 giây, riêng theo tài khoản). Mỗi worklog có thể vẫn cần upstream read riêng nếu plugin không cung cấp OT.
- Timesheet đủ giờ nhưng thiếu metadata giữ giờ và cảnh báo phân loại chưa xác định, tránh chuyển toàn bộ sang đọc lịch sử dự phòng. Các lỗi schema/author thực sự vẫn chặn dữ liệu sai.
- Giữ checkpoint trang thành công, phân trang đầy đủ, loại trùng và lỗi quyền/tổng thay đổi như V1.50.17. Chỉ xác nhận đầy đủ khi đã tải đủ.
- Bộ nhớ dùng chung nằm trong phiên tab, cùng tài khoản/kỳ/revision và được tạo mới khi ↻ hoặc dữ liệu bị thay đổi qua app. Dữ liệu Jira sửa ở nơi khác cần làm mới để thấy ngay.
- Đo số request/cache hit/lần retry/thời gian theo phase ở state.summary.performance; response summary-page có performance.totalMs/upstreamCalls/upstreamMs. Bật localStorage quick-jira-log:debug-performance bằng 1 để xem phản hồi performance qua console đã có.
- Kiểm thử 100 task trong hai tháng: 200 lượt đọc trang worklog giảm còn 100, metadata 200 lượt riêng giảm còn 1 batch trong fixture tuần tự; tổng 200 giờ giữ đúng. OT 200 record đi qua 8 request nhóm, không đồng nghĩa chỉ 8 upstream call.
- Không cần migration mới, không có biến môi trường mới. Giữ nguyên media và cơ chế ghi logwork. Push đầy đủ source rồi tải lại tab/PWA sau deploy.
- Chưa push/deploy. Chưa đo trên Jira production. Không cam kết luôn thành công nếu mất kết nối, hết phiên hoặc tài khoản bị từ chối quyền.

# V1.50.17 — Resumable Summary & Timeout Recovery

Tổng hợp Tuần/Tháng/Năm chuyển sang các lượt đọc có phân trang và giữ tiến độ trong phiên.
- Timesheet được chờ tối đa 20 giây/lượt trong ngân sách toàn request 28 giây. Chỉ thử một lần ở lớp đọc này, không tự thử 3 lần rồi đọc dự phòng trong cùng request.
- Timesheet timeout sẽ chia đôi khoảng ngày và đọc tiếp, tối thiểu một ngày. Sai schema chuyển sang trình đọc phân trang dự phòng. Khi không có timesheet, dùng trình đọc task/worklog có phân trang riêng.
- Trình dự phòng đọc tất cả các trang task theo ngày và task bổ sung gần đây, loại trùng rồi đọc tất cả trang worklog của từng task. Không dùng trần 2.000/1.200 task của trình đọc cũ. Lọc author/ngày giờ thật và giữ chính xác giây.
- Mỗi trang có tối đa 100 bản ghi. Trang chậm được giảm kích thước 50/25/10/1 khi thích hợp; lỗi quyền không lặp vô ích. HTTP 429 được giữ để tải lại, không tăng truy vấn khi bị hạn chế.
- Tháng, khoảng con, trang task và trang worklog đã thành công được giữ trong phiên. Tải lại phần gặp lỗi tiếp tục từ vị trí chưa xong, không cộng trùng. Danh sách có tổng thay đổi hoặc trang bị lặp sẽ bị chặn và yêu cầu đối chiếu lại.
- Giữ tối đa hai khoảng đang đọc. Loading % dựa vào các phần đã hoàn tất, mô tả kèm khoảng ngày/task đang đọc.
- Chỉ hiện tổng sau khi đã duyệt đủ các phần. Thiếu quyền, giới hạn phía Jira không phân trang được hoặc lỗi còn tồn tại vẫn báo rõ và giữ phần thành công để tải lại.
- Thiếu xác minh OT/loại công việc vẫn giữ tổng giờ và nhóm chưa xác định. Không suy đoán OT. API chỉ đọc dữ liệu tài khoản hiện tại trong phạm vi Jira cho phép.
- Nút ↻ tải lại toàn bộ. Đổi tài khoản/kỳ/revision sau log hoặc sửa dữ liệu tạo lượt mới. Checkpoint và cache là trong bộ nhớ tab, tải lại trang sẽ mất checkpoint.
- Không cần migration mới, không có env mới. Cập nhật đầy đủ source rồi tải lại các tab/PWA.
- Đã kiểm tra bằng Jira giả lập. Chưa xác minh trên tài khoản production gặp lỗi, chưa push/deploy.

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
- Đề xuất V1.50.19 — Performance Diagnostics UI. Đo riêng thời gian chờ Jira, thời gian ghi và bước xác minh để xác định nguyên nhân chậm. Chưa triển khai.
