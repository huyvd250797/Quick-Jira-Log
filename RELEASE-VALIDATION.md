# V1.48.2 — Release validation

PASS npm test toàn bộ chuỗi kiểm tra hồi quy.
PASS node tests/subtask-api-integration-tests.cjs sau bổ sung kiểm tra mặc định màu lịch: HTTP qua router/session/handler thật, Jira fetch giả lập có Authorization; exact lowercase key, breadcrumb Epic Link, từ khóa tiền tố, numeric prefix, chưa đăng nhập/phiên hết hạn. Kiểm tra default màu true và tôn trọng explicit false/true.
PASS các kiểm tra tìm kiếm, picker và breadcrumb trước đó trong npm test.

Lỗi gốc: handler trả tham chiếu hàm cho hai action mới thay vì gọi, response bị thiếu issues/path. Test HTTP mới sẽ thất bại với handler cũ. Client có kiểm tra Array.isArray trước dùng response.
Giới hạn: chưa thử Jira production/không có tài khoản Jira để xác minh live. Chưa kiểm tra trực quan PC/mobile. Dự án static + Node API không có build command riêng; chưa deploy Vercel. Không cần migration mới.
