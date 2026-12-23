# V1.50.11 — Safe Logwork Submission

- Nguồn V1.50.10. Bộ ảnh, video, CSS và migrations giữ nguyên. Không cần migration mới.
- npm test đạt 106 chương trình, gồm 103 chương trình hồi quy và 3 chương trình mới. Ba chương trình bổ sung xác nhận bước chuẩn bị có 0 worklog/transition, phiếu sai tài khoản hoặc bị chỉnh sửa bị từ chối, commit đang chạy bỏ qua ngưng muộn, lượt gửi lại không ghi trùng và kế hoạch cũ phải kiểm tra lại giờ trống.
- DOM xác nhận khóa nút/đặt mốc 80 trước lệnh commit, phản hồi cũ không ghi sau khi ngưng hoặc mở lượt mới, số thực tế lẫn animation không vượt 79 trong chuẩn bị.
- Kiểm tra nhiều ngày/nhóm bằng chính hàm save và bộ điều phối chuẩn bị/lưu. Tất cả nhóm chuẩn bị trước commit đầu; ngưng trong lần chuẩn bị cuối tạo 0 worklog.
- Chromium 138 với API và Jira giả lập ở 1440 × 900 và 390 × 900. Bấm Ngưng thực tế trong popup lúc chuẩn bị, kiểm tra 0 worklog/transition. Log đơn và log tất cả khóa nút tại 80, bỏ qua gọi Ngưng muộn, chỉ lên 100 sau xác nhận lưu.
- Chưa thử trên iPhone/Safari thật và chưa ghi vào Jira production. Chưa push hoặc deploy.

# V1.50.10 — High Resolution Seasonal Motion

- Nguồn V1.50.9. Giữ nguyên toàn bộ CSS bố cục, API/handlers và hai ảnh Giáng sinh HD. Chín nguồn nghệ thuật được phục dựng theo mẫu cũ ở kích thước hơn 2100 px chiều ngang, không phải phóng lớn video cũ. Chi tiết nét vẽ được tái tạo.
- Chín ảnh tĩnh và chín video đầu ra đều 1536 × 536 px. FFprobe xác nhận 60/1 fps, 6 × 720 khung hình/12 giây và 3 × 960 khung hình/16 giây. Giải mã toàn bộ, kiểm tra mỗi khung hình có nội dung khác nhau, không lặp khung để tăng fps. Manifest ghi kích thước, thời lượng, SHA-256 và số khung hình riêng biệt.
- npm test đạt 103 chương trình. Sau khi điều chỉnh cache, chạy thêm tests/run-tests.js, tests/seasonal-ui-tests.js và tests/seasonal-hd-cache-tests.cjs. Bản thử offline xác nhận ảnh có đúng mã phiên bản được lấy từ cache, video giữ cơ chế range gốc.
- Chromium 138 headless với API giả lập. Kiểm tra chín chủ đề và Giáng sinh ở 1440 × 900 DPR 2 và 390 × 844 DPR 3. Bốn lượt sáng → tối → sáng → tối. Video thực tế tải ở 1536 × 536 và tiếp tục dùng cùng phần tử khi chuyển chế độ. Kiểm tra không tràn ngang và màu thẻ tối.
- Thử tạm dừng Trung thu khi mở popup, phát tiếp khi đóng, bật/tắt Giảm chuyển động. Mẫu 2 giây headless ở PC đo khoảng 60 fps, không ghi nhận rơi khung; mẫu mobile mô phỏng đo khoảng 59 fps, rơi 2 khung trong 2 giây. Đây không phải kết quả đo trên điện thoại thật.
- Chưa kiểm tra iPhone/Safari thật và chưa kết nối Jira production. Source chưa push hoặc deploy.

# V1.50.9 — Unified Seasonal Motion

- Nền nguồn V1.50.8. Cập nhật bộ điều phối để cả hai chế độ dùng chín bộ video/ảnh dự phòng mới. Không thay API, schema, lịch thông báo hoặc tài sản Giáng sinh.
- npm ci và npm test đạt 103 chương trình trên Node.js 24.
- Chromium 138 headless, API giả lập, 1440 × 900 và 390 × 844. tests/browser/gentle.cjs kiểm tra chín chủ đề và Giáng sinh qua sáng → tối → sáng → tối, giữ nguyên video khi đổi chế độ và không tràn ngang. Kiểm tra màu nền thẻ sau khi hoàn tất transition.
- Kiểm tra Trung thu tạm dừng khi mở dialog và chạy tiếp khi đóng, bật/tắt Giảm chuyển động. Video nguồn và tốc độ giữ nguyên V1.50.8. Không đo trên iPhone/Safari thật, không kết nối Jira production.
- Chạy kiểm thử trình duyệt bằng QJL_CHROMIUM_PATH=/path/to/chromium node tests/browser/gentle.cjs khi đã có Playwright trong môi trường kiểm thử.

