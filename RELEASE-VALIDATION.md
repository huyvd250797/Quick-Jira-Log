# V1.48.0 — Release validation

PASS: npm test toàn bộ chuỗi hồi quy nền + picker mới.
PASS bổ sung sau thay đổi cuối: subtask-quick-tests.cjs, subtask-suggestions-tests.cjs, subtask-breadcrumb-tests.cjs, jira-search-tests.js, jira-type-icon-tests.js, jira-create-ui-tests.js.
PASS syntax: subtask-quick.js, lib/subtask-picker.js, handlers/jira-search.js.

Tests mới kiểm tra giới hạn10, ghim độc lập, chuyển dữ liệu cũ, escape HTML, xóa/hoàn tác, kết quả tìm không có xóa, dự án, kết quả cũ đổi tài khoản, mã tiền tố, viết tắt, exact hit, link Jira, chặn injection/offset, bỏ subtask, breadcrumb Epic Link thật và thiếu quyền cấp trên.

Giới hạn: chưa tạo/đọc thử trên Jira production, chưa chạy trình duyệt thực để kiểm tra swipe, popover/bottom sheet và bố cục PC/mobile. Tests UI dùng DOM fixture. Binary Chromium không có trong môi trường. Tốc độ và kết quả tìm Summary phụ thuộc Jira thực tế. App static + Node API không có build command riêng; chưa chạy build/deploy Vercel. Không cần migration hoặc dependency mới.
