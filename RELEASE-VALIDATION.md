# V1.50.0 — Release validation

Baseline: Quick-Jira-Log-V1.49.0-Worklog-Analytics-and-Quick-Log(1).zip.

## Đã chạy
- Node v24.24.0; npm ci thành công (18 packages). Không thêm dependency ứng dụng.
- npm test toàn bộ thành công, exit 0: 91 chương trình kiểm tra, gồm bộ hồi quy V1.49.0 và 7 bộ fast/stop/SQL mới.
- stats-timesheet-tests.cjs qua HTTP/session/API thật, Jira giả lập: user/project/all-project plan, chia tháng, author identity, ngày Việt Nam/padding, parent/custom Sub-task Type, batch metadata chỉ result keys, OT có sẵn/unknown, malformed/duplicate/missing records, permission/unsupported fallback, auth và validation. Fixture 1.000 worklog có sẵn OT dùng tối đa 5 lượt gọi Jira; không gọi từng worklog. Đây là request-count benchmark, không phải số giây thực tế.
- stats-fast-ui-tests.cjs (DOM fixture): chạy timesheet không quét toàn bộ issues, ghép một issue qua nhiều trang không nhân đôi giờ, bỏ đối chiếu OT đã biết, checkpoint/khôi phục kết quả không gọi lại, thử lại đúng trang thất bại, stop lập tức giữ dữ liệu tạm tính và giải phóng task.
- operation-cancel-tests.cjs: abort GET truyền vào Jira không tự retry; dừng checkpoint ghi sau cancel/disconnect; owner isolation; API ngưng yêu cầu đăng nhập, origin hợp lệ và request ID hợp lệ.
- cancel-rollback-tests.cjs qua HTTP handler thật: batch 6 đoạn, dừng sau khi 4 đoạn đang gửi; hai đoạn còn lại không POST, bốn đoạn vừa tạo được rollback, không chuyển trạng thái. Khi giả lập rollback thất bại, giữ resultUnknown và đúng remaining IDs, không báo chưa ghi gì.
- operation-ui-tests.cjs (DOM fixture): nút ngưng ở trong modal/loading shield, kết hợp signal caller, abort GET/write, gửi đúng request ID, ngưng xếp batch, khóa phiên sau kết quả chưa rõ và xác nhận kiểm tra Jira để mở khóa. Loading guard cho phép thao tác nút ngưng.
- cancel-store-tests.cjs: giả lập hai instance độc lập dùng Supabase chung, chỉ dùng server secret và hash định danh; cancel của một người không ảnh hưởng người khác.
- cancel-sql-tests.cjs chạy PostgreSQL qua PGlite: migration 009 additive/idempotent, expiry/cleanup, owner isolation, validate ID/hash, RLS/private table và chỉ service_role có execute RPC.
- Các bộ kiểm tra ngày nghỉ/lịch công ty, OT native/readback, idempotency, rollback, calendar split, biểu đồ, tạo subtask và quyền/xác thực trước đó đều được chạy trong npm test.
- node --check các JS sửa đổi; HTML không trùng ID, đủ scripts/styles, đúng cặp đóng body/html. ZIP được đối chiếu source và CRC trước bàn giao.

## Giới hạn xác minh
- Chưa đo tải hoặc xác minh endpoint/tốc độ trên Jira công ty; WorklogPRO versions/permissions có thể khác fixture. API không hỗ trợ sẽ báo lý do và chuyển reader đầy đủ; không đảm bảo mọi phạm vi luôn nhanh.
- Chưa chạy visual browser: môi trường có launcher Chromium nhưng thiếu binary; lần chuẩn bị Chromium trước đó bị HTTP 403. DOM fixture không thay thế kiểm chứng layout/Safari/iPhone.
- Không tạo/sửa/xóa worklog trên Jira production khi test. Rollback được thử trên Jira giả lập qua handler thật.
- Không chạy migration trên Supabase production. Không push/deploy. Source static + Node API không có production build command riêng.

## Triển khai và stop semantics
Chạy migrations/009_operation_cancellation.sql (TXT riêng cùng nội dung) trên Supabase trước deploy. Không cần chạy lại migration cũ hoặc reset DB. Dùng lại SUPABASE_URL và server secret hiện tại; Redis có sẵn được ưu tiên khi cấu hình.

Stop không thu hồi được POST đã tới Jira. App ngưng chờ/gửi các nhóm tiếp theo; server kiểm tra shared flag trước phần tiếp theo khi kết nối/kho tín hiệu sẵn sàng. Chờ các lượt đang gửi có ID để đối chiếu/rollback trong scope hiện có. OT của worklog đã tạo vẫn được xác minh, tránh để lại dữ liệu sai. Nếu không biết kết quả, app khóa gửi tiếp và giữ cảnh báo cần kiểm tra Jira. Nếu chưa đồng bộ được tín hiệu ngưng giữa instance, app báo kiểm tra migration/Jira thay vì tuyên bố server đã dừng hoàn toàn.
