# Quick Jira Log V1.45.2 — Day-Month-Year Datepickers

Nâng cấp từ ZIP V1.45.1 Boss cung cấp. Thống nhất phần nhập/hiển thị ngày sang **DD/MM/YYYY**, ví dụ **02/12/2026**, thay cho định dạng phụ thuộc trình duyệt MM/DD/YYYY.

## Nội dung

- Áp dụng chung cho ô ngày của logwork đơn/bulk, ngày trong Tổng hợp, lịch/danh sách worklog, form sửa worklog, lịch công ty, lịch giao diện và thống kê dự án. Các trường date tạo động trong form Jira cũng được bổ sung tự động.
- Các trường ngày giờ `datetime-local` hiển thị **DD/MM/YYYY HH:mm**, giữ phần giây khi dữ liệu có sẵn. Không đổi múi giờ hoặc tự chuyển qua UTC ở lớp hiển thị.
- Dùng ô text trình bày ngày/tháng/năm và nút lịch; giữ native picker gốc để chọn lịch trên thiết bị. Có thể gõ hoặc dán DD/MM/YYYY; ngày 2/12/2026 được chuẩn hóa thành 02/12/2026. Bấm biểu tượng lịch để chọn; Alt+ArrowDown từ ô ngày mở lịch khi trình duyệt hỗ trợ.
- Không chỉ đặt `lang=vi`: trình duyệt có thể tiếp tục dùng locale của hệ điều hành cho native input. Lớp trình bày mới kiểm soát định dạng hiển thị độc lập với locale. Panel lịch của hệ điều hành vẫn do trình duyệt cung cấp.
- Giữ nguyên ID/name và giá trị ISO **YYYY-MM-DD** của input gốc cho API, bộ lọc, ngày logwork, Supabase và lịch thông báo. Không sửa ngày đã lưu, không chuyển đổi dữ liệu database.
- Đồng bộ khi app gán `.value`, `.valueAsDate`, `.valueAsNumber`, khi chọn lịch, reset form, đổi ngày/kỳ và khi trường được tạo động. Mirror disabled/readonly/required, lỗi trợ năng và giới hạn min/max. Ngày không có thật (31/02), tháng 13 hoặc vượt giới hạn bị chặn; không gửi giá trị ngày bị đảo sang API. Phạm vi nhập 1900–2199 tương ứng lịch app hiện tại.
- Bộ chọn **tuần logwork** vốn đã hiển thị khoảng ngày DD/MM/YYYY được giữ nguyên lớp hiển thị range đó, tránh thêm hai ô chọn chồng lên nhau.
- Giữ modal center V1.45.1. Chỉnh các selector chỉ dành cho nhãn của lịch/mobile/bulk để không vô tình ẩn wrapper nhập ngày.

## Cập nhật

**Không cần chạy migration mới.** Giữ nguyên database, migration 008, biến môi trường, VAPID và cron.

1. Giải nén ZIP, vào thư mục `Quick-Jira-Log`, dùng Node 24.x.
2. Chạy `npm ci`, `npm test`; riêng định dạng ngày: `npm run test:dates`.
3. Push source lên repository đang kết nối Vercel rồi deploy. Giữ `vercel.json`; app static + API Node không có script `npm run build` hay thư mục output frontend riêng.
4. Chấp nhận cập nhật app/PWA hoặc reload để dùng shell cache V1.45.2.
5. Kiểm tra trên PC/iPhone: nhập 02/12/2026, chọn lịch, dùng nút ngày trước/sau, mở lại form, kiểm tra điều chỉnh nghỉ/làm bù, Tổng hợp và thống kê. API vẫn sử dụng 2026-12-02.

Có thể rollback source về V1.45.1 mà không đổi database. Chưa push GitHub hoặc deploy trong lượt này.

## Kiểm tra và giới hạn

`npm test` gồm toàn bộ hồi quy và `tests/date-fields-tests.cjs`: DD/MM round-trip, ngày mơ hồ 12/01, năm nhuận, ngày sai/min/max, datetime/giây, ISO model, cập nhật bằng code, picker/event, reset, chặn submit sai, disabled, trường động, label và không enhance trùng. Có kiểm tra cú pháp JS.

Chưa chạy trình duyệt thật: môi trường có Playwright nhưng thiếu Chromium executable; test DOM không thay cho nghiệm thu hiển thị/click của native picker trên PC/iPhone. Không báo đã chạy migration/production/push thiết bị thật.

Phiên bản kế tiếp đề xuất **V1.45.3 — Company Calendar Import & Review**: nhập CSV và xem trước; chưa duyệt/chưa triển khai. Tài liệu chạy local/API/GitHub/Vercel đầy đủ được giữ ở phần nền bên dưới.

---

## Tài liệu nền và lịch sử

