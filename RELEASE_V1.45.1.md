# Quick Jira Log V1.45.1 — Centered Calendar Management & Summary Modals

Nâng cấp trực tiếp từ ZIP V1.45.0 Boss cung cấp.

## Giao diện đã chỉnh

- Cài đặt chỉ hiển thị nút **Quản lý lịch làm việc công ty** (tài khoản chỉ đọc thấy **Xem lịch làm việc công ty**). Toàn bộ năm, ngày nghỉ mặc định, danh sách điều chỉnh, form nghỉ/làm bù và trạng thái đồng bộ được chuyển vào native dialog riêng.
- Modal quản lý nằm giữa màn hình, có nền tối mờ, header và nút × luôn hiện, chỉ phần nội dung cuộn. Danh sách không tạo thêm một vùng cuộn lồng. Mở lại modal cuộn về đầu; đóng bằng × trở về vị trí Cài đặt và nút mở trước đó. Escape/bấm nền không đóng để tránh mất thao tác. Chuyển tài khoản/đăng xuất đóng modal và dọn phiên cũ.
- Giữ dữ liệu form khi đóng/mở cùng phiên; không tự lưu nếu chưa bấm Lưu. Nút Sửa/Xóa trong danh sách đưa người dùng về đầu form; xóa vẫn cần bấm Lưu xác nhận. Hủy nhập ở bên trái, Lưu lịch chung ở bên phải.
- Sửa combobox **Điều chỉnh** trên PC: selector riêng có box-sizing, chiều cao 48px, padding dọc 0 và line-height normal, loại xung đột height 46px/line-height 44px của rule desktop cũ với padding 12px `!important`. Không đổi kích thước các combobox khác của app.
- Chi tiết Tổng hợp chuyển từ toàn màn hình sang **modal center**, rộng tối đa 1280px như Tổng hợp, co theo nội dung ngắn và giới hạn chiều cao cho danh sách dài. Mobile có khoảng cách mép 12px và cuộn bên trong. Giữ chỉ đóng bằng ×, khóa nền, kỳ/bộ lọc/tab/vị trí cuộn, form sửa worklog phía trên và khôi phục danh sách sau khi đóng form.
- Dùng màu/theme hiện có. Không sửa schema, phân quyền HuyVD, lịch nghỉ, logic giờ mục tiêu hay lịch thông báo 17:30/21:00 của V1.45.0.

## Cập nhật và triển khai

**Không cần chạy migration mới từ V1.45.0.** Giữ migration 008 đã áp dụng, dữ liệu ngày nghỉ/làm bù, biến môi trường `APP_ADMIN_JIRA_USERS=HuyVD`, VAPID, cron và tất cả khóa hiện tại. Không chạy lại migration cũ.

1. Giải nén, mở thư mục `Quick-Jira-Log`.
2. Chạy `npm ci` và `npm test` với Node 24.x.
3. Push source vào repository GitHub đang kết nối Vercel, deploy lại. Giữ `vercel.json`; stack static + Node API không có frontend build/output riêng và không khai báo `npm run build`.
4. Chấp nhận cập nhật PWA hoặc reload để dùng cache/worker V1.45.1.
5. Đăng nhập HuyVD → Cài đặt → mở quản lý lịch, thử các lựa chọn Điều chỉnh trên PC; tài khoản khác chỉ được xem. Kiểm tra modal Tổng hợp và form worklog lồng nhau trên PC/mobile, light/dark.

Có thể rollback source về V1.45.0 mà không đổi database. Chưa push GitHub hoặc deploy trong phiên này.

## Kiểm tra

- Bộ `npm test` và test controller modal/summary: giữ thứ tự focus, cuộn, chặn Escape, đóng khi logout, read-only/admin, lưu/đồng bộ/lỗi mạng và bỏ phản hồi cũ.
- Kiểm tra cấu trúc HTML: form không còn nằm trong Settings; dialog và launcher riêng, không trùng ID.
- Giữ kiểm thử SQL/API/nhắc lịch và các luồng Jira hiện có; không thay migration.
- Chưa kiểm tra trực quan trên browser thật: môi trường có Playwright nhưng thiếu executable Chromium. Kiểm tra DOM/CSS không thay thế nghiệm thu hình học trên PC/iPhone thật.

Đề xuất kế tiếp **V1.45.2 — Company Calendar Import & Review**: nhập CSV và xem trước điều chỉnh; chưa duyệt/chưa triển khai. Hướng dẫn local/API/GitHub/Vercel đầy đủ tiếp tục ở tài liệu nền bên dưới.

---

## Tài liệu nền và lịch sử (quy tắc giao diện ở trên được ưu tiên)

