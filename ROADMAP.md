# Roadmap hiện tại

- V1.50.5 — People Suggestions & Dashboard Polish: đã triển khai đủ phạm vi Boss chốt, 103 chương trình kiểm thử đạt; chờ Boss nghiệm thu.
- V1.50.6 — Live Jira Performance Diagnostics: đề xuất, chưa xây dựng; đo thời gian đọc/ghi/xác minh để tìm nút thắt Jira thực tế. Cần Boss chốt trước triển khai.

---
## Lịch sử

# Quick Jira Log — Roadmap hiện tại

- V1.50.4 — Unified Progress & Theme Consistency: đã xây dựng theo phạm vi Boss chốt; chờ nghiệm thu trực quan trên deployment.
- V1.50.5 — Live Jira Performance Diagnostics: đề xuất, chưa xây dựng. Đo và hiển thị thời gian các bước đọc/ghi/xác minh để tiếp tục xử lý nút thắt trên Jira thật. Cần Boss chốt trước triển khai.

---
## Lịch sử

# Roadmap Quick Jira Log

| Phiên bản | Trạng thái | Mục tiêu và phạm vi | Kỹ thuật/dữ liệu | Điều kiện kiểm chứng |
| --- | --- | --- | --- | --- |
| V1.50.3 — Faster Logwork & Progress | Đã xây dựng, chờ Boss nghiệm thu trên Jira thật | Tắt auto mặc định, giảm lượt đọc cho log đơn/Bulk, tải subtask song song, progress và popup cân đối | Fresh batch worklog + fallback, bỏ audit client lặp cho một request nguyên tử, phân trang ≤3, NDJSON; không đổi schema | 101 chương trình test; đo production sau deploy |
| V1.50.4 — Live Jira Performance Diagnostics | Đề xuất, chưa xây dựng | Xem rõ từng bước đọc/ghi/workflow/tải lại và so sánh log đơn/Bulk để tìm nút thắt còn lại | Dựa Server-Timing/performance hiện có; chỉ lưu metadata thời gian, không chứa secret/mô tả worklog | Boss chốt phạm vi trước triển khai |

---
## Lịch sử roadmap

# Trạng thái V1.50.2 — Scoped Stop Controls

Đã xây dựng: cố định phạm vi, vị trí và vòng đời nút ngưng trong popup logwork/thống kê; ngăn nút xuất hiện ở popup cập nhật khi truy vấn nền đang chạy.

Bước tiếp theo đề xuất (chưa xây dựng): V1.50.3 — Live Jira Performance Diagnostics, đo riêng thời gian đọc/ghi/xác minh trên Jira thật để xác định nút thắt. Cần Boss chốt phạm vi trước khi triển khai.

---
## Lịch sử roadmap

# Quick Jira Log — Roadmap hiện tại

| Phiên bản | Mục tiêu | Nội dung | Trạng thái |
|---|---|---|---|
| V1.50.0 | Fast Timesheet Queries & Safe Stop | Timesheet nhanh và tín hiệu ngưng dùng chung | Baseline |
| V1.50.1 | Calendar Save Performance & Inline Stop | Preflight không đọc OT, đọc worklog theo ID, cache invalidation một lần, unlock sau xác minh, đọc nền chống stale; nút ngưng trong popup | Source triển khai, chờ Boss thử Jira thực tế |
| V1.50.2 | Live Jira Performance Diagnostics | Đo trên Jira thực và tối ưu nhánh fallback theo số liệu | Đề xuất, chưa triển khai |

Tiêu chí V1.50.1: không chờ full-view reload sau xác minh; không hiển thị block đã lưu thành lịch trống; không áp dụng dữ liệu nền lên nháp/tài khoản/kỳ mới; vẫn chặn stale/overlap và xác minh OT. Không thêm migration hoặc env từ V1.50.0.

Phần dưới là lịch sử roadmap.

---
# Quick Jira Log — Roadmap hiện tại

| Phiên bản | Mục tiêu | Nội dung | Trạng thái |
|---|---|---|---|
| V1.49.0 | Worklog Analytics & Quick Log After Create | Biểu đồ, lọc người/dự án, Logwork ngay | Baseline |
| V1.50.0 | Fast Timesheet Queries & Safe Stop | Timesheet lọc trên Jira, metadata theo kết quả, OT có sẵn, checkpoint; ngưng truy vấn và logwork, shared stop Supabase/Redis, chặn gửi lại chưa rõ kết quả | Source đã triển khai, chờ kiểm tra Jira thực tế |
| V1.50.1 | Live Performance Diagnostics | Đo số request/thời gian từng bước và kiểm tra API WorklogPRO thực tế | Đề xuất, chưa triển khai |

Điều kiện triển khai V1.50.0: chạy migration 009 trên Supabase, giữ cấu hình hiện tại, deploy source, kiểm tra timesheet/giờ/OT một người-một kỳ so với Jira. Nút ngưng không phải Undo cho phần đã hoàn tất. Không hứa thời gian cố định khi chưa đo server thực.

Phần dưới là lịch sử roadmap.

---
# Quick Jira Log — Roadmap hiện tại

- V1.48.5: Automatic Lunch-Break Logwork Split — baseline giữ nguyên.
- V1.49.0: Worklog Analytics & Quick Log After Create — triển khai trong source này, chờ Boss thử trên Jira thật.
- Chưa triển khai: Batch Subtasks & Templates; không thuộc bản này.

Phạm vi V1.49.0: lọc tác giả worklog xuyên dự án; giờ/man-day theo dự án; ẩn/hiện bộ lọc; một biểu đồ mỗi màn hình; đối soát công theo lịch công ty; công theo dự án/task cha/Sub-task Type/nhân sự; biến động kỳ tương đương và OT; Logwork ngay sau tạo subtask xác nhận.

Các roadmap bên dưới là lịch sử, không đại diện phiên bản hiện tại.

---
# Quick Jira Log V1.48.5 — Automatic Lunch-Break Logwork Split

## Nội dung
Sửa lỗi tạo worklog từ lịch khi chọn giờ bắt đầu và thời lượng đi qua 12:00. Trước đây server tạo một khoảng liên tục rồi chặn vì nằm ngoài 08:00–12:00 / 13:30–17:30.

Giờ thường có startTime được chia tại nghỉ trưa, giữ nguyên giờ bắt đầu và đủ tổng phút. 08:00 + 8h → 08:00–12:00 và 13:30–17:30; 11:00 + 3h → 11:00–12:00 và 13:30–15:30. Không phải cứ >4h mới chia: thời lượng ngắn đi qua trưa cũng chia. Không đủ chỗ còn lại trong ngày thì từ chối với lý do; không tự chuyển ngày hoặc biến giờ thường thành OT. Giờ OT giữ cơ chế cũ.

Từ form log trên lịch, trường hợp qua trưa mở lịch xem trước, chưa ghi Jira. Một nhóm bản nháp có nhiều phần, kéo phần nào cũng xử lý theo nhóm; nếu đến vị trí đủ khoảng liền mạch thì ráp một block (ví dụ nhóm3h kéo đến13:30). Nếu có worklog khác ở giữa thì dùng cơ chế ráp khoảng trống hiện có, luôn giữ đủ thời lượng; không đổi chỗ bắt đầu nếu đã bị chiếm.

Bấm Xác nhận log trong lịch xem trước để ghi. Tận dụng luồng exactPlan hiện có: đối chiếu giờ trống, kiểm tra lịch công ty, xác minh Jira/OT, chống gửi lặp và xử lý lỗi từng tác vụ. Bỏ xem trước chưa log không ghi Jira.

Lưu ý mô hình dữ liệu: nhóm là một công việc logic trong lịch xem trước. Sau xác nhận, Jira lưu mỗi khoảng thành worklog riêng (8h có hai worklog4h), vì worklog Jira không có khoảng nghỉ nội bộ. Cơ chế gộp nhóm chỉ trước khi xác nhận như luồng kéo tách/gộp hiện có; không tự gộp hai worklog độc lập sau khi lưu hoặc tải lại lịch.

Không thay đổi database, không cần migration mới hoặc biến môi trường/dependency mới. Chưa push/deploy. Chưa thử Jira production hoặc visual PC/mobile. Xem RELEASE-VALIDATION.md.

Tiếp theo đề xuất V1.49.0 — Batch Subtasks & Templates; chưa triển khai.

---

# Quick Jira Log V1.48.4 — Advanced Subtask Filters & Modal Scroll Lock

## Đã triển khai
- Khóa cuộn body/root, giữ vị trí trước khi mở picker; cuộn trong nội dung modal. Giữ khóa qua modal đường dẫn, chuyển sang tạo subtask và xác nhận; khôi phục style/scroll khi đóng modal cuối cùng.
- Bộ lọc nâng cao mặc định thu gọn, mọi giá trị trống. Mỗi lần đóng/mở picker đều reset, không lưu bộ lọc lên thiết bị.
- Dự án: input combobox gợi ý native datalist theo mã/tên, giá trị là mã Jira. Issue Type: chọn từ Jira. Reporter/Assignee: gõ để gợi ý tên/username, giá trị username. Không thay đổi tài khoản xác thực.
- Mở bộ lọc mới tải options; người dùng tìm gợi ý sau 300ms, bỏ kết quả cũ khi đổi tài khoản/đóng modal. Có Xóa bộ lọc và số lượng bộ lọc đang dùng trên tiêu đề khi thu gọn.
- Các bộ lọc kết hợp AND trên Jira, áp dụng cho tìm theo tên, mã, link và tìm chỉ bằng bộ lọc không cần từ khóa. Task cha vẫn loại Subtask. Khi có bộ lọc, exact key cũng được kiểm tra theo bộ lọc.
- Khi bật bộ lọc, hiện kết quả tìm tương ứng thay cho Gần đây/Đã ghim; không thay đổi lịch sử/ghim. Đóng bộ lọc giữ tiêu chí đến khi xóa hoặc đóng modal.

Không cần migration mới, biến môi trường hoặc dependency mới. Chưa push/deploy; chưa kiểm tra trực quan PC/mobile và Jira production. Tests dùng DOM/scroll fixture và HTTP Jira giả lập.

Tiếp theo đề xuất V1.49.0 — Batch Subtasks & Templates (chưa triển khai).

---

# Quick Jira Log V1.48.3 — Hierarchical Breadcrumb Icons

## Nội dung
- Đường dẫn đầy đủ có icon Jira từng cấp (Epic/Story/Task/Bug...), mã và tên; cấp con thụt vào theo độ sâu từ trên xuống dưới.
- Breadcrumb ngoài block tải đầy đủ mã các cấp cha, không chèn dấu ba chấm. Dài thì xuống dòng trên PC/mobile.
- Đường dẫn đọc từ parent/Epic Link thực tế; không tự đoán cấp. Lỗi hoặc thiếu quyền được ghi rõ, không trình bày phần thiếu như đường dẫn hoàn chỉnh.
- Giới hạn 3 lượt đọc đường dẫn đồng thời, dùng chung promise/cache trong phiên theo tài khoản giữa inline/modal. Kết quả cũ sau đổi tài khoản/từ khóa không ghi lên danh sách mới; lỗi cho phép thử lại.

