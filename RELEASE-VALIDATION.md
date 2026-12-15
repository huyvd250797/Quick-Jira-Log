# V1.50.1 — Release validation

Baseline: Quick-Jira-Log-V1.50.0-Fast-Timesheet-Queries-and-Safe-Stop(1).zip.

## Đã kiểm tra
- npm ci thành công (18 packages); Node24. Không thêm dependency ứng dụng.
- npm test thành công, gồm bộ hồi quy V1.50.0 và 5 chương trình mới: tổng 96 chương trình. Sau chỉnh guard dữ liệu nền thiếu/sai, form sửa và batch preview, chạy lại calendar-save-fast-ui-tests.cjs và correction-save-fast-ui-tests.cjs thành công.
- month-fast-load-tests.js: giữ full OT pending bằng gate, scope calendar-preflight và month overview vẫn trả kết quả; không gọi thêm OT trong preflight. Cache scope mới không làm nhiễm cache lịch/dashboard đầy đủ; manual refresh vẫn bỏ cache. Thời gian fixture không đại diện Jira thực.
- calendar-save-policy-tests.cjs: unique ngày, tối đa hai read đồng thời, lỗi/đổi tài khoản chặn trước ghi; nhận diện thay đổi tổng giờ; guard tài khoản/kỳ/sequence/revision/nháp/đang lưu/chỉ đọc/đóng popup.
- calendar-save-fast-ui-tests.cjs dùng hàm save thực trong VM: Jira xác nhận thì giữ block và mở khóa trước lượt reload bị giữ pending; không chờ full-view reload, không tải dashboard cho đổi giờ cùng ngày; không xóa dữ liệu đã xác nhận khi invalidation; background không ghi đè nháp mới và không dùng payload thiếu/sai; kết quả ghi chưa rõ giữ nháp và không auto retry.
- correction-save-fast-ui-tests.cjs dùng saveCorrection và invalidateHistoryCache thực trong VM: form sửa trên lịch cập nhật timestamp/giây đã xác minh, giữ OT không đổi, xóa cache nhưng giữ dữ liệu hiển thị, không chờ reload, default invalidation của các caller cũ không đổi.
- calendar-correction-speed-tests.cjs qua HTTP/session/handler thật với Jira giả lập: GET theo ID trước sửa + readback sau sửa, không đọc danh sách 1.000 worklog để tìm dòng hiện tại; invalidation một lần; author/stale vẫn chặn PUT. Giờ không đổi trong fixture nên không thay thế test guard/trùng giờ.
- inline-stop-dialog-tests.cjs dùng current/sync của loading-feedback thực trong VM: popup logwork tự giữ lớp modal, không bị loading dialog thứ hai phủ lên; lượt ghi khác vẫn có bảo vệ. Nút thống kê ở ngoài form filter nhưng trong header popup; CSS ngưng dùng normal flow.
- operation-ui-tests.cjs: parent của nút ngưng log luôn là action row trong popup, nút query trong container popup; vẫn kiểm tra abort, request ID, khóa kết quả chưa rõ và mở khóa có chủ ý.
- calendar-edit-tests.js, calendar-swap-tests.js, correction-overtime-tests.js, calendar-split tests: author/stale/window/overlap, OT/comment/exact seconds, native form fallback/readback, swap/parking, rollback và unknown/replay giữ nguyên.
- Calendar viewer fixture bổ sung GET một worklog để thử đường đọc mới, vẫn xác nhận sửa/xóa worklog người khác bị 403 và không có remote write. Không bỏ hoặc nới assertion phân quyền.
- JS syntax và HTML/static assets/ZIP integrity được kiểm tra trước đóng gói.

## Giới hạn
Chưa đo trên Jira công ty; chưa tạo/sửa/xóa Jira production. Không tuyên bố lưu trong số giây cố định. WorklogPRO native fallback và kiểm tra ghi vẫn có thể chậm theo server.

Chưa chạy visual browser hoặc touch trên máy thật: môi trường thiếu executable Chromium. DOM/VM không thay thế kiểm chứng bố cục Safari/iPhone.

Không chạy Vercel production build (source static + Node API không có build command riêng); chưa push/deploy. Không chạy SQL production.

## Triển khai
Không có migration mới từ V1.50.0. Giữ migration 009 và env hiện tại, deploy source/cập nhật PWA. Không tạo TXT SQL mới và không reset database.
