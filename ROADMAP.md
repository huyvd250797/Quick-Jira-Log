# Roadmap hiện tại

| Phiên bản | Mục tiêu | Chức năng/kỹ thuật | Điều kiện hoàn thành | Phụ thuộc/trạng thái |
| --- | --- | --- | --- | --- |
| V1.50.20 | Lịch cá nhân và áp dụng chung | Lưu riêng, override HuyVD | Tắt trả lại lịch cá nhân | Đã bàn giao |
| V1.50.21 | Tự về mặc định và toggle đồng bộ | Bỏ fallback, dùng switch thông báo | Ngoài lịch không tự bật lễ khác do fallback, PC/mobile | Hoàn thành source, kiểm thử trên V1.50.20 |
| V1.50.22 | Xem trước lịch hiệu lực | Đề xuất danh sách chủ đề sắp áp dụng và nguồn cá nhân/chung | Chưa chốt | Đề xuất, chưa triển khai |

# V1.50.21 — Automatic Theme Return & Shared Toggle

- Bỏ mục “Ngoài khoảng cấu hình” ở mọi tài khoản. App chỉ chọn các chủ đề đang khớp lịch đã lưu, theo thứ tự ưu tiên. Không có lịch nào khớp thì trở về giao diện mặc định theo chế độ sáng/tối của người dùng.
- Không tự xóa lịch tùy chỉnh để quay lại thử lịch lễ mặc định. Ví dụ Giáng sinh đã đặt lịch riêng kết thúc trước 25/12 thì không tự bật lại vào 25/12, trừ khi chủ đề khác có lịch hợp lệ đang khớp.
- Đổi công tắc áp dụng lịch chung sang toggle kiểu iPhone, dùng đúng component của nút thông báo. Bật/tắt bằng chạm, click, Space/Enter, có role switch và trạng thái aria-checked. Lưu cài đặt để áp dụng thay đổi.
- Chỉ HuyVD thấy và thao tác toggle. Bật ưu tiên lịch HuyVD cho toàn app, tắt khôi phục lịch cá nhân. Mọi tài khoản vẫn chỉnh và lưu lịch riêng. Lịch công ty vẫn chỉ HuyVD quản lý.
- Giữ sáng/tối, hiệu ứng cá nhân, lưu tại chỗ và vị trí cuộn. Không thay đổi ảnh/video, ghi logwork hoặc bộ truy vấn thống kê.

## Nâng cấp từ V1.50.20

Không cần chạy migration mới. Dùng lại migration 010 của V1.50.19 nếu đã áp dụng. Cập nhật toàn bộ source, tải lại tab/PWA. Giá trị fallback cũ được bỏ qua, không cần xóa dữ liệu hoặc reset cấu hình. Giữ lịch cá nhân và lịch chung đã lưu.

Source tiếp nối V1.50.20 đã bàn giao, giữ nền rollback được Boss chọn. Kiểm thử local với Jira giả lập và PGlite, chưa push/deploy hoặc kiểm thử Supabase/Jira production.

# Roadmap hiện tại

| Phiên bản | Mục tiêu | Chức năng/kỹ thuật | Điều kiện hoàn thành | Phụ thuộc/trạng thái |
| --- | --- | --- | --- | --- |
| V1.50.19 | Lịch chủ đề dùng chung | API, Supabase 010, HuyVD | Lưu lịch chung có kiểm tra quyền | Đã bàn giao |
| V1.50.20 | Lịch cá nhân và bật/tắt áp dụng chung | JSON applyShared, lịch cá nhân theo tài khoản | Bật ưu tiên chung, tắt khôi phục riêng, mọi người chỉnh được | Hoàn thành source và kiểm thử local trên V1.50.19 |
| V1.50.21 | Xem lịch sắp áp dụng | Đề xuất xem trước lịch hiệu lực và nguồn lịch cá nhân/chung | Chưa chốt | Đề xuất, chưa triển khai |

# V1.50.20 — Personal Schedules & Shared Override

