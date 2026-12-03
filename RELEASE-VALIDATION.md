# V1.48.3 — Release validation

PASS npm test toàn bộ chuỗi kiểm tra hồi quy, gồm API HTTP tích hợp.
PASS tests/subtask-path-ui-tests.cjs sau thay đổi cuối: mã inline đầy đủ, icon từng cấp, depth tăng từ cha xuống con, dùng chung một read giữa danh sách/modal, textContent chống diễn giải HTML, CSS cho xuống dòng.
UI tests là DOM fixture, chưa chạy trình duyệt thực hoặc kiểm tra visual PC/mobile. Chưa dùng tài khoản Jira production. Không có build command riêng cho app static + Node API; chưa push/deploy Vercel. Không cần migration mới.