Không cần migration mới hoặc biến môi trường/dependency mới. Giữ nguyên backend tạo subtask, tìm kiếm và ngày/giờ/worklog. Chưa push/deploy. Kiểm tra xem RELEASE-VALIDATION.md; chưa visual QA hoặc thử Jira production.

Đề xuất tiếp theo: V1.49.0 — Batch Subtasks & Templates (chưa triển khai).

---

# Quick Jira Log V1.48.2 — Subtask Search API & Breadcrumb Repair

## Sửa lỗi gốc
Hai action subtask-suggestions/subtask-breadcrumb ở handler trước chọn tham chiếu hàm nhưng không gọi. Khi JSON hóa kết quả, response chỉ còn ok=true, thiếu issues/path. Bản này gọi đúng action(req.query,auth). Thêm test tích hợp HTTP qua api/index.js có phiên đăng nhập, kiểm tra kết quả issues/path thực sự trả về.

## Hành vi
- Mã đầy đủ/link Jira đọc trực tiếp; chuẩn hóa chữ thường/hoa.
- Tìm tên theo từng từ với tiền tố (ví dụ tuyển → tuyển*), không bắt khớp nguyên cụm như trước; không cam kết sửa lỗi chính tả hoặc substring ở giữa từ do giới hạn chỉ mục Jira.
- Giữ tìm mã dự án/tiền tố số và phân trang. Kết quả thực tế theo quyền tài khoản Jira.
- Breadcrumb đọc parent/Epic Link thực tế; thiếu quyền cấp trên có cảnh báo. Client kiểm tra cấu trúc response thay vì lỗi map kỹ thuật.
- Màu theo dự án của lịch mặc định bật khi chưa có lựa chọn lưu. Nếu đã chủ động lưu tắt, vẫn tôn trọng lựa chọn đó; nút màu vẫn cho bật/tắt như trước. Không thay đổi worklog, ngày hoặc giờ.

Không cần migration mới hoặc biến môi trường mới. Chưa push/deploy. Kiểm tra: xem RELEASE-VALIDATION.md. Chưa kiểm thử tài khoản Jira production hoặc visual PC/mobile; test HTTP dùng Jira giả lập nhưng đi qua router, session và handler thật.

Tiếp theo đề xuất V1.49.0 — Batch Subtasks & Templates (chưa triển khai).

---

# Quick Jira Log V1.48.1 — Global Quick Search & Picker Polish

## Nội dung phiên bản
- Bỏ combobox dự án và lọc dự án ẩn. Gần đây/Đã ghim hiện các dự án theo tài khoản.
- Mã đầy đủ hoặc URL /browse/ đọc trực tiếp qua issue API, chuẩn hóa chữ hoa; không phụ thuộc dự án lưu hoặc chỉ mục tìm kiếm. Subtask có thông báo không thể làm cha; lỗi quyền/mạng không được coi là kết quả rỗng.
- Tìm tiền tố mã dự án và số (EPU, EPU01-29); tên tìm theo Summary của Jira. Viết tắt EPU-29 tìm các dự án Jira có mã bắt đầu EPU, không tự chọn một dự án. Mỗi kết quả giữ mã dự án thật.
- Sao ghim vàng ở cả bình thường/hover/nhấn/dark mode, ghi đè đúng kiểu icon chung. Tab active dùng nền card/chữ primary/viền primary tương tự bộ chọn lịch, không dùng nền primary nhạt kèm chữ trắng.
- Nút xóa từ khóa nằm trong ô nhập bên phải, chỉ icon không nền; hiện khi hover/focus ô nhập. Bấm xóa toàn bộ và quay về tab trước.
- Giữ xóa gần đây/hoàn tác/swipe, ghim độc lập và breadcrumb.

Không cần migration mới hoặc biến môi trường/dependency mới. Hướng dẫn triển khai cũ ở bên dưới. Chưa push/deploy.

Giới hạn: chưa thử trực tiếp tài khoản Jira sản xuất hoặc kiểm tra trình duyệt PC/mobile. Số liệu/gợi ý còn phụ thuộc quyền và cấu hình tìm kiếm Jira. Không khẳng định đã tái hiện lỗi production bằng tài khoản thật.

Tiếp theo đề xuất V1.49.0 — Batch Subtasks & Templates (chưa triển khai).

---

# Quick Jira Log V1.48.0 — Project-Aware Subtask Picker

## Đã triển khai
- Chọn dự án trước khi tìm; nhớ dự án theo tài khoản/thiết bị.
- Hai tab Gần đây (10 task cha vừa truy cập gần nhất, không trùng) và Đã ghim (độc lập giới hạn gần đây).
- Sao nằm bên trái, vàng khi đã ghim. Xóa Gần đây không bỏ ghim và không xóa dữ liệu Jira. PC nút ×, thiết bị cảm ứng vuốt trái rồi bấm Xóa; có Hoàn tác.
- Kết quả tìm thay danh sách tab, không có nút xóa. Xóa từ khóa quay lại tab trước đó. Gợi ý sau 300ms, tối đa 10/trang, Xem thêm và bàn phím lên/xuống/Enter.
- Mã số ngắn tìm tiền tố (EPU01-29 gồm 29, 290–299, 2900–2999...). Mã có ít nhất 4 chữ số ưu tiên đúng một task nếu tồn tại, nếu không tiếp tục tìm tiền tố. Tên tìm cụm từ trong Summary theo khả năng tìm kiếm Jira; không hứa sửa lỗi chính tả. Nhập EPU-29 được đổi thành EPU01-29 chỉ khi dự án chọn EPU01 có tiền tố EPU. Không đổi dự án ngầm.
- Icon ưu tiên dữ liệu Jira, fallback Task check xanh/Story cờ xanh lá/Bug vòng tròn đỏ; loại chưa biết dùng icon trung tính.
- Breadcrumb rút gọn, bấm xem đường dẫn thật trong hộp nổi PC/bảng dưới mobile. Đọc parent/Epic Link; không suy diễn phân cấp từ liên kết thường hoặc BigPicture. Quyền hạn/chưa đọc được được báo rõ.
- Gần đây/ghim lưu trên trình duyệt theo tài khoản, không đồng bộ thiết bị. Nâng dữ liệu ghim bản 1.47.0; các ghim đã bị loại khỏi dữ liệu cũ không thể khôi phục tự động.

## Nâng cấp và xác minh
Không cần chạy migration mới, không có biến môi trường/dependency mới. Cập nhật source trên repo đang nối Vercel. README hướng dẫn triển khai chi tiết cũ giữ bên dưới. Chưa push/deploy.

npm test và kiểm tra mới: xem RELEASE-VALIDATION.md. Chưa thử trên Jira sản xuất hoặc kiểm tra trực quan PC/mobile. Jira là nơi quyết định quyền và kết quả; bộ lọc tên/tốc độ còn phụ thuộc máy chủ Jira.

## Phiên bản tiếp theo đề xuất
V1.49.0 — Batch Subtasks & Templates: tạo nhiều dòng và mẫu công việc; chưa triển khai, chờ Boss chọn.

---

# Quick Jira Log V1.47.0 — Quick Personal Subtasks

Tạo subtask từ task cha: tự xác định dự án, Summary hiện ngay khi tải cấu hình; Sub-task Type nhớ theo tài khoản/dự án; Reporter là người đăng nhập, tự gán Assignee khi có quyền. Trường bổ sung nằm trong nhóm Thông tin khác; trường bắt buộc thiếu mặc định tự mở. Giữ nguyên kiểm tra quyền và metadata phía server.

Tạo subtask nhanh từ Dashboard/Tra cứu: tìm task cha bằng mã/tên/link Jira, danh sách gần đây và ghim lưu riêng trên trình duyệt theo tài khoản. Task cha luôn được server kiểm tra lại. Không đồng bộ danh sách ghim giữa thiết bị.

Tạo & tiếp tục giữ task cha; tạo trực tiếp từ form subtask, không cần popup xác nhận thứ hai. Kết quả chưa xác định không tự gửi lại. Tạo công việc thông thường giữ luồng xác nhận cũ.

Không cần chạy migration mới. Nâng cấp source trên GitHub/Vercel như các bản trước. Không thêm biến môi trường hoặc dependency.

Kiểm tra: xem RELEASE-VALIDATION.md. Chưa kiểm thử trên Jira sản xuất; cần xác nhận quyền Assignee và các trường riêng trên Create Screen thực tế.

Tiếp theo đề xuất V1.48.0 — Batch Subtasks & Templates: tạo nhiều dòng và mẫu công việc (chưa triển khai).

---

# Quick Jira Log V1.46.1 — Desktop Dashboard Footer Alignment

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.46.0 | Dashboard ngày/tuần/tháng | ZIP baseline Boss cung cấp |
| V1.46.1 | PC: ngày làm việc cùng hàng với Còn thiếu, căn phải; mobile giữ nguyên | Source và kiểm tra tự động hoàn tất; chờ deploy/nghiệm thu thật |
| V1.46.2 | Company Calendar Import & Review | Đề xuất, chưa triển khai |

Không cần migration mới. Đề xuất import trước đây chưa được xây dựng.

---

# Quick Jira Log V1.46.0 — Day, Week & Month Dashboard

| Phiên bản | Mục tiêu / chức năng | Kỹ thuật / dữ liệu | Điều kiện hoàn thành / trạng thái |
| --- | --- | --- | --- |
| V1.45.2 | Datepicker DD/MM/YYYY | ZIP Boss cung cấp | Baseline |
| V1.46.0 | Dashboard 3 kỳ theo thiết kế, check-only, mục tiêu lịch công ty, tháng | Reader Jira ≤3 khoảng không trùng, module read-only, scope/account guards, không migration | Source và kiểm thử tự động hoàn tất; chờ deploy/nghiệm thu thật |
| V1.46.1 | Company Calendar Import & Review | Đề xuất CSV + xem trước dữ liệu/xung đột, sau nghiệm thu dashboard | Chưa duyệt/chưa triển khai |

Đề xuất CSV từng mang V1.45.3 chưa được xây dựng. Bản hiện tại là phạm vi dashboard Boss chốt, không tự triển khai ý tưởng khác.

---

## Lịch sử roadmap

