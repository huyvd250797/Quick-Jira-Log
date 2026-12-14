# V1.49.0 — Release validation

Baseline: Quick-Jira-Log-V1.48.5-Automatic-Lunch-Break-Logwork-Split(2)(1).zip.

## Đã chạy
- npm ci thành công, 18 packages; không thêm dependency ứng dụng.
- npm test thành công, exit 0: 84 chương trình kiểm tra, gồm bộ hồi quy hiện có và hai bộ analytics mới.
- project-stats-tests.js: HTTP/session/API thật với Jira giả lập; lọc tác giả thực tế không phân biệt hoa/thường; giữ cursor/IDs phân trang cho cả worklog bị lọc; tác giả không có log trả 0; từ chối định danh chứa ký tự điều khiển; metadata parent/custom Sub-task Type; quyền lỗi/mất phiên và chỉ đọc.
- analytics-tests.cjs: khử trùng worklog; mục tiêu nghỉ/làm theo lịch; OT không bù giờ thường; dư ngày khác không bù thiếu; chưa rõ OT/ngày tương lai không kết luận thiếu; nhóm cha/type; kỳ trước tương đương số ngày đã trôi qua; giới hạn đối soát từng ngày rõ ràng.
- analytics-ui-tests.cjs (DOM fixture, không phải trình duyệt): lọc người/project/KPI; ẩn/hiện bộ lọc; đổi báo cáo; drilldown; escape HTML; handoff form sửa giữ ngày/giây/start ISO; audit ngày nghỉ; tải kỳ trước giữ author/filter; chặn Escape; dọn dữ liệu khi đổi tài khoản.
- jira-create-ui-tests.js (DOM fixture): tạo subtask xác nhận giữ receipt, Logwork ngay đọc lại issue và điền đúng key/project; unknown không cho log; giữ an toàn review/cancel/continue/create hiện có.
- node --check cho các JS sửa đổi; kiểm tra HTML không trùng ID, đủ script/style, một cặp đóng body/html.

## Chưa xác minh
- tests/browser/analytics.cjs đã bổ sung nhưng chưa chạy được: /usr/bin/chromium chỉ có launcher, thiếu /usr/lib/chromium/chromium. Tải Chromium bằng Playwright bị HTTP 403. Vì vậy chưa có kiểm chứng visual/layout/gesture trên Chromium, Safari hoặc iPhone thật.
- Chưa chạy Jira production, không tạo/sửa worklog hoặc subtask trên Jira thật khi test.
- Source static + Node API không có production build command riêng; không tuyên bố đã chạy Vercel production build. Chưa push/deploy.

## Triển khai
Không cần SQL migration hoặc biến môi trường mới. Dùng cấu hình Vercel cũ. Chạy lại thống kê để có metadata task cha/Sub-task Type mới thay vì dùng checkpoint bản cũ. Dữ liệu từng phần được đánh dấu tạm tính; quyền nhìn thấy Jira và Browse Users vẫn áp dụng.