- Khôi phục chỉnh lịch cá nhân cho mọi tài khoản ngay trong Cấu hình giao diện. Mỗi tài khoản được chọn lịch mặc định/tùy chỉnh, ngày giờ, ưu tiên và cách hiển thị ngoài lịch. Lưu riêng trên trình duyệt theo tài khoản như cơ chế cũ, chưa đồng bộ lịch cá nhân giữa thiết bị.
- Chỉ Jira HuyVD thấy công tắc “Áp dụng lịch chủ đề chung cho tất cả người dùng”. Máy chủ tiếp tục kiểm tra quyền ghi lịch chung.
- Khi HuyVD lưu, bản lịch đang chỉnh được lưu cho cá nhân và làm bản lịch chung. Bật công tắc sẽ ưu tiên lịch đó cho toàn bộ người dùng. Tắt công tắc trả về lịch cá nhân của từng người, giữ bản lịch chung và lịch riêng đã lưu.
- Người dùng khác vẫn chỉnh/lưu được lịch riêng khi đang bật lịch chung. Lịch riêng chỉ có hiệu lực sau khi HuyVD tắt lịch chung. Trạng thái giải thích được hiển thị ngay trong form.
- Sáng/tối và hiệu ứng động giữ theo cá nhân trong cả hai trạng thái.
- Chỉ HuyVD thấy và quản lý Lịch công ty. Lưu giao diện vẫn ở lại màn hình, giữ scroll/chủ đề đang chọn, bảo vệ revision khỏi ghi đè tab khác.
- Dữ liệu chung cũ của V1.50.19 chưa có công tắc được hiểu là đang bật, giữ nguyên hành vi khi nâng cấp. HuyVD có thể tắt và lưu để chuyển về cá nhân.

## Nâng cấp từ V1.50.19

Không cần chạy migration mới. Dùng lại bảng/RPC của migration 010 đã chạy. Cờ bật/tắt lưu trong config JSON hiện có. Giữ env, cập nhật toàn bộ source và tải lại tab/PWA. Source này tiếp nối V1.50.19 đã bàn giao, vốn dựa trên bản rollback V1.50.15, không khôi phục các bản nâng cấp bị bỏ.

Đồng bộ lịch chung khi đăng nhập, focus và mỗi 60 giây ở tab hiển thị. Các lịch riêng và bản nháp không bị dữ liệu chung ghi đè.

# Trạng thái roadmap

| Phiên bản | Trạng thái | Phạm vi |
| --- | --- | --- |
| V1.50.15 | Nền rollback được cung cấp | Giữ tính năng của source đính kèm |
| V1.50.19 | Hoàn thành source và kiểm thử local | Lịch chủ đề chung, quyền HuyVD, lưu tại chỗ |
| V1.50.20 | Đề xuất, chưa triển khai | Lịch sử thay đổi và xem trước lịch chủ đề |

# V1.50.19 — Shared Theme Schedule & Admin Controls

Phát triển trực tiếp từ ZIP rollback được cung cấp, có version gốc V1.50.15. Không áp dụng lại V1.50.16–V1.50.18.

- Chỉ Jira HuyVD thấy và sửa lịch chủ đề chung ngay trong Cấu hình giao diện, gồm ngày/giờ Việt Nam, bật/tắt, thứ tự ưu tiên và chế độ ngoài lịch.
- Chỉ HuyVD thấy nút quản lý Lịch làm việc công ty. Máy chủ kiểm tra quyền ghi cả hai chức năng. APP_ADMIN_JIRA_USERS không cấp quyền cho người khác.
- Tất cả người dùng áp dụng lịch chung. Dark/light và lựa chọn hiệu ứng cá nhân vẫn giữ riêng.
- Lưu cấu hình vẫn ở lại màn hình, giữ chủ đề được chọn và vị trí cuộn, có trạng thái lưu thành công.
- Đồng bộ khi đăng nhập, quay lại tab và mỗi 60 giây khi tab hiển thị. Kiểm tra chủ đề ở ranh giới phút theo Asia/Ho_Chi_Minh. Cache hỗ trợ khi tạm mất mạng.
- Revision ngăn ghi đè thay đổi từ tab khác. Đồng bộ không ghi đè bản nháp đang sửa.