# Quick Jira Log V1.45.2 — Day-Month-Year Datepickers

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.45.1 | Modal center quản lý lịch và chi tiết Tổng hợp | ZIP baseline Boss cung cấp |
| V1.45.2 | Ô ngày DD/MM/YYYY, native picker + ISO contract, validation/đồng bộ trường động | Hoàn tất source/kiểm thử tự động; chờ deploy/nghiệm thu PC/iPhone |
| V1.45.3 | Company Calendar Import & Review | Đề xuất CSV và xem trước, chưa triển khai |

Đề xuất import trước đó chưa được duyệt; V1.45.2 thực tế là phạm vi ngày/tháng Boss yêu cầu. Không cần migration mới.

---

## Lịch sử

# Quick Jira Log V1.45.1 — Centered Calendar Management & Summary Modals

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.45.0 | Lịch công ty và nhắc theo ngày làm việc | ZIP baseline Boss cung cấp |
| V1.45.1 | Modal quản lý lịch riêng, sửa combobox PC, chi tiết Tổng hợp center | Hoàn tất source/kiểm thử tự động; chờ deploy và nghiệm thu trực quan |
| V1.45.2 | Company Calendar Import & Review — CSV và xem trước | Đề xuất, chưa duyệt/chưa triển khai |

Đề xuất CSV từng mang số V1.45.1 chưa được xây dựng; bản 1.45.1 thực tế là phạm vi giao diện Boss yêu cầu lần này. Không cần migration mới từ V1.45.0.

---

## Lịch sử roadmap

# Quick Jira Log V1.45.0 — Shared Company Calendar & Working-Day Reminders

| Phiên bản | Mục tiêu / chức năng | Dữ liệu / điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- |
| V1.44.2 | Tổng hợp full-screen và tab phân bổ | ZIP Boss cung cấp | Baseline |
| V1.45.0 | Lịch công ty HuyVD quản lý; nghỉ/làm bù; giờ mục tiêu, phân bổ và thông báo dùng ngày làm việc thực | Migration 008, server-only ACL, revision/audit, queue reconciliation; test SQL/UI/regression | Hoàn tất source/kiểm thử tự động; chờ Boss migration/deploy/nghiệm thu thật |
| V1.45.1 | Company Calendar Import & Review | Đề xuất CSV import + preview/validation; chỉ làm sau bản 1.45.0 được nghiệm thu | Đề xuất, chưa duyệt/chưa triển khai |

V1.44.3 Search & Sorting trước đây chỉ là ý tưởng; không nằm trong phạm vi bản lịch công ty đã được Boss chốt. Không gán trạng thái hoàn tất cho ý tưởng đó.

---

## Lịch sử roadmap

# Quick Jira Log V1.44.2 — Fullscreen Summary Details & Distribution Tabs

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.44.1 | Nhắc chốt tháng | Baseline Boss cung cấp |
| V1.44.2 | Chi tiết Tổng hợp full-screen, X-only dismissal, phân bổ bằng tab và giữ ngữ cảnh sửa | Source và kiểm thử tự động hoàn tất; chờ deploy/nghiệm thu thật |
| V1.44.3 | Summary Detail Search & Sorting | Đề xuất, chưa triển khai |

Không cần migration mới từ V1.44.1. Phần dưới là lịch sử roadmap.

---

# Quick Jira Log V1.44.1 — Final Month-End Closing Reminders

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.43.2 | Cài đặt cuộn về đầu và lịch tháng nhanh | Nguồn ZIP Boss cung cấp |
| V1.44.0 | Nhắc chốt tháng 21:00, cuối tuần dời về Thứ Sáu | Đã bàn giao trước đó |
| V1.44.1 | Đầy đủ cơ chế chốt tháng và nội dung cuối cùng Boss chốt, nâng trực tiếp từ V1.43.2 | Hoàn tất source/kiểm thử tự động; chờ migration/deploy/nghiệm thu thật |
| V1.44.2 | Notification Diagnostics & Device Management | Đề xuất, chưa triển khai |

Phần dưới là lịch sử roadmap.

---

# Quick Jira Log V1.44.0 — Month-End Closing Reminders

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.43.2 | Reset cuộn Cài đặt, tối ưu đọc lịch tháng | Đã bàn giao |
| V1.44.0 | Dời chốt cuối tuần về Thứ Sáu, thêm nhắc 21:00 và dedup theo slot | Hoàn tất source/kiểm thử tự động; chờ migration/deploy/nghiệm thu thật |
| V1.44.1 | Notification Diagnostics & Device Management | Đề xuất, chưa triển khai |

Ý tưởng tạo subtask cá nhân chưa triển khai. Phần dưới là lịch sử roadmap.

---

# Quick Jira Log V1.43.2 — Settings Scroll Reset & Faster Month Calendar

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.43.1 | Bố cục Cài đặt và nội dung nhắc theo ngày | Đã bàn giao |
| V1.43.2 | Reset cuộn Cài đặt, tháng tải tổng quan trước/OT ngày sau, tách cache và bảo vệ phản hồi cũ | Hoàn tất source/kiểm thử tự động; chờ deploy và đo/nghiệm thu thật |
| V1.43.3 | Notification Diagnostics & Device Management | Đề xuất, chưa triển khai |

Phần dưới là lịch sử roadmap.

---

# Quick Jira Log V1.43.1 — Settings Layout & Contextual Daily Reminders

| Phiên bản | Chức năng | Trạng thái |
| --- | --- | --- |
| V1.43.0 | Radio lịch ngày/tuần/tháng và chống trùng | Đã bàn giao |
| V1.43.1 | Sắp xếp Cài đặt, header đủ rộng, nội dung Hằng ngày theo tháng/Thứ Sáu/ngày thường | Hoàn tất source/kiểm thử tự động; chờ migration/deploy/nghiệm thu thật |
| V1.43.2 | Notification Diagnostics & Device Management | Đề xuất, chưa triển khai |

Phần dưới là lịch sử roadmap.

---

# Quick Jira Log V1.43.0 — Daily, Weekly & Monthly Logwork Reminders

| Phiên bản | Chức năng | Trạng thái |
| --- | --- | --- |
| V1.42.2 | Toggle theo chủ đề, trượt ngay/toast | Đã bàn giao |
| V1.43.0 | Radio ngày/tuần/tháng, server chỉ gửi lịch chọn, migration chống trùng theo ngày | Hoàn tất source và kiểm thử tự động; chờ migration/deploy/nghiệm thu thật |
| V1.43.1 | Notification Diagnostics & Device Management | Đề xuất, chưa triển khai |

Phần dưới là lịch sử roadmap các bản trước.

---

# Quick Jira Log V1.42.2 — Theme-Aware Push Toggle & Instant Feedback

| Phiên bản | Chức năng | Trạng thái |
| --- | --- | --- |
| V1.42.1 | Công tắc bật/tắt và modal giới thiệu | Đã bàn giao |
| V1.42.2 | Một hàng nhãn/thử/toggle, màu chủ đề, trượt ngay trong lúc chờ và toast kết quả | Hoàn tất source/kiểm thử tự động; chờ deploy và nghiệm thu thật |
| V1.42.3 | Notification Diagnostics & Device Management | Đề xuất, chưa triển khai |

Không cần migration mới từ V1.42.1. Phần dưới là lịch sử roadmap.

---

# Quick Jira Log V1.42.1 — Push Toggle & Opt-in Introduction

| Phiên bản | Chức năng | Trạng thái |
| --- | --- | --- |
| V1.42.0 | Nhắc logwork 17:30 cuối tháng, Web Push/Supabase/Cron | Boss xác nhận gửi thử thành công; lịch tháng cần theo dõi thực tế |
| V1.42.1 | Công tắc bật/tắt và modal giới thiệu sau đăng nhập | Source + kiểm thử tự động hoàn tất; chờ deploy/nghiệm thu giao diện thật |
| V1.42.2 | Notification Diagnostics & Device Management | Đề xuất, chưa triển khai |

Không cần migration mới từ V1.42.0. Phần dưới là lịch sử roadmap.

---

# Quick Jira Log V1.42.0 — Month-End Logwork Push Reminders

| Phiên bản | Mục tiêu | Trạng thái |
| --- | --- | --- |
| V1.42.0 | Push nhắc chung 17:30 cuối tháng, đăng ký thiết bị, queue/Cron/migrations, gửi thử và mở tháng cần log | Source + kiểm thử hoàn tất; cần cấu hình Supabase/VAPID/Cron và nghiệm thu thiết bị thật |
| V1.42.1 — Notification Diagnostics & Device Management | Đề xuất quản lý nhiều thiết bị và lịch sử gửi | Chưa triển khai |
| Work Holiday Settings | Đề xuất cấu hình ngày nghỉ riêng | Giữ đề xuất, chưa triển khai |

---

# Quick Jira Log V1.41.6 — Status Bar Countdown & Plain Footer

| Phiên bản | Nội dung | Trạng thái |
| --- | --- | --- |
| V1.41.6 | Countdown trong thanh trạng thái, responsive; copyright footer bỏ nền/viền | Source hoàn thiện; kiểm tra DOM/logic đạt, chờ nghiệm thu browser |
| V1.41.7 — Work Holiday Settings | Đề xuất cấu hình ngày nghỉ riêng | Chưa triển khai |

---

# Quick Jira Log V1.41.5 — Update Modal & Event Countdown

| Phiên bản | Mục tiêu | Trạng thái |
| --- | --- | --- |
| V1.41.5 | Popup cập nhật giữa màn hình/backdrop, copyright đồng bộ footer, đếm ngược sự kiện realtime theo giờ Việt Nam và đồng bộ giờ server | Source hoàn thiện; kiểm thử logic đạt; chờ nghiệm thu browser/thiết bị |
| V1.41.7 — Work Holiday Settings | Đề xuất cấu hình ngày nghỉ riêng | Chưa triển khai |

---

# Quick Jira Log V1.41.4 — Dashboard Day & Night Themes

| Phiên bản | Mục tiêu | Trạng thái |
| --- | --- | --- |
| V1.41.4 | 7 chủ đề đêm dùng palette/banner dark trên dashboard; 12 chủ đề có ảnh light riêng; giữ 20/11 | Source hoàn thiện; unit/scope/GPU đạt; chờ nghiệm thu layout thiết bị |
| V1.41.7 — Work Holiday Settings | Đề xuất cấu hình ngày nghỉ riêng | Chưa triển khai |

---

# Quick Jira Log V1.41.1 — FIFO Auto Logwork & Holiday Calendar

| Phiên bản | Mục tiêu | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- |
| V1.41.1 | Tạo trước log trước, cân đủ 8h và ngày nghỉ dễ thấy | Giữ created/ID; cân số task rồi gán nhóm liên tiếp; quỹ giờ tới từng phút; tên lễ và nền đỏ; không đổi DB | Kiểm thử thứ tự/quỹ giờ/lịch và API đạt | Đã xây dựng source; chờ nghiệm thu thiết bị |
| V1.41.7 — Work Holiday Settings | Cấu hình ngày nghỉ riêng | Ngày đơn/khoảng nghỉ Tết; cần Boss chốt đồng bộ | Boss duyệt yêu cầu trước khi xây dựng | Đề xuất |
| Theme Device QA | Nghiệm thu chủ đề PC/iPhone | FPS, bộ nhớ và chuyển chế độ | Kiểm tra thiết bị thật | Giữ đề xuất cũ |

