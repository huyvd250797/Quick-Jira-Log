# V1.48.4 — Release validation

PASS npm test toàn bộ bộ hồi quy (lần cuối).
PASS bổ sung sau thay đổi nhỏ reset scrollTop: subtask-quick-tests.cjs và subtask-path-ui-tests.cjs.
Tests mới subtask-filter-scroll-tests.cjs: filter JQL có quote/validation; reset về trống/thu gọn; gợi ý dự án; khóa body/root và wheel nền; giữ khóa modal đường dẫn/chuyển form tạo; khôi phục vị trí/style gốc.
HTTP integration kiểm tra lọc không từ khóa và exact key với bộ lọc project/type/reporter/assignee qua router/session/handler thật, Jira giả lập.
Một test cũ về bỏ qua tham số project được cập nhật vì project giờ là bộ lọc chủ động, không phải combobox mặc định/ẩn. Không vô hiệu hóa bộ kiểm tra.
Giới hạn: chưa kiểm tra trực quan PC/mobile, native datalist hoặc touch trên trình duyệt thực; scroll tests là fixture. Chưa dùng Jira production. Không có command build riêng (static + Node API). Chưa push/deploy. Không cần migration mới.