# V1.50.8 — Gentle Motion & Christmas HD

- npm ci và npm test với Node.js 24. Đạt 103 chương trình. Kiểm tra bổ sung bằng Sharp với 36 trường hợp hòa nền và 93 trường hợp cắt ảnh.
- QJL_CHROMIUM_PATH=/path/to/chromium node tests/browser/gentle.cjs (cần Playwright). Chromium 138 headless với API giả lập, khung 1440 × 900 và 390 × 844. Kiểm tra 9 chủ đề và Giáng sinh, chuyển sáng → tối → sáng, không tràn ngang. Thử tạm dừng khi mở dialog, chạy tiếp sau khi đóng và Giảm chuyển động với Trung thu.
- ffprobe giải mã 6 × 720 và 3 × 960 khung hình ở 60 fps. Mẫu 2 giây Trung thu sau khi đóng dialog trên mỗi khung nhìn đạt khoảng 60 fps, không ghi nhận khung hình rơi. Chưa đo trên điện thoại thật hoặc Safari. Không kết nối Jira production.

# V1.50.7 — Christmas & Smooth Motion

- Nguồn V1.50.6. npm ci và 103 chương trình trong npm test đạt.
- Chromium chạy không giao diện với API mô phỏng. Kiểm tra 8 chủ đề × 2 hiệu ứng × 2 chế độ × 2 độ rộng (390 và 1366 px). Kiểm tra nội dung canvas thay đổi, dừng khi tắt chuyển động và khi mở hộp thoại tạo động, chạy lại khi đóng, chuyển ảnh sáng/tối và Giảm chuyển động. Kịch bản tests/browser/celebrations.mjs dùng Playwright. Môi trường kiểm thử dùng playwright-core và Chromium cục bộ.
- Trong mẫu 2,4 giây mỗi chủ đề ở 1366 px, đếm được khoảng 60 lượt vẽ canvas/giây. Đây là số lần chạy lệnh vẽ trong trình duyệt thử nghiệm. Chưa đo số khung hình thực sự hiển thị trên điện thoại.
- Cần đối chiếu trên Safari và PWA iPhone khi cuộn, chuyển chế độ, ẩn ứng dụng và mở lại. Chưa thử Jira thật hoặc triển khai Vercel.

# V1.50.6 — Seasonal Celebration

Bản gốc là V1.50.5. Kiểm tra bằng npm ci và npm test, bao gồm lịch âm, ngày thứ 256 trong năm nhuận và năm thường, chuyển năm lúc 00:00 giờ Việt Nam, hai biến thể của mỗi chủ đề và độ tương phản màu.

Kiểm tra Chromium với API mô phỏng ở độ rộng 390 px và 1366 px. Kiểm tra ảnh tải được, kích thước hiển thị, trạng thái hoạt động của animation cho 7 banner × 2 hiệu ứng × 2 chế độ × 2 độ rộng. Kiểm tra đăng nhập phản hồi ngay và sau 700 ms, nội dung popup và tự đóng. Kịch bản nằm trong tests/browser/celebrations.mjs, cần Playwright và Chromium khi chạy độc lập.

Chưa kiểm tra trên Jira thật, iPhone thật hoặc đo tốc độ khung hình trên thiết bị. Trước khi đưa vào sử dụng, kiểm tra cập nhật PWA từ V1.50.5 và chế độ Giảm chuyển động trên điện thoại.

# V1.50.5 — Validation

Baseline: Quick Jira Log V1.50.4 — Unified Progress & Theme Consistency(1).zip, Boss đính kèm.

- npm ci thành công, không thêm dependency. npm test103 chương trình gồm102 trước và people-autocomplete-tests.cjs; toàn bộ đều đạt; sau chỉnh reset cuối, kiểm tra lại autocomplete và filter/scroll đều đạt.
- DOM fixture mới: delegated input300ms, tên+username, chọn đúngidentity, chỉnh query làm mất xác nhận cũ, tùy chọn rỗng hợp lệ, bỏ lookup sau đổi account; nhãn, primary class và tiến trình hoàn tất ẩn.
- Giữ các picker có endpoint phù hợp quyền assignee/reporter của Jira; guard stale query bổ sung cho create reporter/assignee, edit assignee, search/tree people. Request chờ bị bỏ khi đóng modal/account/query thay đổi.
- Quy tắc filter reset và scroll lock, create/reporter permission, fallback, giá trị mặc định, readback, unknown-write và hủy được kiểm tra bởi hồi quy cũ.
- Syntax, IDs/asset, version và ZIP CRC/source bytes kiểm tra trước bàn giao. Backend/lib/migration không thay đổi.

Giới hạn: chỉ xác minh source/DOM/VM và HTTP Jira giả lập; chưa gọi Jira production, chưa test visual browser/Safari vì thiếu binary Chromium; chưa push/deploy. Không có build script riêng cho static + Node API. Không cần migration mới.
