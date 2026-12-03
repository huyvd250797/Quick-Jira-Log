# Quick Jira Log V1.46.0 — Day, Week & Month Dashboard

Nâng cấp từ ZIP **V1.45.2** Boss cung cấp, theo thiết kế PC/mobile đã chốt. Không tạo ảnh hoặc thay các banner/chủ đề.

## Nội dung hoàn thành

- Dashboard gồm **Hôm nay – Tuần này – Tháng này**. PC ba thẻ ngang. Mobile thẻ Hôm nay toàn chiều ngang, tên/ngày bên trái, số giờ/mục tiêu và dấu ✓ bên phải, thanh tiến độ bên dưới; tuần/tháng hai cột ở hàng tiếp theo.
- Đủ giờ: chỉ hiện dấu **✓**, thanh tiến độ đầy và viền xanh nhẹ, không có chữ “Hoàn thành”. Còn thiếu hiển thị số giờ còn thiếu. Không thêm dòng giải thích “đã trừ 8h/theo lịch công ty…”. Dòng cập nhật chỉ gồm thời điểm và giờ Việt Nam, hoặc cảnh báo tải thiếu/lỗi thực tế.
- Mục tiêu = **số ngày làm việc thực tế × 8h**. Giữ ngày nghỉ mặc định, áp dụng nghỉ thêm/nghỉ bù/làm bù đã lưu trên Supabase. Ngày làm bù T7/CN được tính. Không xây thêm quy tắc nghỉ Tết mặc định; Boss tiếp tục tự cấu hình kỳ nghỉ Tết.
- Tuần theo T2–CN; tháng từ ngày 01 đến ngày cuối tháng, tính theo ngày Việt Nam. Ví dụ tuần 23–29/11/2026 nghỉ 24/11 → **32h**; tháng 11/2026 → **160h**. Tuần 30/11–06/12 nếu không nghỉ thêm vẫn **40h**. Giới hạn 40h không bị hardcode trong giao diện mới.
- Giờ thường chỉ cộng worklog đã xác nhận OT=false/known=true. OT không cộng vào tiến độ. Tuần/tháng tính trên các ngày làm việc để giữ cách tính mục tiêu tuần đang có. Ngày nghỉ vẫn hiển thị giờ thường đã ghi thủ công trong thẻ Hôm nay nhưng không đặt mục tiêu hoặc đánh dấu ✓. Không sửa worklog cũ hay chặn thao tác ghi thủ công.
- Chỉ đánh dấu đủ giờ khi nguồn đọc đầy đủ, không bị skipped/truncated/metadata/OT unavailable và không có OT chưa xác định trong dữ liệu tính toán. Một ngày/kỳ không có ngày làm việc không nhận dấu ✓. Có dữ liệu tạm tính thì hiển thị trạng thái tương ứng, không coi là đủ giờ.
- Dữ liệu tháng được lấy từ API Jira hiện có, không phải mock. Đọc tuần và tối đa hai khoảng tháng ngoài tuần, không trùng ngày và mỗi khoảng ≤31 ngày. Ngày/tuần hiển thị ngay khi đọc xong tuần; tháng tải chậm hoặc lỗi không xóa số liệu ngày/tuần. Không bỏ kiểm tra OT để làm nhanh giả.
- Dùng ID worklog để chống cộng trùng. Phản hồi thuộc tài khoản, revision dữ liệu hoặc lịch công ty cũ bị bỏ qua. Thay lịch công ty sẽ tính lại mục tiêu. Khi tải mới, dấu ✓ cũ được xóa; bản khôi phục cache chỉ hiện dữ liệu đã lưu, không tự xác nhận hoàn thành.
- Thu gọn khối Sub-task khi danh sách trống, bỏ chiều cao tối thiểu desktop gây khoảng trống lớn; giữ tìm kiếm, log tất cả, countdown, điều hướng, footer bản quyền và các tính năng khác. Màu theo theme, trạng thái đủ giờ xanh; icon/ornament hiện có giữ trang trí ở vị trí không che nội dung. Không đổi thiết lập light/dark.

## Nâng cấp / triển khai

**Không cần chạy migration mới từ V1.45.2.** Giữ nguyên migration 008 đã áp dụng, lịch công ty đã nhập, biến môi trường, VAPID, subscriptions và cron. Backend ghi Jira và lịch gửi thông báo không thay đổi.

1. Giải nén ZIP vào thư mục `Quick-Jira-Log`, dùng Node **24.x**.
2. Chạy `npm ci`, sau đó `npm test`. Riêng tính toán/orchestration dashboard: `npm run test:dashboard-progress`.
3. Push source vào repository GitHub đang kết nối Vercel và deploy lại. Không force push ghi đè lịch sử. Root Directory là thư mục có `package.json`; giữ `vercel.json`. App static + Node API không có frontend output/build riêng; không tự thêm `npm run build`.
4. Chấp nhận bản cập nhật PWA hoặc reload để dùng shell cache/worker **V1.46.0**.
5. Nghiệm thu PC/mobile, light/dark: mục tiêu ngày/tuần/tháng, dấu ✓ khi đủ, nghỉ lễ/nghỉ thêm/làm bù, tháng nhuận, tuần giao năm, refresh sau log/sửa worklog, tải lại/tab resume và lỗi tháng độc lập.

Khi có lỗi lịch Supabase, các thẻ báo lỗi và không dùng mục tiêu mặc định để xác nhận đủ giờ. Khi có lỗi Jira một phần, bấm cập nhật để thử lại; không tự ghi hoặc retry thao tác logwork để làm mới báo cáo.

Có thể rollback source về V1.45.2 mà không đổi database. Bản này không sửa ngày đã lưu, datepicker DD/MM/YYYY hay thời điểm thông báo 17:30/21:00. Chưa push GitHub/deploy trong phiên này. Các hướng dẫn local/API/GitHub/Vercel chi tiết được giữ trong tài liệu nền bên dưới.

## Kiểm thử và giới hạn

- `npm test`: bộ hồi quy đầy đủ và test mới `tests/dashboard-progress-tests.cjs`.
- Test mới kiểm tra ngày nghỉ mặc định/công ty, làm bù T7/CN, tổng ngày/tuần/tháng, OT/unknown/partial, ngày nghỉ không check, dữ liệu trùng, 108 trường hợp phạm vi tháng/năm nhuận/giao năm và giới hạn API.
- Fixture thực thi controller thật kiểm tra ngày/tuần xuất hiện trước tháng đang chờ, lỗi tháng không xóa ngày/tuần, bỏ phản hồi tài khoản/lịch cũ, mất lịch Supabase không hiện mục tiêu giả, không check dữ liệu thiếu. Chạy node --check cho source JavaScript và kiểm tra HTML/ID/thứ tự script.
- Chưa kiểm tra trực quan trên trình duyệt thật: môi trường có Playwright nhưng executable Chromium không có. Chưa nghiệm thu PC/iPhone/Supabase/Vercel production. Test DOM không thay cho xác minh hình học thực tế; không cam kết số giây tải Jira production.

Phiên bản kế tiếp đề xuất **V1.46.1 — Company Calendar Import & Review**: nhập CSV và xem trước điều chỉnh trước khi lưu. Chưa được Boss duyệt, chưa triển khai.

---

## Tài liệu nền và lịch sử