V1.41.1 được thực hiện theo yêu cầu ưu tiên FIFO và lịch ngày nghỉ hiện tại. Work Holiday Settings chuyển thành đề xuất V1.41.7, chưa triển khai.

---

# Quick Jira Log V1.41.0 — Holiday-Aware Auto Logwork

| Phiên bản | Mục tiêu | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- |
| V1.41.0 | Tự né ngày nghỉ khi log tự động | 7 quy tắc nghỉ hằng năm, âm lịch Giỗ Tổ, tách phạm vi tự động/thủ công, thông báo ngày chuyển; không đổi DB | Kiểm thử lịch, phân bổ, kéo tay và API đạt | Đã xây dựng source; chờ nghiệm thu thiết bị |
| V1.41.1 — Work Holiday Settings | Cấu hình lịch nghỉ riêng | Ngày đơn, khoảng nghỉ Tết; cần Boss chốt phạm vi và đồng bộ | Boss duyệt yêu cầu rồi xây dựng | Đề xuất |
| Theme Device QA | Kiểm tra chủ đề trên thiết bị thật | FPS, bộ nhớ, chuyển sáng/tối PC/iPhone | Nghiệm thu thiết bị | Hoãn; giữ đề xuất cũ |

V1.41.0 trong đề xuất Lookup & Logwork trước đó được cụ thể hóa theo yêu cầu hiện tại thành Holiday-Aware Auto Logwork. Phần tra cứu chưa thuộc phạm vi lần này.

---

# Quick Jira Log V1.40.5 — Holiday Motion & Motif Refinement

| Phiên bản | Mục tiêu | Công việc kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- |
| V1.40.5 | Đa dạng card và chuyển động 10 chủ đề mới | 40 họa tiết, 20 lựa chọn hiệu ứng, GPU vùng vật thể, cờ vải; không đổi database | Logic, raster và GPU qua kiểm tra; bàn giao source | Đã xây dựng; chờ nghiệm thu thiết bị |
| V1.40.6 — Theme Device QA | Nghiệm thu PC/iPhone | Chuyển sáng/tối, bật/tắt, FPS thực, bộ nhớ | Kiểm chứng trên thiết bị thật | Đề xuất |
| V1.41.0 — Lookup & Logwork | Cải tiến tra cứu và logwork | Chốt phạm vi trước khi xây dựng | Boss duyệt phạm vi | Đề xuất |

---

# Quick Jira Log V1.40.4 — Seamless Theme Blending

Sửa mép ảnh của 10 chủ đề mới để hòa mềm vào nền như chủ đề 20/11 cũ, cho cả lightmode và darkmode.

- Nguyên nhân: lớp hòa ảnh trước đây nằm trên khung ngoài; ảnh 3:1 nằm lọt bên trong nên các mép ảnh vẫn cứng. Chuyển lớp hòa lên đúng mặt phẳng ảnh và đối tượng động, làm mềm đủ bốn mép và bỏ nền màu phụ phía sau.
- Dùng cùng tỷ lệ chuyển tiếp như ảnh 20/11: ngang 0–20% và 95–100%, dọc 0–8% và 88–100%. Căn phải mặt phẳng ảnh; không kéo méo hay thay đổi ảnh đã duyệt.
- Áp dụng cho Tết Dương lịch, Nguyên Tiêu, Quốc tế Phụ nữ, Giỗ Tổ Hùng Vương, Đoan Ngọ, Gia đình Việt Nam, Vu Lan, Quốc khánh, Phụ nữ Việt Nam và Văn hóa Việt Nam.
- Dùng chung ở dashboard, đăng nhập, splash và xem trước. Giữ chiều cao PC 136px, mobile clamp(104px,31vw,142px), palette và hiệu ứng hiện có. 10 chủ đề cũ, lịch và cấu hình tài khoản không thay đổi.
- Bổ sung tài nguyên mặt nạ vector seasonal-feather.svg vào cache PWA V1.40.4. Không cần migration cơ sở dữ liệu. Sau khi deploy, cập nhật PWA để nhận CSS và tài nguyên mới.

Kiểm tra: npm test PASS; npm run test:blend-render PASS 40 trường hợp (10 chủ đề × 2 chế độ × 2 kích thước khung), kiểm tra mép hòa nền, vùng chi tiết không bị trống và tái hiện nguyên nhân khung ảnh cũ. Test render cần Sharp trong môi trường QA, không thêm dependency chạy app. Browser test đã bổ sung kiểm tra computed style nhưng Chromium bị môi trường chặn khởi chạy; chưa nghiệm thu toàn trang hoặc đo FPS trên thiết bị thật. Chưa push/deploy trong lần bàn giao.

Bản tiếp theo đề xuất: V1.40.5 — Theme Device QA, nghiệm thu PC/iPhone và hiệu chỉnh theo phản hồi; chưa xây dựng.

---

# Quick Jira Log V1.40.3 — Compact Holiday Banners

| Phiên bản | Mục tiêu | Công việc và dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- |
| V1.40.3 | Banner thấp theo mẫu duyệt | 20 panorama sáng/tối, khung3:1, hiệu ứng cùng tọa độ; không đổi lịch hoặc database | Logic và render qua kiểm tra; chiều cao giới hạn theo CSS | Đã xây dựng source; chờ nghiệm thu thiết bị |
| V1.40.4 — Compact Device QA | Kiểm tra sử dụng trên PC/iPhone | Hiệu chỉnh ảnh, không gian dữ liệu và FPS theo phản hồi | Nghiệm thu thiết bị | Đề xuất |
| V1.41.0 — Lookup & Logwork | Chọn nhiều Sub-task từ Tra cứu | Đưa vào Log tất cả | Thống nhất và kiểm thử luồng | Đề xuất |

Bảng này thay thế đề xuất ở các mục lịch sử dưới đây.

---

# Quick Jira Log V1.40.2 — Scenic Holiday Themes

Bảng hiện tại thay thế đề xuất ở các mục lịch sử bên dưới.

| Phiên bản | Mục tiêu | Công việc và dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- |
| V1.40.2 | Background chân thực cho 10 chủ đề mới | 20 biến thể sáng/tối, mặt phẳng chung cho hiệu ứng, palette light, cache PWA; không migration | Logic, lifecycle, clip/raster kiểm tra được; ảnh cũ giữ nguyên | Đã xây dựng source, chờ nghiệm thu thiết bị |
| V1.40.3 — Scenic Device QA | Hoàn thiện trên PC/iPhone | Hiệu chỉnh sau phản hồi về màu, ảnh, vị trí hiệu ứng và FPS | Nghiệm thu thiết bị | Đề xuất |
| V1.41.0 — Lookup & Logwork | Chọn nhiều Sub-task từ Tra cứu | Đưa lựa chọn vào Log tất cả | Thống nhất nghiệp vụ và kiểm thử luồng | Đề xuất |

---

# Quick Jira Log V1.40.1 — Holiday Artwork Clipping Fix

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.40.1 | Sửa lọt ô ảnh lân cận trong 10 chủ đề mới; kiểm thử clip theo tọa độ nguồn | Đã xây dựng source |
| V1.40.2 — Holiday Device QA | Nghiệm thu PC/iPhone, hiệu chỉnh hình ảnh và chuyển động theo phản hồi | Đề xuất |
| V1.41.0 — Lookup & Logwork | Chọn nhiều Sub-task từ Tra cứu đưa vào Log tất cả | Đề xuất |

Bảng này thay thế các đề xuất cũ ở phần lịch sử phía dưới.

---

# Quick Jira Log V1.40.0 — Vietnamese Holiday Collection

Bảng này thay thế các đề xuất phiên bản cũ ở phần lịch sử bên dưới.

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.40.0 | Thêm 10 ngày lễ, ảnh tách lớp, 20 hiệu ứng mới, lịch dương/âm mặc định | Đã xây dựng source |
| V1.40.1 — Holiday Visual QA | Nghiệm thu và hiệu chỉnh hình ảnh/FPS trên PC, iPhone | Đề xuất |
| V1.41.0 — Lookup & Logwork | Chọn nhiều Sub-task từ Tra cứu đưa vào Log tất cả | Đề xuất, chưa xây dựng |

---

# Quick Jira Log V1.39.13 — Theme Artwork Size Alignment

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.13 | Đồng bộ vùng ảnh, grid, mask và cách căn ảnh 20/11 giữa light/dark | Đã xây dựng source |
| V1.39.14 | Đề xuất ảnh light/dark cho chủ đề kế tiếp sau duyệt | Chưa xây dựng |

---

# Quick Jira Log V1.39.12 — Teachers Day Dual Artwork

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.12 | Ảnh 20/11 riêng theo light/dark, hòa nền sáng PC, giữ sửa header mobile V1.39.11 | Đã xây dựng source |
| V1.39.13 | Đề xuất mở rộng ảnh light/dark cho các chủ đề còn lại sau duyệt | Chưa xây dựng |
| V1.40.0 | Tra cứu & Logwork | Đề xuất |

---

# Quick Jira Log V1.39.11 — Mobile Theme Header

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.11 | Tách ảnh và nút trên mobile khi có chủ đề; quay về header cũ khi không có chủ đề | Đã xây dựng source |
| V1.40.0 | Chọn nhiều Sub-task từ Tra cứu đưa vào Log tất cả | Đề xuất |

---

# Quick Jira Log V1.39.10 — Teachers Day Card Lettering

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.10 | Thêm chữ 20/11 vào ảnh chủ đề dùng chung; cập nhật cache PWA | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork, chọn nhiều Sub-task để đưa vào Log tất cả | Đề xuất |

---

# Quick Jira Log V1.39.9 — Seamless Theme Cards

| Phiên bản | Mục tiêu và phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.9 | Header PC hai hàng ở trái, ảnh hòa nền bên phải; 10 bộ họa tiết card đồng bộ trên dashboard, đăng nhập và xem trước | Đã xây dựng source; kiểm thử logic qua, cần nghiệm thu trình duyệt thật |
| V1.40.0 | Tra cứu & Logwork: chọn nhiều Sub-task từ Tra cứu để đưa vào Log tất cả, xem lại danh sách trước xác nhận | Đề xuất, chưa xây dựng |

---

# Quick Jira Log V1.39.8 — Original Light Palette & Inline Preview

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.8 | Khôi phục light mode V1.39.3 và xem trước nhỏ trong cấu hình | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork | Đề xuất |

---