## Cập nhật

1. Chạy migrations/010_shared_theme_calendar.sql trên Supabase trước khi deploy. Migration bổ sung lịch chủ đề, không thay đổi worklog và lịch công ty đã có.
2. Giữ cấu hình Supabase service role hiện có và APP_PUBLIC_URL đúng domain ứng dụng. Service role chỉ dùng trên máy chủ.
3. Cập nhật toàn bộ source và tải lại tab/PWA. Đăng nhập Jira HuyVD để thiết lập lịch chung.

Kiểm thử cục bộ với Jira giả lập và PostgreSQL PGlite. Chưa chạy migration trên Supabase production, chưa push/deploy.

# V1.50.15 — Complete Summary & Loading Progress

- Tổng hợp theo Tuần, Tháng, Năm chỉ hiển thị số giờ và biểu đồ sau khi toàn bộ các phần đã tải và kiểm tra đầy đủ.
- Thanh loading riêng hiển thị phần trăm theo số phần đã xử lý. Kỳ năm ghi số tháng đã tải. Chưa hoàn thiện chỉ tối đa 99%; hoàn tất đầy đủ mới lên 100%.
- Kết quả xuất hiện đồng thời khi hoàn tất, thanh loading tự ẩn sau 0,9 giây. Các lần lọc dự án tiếp theo không phát lại thanh loading.
- Lỗi hoặc dữ liệu bị cắt/thiếu/không xác minh OT thì báo rõ và cho phép Tải lại bằng nút ↻, không hiển thị tổng một phần như kết quả cuối.
- Refresh khi đang mở modal chi tiết giữ dữ liệu cũ của modal kèm thông báo đang cập nhật, không đưa kết quả từng phần vào chi tiết.
- Giữ truy vấn timesheet nhanh theo tháng và cache trong phiên tối đa 2 phút của V1.50.14. Bấm ↻ bỏ qua cache. Không cần chạy migration mới.
- Cập nhật toàn bộ source rồi tải lại tab/PWA để nhận cache giao diện mới. Không thay đổi env, ảnh/video hoặc cơ chế ghi logwork.
- Kiểm tra local với Jira giả lập. Chưa push GitHub/deploy Vercel.

# V1.50.14 — Faster Yearly Summary

Tăng tốc Tổng hợp theo năm từ baseline V1.50.13.
- Ưu tiên timesheet WorklogPRO theo tháng, lấy worklog của tài khoản hiện tại kèm OT nếu có. Tái sử dụng trình đọc đã xác minh của Thống kê dự án. Không đọc lại toàn bộ lịch sử từng task khi timesheet đầy đủ.
- Chia đúng 12 tháng (bao gồm tháng 2 năm nhuận), hai tháng tải đồng thời. Năm trước chia mỗi 31 ngày có thể đọc lại task ở hai trang lân cận, nay không cắt ngang tháng.
- Hiện kết quả từng phần ngay khi tháng đầu tiên hoàn tất, luôn có nhãn tạm tính trong lúc tiếp tục tải. Mục tiêu hoàn thành và ngày thiếu giờ chỉ được xác nhận sau khi tải xong.
- Bộ nhớ đệm riêng trong phiên trình duyệt tối đa 2 phút cho dữ liệu năm đầy đủ. Bấm Làm mới để đọc Jira lại ngay. Log/sửa/xóa trong app tiếp tục xóa cache hiện có. Thay đổi từ Jira hoặc người dùng khác có thể cần Làm mới để thấy ngay.
- Nếu timesheet không có quyền, không hỗ trợ hoặc sai dữ liệu, dùng trình đọc lịch sử cũ. Nếu OT thiếu thì đọc bổ sung, nếu vẫn chưa xác minh thì báo tạm tính. Không bỏ giờ chỉ để giảm thời gian.
- Không cần chạy migration mới. Giữ biến môi trường, ảnh/video và các chức năng logwork hiện có. Cập nhật toàn bộ source và tải lại các tab/PWA.
- Đã kiểm tra local bằng Jira giả lập. Tốc độ thật phụ thuộc Jira, mạng và quyền timesheet. Chưa push/deploy.

