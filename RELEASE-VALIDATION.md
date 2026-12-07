# V1.48.5 — Validation

PASS npm test toàn bộ bộ kiểm tra hồi quy trên Node24, dependency cài bằng npm ci.
PASS tests/lunch-entry-tests.cjs: bảng trường hợp 15 phút, bảo toàn tổng phút, exact start, thiếu chỗ, giờ trưa không hợp lệ, trùng worklog, linked preview và move nhóm3h sang13:30 trở thành một đoạn.
PASS tests/calendar-edit-tests.js qua HTTP/session/handler thật, Jira giả lập: 08:00+8h có hai worklog4h đúng khung, retry cùng requestId không tạo trùng; 11:30+1h thành30m+30m; kiểm tra rollback/readback, OT và giữ nguyên giây của chỉnh sửa cũ.
Test cũ từ chối tất cả exact entry qua trưa được cập nhật theo hành vi mới; không bỏ test chống overlap hoặc outside windows.
Chưa chạy visual browser hoặc Jira production. Source static + Node API không có build command riêng; chưa push/deploy. Không cần migration mới.
Giới hạn mô hình: một nhóm bản nháp kéo/gộp trước xác nhận; sau lưu Jira giữ hai worklog riêng, không có nhóm persisted tự gộp sau refresh.