# Quick Jira Log V1.39.7 — Seasonal Light Palettes

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.7 | 10 bảng màu light mode và đồng bộ tương phản dashboard | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork | Đề xuất |

---

# Quick Jira Log V1.39.6 — Live Dashboard Preview

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.6 | Xem trước dashboard thật, thoát bằng ESC/nút, màu tối chủ đề độc lập nút sáng/tối | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork | Đề xuất |

---

# Quick Jira Log V1.39.5 — Dashboard Preview & Theme Scope

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.5 | Ô chọn PC, dashboard xem trước và dark mode theo màn hình | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork | Đề xuất |

---

# Quick Jira Log V1.39.4 — Stable Scenes & Seasonal Dark Mode

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.4 | Dark mode theo chủ đề, sửa méo mặt trăng và Dinh Độc Lập trên trình xem trước, cảnh áp dụng và video dự phòng | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork | Đề xuất |

---

# Quick Jira Log V1.39.3 — Scene Motion Refinement

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.3 | Hiệu ứng khớp ảnh gốc, cánh hoa và dơi, video chuyển động dự phòng | Đã xây dựng source |
| V1.40.0 | Chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả | Đề xuất |

---

# Quick Jira Log V1.39.2 — Seasonal Motion & Entry Screens

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.2 | Chuyển động theo cảnh, lịch tự áp dụng, màn tải và đăng nhập theo mùa | Đã xây dựng source |
| V1.40.0 | Chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả | Đề xuất |

---

# Quick Jira Log V1.39.1 — Seasonal Preview & Artwork

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.39.1 | Minh họa 10 chủ đề, sửa xem trước trên màn nhỏ và đơn giản hóa lịch | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork, chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả | Đề xuất |

---

# Quick Jira Log V1.39.0 — Seasonal Themes

| Phiên bản | Mục tiêu | Phạm vi | Điều kiện kiểm tra | Trạng thái |
| --- | --- | --- | --- | --- |
| V1.39.0 | Cá nhân hóa theo dịp | 10 chủ đề, lịch dương và âm, sinh nhật riêng, chuyển động chọn được | Kiểm tra mốc ngày và tài khoản, xem trước sáng/tối, xác nhận trình duyệt và FPS trên thiết bị mục tiêu | Đã xây dựng source, đã chạy kiểm thử logic |
| V1.40.0 | Tra cứu & Logwork | Chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả | Xem trước lịch và xác nhận đúng danh sách đã chọn | Đề xuất |
| V1.41.0 | Logwork Workspace | Tinh chỉnh nhập giờ, phân bổ và phản hồi theo Subtask | Hoàn thành logwork theo nhóm và đối chiếu kết quả từng Subtask | Đề xuất |

---

# Quick Jira Log V1.38.6 — Visual QA

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.38.6 | Visual QA · tràn chữ, nhãn lịch, vùng nút khi cuộn và các bài kiểm tra hồi quy | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork · chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả | Đề xuất |

---

# Quick Jira Log V1.38.5 — Calendar & Reports Polish

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.38.5 | Calendar & Reports Polish · nhãn Lịch, trục giờ, trạng thái và cách đọc báo cáo | Đã xây dựng source |
| V1.38.6 | Visual QA · rà soát sáng/tối trên PC/mobile | Đã xây dựng source |

---

# Quick Jira Log V1.38.4 — Jira Cards & Forms Polish

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.38.4 | Jira Cards & Forms Polish · thẻ Tra cứu, Chi tiết Jira và form Logwork | Đã xây dựng source |
| V1.38.5 | Calendar & Reports Polish · tinh chỉnh Lịch, Tổng hợp và Thống kê | Đề xuất |

---

# Quick Jira Log V1.38.3 — Home & Toolbar Polish

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.38.3 | Home & Toolbar Polish · số giờ, tiến độ, thẻ màn chính và taskbar | Đã xây dựng source |
| V1.38.4 | Jira Cards & Forms Polish · tinh chỉnh Tra cứu, chi tiết và form Logwork | Đề xuất |

---

# Quick Jira Log V1.38.2 — Visual Foundation

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.38.2 | Visual Foundation · bộ màu, kiểu chữ, viền, bóng, icon và trạng thái điều khiển | Đã xây dựng source |
| V1.38.3 | Home & Toolbar Polish · tinh chỉnh màn chính và taskbar theo bố cục V1.38.1 | Đã xây dựng source |
| V1.38.4 | Jira Cards & Forms Polish · tinh chỉnh Tra cứu, chi tiết và form Logwork | Đề xuất |
| V1.38.5 | Calendar & Reports Polish · tinh chỉnh Lịch, Tổng hợp và Thống kê | Đề xuất |
| V1.38.6 | Visual QA · rà soát sáng/tối trên PC/mobile | Đã xây dựng source |

---

# Quick Jira Log V1.38.1 — Original Toolbar & Personal Summary

| Phiên bản | Phạm vi | Trạng thái |
| --- | --- | --- |
| V1.38.1 | Khôi phục bố cục và taskbar cũ, trả lại lối vào Tổng hợp cá nhân, giữ chỉnh sửa về hiển thị | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork | Đề xuất |

---

# Quick Jira Log V1.38.0 — Design System & Navigation

| Phiên bản | Mục tiêu | Phạm vi | Trạng thái |
| --- | --- | --- | --- |
| V1.38.0 | Chuẩn hóa nền tảng UI PC và mobile | Bộ giao diện dùng chung, điều hướng, bottom sheet, thanh xác nhận Logwork và giữ trạng thái giữa các màn | Đã xây dựng source |
| V1.40.0 | Tra cứu & Logwork | Chọn nhiều Subtask, đưa vào Log tất cả và xem trước lịch | Đề xuất |
| V1.41.0 | Logwork Workspace | Tinh chỉnh nhập giờ và phân bổ, thao tác theo thẻ, phản hồi từng Subtask | Đề xuất |
| V1.42.0–V2.0.0 | Hoàn thiện trải nghiệm | Lịch, Tổng quan & Thống kê, form Jira, hiệu năng và nghiệm thu phát hành | Đề xuất |

---

# Quick Jira Log V1.37.7 — Faster Bulk Preview

| Phiên bản | Mục tiêu | Chức năng | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- |
| V1.37.7 | Rút ngắn thời gian mở lịch nháp | Gom truy vấn tuần, tải mô tả trong nền | Mở lịch khi audit hoàn tất, giữ khung đã xác minh và đối chiếu lại trước khi ghi | Đã xây dựng |
| V1.40.0 | Logwork từ Tra cứu | Chọn Subtask và đưa vào Log tất cả | Dùng được lịch xem trước và xác nhận từ danh sách đã chọn | Đã chuyển sang V1.40.0 theo roadmap UI/UX |

---

# Quick Jira Log V1.37.6 — Member Man-days & Ranking

- **Thống kê dự án → thẻ thành viên** hiển thị Man-days ở góc dưới bên phải, sau phần phân loại giờ.
- Man-days bằng tổng giây đã log của thành viên trong kỳ chia 28.800, gồm giờ thường, OT và giờ chưa xác định OT. Hiển thị tối đa hai chữ số thập phân theo định dạng tiếng Việt. Ví dụ 8h thường + 2h OT = 1,25 Man-days.
- Số thứ tự đứng trước tên và bắt đầu từ 1 theo danh sách đang hiển thị. Với **Giờ đã log**, người có nhiều giờ nhất đứng đầu. Số thứ tự cập nhật khi đổi sang Subtask đã log, Tên thành viên hoặc lọc một thành viên.

Đã xây dựng trên source V1.37.5 Boss gửi. **Không cần chạy migration mới.**

**Đề xuất tiếp theo:** V1.38.0 — Logwork từ Tra cứu, đưa Subtask đã chọn sang luồng Log tất cả để xem trước và xác nhận.

---

# Quick Jira Log V1.37.5 — Compact Subtask Grid

- Sửa cách hiểu của V1.37.4: tăng diện tích vùng chứa, không kéo dài từng thẻ. Thẻ PC cố định 190px khi nhập giờ, 120px khi Phân bổ tự động; tóm tắt tối đa 2 dòng, mở sửa mô tả/OT vẫn cuộn trong thẻ khi cần.
- Bỏ giới hạn 6 thẻ. Lưới từ 1100px tự thêm cột theo chiều rộng với mỗi cột tối thiểu 340px; PC hẹp hơn giữ 2 cột. Nhiều hàng nhỏ gọn nằm sát đầu danh sách, khoảng cách 10px. Thẻ đồng kích thước, không kéo giãn để lấp đầy phần trống.
- Giữ khung PC rộng của V1.37.4, header/progress gọn, footer cố định và cuộn tự do. Giữ nguyên giao diện mobile, API và luồng logwork.
- Kiểm tra danh sách 30 thẻ: PC 1904×884 thấy 15 thẻ đầy đủ, 1920×1080 thấy 20; CSS 1523×707 (mô phỏng zoom 125%) thấy 8. Số lượng phụ thuộc cửa sổ và chế độ nhập.

Source dựa trên V1.37.4 Boss gửi. Không đổi dependency, biến môi trường hay DB. **Không cần chạy migration mới.** Triển khai toàn bộ source với Node 24 theo hướng dẫn README; PWA nhận cache V1.37.5. Chưa push/deploy. Rollback bằng source V1.37.4, không xóa dữ liệu.

File: **Quick Jira Log V1.37.5 — Compact Subtask Grid.zip**.

Đề xuất tiếp theo: **V1.38.0 — Logwork từ Tra cứu**, chọn Subtask rồi dùng luồng xem trước/xác nhận hiện có; chưa xây dựng.

---

# V1.37.4 — Desktop Bulk Workspace — đã xây dựng

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái/phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| V1.37.4 | Tối đa không gian danh sách Log tất cả PC | Khung gần toàn cửa sổ, header/capacity gọn, 6 thẻ đồng kích thước khi đủ chỗ | CSS bulk desktop hợp nhất, đo kích thước scroller thực; không đổi API | Kiểm tra nhiều viewport/zoom, cuộn và luồng nhập giờ/OT/xác nhận | Đã xây dựng trên V1.37.3 |
| V1.38.0 | Logwork từ Tra cứu | Chọn Subtask → Log tất cả → xem trước và xác nhận | Tái sử dụng luồng hiện có, kiểm tra quyền/điều kiện Jira | Boss chọn trước khi xây dựng | Đề xuất, chưa xây dựng |

Không cần chạy migration mới. ZIP: **Quick Jira Log V1.37.4 — Desktop Bulk Workspace.zip**.

---

# V1.37.3 — Log tất cả PC: Cuộn & thẻ rõ ràng — đã xây dựng

