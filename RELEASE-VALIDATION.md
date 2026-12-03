# V1.48.1 — Release validation

PASS npm test toàn bộ chuỗi hồi quy, gồm picker, suggestions và breadcrumb.
Tests gợi ý xác minh: mã thường→hoa, link Jira, mã đầy đủ đọc trực tiếp dù request còn dự án cũ khác; tiền tố dự án/số; tìm tên literal; Subtask có lý do không thể chọn cha; tách tài khoản và bỏ kết quả cũ.
Tests UI trạng thái: ghim/xóa/hoàn tác, tìm không gửi project. CSS và markup: nút clear trong input wrapper, pin active specificity riêng, tab kiểu lịch. Chưa có kiểm tra computed CSS hoặc swipe thực tế trong trình duyệt.
Không có command build riêng (static + Node API). Chưa chạy deploy Vercel, chưa kiểm tra Jira production; không khẳng định đã tái hiện lỗi production. Không cần migration mới.
