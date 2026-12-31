# Xác minh V1.50.24

- npm test toàn bộ hồi quy, bổ sung calendar-speed-tests.
- Fixture nguồn chậm/nhanh xác nhận nguồn nhanh thắng, nguồn chậm bị hủy; nguồn ưu tiên trả nhanh không gọi nguồn còn lại, nguồn ưu tiên chậm được bổ sung nguồn khác sau 250ms; stop hủy cả hai.
- Cache task kiểm tra cùng người đọc một lần, tài khoản khác không dùng chung, invalidate/force/revision đọc lại. Cache tháng -> tuần kiểm tra không thêm request.
- Timesheet probe không hỗ trợ không khởi động legacy scan. Giữ kiểm tra 551 task và 2.501 task/phân trang, không cắt kết quả.
- Browser 1440/390/320 kiểm tra loading ẩn lưới và tổng giờ, lịch tháng/OT/check tròn, chi tiết và form sửa, retry/stop/close, pointercancel và phản hồi muộn.
- Media và migration giữ nguyên. Chưa kiểm thử production/thiết bị iPhone thật, chưa push/deploy. Không coi fixture là benchmark Jira thật.

# Kiểm tra riêng lịch tuần V1.50.23

- API tuần cho cả cá nhân/người khác bỏ qua timesheet probe và đọc trực tiếp đủ fixture 551 task.
- Browser kiểm tra lúc mở tuần đang chờ phản hồi: lưới và tổng giờ đều ẩn. Yêu cầu tuần/tháng đều đi nhánh legacy trực tiếp.

# Xác minh V1.50.23

- Bộ hồi quy npm test trên source nâng cấp, kiểm tra bổ sung adapter OT.
- API fixture xác nhận kỳ tháng legacy đọc trực tiếp đủ 551 task, không gọi timesheet, không trả yêu cầu chia nhỏ bắt buộc; kiểm tra phân trang 2.501 task giữ nguyên.
- Adapter OT khử trùng ID, giữ giá trị đã biết, không suy dữ liệu chưa xác nhận.
- Chromium 1440/390/320 px kiểm tra trong lúc đang tải cả lưới và tổng giờ đều ẩn; tải thành công mới hiện. Giữ stop/close, retry phần lỗi, edit-return, OT/check tròn và cancellation drag.
- Giới hạn: nguồn Jira giả lập, chưa benchmark Jira production hoặc thiết bị iPhone thật. Không khẳng định thời gian tải cụ thể.

# Xác minh V1.50.22

- npm test hoàn tất bộ hồi quy, bổ sung calendar-reliable-tests, calendar-fast-api-tests và calendar-pagination-tests.
- Calendar reader kiểm tra chia qua tháng/năm, hai request đồng thời, giữ phần thành công, thử lại, hủy và cô lập account/revision, không xác nhận tổng khi thiếu dữ liệu.
- API self/viewer giả lập 551 task, xác minh bỏ giới hạn 500, lọc đúng tác giả/OT. Nguồn nhanh không đọc từng worklog task.
- Ba nhánh discovery đọc thực tế trong fixture đủ 2.501 task/26 trang, từ chối tổng thiếu hoặc trang lặp. Worklog phân trang strict kiểm tra đủ dữ liệu.
- Chromium 1440/390/320 px, lưới tháng không tràn ngang, giờ thường/OT/check tròn, nhãn lễ sáng/chiều, đóng form sửa quay lại bottom sheet, light/dark, retry không đọc lại ngày đã thành công, stop/close bỏ phản hồi muộn và hủy pointer gesture không khóa sót.
- Cập nhật hai fixture cũ cho dependency model lịch tháng và AbortSignal môi trường trình duyệt. Giữ các xác nhận nghiệp vụ cũ.
- Hồi quy ghi logwork/ranh giới dừng, lịch công ty, summary và theme giữ nguyên. Media giữ nguyên byte từ V1.50.21. Không có migration mới.
- Chưa kiểm thử tải Jira/Supabase production hoặc thiết bị iPhone thật, chưa push/deploy. Không dùng kết quả fixture làm cam kết thời gian production.

# Xác minh V1.50.21

- npm test kiểm tra hồi quy toàn bộ ứng dụng.
- Chromium 1440/390 px, HuyVD và tài khoản thường, switch cùng component thông báo 52x32, dùng bàn phím, kiểm tra light/dark, giữ scroll, quyền và bật/tắt khôi phục lịch cá nhân.
- Clock cố định 25/12/2026, lịch Giáng sinh tùy chỉnh đã hết hạn không tự áp lại lịch lễ mặc định. Kiểm tra cả lịch cá nhân và lịch chung có fallback cũ.
- API chấp nhận dữ liệu cũ nhưng chuẩn hóa fallback về plain. Không có migration mới. Giữ media nguyên byte từ V1.50.20.
- Kiểm thử local, API Jira giả lập và PGlite. Chưa triển khai hoặc chạy trên dịch vụ production.

# Xác minh V1.50.20

- npm test hoàn tất toàn bộ hồi quy.
- Kiểm tra API applyShared true/false, tương thích config cũ, từ chối kiểu dữ liệu sai và quyền HuyVD phía server.
- Chromium 1440 và 390 px, hai tài khoản HuyVD/người dùng thường. Kiểm tra mọi người chỉnh được lịch, chỉ HuyVD thấy công tắc, bật/tắt hai vòng khôi phục lịch cá nhân, lưu riêng không POST lịch chung, giữ bản nháp, giữ scroll và xung đột revision.
- Giữ nguyên media và migration 010. Không có migration mới.
- Kiểm thử Jira giả lập và PGlite cục bộ. Chưa kiểm thử Jira/Supabase production, chưa push hoặc deploy.

# Xác minh V1.50.19

- npm test hoàn tất bộ hồi quy ứng dụng.
- shared-theme-tests.cjs kiểm tra API, quyền HuyVD, xác minh lại danh tính, revision xung đột, lịch và ranh giới ngày/giờ.
- Migration 010 chạy thực tế trong PGlite hai lần, kiểm tra lưu, xung đột, từ chối quyền anon.
- browser/shared-themes.cjs chạy Chromium 1440 và 390 px với HuyVD và tài khoản thường, kiểm tra quyền hiển thị, áp dụng lịch chung, lưu nhiều lần vẫn mở, giữ scroll và chặn ghi đè revision từ tab khác.
- Thay seasonal-ui-tests.js trong npm test bằng shared-theme-tests.cjs phù hợp lịch dùng chung mới. Giữ các bài hồi quy khác.
- Media giữ nguyên từ ZIP rollback. Chưa kiểm thử Jira/Supabase production, chưa push/deploy.

# Xác minh V1.50.15

- npm test cho hồi quy ứng dụng.
- Chromium 1440, 390 và 320 px. Giữ phản hồi tháng chậm, xác nhận không lộ số liệu trước khi tải hết. Thanh đo có aria-valuenow 1–99 trong lúc tải.
- Thành công đầy đủ mới hiện tổng, tiến độ 100% và tự ẩn.
- Partial và lỗi không hiển thị tổng, không báo 100%, tải lại khôi phục được.
- Tổng năm, bộ lọc dự án, chi tiết, năm trước/sau/hiện tại, biên năm và năm nhuận. Quay lại tháng vẫn đúng tổng.
- Giữ trình đọc nhanh, API/migrations/media byte giống V1.50.14.
Không đo với Jira production hoặc iPhone thật, chưa push/deploy.