| Phiên bản | Mục tiêu | Phạm vi | Trạng thái |
| --- | --- | --- | --- |
| V1.37.3 | Cuộn ổn định, dễ phân biệt Subtask trên PC | Wheel toàn hộp thoại; mô tả cuộn riêng; viền/nền/bóng sáng tối; giữ mobile | Đã xây dựng trên V1.37.2 |
| V1.38.0 | Logwork từ Tra cứu | Chọn Subtask từ Tra cứu → Log tất cả → xem trước và xác nhận | Đề xuất, chưa xây dựng |

Không cần chạy migration mới. File: **Quick Jira Log V1.37.3 — Desktop Bulk Scroll & Card Clarity.zip**.

---

# V1.37.2 — Working Tree Search & Desktop Lookup — đã xây dựng

| Phiên bản | Mục tiêu | Chức năng | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.37.2 | Tìm đủ kết quả, tăng không gian Tra cứu PC | Quét tiếp tự động; tìm mã/tên không dấu/hoa thường; progress/retry; PC rộng và bộ lọc gọn | Cursor Jira nguồn, API bounded scan + hủy request cũ; desktop stylesheet từ 900px | API/browser, hồi quy cây/filter/chi tiết; xác minh Jira thật sau deploy | Đã xây dựng trên V1.37.1 |
| V1.38.0 | Logwork từ Tra cứu | Chọn nhiều Subtask, chuyển sang Log tất cả, review và xác nhận | Tái sử dụng luồng log hiện có | Boss chọn trước khi xây dựng | Đề xuất, chưa xây dựng |

Không cần chạy migration mới. ZIP: **Quick Jira Log V1.37.2 — Working Tree Search & Desktop Lookup.zip**.

---

# V1.37.1 — Hiệu chỉnh block thống kê — đã xây dựng

Khôi phục màu nền cũ, tách nhãn mobile thành Ngày / (Man-days), xuống dòng toàn bộ phần thập phân và co phần nguyên dài theo chiều rộng. Kiểm tra theo TESTING.md. Dựa trên V1.37.0, không đổi API/dữ liệu.

Phiên bản tiếp theo đề xuất: **V1.38.0 — Logwork từ Tra cứu**, chọn nhiều Subtask và chuyển sang Log tất cả hiện có; chưa xây dựng.

---

# V1.37.0 — Thống kê dự án: Man-days & mốc log đầu tiên

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật và dữ liệu | Điều kiện hoàn thành | Trạng thái / phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| V1.37.0 | Thống kê dự án rõ ràng hơn | 4 KPI, Man-days, tìm thành viên, mốc Subtask đầu tiên, bộ lọc đẹp hơn | Tính từ giây gốc; mốc toàn thời gian trong trang đọc hiện có; checkpoint; lọc thành viên cục bộ | Unit/API và browser PC/mobile; xác minh Jira thật sau deploy | Đã xây dựng trên V1.36.0 |
| V1.38.0 | Logwork từ Tra cứu | Chọn nhiều Subtask đủ điều kiện, chuyển sang Log tất cả và review lịch | Tái dùng luồng phân bổ/xem trước/xác nhận; kiểm tra quyền/điều kiện | Boss chọn trước khi xây dựng | Đề xuất, chưa xây dựng |

Phạm vi mới của Boss dùng số V1.37.0 cho thống kê; đề xuất Logwork từ Tra cứu trước đây chuyển sang V1.38.0. Không tự triển khai phần đó.

---

# V1.36.0 — Working Tree: Truy cập nhanh

| Phiên bản | Mục tiêu | Chức năng | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.36.0 | Mở đúng Epic/công việc nhanh | Ghim, tiếp tục Epic, khôi phục vị trí, lọc Status/Assignee | localStorage theo tài khoản; JQL server; đọc lại quyền khi mở | Unit/API và UI theo TESTING.md; cần kiểm tra Jira thực tế sau deploy | Đã xây dựng |
| V1.38.0 | Logwork từ Tra cứu | Chọn nhiều Subtask đủ điều kiện và chuyển sang Log tất cả hiện có | Tái sử dụng luồng phân bổ/xem trước/xác nhận, kiểm tra điều kiện Jira | Boss chọn trước xây dựng | Đề xuất, chưa xây dựng |

# V1.35.8 — Đã xây dựng
Chuẩn hóa controls Tra cứu, Reporter/Created và icon Type/Priority, tải/xem ảnh gốc theo phần. Xem RELEASE_V1.35.8.md. Đề xuất tiếp V1.36.0 — Truy cập nhanh, chưa xây dựng.

# V1.35.7 — Đã xây dựng
Đồng nhất nền xanh nút tìm kiếm, chuyển + tạo công việc trong Epic vào hàng tìm kiếm và tăng dấu +. Xem RELEASE_V1.35.7.md. Đề xuất tiếp V1.36.0 — Truy cập nhanh, chưa xây dựng.

# V1.35.6 — Đã xây dựng
Tiến trình log ngày/tuần, chuyển về lịch thật sau thành công, icon vừa xem lưu bền và tạo công việc theo Epic. Xem RELEASE_V1.35.6.md. Đề xuất tiếp V1.36.0 — Truy cập nhanh, chưa xây dựng.

# V1.35.5 — Đã xây dựng
Lưới Log tất cả PC: thẻ cùng kích thước, tên rút gọn, tối đa 6 thẻ đầy đủ trong một khung. Xem RELEASE_V1.35.5.md. Kế tiếp đề xuất V1.36.0, chưa xây dựng.

# V1.35.4 — Đã xây dựng
Mở rộng lưới Log tất cả PC: 3–4 cột, thẻ gọn và thêm diện tích danh sách. Xem RELEASE_V1.35.4.md. Kế tiếp đề xuất V1.36.0 — Truy cập nhanh, chưa xây dựng.

# V1.35.3 — Đã xây dựng
Chuẩn hóa PC cho Log tất cả và các chức năng Jira/thống kê, stylesheet tách biệt từ 900px, mobile giữ nguyên. Xem RELEASE_V1.35.3.md. Kế tiếp đề xuất V1.36.0 — Truy cập nhanh, chưa xây dựng.

# V1.35.2 — Đã xây dựng
Đồng nhất icon loại công việc ở các danh sách Jira/logwork/thống kê. Xem RELEASE_V1.35.2.md. Đề xuất kế tiếp V1.36.0 — Truy cập nhanh, chưa xây dựng.

# V1.35.1 — Đã xây dựng
Thay nhánh xổ bằng danh sách Epic trong popup/bottom sheet, tìm chứa từ không dấu theo mã/tên qua phân trang, icon loại Jira và toolbar gọn. Xem RELEASE_V1.35.1.md. Kế tiếp đề xuất V1.36.0 — Truy cập nhanh; chưa xây dựng.

# Cập nhật roadmap — 25/10/2026

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật & dữ liệu | Điều kiện hoàn thành | Phụ thuộc |
| --- | --- | --- | --- | --- | --- |
| V1.35.0 | Working Tree — đã xây dựng, QA mô phỏng | Duyệt Epic, tìm Story, tạo Subtask đúng cha | Jira Epic Link/parent, tải từng nhánh; không DB mới | API và browser QA; cần xác minh Epic thực tế sau deploy | V1.34.7 |
| V1.36.0 | Truy cập nhanh — đề xuất, chưa xây dựng | Ghim Epic/Story, nhớ nhánh, lọc trạng thái/người phụ trách | Lưu tùy chọn theo tài khoản và truy vấn Jira | Boss chọn phạm vi trước xây dựng | V1.35.0 |

Kế hoạch V1.35.0 Củng cố bảo mật API trước đây đã hủy theo yêu cầu Boss, không nằm trong bản Working Tree này. Các mục lịch sử bên dưới giữ để tham khảo.

---

# Bổ sung V1.34.7

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.34.7 | Progress preview hoạt động và màu lịch cũ vừa tối | Tiến độ tăng theo xử lý, veil45% | NDJSON read-only và callback bước đọc; giữ fresh guard | Unit/API stream + UI4 viewport và PWA đạt | Đã xây dựng source; chưa deploy/Jira thật |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Giờ/tỷ trọng/số Subtask và mở nhóm | Custom field Jira theo bộ lọc | Đối chiếu Jira công ty | Đề xuất; chưa xây dựng |

# Bổ sung V1.34.6

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.34.6 | Hướng dẫn trực quan và đối chiếu ít truy vấn hơn | Modal bay ra/thu về i cả X, nhãn đầy đủ, veil55%, audit nhiều ngày | Request-scoped shared reads,3 ngày song song; fresh trước ghi | Unit/API/range freshness + UI PC/mobile/PWA đạt | Đã xây dựng source; chưa deploy/Jira thật |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Giờ/tỷ trọng/số Subtask và mở nhóm | Custom field Jira theo bộ lọc | Đối chiếu Jira công ty | Đề xuất; chưa xây dựng |

# Bổ sung V1.34.5

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.34.5 | Phân biệt lịch cũ và hướng dẫn dễ hiểu | Phủ tối block đã log28%, hướng dẫn ngày/tuần và thu modal về i | CSS overlay chỉ preview, Web Animations và reduced-motion; không đổi API/allocator | Kiểm tra PC/mobile, preference, animation/overlay và hồi quy batch | Đã xây dựng source; chưa deploy/Jira thật |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Giờ/tỷ trọng/số Subtask và mở nhóm | Custom field thật theo bộ lọc | Đối chiếu Jira công ty | Đề xuất; chưa xây dựng |

# Bổ sung V1.34.4

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.34.4 | Bảo vệ lịch cũ và hướng dẫn rõ | Palette gốc trầm hơn, cấm xếp đè lịch cũ, guide mặc định và ghi nhớ tài khoản | occupied strict, gom nhóm draft overlap, Done-only preference local theo ID | Unit/API + Chromium4 viewport, account/reload/storage guard, hồi quy | Đã xây dựng source; chưa deploy/Jira thật |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Giờ/tỷ trọng/số Subtask và mở nhóm | Custom field thật theo bộ lọc | Đối chiếu Jira công ty | Đề xuất; chưa xây dựng |

# Bổ sung V1.34.3

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật / dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.34.3 | Hoàn thiện preview theo ngày/tuần | Tuần trong ô chọn, modal hướng dẫn, resize pill rõ, chuyển ngày trong week preview, lịch đã log disable | Tách allocation/review/allowed dates, audit7 ngày + history song song, ghi exact target.date | API và Chromium4 viewport, chuột/cảm ứng, test20→21 và hồi quy | Đã xây dựng source; chưa deploy/Jira thật |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Giờ/tỷ trọng/số Subtask và drilldown worklog | Custom field thật + bộ lọc kỳ/dự án | Đối chiếu Jira công ty | Đề xuất; chưa xây dựng |