# V1.50.13 — Yearly Summary

Bổ sung kỳ Năm trong Tổng hợp bên cạnh Tuần và Tháng.
- Chọn Năm để đọc toàn bộ worklog từ 01/01 đến 31/12 của năm chứa ngày đang chọn. Chọn một ngày thuộc năm khác để đổi năm.
- Mũi tên lùi/tiến đổi một năm; Hiện tại trở về năm hiện tại. Ngày 29/02 chuyển sang năm thường được giữ ở 28/02.
- Tổng giờ thường, OT, tổng giờ, mục tiêu theo lịch công ty, dự án, Sub-task Type và modal chi tiết dùng cùng kỳ năm.
- Đọc các khoảng liên tiếp tối đa 31 ngày, tối đa hai lượt đồng thời. Lỗi/thiếu dữ liệu tiếp tục hiển thị cảnh báo hoặc tạm tính. Năm có nhiều dữ liệu có thể mất thời gian tải lâu hơn tháng.
- Không cần chạy migration mới. Cấu hình môi trường giữ nguyên. Cập nhật đầy đủ source lên GitHub/Vercel và tải lại tab/PWA để nhận phiên bản mới.
- Giữ giao diện màu, media và cơ chế logwork của V1.50.12. Chưa push/deploy. Kiểm tra local với Jira giả lập.

# V1.50.12 — Global Theme & Instant Logwork Feedback

- Xác nhận logwork đổi ngay sang “Đang logwork…” với vòng xoay, khóa nút và chặn click/Enter lặp. Áp dụng Log đơn, Log & Next, xác nhận Bulk và lịch xem trước.
- Màu chủ đề dùng chung cho màn Tra cứu, Thống kê dự án, Tổng hợp, Lịch, form, bộ lọc, Cài đặt và popup trong cả chế độ sáng/tối. Giữ màu ý nghĩa trạng thái Jira, lỗi/cảnh báo/thành công và màu phân biệt dự án.
- Giữ ảnh, video và hiệu ứng V1.50.11. Không dùng bộ 17 ảnh/clip preview đã hủy.
- Giữ chuẩn bị 0–79%, cho phép ngưng trước khi ghi. Khóa Ngưng từ 80%, hoàn tất 100% sau xác nhận dữ liệu.
- Không cần chạy migration mới. Cập nhật toàn bộ source và tải lại các tab/PWA để nhận CSS/script và cache mới.
- Kiểm tra local bằng Jira giả lập, chưa ghi Jira sản xuất. Không có thay đổi API/database.

# Quick Jira Log

- V1.50.11 — Safe Logwork Submission. Hoàn thành chuẩn bị dưới 80%, khóa Ngưng trước khi ghi, tiến độ theo giai đoạn và xử lý cảnh báo lưu một phần.

- V1.50.10 — High Resolution Seasonal Motion. Hoàn thành phục dựng chín bộ ảnh nguồn rộng hơn 2100 px, ảnh/video 1536 × 536 ở 60 fps cho cả hai chế độ, giữ nhịp 12/16 giây.

- V1.50.9 — Unified Seasonal Motion. Hoàn thành áp dụng chín bộ ảnh và hiệu ứng mới cho chế độ tối, chuyển chế độ không phát lại video.

- V1.50.8 — Gentle Motion & Christmas HD. Chín chủ đề sáng, hiệu ứng 60 fps và hai ảnh Giáng sinh độ phân giải cao.
- V1.50.7 — Christmas & Smooth Motion. Giáng sinh hai chế độ và tối ưu chuyển động Vía Thần Tài, Ông Công Ông Táo.
- Đề xuất V1.50.16 — Live Jira Performance Diagnostics. Đo riêng thời gian chờ Jira, thời gian ghi và bước xác minh để xác định nguyên nhân chậm. Chưa triển khai.
