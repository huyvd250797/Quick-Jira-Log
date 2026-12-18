# V1.50.3 — Release validation

Nguồn: Quick-Jira-Log-V1.50.2-Scoped-Stop-Controls.zip (ZIP Boss đính kèm).

## Kiểm thử
- npm ci thành công; Node24. Không thêm dependency.
- npm test gồm 97 chương trình trước và 4 chương trình mới: tổng 101, tất cả đều đạt trong lượt kiểm tra cuối.
- logwork-speed-tests.cjs: fixture 121 issue giảm 121 individual reads thành 3 batch + 3 fallback; cùng occupied ranges; vẫn lọc tác giả/ngày Việt Nam, chờ metadata hợp lệ, đọc mới lần sau, fallback khi thiếu/truncated/malformed và fail closed khi không đọc được issue cần kiểm tra. Subtask cap25, 231 kết quả, concurrency≤3, thứ tự/unique/missing page/progress được kiểm tra.
- logwork-speed-http-tests.cjs: HTTP handler log đơn/Bulk thực + Jira giả lập, worklog batch thực đi qua search fields; không cần từng issue khi field đầy đủ. ExactPlan bị trùng dữ liệu mới trên server trả409 và không ghi. GET subtask thực truyền NDJSON progress trước result, hoàn tất100%. Mọi Jira response được mock, không có ghi production.
- logwork-progress-ui-tests.cjs: progress log đơn/Bulk tăng đơn điệu, success100 rồi đóng1s; unknown warning không tự đóng; default/reset auto off; tải subtask theo event và giữ danh sách khi refresh lỗi.
- batch-save-speed-tests.cjs chạy hàm save thực trong VM: một request atomic bỏ audit client lặp; nhiều ngày vẫn đợi toàn scope preflight trước ghi. Jira đã xác nhận thì finish/unlock trước lượt tải lịch bị giữ pending.
- Bộ cũ giữ kiểm tra phân quyền, CSRF, ngày/giờ, 8h, nghỉ trưa, exact-plan stale conflict, OT readback/rollback, idempotency, hủy và kết quả chưa rõ, thống kê và lịch công ty.
- Syntax, version, unique HTML IDs, static assets và ZIP/source bytes kiểm tra trước bàn giao. Migration giữ nguyên byte so với nguồn.

## Giới hạn
Chưa đo latency trên Jira công ty và chưa ghi dữ liệu Jira thật. Fixture về số request không tương đương cam kết số giây. Fast path chỉ dùng được khi Jira cấp trường worklog đầy đủ; các trường hợp còn lại tiếp tục đọc đầy đủ.

Đã chuẩn bị browser test chặn toàn bộ non-local network và dùng dữ liệu fixture cho PC1440/mobile390/320. Chưa chạy được vì /usr/bin/chromium chỉ là wrapper, /usr/lib/chromium/chromium không tồn tại. Không tuyên bố đã xác minh bố cục bằng browser/Safari thực.

Không chạy Vercel production build vì source static + Node API không có script build riêng. Chưa push/deploy, chưa chạy SQL production. Không cần migration mới.