# Bổ sung V1.34.2

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.34.2 | Chỉnh lịch xem trước linh hoạt | Calendar chọn tuần, button/progress, resize nhóm, bỏ draft, swap8h, xếp trùng có xác nhận | Pure batch review planner; exactPlan chấp nhận overlap riêng; không sửa worklog cũ | Unit/API, PC/mobile4 viewport, pointer chuột/cảm ứng, regression OT/PWA | Đã xây dựng source; chưa deploy/Jira thật |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Giờ/tỷ trọng/số Subtask, mở nhóm worklog | Custom field thật theo kỳ/bộ lọc | Đối chiếu Jira công ty | Đề xuất; chưa xây dựng |

# Bổ sung V1.34.1

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật và dữ liệu | Điều kiện hoàn thành | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.34.1 | Gọn luồng phân bổ và cập nhật PWA | Radio, combobox tuần, auto/manual TimeSpent, preview rộng, đóng quay lại | Giữ allocator/API; khôi phục editor; kiểm tra SW mỗi60s/foreground, kích hoạt khi bấm | Test API/PC/mobile/native SW; cần đối chiếu Jira/iPhone thật | Đã xây dựng source; chưa deploy |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Giờ, tỷ trọng, số Subtask và mở nhóm worklog | Trường custom thật trên Jira, dữ liệu theo kỳ/bộ lọc | Đối chiếu tổng với worklog Jira | Đề xuất; chưa xây dựng |

# Quick Jira Log — Roadmap hiện hành

Boss chọn mở rộng sang thao tác Jira trên mobile; logwork tiếp tục là chức năng chính. Các ý tưởng roadmap trao đổi trước đây chưa được chọn không nằm trong phạm vi triển khai hiện tại.

| Phiên bản | Mục tiêu | Chức năng chính | Kỹ thuật/dữ liệu | Điều kiện hoàn thành | Phụ thuộc/trạng thái |
| --- | --- | --- | --- | --- | --- |
| V1.20.0 | Tra cứu Jira | Mã/nội dung; lọc dự án, trạng thái, loại, người phụ trách; thẻ, tải thêm, 10 mã vừa xem | API đọc theo quyền Jira; local storage theo username | Truy vấn/metadata, phân trang, lỗi quyền và phiên hết hạn qua test giả lập; cần xác nhận thêm trên Jira thật/mobile thật | Đã xây dựng source; không ghi issue |
| V1.21.0 | Chi tiết công việc | Mô tả, task cha/subtask, worklog; mở luồng logwork theo quy tắc app | Read API, hiển thị nội dung an toàn, phân trang từng phần | API/nội dung và hồi quy đạt với Jira giả lập; fixture UI đã viết, cần chạy Chromium và kiểm chứng Jira thật | Đã xây dựng source; chưa deploy |
| V1.22.0 | Cập nhật nhanh | Bình luận, chuyển trạng thái, assignee, priority; xem lại/xác nhận | Quyền theo issue, editmeta, transition/assignable thực tế; chặn dữ liệu cũ, đối chiếu sau ghi | API và hồi quy đạt với Jira giả lập; transition có trường bắt buộc mở Jira; cần kiểm chứng UI và Jira công ty | Đã xây dựng source; chưa deploy |
| V1.23.0 | Tạo công việc Jira | Story/Task/Bug/Subtask hoặc loại theo dự án; form động, cha, người nhận, xem trước/xác nhận | Metadata phân trang/cũ, required/default/allowedValues, ID thực tế; quyền, chặn schema cũ, đối chiếu sau tạo | API và trạng thái form đạt với Jira giả lập; chặn trường bắt buộc chưa hỗ trợ và không retry POST chưa rõ; cần kiểm chứng bố cục/Jira thật | Đã xây dựng source; chưa deploy |
| V1.24.0 | Filter Jira & giao diện tạo | Chọn filter sở hữu/yêu thích/tìm tên/ID; xem công việc; làm lại workspace và form tạo | Giữ JQL/ORDER BY trên server, revision/quyền từng trang, create metadata tương thích và xác nhận | API/logic và luồng Chromium trên PC/390/320/ngang đạt; ảnh light/dark kiểm tra, cần xác nhận Jira/Safari thật | Đã xây dựng source; thay cho Công việc của tôi theo yêu cầu Boss, chưa deploy |
| V1.25.0 | Ảnh & tệp; workspace gọn | Preview/download/upload; mô tả màu; tạo Subtask đúng cha và sáu trường | Session, quyền, giới hạn 3 MiB, multipart/readback, sanitizer, metadata Estimate/Reporter | API và Chromium PC/mobile/ngang đạt với Jira giả lập; cần kiểm chứng Jira công ty/Safari | Đã xây dựng source, chưa deploy |
| V1.25.1 | Sửa Subtask & đọc mô tả | Context cha, metadata tương thích, ảnh inline, cuộn tự ẩn, màu status, icon filter | Quyền/schema/readback, attachment đúng issue, timers/RAF | API và Chromium PC/mobile/ngang với Jira giả lập; cần kiểm chứng Jira công ty | Đã xây dựng source, chưa deploy |
| V1.26.0 | Soạn mô tả Jira trực quan | Thanh định dạng, bảng/danh sách/màu, xem trước trước tạo | Tương thích Jira wiki, giữ draft và kiểm tra nội dung | Định dạng ghi/đọc lại đúng Jira, thao tác gọn trên mobile | Đã xây dựng source V1.26.0, kiểm thử Jira giả lập; chưa deploy |

| V1.27.0 | Sửa thông tin Subtask | Summary, custom Sub-task Type, Original Estimate, Description; xem trước/sau | Edit Issues/editmeta, updated/revision, PUT chỉ trường đổi, idempotency/readback | Logic/API và Chromium bốn viewport với Jira giả lập; cần xác nhận Jira công ty | Đã xây dựng source; chưa deploy |
| V1.28.0 | Sửa Story/Task/Bug | Summary, Original Estimate, Description; editor và trước/sau | Edit Issues/editmeta, scope server, updated/revision, PUT trường đổi/readback | Logic/API và Chromium bốn viewport với Jira giả lập; cần xác nhận Jira công ty | Đã xây dựng source; chưa deploy |
| V1.29.0 | Ảnh trong trình soạn thảo | Chọn/paste/chèn/cỡ ảnh, tải sau xác nhận; tạo mới rồi hoàn thiện mô tả; popup zoom | Blob draft, wiki refs, attachment/Description scope, quyền/updated/readback, phục hồi từng bước | API và Chromium bốn viewport/Jira giả lập, cần xác nhận Jira công ty/iPhone | Đã xây dựng source; chưa deploy |
| V1.30.0 | Thống kê dự án | Giờ, Subtask, tỷ trọng theo thành viên; lọc kỳ và drilldown worklog | Project scan/read đủ trang, tác giả/múi giờ, OT, partial và session | API và Chromium PC/mobile/ngang với Jira giả lập; đối chiếu Jira công ty sau deploy | Đã xây dựng source; chưa deploy |
| V1.31.0 | Loading nền & bộ lọc thống kê | Đọc không khóa app; tất cả/một dự án, toàn thời gian/năm/tháng/tuần/ngày; tiến độ/pause/retry | Tác vụ RAM theo phiên, phân trang, immutable filters, cancel/stale guards, giữ bảo vệ ghi | API và Chromium PC/mobile/ngang/light-dark với Jira giả lập; đối chiếu Jira công ty sau deploy | Đã xây dựng source theo yêu cầu Boss; chưa deploy |
| V1.32.0 | Loading animation & khôi phục thống kê | Skeleton, thẻ nổi kéo/bấm, tiến độ gọn, đọc giờ nhanh, tiếp tục sau reload | IndexedDB trang/cursor atomic, username/runID, read-only view, OT tách pha, PWA không tự reload | Unit/API và Chromium mock, reload giữa chừng không trùng/mất trang; cần thử iPhone/Jira thật | Đã xây dựng source; chưa deploy |
| V1.32.1 | Sửa trải nghiệm thống kê & tốc độ | Khóa nền, thẻ nổi, logo refresh tại chỗ, tận dụng worklog trong search | Chuyển quyền khóa/timer guard, embedded đầy đủ/fallback, checkpoint fail-safe/repair | Mock unit/API và Chromium; cần kiểm chứng Jira công ty/iPhone | Đã xây dựng source; chưa deploy |
| V1.33.0 | Tăng tốc OT & tiến độ linh hoạt | Kéo hai trục trong thống kê, dock mép, %/check, ETA | Direct/native có kiểm chứng, lô50, hai lane, ETA theo mẫu | Unit/API và Chromium cảm ứng mock đạt; cần kiểm chứng Jira/iPhone thật | Đã xây dựng source; chưa deploy |
| V1.33.1 | Tối ưu form log & ô lịch | Danh sách rộng hơn, OT cùng hàng, cuối tuần không mục tiêu ngày, lịch 7 ngày, feedback ô30 phút | UI/cell hit targets, khôi phục phiên tương thích; giữ API ghi | Unit/API, Chromium4 viewport light/dark và hồi quy đạt; cần xác nhận Jira/iPhone thật | Đã xây dựng source; chưa deploy |
| V1.33.2 | Cố định khung & ngày log | Chặn kéo ngoài danh sách, thứ/ngày, nền cuối tuần, phản hồi ô ngoài giờ | Guard touch/wheel, xác định giờ chọn trước mở form; giữ backend | Unit/API, Chromium4 viewport light/dark đạt; cần kiểm chứng iPhone/Jira thật | Đã xây dựng source; chưa deploy |
| V1.34.0 | Log tất cả ngày/tuần trên lịch | Tự chia/giữ giờ, một Subtask/ngày, preview chỉnh trực tiếp, xác nhận ghi và partial retry | Shared plan validator, exact segments, preflight/guard/idempotency, unknown lock; giữ OT legacy | Unit/API và Chromium PC/mobile với Jira giả lập; cần kiểm chứng Jira/iPhone thật | Đã xây dựng source; chưa deploy |
| V1.35.0 | Phân tích Sub-task Type theo thành viên | Phân bổ giờ theo loại Subtask và mở các công việc thuộc nhóm | Trường custom Sub-task Type thực tế, metadata, drilldown | Nhóm đúng trường Jira; giờ khớp báo cáo thành viên | Đề xuất, chưa xây dựng/chưa chốt |

V1.29 chuyển sang ảnh trong editor theo lựa chọn Boss; lịch sử thay đổi Jira vẫn là ý tưởng chưa xây dựng/chưa gán phiên bản mới.

V1.30 chuyển sang Thống kê dự án theo lựa chọn Boss; các roadmap đề xuất trước đó không được tự triển khai.

Roadmap hiện tại theo lựa chọn của Boss: V1.27 sửa Subtask, V1.28 mở rộng sửa Story/Task/Bug. Mẫu Subtask và tạo nhiều Subtask không nằm trong phạm vi.

## Lịch sử các bản logwork đã xây dựng

