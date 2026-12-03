# V1.47.0 — Kiểm tra phát hành

- npm test: PASS toàn bộ chuỗi kiểm tra hồi quy từ V1.46.1.
- node tests/jira-create-tests.js: PASS kiểm tra API, quyền, quan hệ cha/con, mặc định, replay và kết quả chưa rõ.
- node tests/jira-create-ui-tests.js: PASS form động, tạo trực tiếp từ cha, tạo tiếp cùng cha, hủy, thoát và kết quả không xác định (DOM fixture).
- node tests/subtask-quick-tests.cjs: PASS tách tài khoản, escape nội dung, link Jira, loại subtask khỏi kết quả cha và bỏ kết quả cũ sau đổi tài khoản.
- node --check jira-create.js và subtask-quick.js: PASS.
- Dự án static + Node API không có lệnh build riêng; không tuyên bố production build Vercel đã chạy.
- Chưa kiểm tra trực quan trên trình duyệt hoặc tạo trên Jira sản xuất. Chromium binary chưa có trong môi trường. Cần kiểm tra PC/mobile và trường bắt buộc riêng của Jira sau deploy.
- Không thay đổi backend hoặc SQL; không cần migration mới. Chưa push/deploy.