V1.19.4 tối ưu bố cục lịch PC; V1.19.3 đặt thẻ kéo lịch tránh highlight. Các phần dưới lưu lại phạm vi cũ, không phải roadmap kế tiếp.

## V1.19.2 — Kéo gom nhóm tách trong bản nháp: đã xây dựng

Kéo bất kỳ phần chưa lưu để gom tổng giờ, di chuyển, swap khi đáp ứng các khoảng nguồn hoặc tách lại ở đích; giữ nháp/xác nhận và phục hồi bố cục khi hủy. Chưa gom các worklog đã lưu riêng trên Jira.

## V1.19.1 — Khóa thao tác khi loading: đã sửa

Khóa toàn bộ thao tác trong app từ lúc bắt đầu tải/xử lý tới khi hoàn tất; hỗ trợ request đồng thời, popup/fullscreen, tiến trình log đơn/hàng loạt và mở khóa khi lỗi. Giữ cơ chế kéo đổi nhiều block/tách qua giờ nghỉ của V1.19.0.

## V1.19.0 — Đổi chỗ nhiều block & tự ráp lịch qua giờ nghỉ: đã xây dựng

- Đổi một block với nhiều block khi cả vùng đích và vùng nguồn đáp ứng; preview bay/hoàn về ngay khi đang kéo.
- Tách qua giờ nghỉ, ráp vào chỗ trống cùng ngày, hỏi trước khi hơn 2 phần. Không đủ tổng giờ thì cảnh báo.
- Giữ nháp → icon Lưu → xác nhận; lưu thành các worklog Jira thật, giữ mô tả và native Overtime.
- Đọc lại/khôi phục có kiểm tra, trạng thái cần đối chiếu khi mất phản hồi; không retry tạo mới mù.
- Cần kiểm chứng thêm trên Jira công ty và iPhone/Safari thật trước khi đánh giá tốc độ thực tế.

## V1.18.0 — Củng cố trải nghiệm & tốc độ: đã xây dựng

- Cuộn tự nhiên trong khung, zoom gộp theo frame, giảm observer/layout/loop và tái sử dụng lịch không đổi.
- Giữ ngày/giờ đang nhìn khi tải lại lịch trong app; xử lý thay đổi dải giờ và lỗi/retry.
- Kết quả lưu từng worklog, phân biệt thành công, lỗi, chưa gửi, chưa rõ và đã phục hồi; chỉ xác nhận/lưu lại phần còn lại.
- Giữ phạm vi app logtime, backend và luồng xác nhận hiện có. Undo/Redo là đề xuất riêng, không nằm trong bản tối ưu này.

## V1.17.0 — Thu phóng lịch: đã xây dựng

- Điều khiển riêng chiều cao khung giờ và độ rộng cột ngày bằng −/+, thanh kéo; 75–200%, mặc định 100%.
- Bảng gọn từ icon trên lịch tuần, giữ vùng xem và bản nháp, lưu tỷ lệ riêng PC/mobile; tương thích fullscreen/xoay máy/lịch người khác.
- Kéo thả, swap, resize vẫn theo thời gian thật và luồng xác nhận hiện có; không thêm chức năng lập kế hoạch hoặc thay đổi backend logtime.

## V1.16.0 — Resize Worklogs on Calendar: đã xây dựng

- Kéo cạnh dưới để chỉnh thời lượng, highlight/tooltip, mobile nhấn giữ rồi dùng tay nắm.
- Lưu nháp và xác nhận chung với các thay đổi di chuyển/swap; kiểm tra dữ liệu mới trước ghi và đọc lại sau lưu.
- Giữ comment/OT, lịch người khác chỉ xem, fullscreen, quyền và luồng logwork hiện có.

## V1.15.6 — Adaptive Calendar Fullscreen: đã xây dựng

- Fullscreen giữ hướng cầm máy, gom toolbar dọc/ngang để tăng không gian lịch.

## V1.15.5 — Dimmed Loading & Fresh Jira Reads: đã xây dựng

- Loading nền tối, gộp truy vấn đọc đang chạy trong cùng API request, chặn phản hồi cũ ghi đè cache sau sửa.

## V1.15.4 — Centered Loading & Faster Jira Reads: đã xây dựng

- Loading trung tâm, spinner, cỡ chữ rõ và đúng màn hình; logwork tiếp tục dùng một popup tiến trình.
- Giảm chờ giữa các bước đọc Jira, pool worklog liên tục, batch metadata đồng thời và barrier kiểm tra trước ghi.
- Benchmark giả lập tốt hơn; cần đo thời gian trên Jira thật để xác định mức cải thiện khi triển khai.

## V1.15.3 — Subtle Calendar Hours: đã xây dựng

- Nền xám nhẹ cho khoảng nghỉ trưa và ngoài giờ thường trên lịch tuần; đồng bộ PC/mobile/fullscreen/light/dark.
- Không thay đổi luồng logwork, OT hoặc quyền xem/sửa lịch.

## V1.15.2 — Clock & Green Check Identity: đã xây dựng

- Logo đồng hồ + dấu check xanh đồng bộ PC/mobile/PWA; versioned icons, Apple aliases và cập nhật cache.
- Hướng dẫn thêm icon mới khi iPhone vẫn giữ icon cũ; không thể ép iOS cập nhật icon native từ JavaScript.
- Không bổ sung chức năng logwork hoặc thay đổi luồng hiện có trong bản này.

# Quick Jira Log — Roadmap

## V1.15.1 — Calendar Bounds & Personnel Suggestions: đã xây dựng

- Chặn lịch kéo quá biên, giữ cuộn và drag hợp lệ.
- Tự gợi ý nhân sự khi gõ; sửa key/alias và fallback API, hỗ trợ bàn phím mobile.

## V1.15.0 — Xem lịch người khác: đã xây dựng

- Chọn user chỉ trong fullscreen; reset về Tôi khi mở lại/thoát fullscreen.
- Lịch chỉ xem, 3 user gần đây, giữ quyền Jira và luồng logwork cá nhân.

## V1.14.5 — Icon điều hướng & chú thích lịch: đã xây dựng

- SVG thống kê/lịch đồng bộ PC và mobile; chú thích nhấn giữ kéo thả trong lịch tuần.

## V1.14.4 — Live Swap Preview: đã xây dựng

- Bay khi hover, bay về khi rời; đảo hướng từ frame hiện tại, hỗ trợ B→C liên tục.
- Chỉ thả tay mới chốt draft, xác nhận Lưu lịch mới cập nhật Jira.

## V1.14.3 — Animation swap: đã xây dựng

- Block bị thay thế bay theo đường cong ngẫu nhiên nhẹ đến vị trí chính xác.
- Giữ lưới, màu dự án/OT và luồng bản nháp/xác nhận.
- Dọn hiệu ứng khi thao tác tiếp và hỗ trợ Reduce Motion.


## V1.14.2 — Highlight & Swap lịch: đã xây dựng

- Tô vùng đích khi kéo, highlight cả hai vị trí khi đổi chỗ.
- Swap ở bản nháp; giữ xác nhận lưu và cập nhật Jira thật.
- Bảo vệ thời lượng, OT, trùng block thứ ba; lưu chu kỳ qua khoảng trống trung gian và xác minh/phục hồi.


## V1.14.1 — Xác nhận lưu lịch: đã xây dựng

- Kéo thả lưu tạm; icon lưu chỉ hiện khi có thay đổi.
- Xem lại giờ cũ/mới trước khi xác nhận; toast và ẩn nút sau lưu thành công.
- Giữ bản nháp khi lỗi, đối chiếu Jira trước khi gửi lại; bảo vệ thoát khi chưa lưu.


## V1.14.0 — Logwork trực tiếp trên lịch: đã xây dựng

- Bấm giờ trống → Sub-task → form logwork hiện có → lưu đúng giờ chọn.
- Kéo thả block PC; mobile giữ để bật chế độ rung, kéo rồi chạm ngoài để thoát.
- Cập nhật giờ/ngày thật trên Jira, giữ thời lượng/mô tả/OT; guard và readback; bảo vệ stale và kết quả chưa xác định.
- Tương tác trên lịch tuần; giữ xem/sửa lịch tháng, tổng hợp và log đơn/Bulk.

## Định hướng tiếp theo — chưa xây dựng

- V1.15.0: khôi phục bản nháp logtime (log đơn/Bulk).
- V1.16.0: bộ đếm thời gian theo task, chuyển sang form logwork để người dùng kiểm tra trước khi lưu.
- Không phát triển bàn làm việc/lập kế hoạch công việc hoặc xuất Excel trong phạm vi hiện tại.


## V1.13.2 — Tỷ trọng dự án: đã xây dựng

- Nhãn dưới thanh dự án thể hiện % tổng giờ, thanh có độ dài tương ứng tỷ trọng; giữ tổng giờ bên phải.
- Phạm vi bản vá giao diện thống kê. Chưa triển khai xuất báo cáo.

## V1.13.1 — Sửa Sub-task Type: đã xây dựng

- Đọc custom field riêng thay vì Issue Type, cộng giờ theo giá trị Jira đang chọn.
- Tự tìm field ID, xử lý trùng tên/field bị chặn, phân biệt null với chưa đọc được.
- Kiểm thử cùng một Issue Type Sub-task nhưng nhiều giá trị Testing/Supporting/Developing.

## V1.13.0 — Tổng hợp giờ & Overtime: đã xây dựng

- Thay Kiểm tra bằng Tổng hợp, giữ guard logwork.
- Chọn tuần/tháng/ngày/dự án; KPI giờ thường, OT và tổng giờ.
- Mục tiêu cá nhân không cộng OT; phân bổ giờ theo dự án và Sub-task Type thực tế Jira.
- Bấm biểu đồ xem và chỉnh sửa/xóa worklog; tải lại sau thay đổi.
- Xử lý dữ liệu thiếu, chưa biết OT, phân trang Jira, cache, lỗi và race chuyển kỳ.
- Responsive PC/mobile và PWA V1.13.0.

## Bước tiếp theo — đối soát sau deploy

- Đối chiếu tổng giờ/OT và tên Sub-task Type với dữ liệu Jira thật.
- Kiểm tra trên iPhone/Safari và deployment Vercel đang dùng.
- Chỉ xác định bản nâng cấp tiếp sau khi có phản hồi; chưa thêm xuất Excel, cấu hình ngày nghỉ hoặc loại báo cáo khác.

## Nền tảng đã có

- V1.12.1: native !update form, token/cookie Jira và xác minh sau lưu.
- V1.12.0: tạo Overtime cho log đơn/Bulk, đủ 8h thường vẫn log OT, rollback khi đồng bộ thất bại.
- V1.11.x: lịch tuần/tháng, fullscreen, bottom sheet, màu dự án, OT, lưu đăng nhập.
