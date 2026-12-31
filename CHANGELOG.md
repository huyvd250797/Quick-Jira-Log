# V1.50.24 — Historical Calendar Query Acceleration

- Tối ưu lịch tuần quá khứ và lịch tháng trên nền V1.50.23. Giữ điều kiện tải đủ mới hiện lưới và tổng giờ, giữ layout/check tròn/OT/ngày nghỉ.
- Lần đầu thử hai nguồn đọc GET độc lập: Jira trực tiếp và timesheet. Mỗi nguồn phải vượt kiểm tra danh tính, ngày giờ, phân trang và metadata trước khi được dùng. Nguồn hoàn thành hợp lệ trước được chọn; hủy nguồn còn lại. Timesheet không dùng được trả ngay trạng thái riêng, không tự chạy thêm một bản quét Jira fallback trùng lặp.
- Nhớ nguồn thắng theo tài khoản/người xem trong phiên tối đa 5 phút. Ưu tiên nguồn đó; nếu chưa xong sau 250ms thì thử thêm nguồn kia. Không buộc các tuần lịch sử khác chờ hết timeout chỉ vì nguồn vừa dùng trước đó chậm.
- Số khoảng đọc đồng thời tối đa 2; mỗi khoảng có tối đa 2 nguồn khi cần so sánh hoặc nguồn ưu tiên chậm. Những lần nguồn ưu tiên trả nhanh chỉ phát sinh một yêu cầu. Chỉ GET, không tạo/sửa Jira trong quá trình này.
- Cache lịch sử worklog theo task phía server 30 giây, tách bằng hash danh tính xác thực và revision. Gộp yêu cầu trùng đang chạy, giữ bản hoàn chỉnh để tránh đọc lại toàn bộ lịch sử task khi đổi tuần hoặc chia nhỏ khoảng. Cache nằm trong bộ nhớ của từng instance, tối đa 16MiB, bỏ qua lịch sử quá lớn. Không lưu Supabase hoặc ra đĩa.
- Ghi Jira qua app xóa cache cùng danh tính; revision thay đổi tạo phạm vi mới. Làm mới bỏ qua cache. Thay đổi trực tiếp trên Jira có thể cần bấm làm mới để thấy ngay. Cache không thay thế kiểm tra phiên đăng nhập/quyền của endpoint.
- Khi tháng đã tải đủ và còn cache 60 giây, tuần nằm trọn trong tháng được lọc từ kết quả đó, không gửi yêu cầu Jira mới. Không dùng dữ liệu của tài khoản/người xem khác hoặc revision cũ.
- Giữ các phần hoàn thành khi thử lại, ngưng tải và bỏ phản hồi muộn. Không bỏ worklog/OT để đạt thời gian giả định.

## Cập nhật từ V1.50.23

Không cần chạy migration mới. Giữ env, cập nhật toàn bộ source và tải lại tab/PWA. Chạy `npm ci`, `npm test`; kiểm tra UI bằng `QJL_CHROMIUM_PATH=/duong-dan/chromium npm run test:calendar-reliable` khi có Playwright/Chromium.

Đã kiểm thử cục bộ bằng Jira giả lập. Chưa đo trên tài khoản Jira production hoặc push/deploy. Các thời gian fixture chỉ xác minh lựa chọn nguồn và hủy nguồn chậm, không cam kết số giây tải thực tế. Jira hoặc cả hai nguồn lỗi vẫn báo lỗi/thử lại, không hiển thị kết quả thiếu như đã đầy đủ.

# V1.50.23 — Calendar Loading Speed & Final Results

- Trong lúc tải, ẩn hoàn toàn lưới tuần/tháng và tổng giờ. Chỉ hiển thị loading, ngữ cảnh kỳ đang chọn và các điều khiển đóng/ngưng/đổi kỳ. Tải đủ mới hiển thị dữ liệu. Lỗi hiển thị thông báo và Thử lại, không hiện lịch trống gây hiểu nhầm.
- Màn Lịch ưu tiên lại trình đọc Jira trực tiếp, bỏ bước thử timesheet trước mỗi kỳ. Giữ đầy đủ phân trang, không phục hồi giới hạn 500 task.
- Đọc kỳ tháng trực tiếp, không bắt buộc chia nhị phân về khoảng tối đa 7 ngày khi chưa có lỗi. Chỉ chia nhỏ khi đọc lỗi/quá hạn, giữ các phần thành công để thử lại.
- Phân loại OT dùng lại trình đọc báo cáo đã có với concurrency tối đa 10, khử trùng ID và giữ phân loại đã biết. Không suy OT không rõ thành giờ thường, không thay đổi tổng giờ hoặc cơ chế ghi Jira.
- Giữ layout V1.50.22, check tròn, OT vàng, nhãn ngày nghỉ sáng/chiều, loại bỏ Danh sách riêng, cache theo tài khoản/revision và bảo vệ phản hồi muộn.

## Nguyên nhân phát hiện qua source

V1.50.22 thêm bước thử timesheet trước khi fallback và chia nhỏ tháng khi timesheet không dùng được. Phần OT cả kỳ cũng được chờ trước khi hiện lịch, trong khi lịch tháng cũ hoãn OT. Các nhánh này có thể tăng thời gian chờ. Không có số đo Jira production nên không khẳng định một nguyên nhân duy nhất hoặc cam kết tốc độ tuyệt đối.

## Nâng cấp

Không cần chạy migration mới. Cập nhật toàn bộ source V1.50.23, giữ env và tải lại tab/PWA. Không thay đổi database, ảnh/video hoặc các cấu hình đã lưu. Chạy `npm ci` và `npm test`; kiểm tra UI bằng `QJL_CHROMIUM_PATH=/duong-dan/chromium npm run test:calendar-reliable` khi có Playwright/Chromium.

Đã kiểm thử local với Jira giả lập, chưa đo trên Jira production, chưa push/deploy. Bản này không triển khai đề xuất tìm kiếm/lọc lịch của roadmap cũ.

# V1.50.22 — Reliable Calendar & Monthly Overview

## Phạm vi hoàn thành

- Ưu tiên timesheet đã kiểm tra định danh/ngày/giờ cho Lịch tuần và tháng, cả cá nhân và xem người khác. Không đọc lại từng task nếu nguồn nhanh đủ dữ liệu. Không tải trường Sub-task Type không cần thiết trong luồng lịch nhanh.
- Nguồn nhanh không dùng được thì chia nhỏ khoảng đọc, tối đa hai yêu cầu lịch đồng thời. Khi Jira yêu cầu chia nhỏ, các phần con bỏ qua lần thử timesheet không khả dụng để tránh chờ lặp.
- Bỏ giới hạn 500 task và giới hạn 2.000/3.500 task trong nhánh lịch mới. Đọc phân trang đầy đủ, kiểm tra tổng/trang lặp và định danh worklog. Các nhánh cũ ngoài lịch giữ giới hạn cũ.
- Chỉ hiện worklog và tổng giờ chính thức khi tải đủ. Dữ liệu thiếu/lỗi không biến thành tổng đầy đủ. Giữ các phần thành công trong bộ nhớ để Thử lại chỉ đọc phần còn thiếu. Nút làm mới chủ động bỏ cache để đọc lại toàn bộ kỳ.
- Cache trong phiên 60 giây, tách theo tài khoản/người xem/khoảng ngày/revision. Không lưu worklog mới vào storage lâu dài. Thay đổi worklog trong app làm đổi revision và vô hiệu cache cũ.
- Giới hạn chờ mỗi yêu cầu lịch 25 giây và GET lịch công ty 8 giây. Có Ngưng tải, đóng lịch, đổi kỳ; yêu cầu cũ bị hủy và không ghi đè màn hình mới. Ngưng tải lịch chỉ hủy GET, không tác động dữ liệu Jira.
- Loading có phần trăm chuyển động ước tính theo component progress dùng chung, tối đa 99% khi chưa đủ. Dòng trạng thái ghi số ngày đã kiểm tra thực tế. Chỉ 100% sau khi toàn bộ kỳ và lịch công ty đã xác nhận, tự ẩn sau 0,9 giây. Lỗi có ngày gặp lỗi và Thử lại, không chờ vô hạn.
- Lịch tháng PC chia lưới và panel chi tiết ngày, mobile lưới 7 cột và bottom sheet. Dấu check trắng trong vòng tròn xanh khi đủ giờ thường theo lịch công ty; chưa đủ hiện số giờ thường; OT riêng màu vàng. OT không bù mục tiêu giờ thường. Ngày nghỉ chỉ có OT không hiện check. OT chưa xác nhận có nhãn riêng, không suy thành giờ thường.
- Chọn ngày cập nhật chi tiết mà không dựng lại lưới tháng. Form sửa/xem worklog dùng luồng hiện có; đóng quay lại chi tiết ngày. Có nút Logwork cho ngày đang chọn khi xem lịch của mình.
- Bỏ chế độ Danh sách độc lập khỏi giao diện Lịch, chỉ giữ Tuần/Tháng. Các phần tử tương thích nội bộ được giữ ẩn để không phá luồng phân bổ hiện có.
- Lịch tuần thêm tên ngày lễ/nghỉ bù ở giữa buổi sáng và chiều, không thêm chữ “Nghỉ lễ”, nằm dưới worklog và không chặn pointer.
- Hủy kéo/resize khi mất focus hoặc ẩn tab, giữ cleanup khi pointercancel. Giữ vị trí xem khi làm mới cùng kỳ. Không thay đổi thuật toán ghi logwork, lịch chủ đề, ảnh/video hoặc database.

## Cập nhật từ V1.50.21

Không cần chạy migration mới. Giữ env và Supabase đã cấu hình. Cập nhật toàn bộ source lên repo đang deploy, tải lại tab/PWA để nhận cache V1.50.22. Source tiếp nối V1.50.21 đã bàn giao, không lấy lại các bản đã rollback.

- Cài dependency bằng `npm ci`.
- Chạy `npm test` để kiểm tra hồi quy và kiểm tra lịch mới.
- Có Playwright/Chromium thì chạy `QJL_CHROMIUM_PATH=/duong-dan/chromium npm run test:calendar-reliable` để kiểm tra giao diện.
- Tốc độ thực tế phụ thuộc Jira, mạng, số worklog và quyền truy cập. Dữ liệu đầy đủ trong phạm vi quyền Jira; lỗi mạng/quyền cần khôi phục hoặc thử lại, không cam kết mọi truy vấn luôn thành công.
- Đã kiểm thử local với Jira giả lập và PGlite. Chưa kiểm thử Jira/Supabase production, chưa push GitHub/deploy.

# V1.50.21 — Automatic Theme Return & Shared Toggle

- Bỏ mục “Ngoài khoảng cấu hình” ở mọi tài khoản. App chỉ chọn các chủ đề đang khớp lịch đã lưu, theo thứ tự ưu tiên. Không có lịch nào khớp thì trở về giao diện mặc định theo chế độ sáng/tối của người dùng.
- Không tự xóa lịch tùy chỉnh để quay lại thử lịch lễ mặc định. Ví dụ Giáng sinh đã đặt lịch riêng kết thúc trước 25/12 thì không tự bật lại vào 25/12, trừ khi chủ đề khác có lịch hợp lệ đang khớp.
- Đổi công tắc áp dụng lịch chung sang toggle kiểu iPhone, dùng đúng component của nút thông báo. Bật/tắt bằng chạm, click, Space/Enter, có role switch và trạng thái aria-checked. Lưu cài đặt để áp dụng thay đổi.
- Chỉ HuyVD thấy và thao tác toggle. Bật ưu tiên lịch HuyVD cho toàn app, tắt khôi phục lịch cá nhân. Mọi tài khoản vẫn chỉnh và lưu lịch riêng. Lịch công ty vẫn chỉ HuyVD quản lý.
- Giữ sáng/tối, hiệu ứng cá nhân, lưu tại chỗ và vị trí cuộn. Không thay đổi ảnh/video, ghi logwork hoặc bộ truy vấn thống kê.

## Nâng cấp từ V1.50.20

Không cần chạy migration mới. Dùng lại migration 010 của V1.50.19 nếu đã áp dụng. Cập nhật toàn bộ source, tải lại tab/PWA. Giá trị fallback cũ được bỏ qua, không cần xóa dữ liệu hoặc reset cấu hình. Giữ lịch cá nhân và lịch chung đã lưu.

Source tiếp nối V1.50.20 đã bàn giao, giữ nền rollback được Boss chọn. Kiểm thử local với Jira giả lập và PGlite, chưa push/deploy hoặc kiểm thử Supabase/Jira production.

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

# Quick Jira Log V1.50.11 — Safe Logwork Submission

## Mốc lưu và nút Ngưng xử lý

- 0–79% là giai đoạn chuẩn bị. Máy chủ đọc dữ liệu Jira, kiểm tra giờ trống và phân lịch, chưa tạo/sửa worklog hoặc chuyển trạng thái task. Ngưng được chấp nhận trong giai đoạn này sẽ hủy lượt chuẩn bị, không gửi lệnh lưu.
- Tại 80%, ứng dụng khóa nút Ngưng trước khi gửi lệnh lưu đầu tiên. Phần trăm ước lượng bị chặn ở 79% cho đến khi ứng dụng chuyển sang lưu. Nút vẫn bị khóa cho tới khi lượt lưu kết thúc.
- 80–94% hiển thị việc gửi/tạo worklog; 95–99% hiển thị cập nhật trạng thái và hoàn tất theo phản hồi máy chủ. Với nhiều nhóm, tiến độ được tổng hợp cho cả lượt, còn nội dung mô tả theo nhóm đang xử lý.
- Chỉ hiện 100% khi nhận đầy đủ xác nhận thành công. Nếu worklog đã lưu nhưng một số trạng thái task chưa cập nhật, hiển thị cảnh báo và giữ kết quả đã lưu, không báo 100%.
- Khi lưu đã bắt đầu, đóng trình duyệt hoặc mất kết nối không phải yêu cầu hoàn tác. Nếu chưa biết kết quả, ứng dụng khóa lượt gửi tiếp cho đến khi người dùng kiểm tra Jira.

## Luồng kỹ thuật

Thêm giao thức chuẩn bị rồi lưu cho log đơn, log tất cả và lịch xem trước nhiều nhóm. Chuẩn bị trả về phiếu có xác thực, gắn với tài khoản, nội dung và mã yêu cầu, hạn dùng 10 phút. Lệnh lưu kiểm tra phiếu trước khi ghi. Phản hồi chuẩn bị muộn hoặc thuộc phiên/lượt trước bị bỏ qua. Kết quả chuẩn bị không đi vào bộ nhớ chống gửi trùng của lượt ghi.

Các nhóm lịch được chuẩn bị hết trước khi nhóm đầu tiên lưu. Nút Ngưng khóa cho cả lượt. Tận dụng dữ liệu vừa kiểm tra để giảm đọc lại; nếu dữ liệu chuẩn bị cũ hơn 2 giây, máy chủ kiểm tra lại giờ trống trước khi ghi nhóm đó. Duy trì cơ chế chống gửi trùng và xử lý hoàn tác khi gặp lỗi ghi.

Ngưng sau khi bước lưu đã bắt đầu không hủy các lệnh ghi đang chạy. Log nhiều nhóm có thể lưu được một số nhóm trước khi nhóm sau lỗi; giao diện giữ rõ trạng thái từng nhóm để tránh log trùng.

API không gửi trường operationPhase được giữ tương thích với các tích hợp cũ. Cơ chế mốc 80% được áp dụng qua ứng dụng V1.50.11, vì vậy cần cập nhật các tab/PWA đang mở trước khi sử dụng. Phiếu chuẩn bị không chứa mật khẩu hoặc cookie Jira.

## Cập nhật từ V1.50.10

Đồng bộ toàn bộ thư mục Quick-Jira-Log lên repository và deploy bằng cấu hình Vercel hiện có. Giữ nguyên APP_SESSION_SECRET và các biến môi trường. Không cần chạy migration mới. Bấm Cập nhật trên mỗi thiết bị, kiểm tra nhãn V1.50.11 và đóng các tab cũ nếu còn mở.

Giữ nguyên bộ ảnh/video HD và hiệu ứng 60 fps của V1.50.10. Không đổi cơ chế thông báo hoặc lịch công ty.

## Kiểm tra bản phát hành

npm test chạy bộ kiểm thử hồi quy và ba chương trình kiểm thử mốc 80% mới. npm run test:logwork-boundary chạy riêng kiểm thử API, trình duyệt giả lập DOM và chuẩn bị nhiều nhóm. npm run test:logwork-boundary:browser chạy kiểm thử Chromium khi môi trường có Playwright và QJL_CHROMIUM_PATH trỏ tới trình duyệt.

Kiểm tra trước khi dùng thực tế bằng một lượt thử phù hợp. Kiểm thử phát hành dùng Jira giả lập, chưa ghi vào Jira production.


# Quick Jira Log V1.50.10 — High Resolution Seasonal Motion

## Nội dung bản phát hành

Phục dựng ảnh của cả chín chủ đề theo bố cục và màu sắc đã duyệt. Nguồn chi tiết mới rộng hơn 2100 px (khoảng 2122 × 741 px). Ảnh WebP dự phòng và video trong ứng dụng đều có độ phân giải 1536 × 536 px, thay cho 488 × 170 px ở V1.50.9. Các chi tiết nhỏ được tái tạo khi phục dựng ảnh.

Dùng bộ ảnh và video mới cho cả Light Mode và Dark Mode ở dashboard, phần xem thử và màn khởi động. Giữ nguyên cách phối màu giao diện, vị trí banner, nút và thẻ. Giáng sinh tiếp tục dùng hai ảnh HD riêng của V1.50.8.

- Sinh nhật, Halloween, Tết Dương lịch, Tết Nguyên Tiêu, Vu Lan và Ngày Lập trình viên dùng vòng lặp 12 giây, 720 khung hình.
- Trung thu, Thất Tịch và Giao thừa dùng vòng lặp 16 giây, 960 khung hình.
- Toàn bộ video H.264 im lặng ở 60 fps. Chuyển động được dựng lại trực tiếp ở độ phân giải đầu ra theo nhịp và loại hiệu ứng đã duyệt. Không phóng lớn video 488 px cũ.
- Đổi sáng/tối tiếp tục dùng cùng video đang phát. Giữ tùy chọn ánh sao, tắt chuyển động và Giảm chuyển động. Video chỉ tải khi cần hiển thị và tạm dừng khi mở popup hoặc ẩn tab.
- Tài nguyên có mã phiên bản mới để tải đúng bản HD. Ảnh dự phòng được cache cho PWA, video vẫn dùng cơ chế tải/range của trình duyệt.

## Cập nhật từ V1.50.9

Đồng bộ toàn bộ thư mục Quick-Jira-Log vào repository hiện có, giữ biến môi trường và cấu hình Vercel. Không cần chạy migration mới. Chờ deploy hoàn tất, chọn Cập nhật trong ứng dụng và kiểm tra nhãn V1.50.10.

Bật một trong chín chủ đề qua Cài đặt → Cấu hình giao diện → Xem trước. Kiểm tra cả chế độ sáng/tối và bật/tắt chuyển động. Nếu đã tắt hiệu ứng trước đó, bật hiệu ứng chung và hiệu ứng riêng của chủ đề. Thiết bị Giảm chuyển động dùng ảnh HD tĩnh.

## Dựng lại media khi phát triển

Media hoàn chỉnh được đóng gói sẵn, Vercel không cần FFmpeg hoặc C++. Thư mục scripts/seasonal-masters chứa chín ảnh nguồn phục dựng ở độ phân giải gốc. scripts/seasonal-hd-render.cpp lưu bộ dựng hiệu ứng. scripts/rebuild-seasonal-hd.sh là công cụ phát triển tùy chọn, chạy trên máy có Bash, trình biên dịch C++17 và FFmpeg.

Thư mục seasonal-motion/gentle có artwork-manifest.json ghi độ phân giải, fps, thời lượng, số khung hình và SHA-256 video của bản phát hành. Nếu tự dựng lại video, cập nhật manifest theo tệp thực tế.

## Kiểm tra và giới hạn

Chạy npm test cho các luồng cũ. Kiểm tra media bằng FFprobe, giải mã các khung hình và kiểm tra trình duyệt qua tests/browser/gentle.cjs với Playwright. Chất lượng chuyển động thực tế phụ thuộc trình duyệt, khả năng giải mã và chế độ tiết kiệm pin. Chưa kiểm tra trên iPhone/Safari thật.


# Quick Jira Log V1.50.9 — Unified Seasonal Motion

Áp dụng bộ ảnh và chuyển động mới của chín chủ đề cho cả Light Mode và Dark Mode. Nền, thẻ, chữ, viền và nút tiếp tục dùng bảng màu sáng/tối của từng chủ đề. Giữ nhịp chuyển động nhẹ 12 hoặc 16 giây, video 60 fps và tùy chọn ánh sao.

Chín chủ đề gồm Sinh nhật, Halloween, Tết Dương lịch, Tết Nguyên Tiêu, Vu Lan, Ngày Lập trình viên, Trung thu, Thất Tịch và Giao thừa. Áp dụng ở dashboard, phần xem thử và màn khởi động. Khi đổi chế độ, giữ nguyên video đang phát, không tải lại hoặc phát từ đầu. Tạm dừng khi mở popup, chuyển tab hoặc banner ra khỏi màn hình. Tắt hiệu ứng hoặc Giảm chuyển động hiển thị ảnh tĩnh của cùng bộ mới. Giáng sinh tiếp tục dùng hai ảnh độ phân giải cao và hiệu ứng của V1.50.8.

## Nâng cấp

Giải nén, đồng bộ thư mục Quick-Jira-Log vào repository hiện có và triển khai bằng cấu hình Vercel đang dùng. Không cần chạy migration mới. Giữ nguyên biến môi trường. Chọn Cập nhật khi ứng dụng thông báo và kiểm tra nhãn V1.50.9.

Kiểm tra trong Cài đặt → Cấu hình giao diện → chọn chủ đề → Xem trước. Thử chuyển sáng/tối, hai lựa chọn hiệu ứng và bật/tắt chuyển động. Chế độ tối phải hiển thị bộ banner mới. Video chỉ tải khi cần phát, ảnh dự phòng có sẵn trong cache PWA.

# Quick Jira Log V1.50.8 — Gentle Motion & Christmas HD

## Chế độ sáng

Dashboard, màn khởi động và phần xem thử dùng hình đêm hòa vào màu sáng của chủ đề. Giữ nguyên lựa chọn sáng/tối của người dùng, lịch kích hoạt và thứ tự ưu tiên. Chế độ tối dùng bộ ảnh và hiệu ứng cũ.

- Sinh nhật, Halloween, Tết Dương lịch, Tết Nguyên Tiêu, Lễ Vu Lan và Ngày Lập trình viên dùng vòng lặp 12 giây, tốc độ bằng hai phần ba mẫu 8 giây ban đầu.
- Trung thu, Thất Tịch và Giao thừa dùng vòng lặp 16 giây. Ánh sáng đèn sao, cầu Ô Thước và pháo hoa chỉ nằm trong vùng banner.
- Mỗi cảnh sáng dùng video H.264 im lặng 60 fps và ảnh WebP dự phòng. Chọn hiệu ứng thứ hai để thêm ánh sao. Chỉ tải video khi cần hiển thị. Khi tắt hiệu ứng, bật Giảm chuyển động, mất mạng lúc tải hoặc trình duyệt chặn phát, vẫn có ảnh tĩnh. Video không được tải hàng loạt khi cài PWA.
- Giáng sinh giữ tuyết nhẹ hoặc dày. Ảnh mới phục dựng theo bố cục cũ, sáng 1774 × 452 px có nắng, tối 1774 × 426 px có đèn dây. Cả hai ảnh trước đây là 468 × 122 px.

## Cập nhật từ V1.50.7

Giải nén và dùng thư mục Quick-Jira-Log làm thư mục gốc trên Vercel. Giữ nguyên biến môi trường. Không cần migration Supabase. Đồng bộ cả seasonal-motion/gentle, hai ảnh christmas.webp, gentle-scenes.js và sw.js. Khi bản mới đã triển khai, chọn Cập nhật trong ứng dụng và kiểm tra V1.50.8.

Vào Cài đặt → Cấu hình giao diện. Bật hiệu ứng chung và hiệu ứng của chủ đề, chọn Xem trước, thử chuyển sáng/tối. Để kiểm tra trên iPhone, xem cả Safari và PWA, thử chuyển ứng dụng rồi quay lại. Tốc độ hiển thị phụ thuộc khả năng giải mã và chế độ tiết kiệm pin.

# Quick Jira Log V1.50.7 — Christmas & Smooth Motion

## Giao diện

- Giáng sinh theo chế độ sáng hoặc tối do người dùng chọn. Bản sáng có nền xanh tuyết, thẻ trắng, quả châu đỏ và nắng lấp lánh. Bản tối có nền xanh đêm và dây đèn sáng luân phiên. Cả hai mặc định có tuyết nhẹ. Tùy chọn tuyết dày và lịch 20–25/12 được giữ nguyên.
- Xem thử trong Cài đặt → Cấu hình giao diện → Giáng sinh. Bật hiệu ứng động chung và hiệu ứng riêng của chủ đề nếu trước đây đã tắt. Thiết bị bật Giảm chuyển động chỉ hiện ảnh nền.
- Ông Công Ông Táo và Vía Thần Tài giữ ảnh nền và hai tùy chọn hiệu ứng. Các hạt dùng chung lớp canvas trong mỗi banner, tái sử dụng hình vẽ và di chuyển theo thời gian thực. Tạm dừng khi banner ra khỏi vùng nhìn, khi chuyển tab hoặc mở hộp thoại.

## Triển khai

Giải nén, dùng Quick-Jira-Log làm thư mục gốc của dự án Vercel. Giữ cấu hình môi trường hiện có. Từ V1.50.6 không cần chạy SQL hoặc đổi lịch thông báo. Sau khi triển khai, chọn Cập nhật trên thiết bị và kiểm tra nhãn V1.50.7.

# Quick Jira Log V1.50.6 — Seasonal Celebration

- Tết Dương lịch 01/01 dùng mẫu Nâng ly chúc mừng với bọt khí và ánh vàng. Banner dùng lại hằng năm, không có chữ hoặc số năm.
- Thêm Vía Thần Tài (mùng 10 tháng Giêng, xu vàng rơi), Valentine (14/02, trái tim), Thất Tịch (7/7 âm lịch, sao băng), Ông Công Ông Táo (23 tháng Chạp, hoa mai), Ngày Lập trình viên (ngày thứ 256, mạch điện neon) và Giao thừa Dương lịch (31/12, pháo hoa).
- Mở Cài đặt → Cấu hình giao diện để xem trước, chọn một trong hai hiệu ứng của từng chủ đề và điều chỉnh thứ tự ưu tiên khi trùng ngày. Ví dụ, 13/09/2027 trùng đợt Trung thu. Đưa Ngày Lập trình viên lên trên Trung thu để ưu tiên hiệu ứng neon.
- Đăng nhập Jira thành công hiển thị “Đăng nhập thành công”. Giữ cảnh báo riêng khi không lưu được thông tin đăng nhập trên thiết bị.
- Giữ nguyên Giáng sinh, quy tắc ngày nghỉ, lịch nhắc và cách ghi worklog. Không cần migration hoặc biến môi trường mới. Dùng thư mục Quick-Jira-Log làm thư mục gốc khi triển khai.

# Quick Jira Log V1.50.5 — People Suggestions & Dashboard Polish

## Phạm vi đã triển khai
1. Tiến trình trong Sub-task chưa logwork chỉ hiện khi đang tải; hoàn tất100% tự ẩn cả dòng nhãn và thanh.
2. Reporter/Assignee: danh sách nhân sự dạng nút hiện rõ khi gõ (debounce300ms). Bộ lọc tạo subtask dùng lookup calendar-users và chọn đúng username; các màn đã có picker tiếp tục dùng endpoint phù hợp quyền xem/giao việc/reporter của từng form, tự kích hoạt tìm kiếm khi nhập. Không thay endpoint assignable bằng danh bạ chung.
3. Các picker hiện có được bao phủ: Assignee tra cứu, Assignee cây công việc, cập nhật Assignee, Assignee tạo issue/subtask, Reporter tạo issue/subtask; hai filter Reporter/Assignee tạo subtask dùng combobox tùy chỉnh thay native datalist. Nhãn họ tên + username, chọn xong mới dùng; sửa chuỗi nhập sẽ yêu cầu chọn lại. Reporter hiện tại chỉ đọc được giữ nguyên nếu Jira không cho thay.
4. Đổi Tạo subtask nhanh thành Tạo subtask trên nút dashboard/modal.
5. Nút Tạo subtask là primary, theo biến màu hành động hiện tại và màu accent chủ đề; hover/pressed/disabled đồng bộ.
6. Đổi Tiến độ giờ thường thành Tiến độ tại các nhãn hiển thị; không đổi cách tính giờ thường/OT/mục tiêu.

Áp dụng PC/mobile. Bộ lọc tùy chọn giữ mặc định trống/reset khi mở lại; form tạo/sửa giữ mặc định Jira và quyền tương ứng. Không thêm schema, biến môi trường hoặc dependency; không cần migration mới.

## Kiểm tra và triển khai
npm ci; npm test (103 chương trình). Test mới dùng luồng sự kiện thật của autocomplete trong DOM fixture: gõ, debounce, chọn username, sửa lại input, account isolation và dữ liệu trống. Source static + Node24 API không có build command riêng. Chưa push/deploy hoặc ghi Jira production. Chưa kiểm chứng trực quan trên browser/Safari thật vì môi trường thiếu binary Chromium.

Hướng dẫn cấu hình/local/GitHub/Vercel giữ bên dưới.

---
## Lịch sử

# Quick Jira Log V1.50.4 — Unified Progress & Theme Consistency

- Tất cả tiến trình tác vụ logwork, cập nhật dữ liệu, tải subtask, chuẩn bị phân bổ, cập nhật app, thống kê và bong bóng tác vụ dùng phần trăm hiển thị tăng mượt/hiệu ứng đang chạy. % trong lúc chờ là ước tính, chặn ở99;100 chỉ theo kết quả xác nhận. Chế độ giảm chuyển động được tôn trọng.
- Không thay đổi các tỷ lệ dữ liệu thực: giờ đã log/mục tiêu, tỷ trọng dự án, biểu đồ thống kê.
- Popup cập nhật dữ liệu thành công hiển thị dấu tích,100% và tự đóng sau1 giây; có X để đóng ngay. Popup logwork giữ cơ chế thành công hiện có. Cập nhật app lưu dấu kích hoạt worker rồi báo thành công ở trang đã tải lại.
- API chỉ đánh dấu tác vụ thành công sau khi kiểm tra HTTP/result.ok; lỗi/kết quả chưa rõ không phát thông báo thành công. Log lỗi không tiếp tục tăng phần trăm.
- Light mode khai báo bảng màu riêng cho dialog, cài đặt, log đơn/Bulk, lịch và màn tổng hợp; input/select/options theo cùng chế độ. Giữ dashboard đêm của chủ đề và preview đã chốt; không sửa palette/hình chủ đề.

## Nâng cấp
Không cần migration mới, biến môi trường mới hoặc dependency mới. Source static + Node24/Vercel API giữ hướng dẫn triển khai bên dưới. Chạy npm ci và npm test. Chưa push/deploy hoặc thử Jira production.

## Kiểm chứng và giới hạn
102 chương trình test hồi quy và mới (xem RELEASE-VALIDATION.md). Đã kiểm tra source/DOM/VM; chưa kiểm chứng bằng trình duyệt thật vì môi trường thiếu binary Chromium. Không khẳng định đã xác minh trực quan mọi màn hình trên Safari/PC. Các thông báo lỗi và dữ liệu một phần của từng màn giữ nguyên; bảng màu popup được áp dụng qua biến chung.

---
## Lịch sử

# Quick Jira Log V1.50.3 — Faster Logwork & Progress

## Nội dung nâng cấp
- Mặc định bỏ chọn **Phân bổ tự động**; mỗi lần mở Log tất cả lại sẽ trở về chưa chọn. Giữ nhập thời lượng thủ công và xem trước trước khi ghi.
- Log đơn và Bulk: đối chiếu worklog hiện tại theo nhóm tối đa 50 issue, tối đa 3 nhóm đồng thời; sử dụng trường worklog chỉ khi Jira trả đủ total/startAt/records hợp lệ. Dữ liệu bị cắt trang, thiếu trường, trùng ID hoặc lỗi sẽ đọc đầy đủ qua endpoint từng issue. Không dùng cache preview thay cho kiểm tra trước ghi.
- Giữ toàn bộ nguồn tìm issue liên quan, lọc tác giả/ngày Việt Nam, kiểm tra metadata trước đọc worklog, chống trùng giờ, giới hạn 8h, nghỉ trưa, OT, idempotency, rollback và nút ngưng đúng popup.
- Lưu lịch xem trước trong một yêu cầu nguyên tử: bỏ lượt đọc đối chiếu lặp ở client vì API đã kiểm tra toàn bộ exactPlan trước ghi. Nhiều yêu cầu/ngày vẫn đối chiếu toàn phạm vi trước lượt ghi đầu tiên và kiểm tra lại tại server từng yêu cầu.
- Popup logwork căn lại header/thanh tiến trình/nội dung/footer, thời gian bên trái và hành động ngưng bên phải. Chỉ báo 100% khi server trả thành công. Sau thành công tự đóng sau 1 giây (trước là 4,5 giây); lỗi/kết quả chưa rõ vẫn giữ để kiểm tra. Bulk không kéo dài trạng thái đang ghi chỉ để chờ tải lại lịch.
- Tải Sub-task: trang đầu xác định giới hạn thật của Jira, các trang còn lại chạy tối đa 3 trang đồng thời, giữ thứ tự và kiểm tra thiếu/trùng trang. Hiển thị % theo số dòng đã nhận qua NDJSON. Khi refresh lỗi giữ danh sách đã tải; sau log bỏ khoảng chờ 650–850ms trước khi làm mới danh sách.
- Popup cập nhật ứng dụng có progress theo mốc thực: chuẩn bị, lưu trạng thái, yêu cầu kích hoạt worker, controller mới và tải lại. Popup đang ghi/cập nhật dữ liệu chung có thanh % theo bước request/response; không thêm nút ngưng vào popup ngoài logwork/thống kê.

## Cách hiểu tiến trình và tốc độ
- Phần trăm logwork/subtask do server báo; không có bộ đếm chờ cố định 20 giây.
- Phần trăm cập nhật ứng dụng/cập nhật dữ liệu là **mốc công việc**, không phải % byte tải hay cam kết thời gian. Khi Jira chưa phản hồi, thanh chờ ở mốc hiện tại; không tự tăng giả tới 100%.
- Fixture 121 issue: 121 lượt đọc từng issue → 3 lượt search nhóm + 3 lượt đọc bổ sung; cùng kết quả giờ bận. Con số này chỉ đo đường đọc trong fixture, không phải tốc độ Jira production. Jira có worklog bị giới hạn/ẩn hoặc nhiều lịch sử sẽ dùng đường đọc đầy đủ và có thể chậm hơn fast path.
- Không bỏ xác minh WorklogPRO/OT hoặc workflow To Do → In Progress → Done để đổi lấy tốc độ.

Không cần chạy migration mới. Không thêm biến môi trường/dependency. Giữ migration 001–009 hiện có; không chạy lại nếu đã áp dụng.

## Kiểm tra và triển khai
Xem RELEASE-VALIDATION.md. Source static + Node24 API không có build command riêng. Chạy `npm ci`, sau đó `npm test` hoặc `npm run test:logwork-speed`.

Chưa push GitHub/deploy Vercel hoặc ghi dữ liệu Jira thật. Kiểm thử trình duyệt chưa chạy được vì wrapper Chromium có nhưng thiếu binary thực. README cũ bên dưới giữ hướng dẫn môi trường/local/GitHub/Vercel và cấu hình Supabase.

---
## Lịch sử phiên bản trước

# Quick Jira Log V1.50.2 — Scoped Stop Controls

## Nội dung bản vá
- Chỉ hiển thị nút ngưng trong popup tiến trình logwork và popup thống kê có thao tác đang chạy. Không tự gắn nút vào popup đang được focus.
- Popup cập nhật phiên bản, cài đặt, tạo subtask và các popup khác không xuất hiện nút ngưng khi có truy vấn nền.
- Logwork: nút nằm trong hàng hành động dưới tiến trình. Thống kê dự án: nút ở thanh điều khiển, không bị ẩn theo bộ lọc. Biểu đồ: nút cạnh tải kỳ so sánh.
- Ngưng tải kỳ so sánh chỉ hủy truy vấn tương ứng; giữ kết quả trước đó và bỏ qua phản hồi trả muộn. Đóng/mở lại popup không để sót nút ngưng.
- Giữ nguyên bảo vệ kết quả ghi chưa rõ, kiểm tra lại trước khi ghi lại và các tối ưu lưu lịch của V1.50.1.

Không thêm dependency, biến môi trường hoặc migration. Không cần chạy lại SQL cho bản vá này.

## Kiểm tra
Xem RELEASE-VALIDATION.md. Chưa triển khai lên Vercel hoặc kiểm thử Jira production.

---
## Lịch sử phiên bản trước

# Quick Jira Log V1.50.1 — Calendar Save Performance & Inline Stop

## Nội dung nâng cấp
- Kiểm tra trước khi lưu lịch dùng scope riêng calendar-preflight: giữ đọc đúng tác giả/ngày/giờ/thời lượng, bỏ chờ đọc OT từng worklog trong bước này. Các ngày liên quan được khử trùng và đọc tối đa hai ngày đồng thời. Dữ liệu preflight có cache client riêng và không đi vào cache lịch/giờ thường đầy đủ.
- Khi sửa worklog, đọc thẳng worklog ID cần sửa thay vì tải toàn bộ lịch sử của task để tìm một dòng. Chỉ dùng danh sách tương thích khi GET trực tiếp bị 403/404/405; vẫn giữ kiểm tra tác giả, worklog gốc, stale, trùng giờ, khung giờ và đọc lại sau ghi. Không retry ghi khi kết quả chưa rõ. Bỏ lượt invalidation cache bị lặp trong cùng lần sửa.
- Với swap, đọc snapshot các task tối đa ba luồng và kiểm tra các ngày liên quan tối đa hai luồng trước khi bắt đầu ghi. Thứ tự bước đổi/parking, kiểm tra trước ghi và phục hồi giữ nguyên; không song song hóa các bước ghi phụ thuộc nhau.
- Sau khi Jira xác nhận, cập nhật block tại chỗ và mở khóa; không chờ tải lại cả tuần/tháng mới đóng popup lưu. Giữ dữ liệu vừa xác nhận khi xóa cache để không làm lịch trống. Áp dụng cho kéo/đổi giờ/resize/tách lịch và form sửa worklog mở từ lịch.
- Lượt đọc bổ sung chạy nền, không bật historyLoading hoặc skeleton/khóa lịch. Chỉ áp dụng khi vẫn cùng tài khoản, kỳ, sequence và revision, popup còn mở, không có nháp hoặc lượt lưu mới. Dữ liệu thiếu/sai không xóa kết quả đã xác nhận; chỉ hiện nhắc tải lại, giữ vị trí cuộn. Các dòng chuyển ra ngoài kỳ hiện tại được loại khỏi danh sách hiển thị.
- Chỉ đổi giờ trong cùng ngày, không đổi thời lượng/OT thì không ép tải lại dashboard. Chuyển ngày/đổi thời lượng hoặc đổi OT vẫn cập nhật giờ dashboard ở nền.
- Hiển thị bước kiểm tra ngày và bước lưu/xác minh trong popup. Có thời gian kiểm tra/ghi trong popup lưu lịch và state.calendarSavePerformance; API correction có Server-Timing/performance cho đọc worklog, guard, update/readback và nhánh WorklogPRO fallback. Đây là thời gian đo thực của lượt chạy, không có timer chờ cố định.
- **Ngưng xử lý** nằm trong hàng nút của popup logwork, không bị đưa ra góc màn hình/loading shield. Popup logwork hiện có tự làm lớp modal khi đang log; không mở thêm một popup loading phủ lên nó. Các lượt ghi khác vẫn có lớp bảo vệ cũ. Nút ngưng thống kê nằm trong header popup, vẫn thấy khi ẩn bộ lọc. Nút ngưng truy vấn khác chỉ hiện bên trong popup hiện hành, không thả nổi ngoài dashboard.

## An toàn dữ liệu
Chỉ cập nhật block sau khi server trả worklogVerified. OT không được đoán từ mô tả hay từ scope preflight: bước sửa bình thường giữ OT, bước đổi OT vẫn dùng native form/readback, fallback khi REST bị từ chối vẫn giữ kiểm tra. Backend vẫn kiểm tra dữ liệu gốc và giờ trùng trước ghi; không dùng cache client để bỏ kiểm tra này. Kết quả chưa rõ giữ nháp/cảnh báo và không tự gửi lại. Đọc nền cũ không được ghi đè chỉnh sửa hoặc tài khoản mới.

Không thể làm Jira server phản hồi tức thì. Nếu Jira/WorklogPRO chậm hoặc cần fallback form, app vẫn phải chờ xác nhận ghi. Bản này giảm các lượt đọc thừa và tách thời gian tải lại màn hình khỏi thời gian lưu; chưa có số đo trên Jira công ty để cam kết số giây.

## Nâng cấp và cấu hình
**Không cần chạy migration mới từ V1.50.0.** Giữ cấu hình Supabase/Vercel hiện có và migration 009 đã áp dụng ở bản trước cho tín hiệu ngưng dùng chung. Không chạy lại/reset database, không thêm biến môi trường hoặc dependency. Migration cũ trong ZIP là lịch sử, không phải yêu cầu chạy mới.

Thay source bằng ZIP này, push/deploy theo luồng Vercel hiện tại rồi cập nhật PWA/tải lại app. Chưa push/deploy trong phiên này. Nếu quay lại V1.50.0, dùng ZIP cũ; không có schema hoặc dữ liệu mới cần hoàn tác.

## Kiểm tra
Xem RELEASE-VALIDATION.md: hồi quy Node24/API/DOM/SQL và các kiểm thử mới cho preflight, cache, unlock trước reload, chống stale background và vị trí nút ngưng. Chưa xác minh visual Chromium/Safari/iPhone thật do thiếu browser binary, chưa thử ghi trên Jira production. Không có production build command riêng trong source static + Node API này.

## Tiếp theo đề xuất
V1.50.2 — Live Jira Performance Diagnostics: đo từng giai đoạn trên Jira thực tế và tối ưu nhánh WorklogPRO theo kết quả. Chưa triển khai.

---

## Lịch sử phiên bản trước

# Quick Jira Log V1.50.0 — Fast Timesheet Queries & Safe Stop

## Nội dung đã triển khai
1. Thống kê và kỳ so sánh ưu tiên WorklogPRO Timesheet API: lọc người/khoảng ngày trên Jira; không dùng chỉ mục worklogAuthor/worklogDate để quyết định đầy đủ lịch sử. Hỗ trợ một người xuyên dự án, một dự án hoặc toàn bộ dự án được phép xem. Khoảng nhiều tháng chia từng tháng, ghép theo worklog ID không cộng trùng.
2. Đọc metadata theo batch của các task thực sự có worklog trong kỳ. Nếu timesheet đã có thuộc tính OT hợp lệ thì tận dụng ngay; chỉ đối chiếu từng worklog còn thiếu OT. Custom Sub-task Type và parent vẫn lấy từ Jira thật; không đoán loại bằng tên.
3. Nếu API timesheet không hỗ trợ/bị từ chối (400/403/404/405/501), tự chuyển sang trình đọc đầy đủ hiện có và hiển thị lý do. Timeout/lỗi dữ liệu không coi là báo cáo rỗng hoặc hoàn tất. Toàn thời gian vẫn dùng trình đọc đầy đủ; chọn người và khoảng ngày cụ thể để được hưởng chế độ nhanh.
4. Thêm **Ngưng xử lý** trong Thống kê dự án và khi log đơn/log tất cả. Các truy vấn GET khác qua API app có nút **Ngưng truy vấn**; tín hiệu abort truyền đến lượt đọc Jira đang chờ khi máy chủ nhận được kết nối đóng. Giữ phần dữ liệu đã đọc, đánh dấu tạm tính, không tự tiếp tục tác vụ đã ngưng sau reload.
5. Ngưng logwork: dừng chờ ở app, dừng xếp các nhóm chưa gửi; gửi tín hiệu ngưng có request ID và chủ tài khoản. Server kiểm tra trước phần tạo tiếp theo, các worker đang gửi được chờ để có ID rồi dùng cơ chế rollback hiện có khi có phần bị hủy. Không hủy giữa bước xác minh/cập nhật OT của một worklog đã tạo để tránh để lại sai thuộc tính. Ngưng trước chuyển trạng thái sẽ bỏ bước chuyển trạng thái chưa chạy.
6. Tín hiệu ngưng dùng chung qua Supabase (migration 009), hoặc Redis nếu đã cấu hình; không phụ thuộc việc hai request có đến cùng instance Vercel hay không. Chỉ lưu hash định danh, request ID và hạn 10 phút, không lưu mật khẩu/token Jira. RPC chỉ service_role được gọi. Không thêm biến môi trường mới.
7. Phần đã gửi có thể đã ghi lên Jira. Vì thế sau khi ngưng lượt ghi đang chờ, app khóa gửi log mới trong phiên tab cho tài khoản đó và yêu cầu kiểm tra Jira trước khi bấm **Đã kiểm tra Jira** để mở khóa. Nhóm lịch chưa rõ kết quả vẫn giữ nhãn **Cần kiểm tra Jira**, không tự gửi lại. Đây không phải nút Undo cho worklog đã hoàn tất từ trước.
8. Giữ checkpoint đọc nhanh, khôi phục kết quả đã tải, hỗ trợ thử lại đúng trang timesheet bị lỗi. Ẩn/hiện bộ lọc, biểu đồ, Logwork ngay sau tạo subtask và các tính năng V1.49.0 được giữ.

## Nâng cấp từ V1.49.0
- Trong Supabase SQL Editor của dự án hiện tại, chạy **migrations/009_operation_cancellation.sql** trước khi deploy. Bản TXT riêng chứa đúng SQL này để dễ copy. Kết quả cuối có dòng SUCCESS — không cần reset DB hoặc chạy lại 001–008.
- Giữ nguyên SUPABASE_URL và SUPABASE_SECRET_KEY (hoặc SUPABASE_SERVICE_ROLE_KEY) trên Vercel. Không đưa khóa vào client. Nếu đang dùng Redis, cơ chế ngưng tận dụng cấu hình KV/Upstash sẵn có.
- Thay source bằng ZIP mới và deploy theo luồng GitHub/Vercel hiện tại. Tải lại app/cập nhật PWA rồi bấm Xem thống kê để bắt đầu một báo cáo mới; checkpoint V1.49.0 vẫn đọc được nhưng chưa có chế độ timesheet.
- Khi cần quay lại V1.49.0, có thể deploy source cũ; bảng tín hiệu 009 có thể giữ nguyên, không cần xóa dữ liệu.

## Hiệu năng và giới hạn cần biết
Kiểm thử giả lập: 1.000 worklog đọc bằng tối đa 5 lượt gọi upstream, gồm xác nhận người, timesheet, danh sách thuộc tính OT, custom field và metadata issue; không gọi riêng 1.000 worklog nếu OT đã có sẵn. Đây là số lượt gọi của fixture, không phải cam kết số giây trên Jira thật.

Tốc độ thực tế phụ thuộc WorklogPRO, quyền xem timesheet, số dự án/tháng, lượng dữ liệu, mạng và OT có sẵn hay không. Khi phải chuyển sang đọc đầy đủ hoặc chọn toàn thời gian, vẫn có thể chậm; nút Ngưng cho phép thoát khỏi lượt đang chờ. Chế độ nhanh không quét mốc log đầu tiên trên toàn thời gian ngoài kỳ đã chọn.

Không thể thu hồi một POST đã tới Jira hoặc cam kết dừng ngay tác vụ Jira đang thực thi. Server kiểm tra tín hiệu trước công việc tiếp theo và đối chiếu/hoàn tác các ID vừa tạo trong transaction hiện có. Nếu rollback không thành công hoặc mạng đứt trước khi nhận ID, app giữ kết quả chưa rõ và chặn gửi lại. Worklog đã hoàn tất/nhóm đã lưu trước đó được giữ nguyên. Cần tự kiểm tra Jira; không có tự động xóa mọi công việc đã ghi.

Nếu migration/cấu hình kho tín hiệu chưa sẵn sàng, app vẫn dừng gửi các nhóm mới và ngưng chờ, nhưng chỉ có tín hiệu cục bộ/disconnect cho request đang chạy. Khi không xác nhận được ngưng dùng chung, app báo rõ kiểm tra migration 009 và Jira. Việc Vercel chuyển tín hiệu đóng kết nối đến hàm đang chạy còn tùy runtime; kho dùng chung giảm phụ thuộc vào điều đó.

## Kiểm tra và bàn giao
Xem RELEASE-VALIDATION.md. Chưa đo hoặc ghi dữ liệu trên Jira công ty; chưa push/deploy. Source static + Node24 API không có lệnh production build riêng. Chưa xác minh visual trên PC/iPhone thật. Không thêm dependency ứng dụng.

## Đề xuất tiếp theo
V1.50.1 — Live Performance Diagnostics: ghi số lượt gọi/thời gian từng giai đoạn, kiểm tra tương thích timesheet với phiên bản WorklogPRO thực tế và tối ưu theo số đo. Đây là đề xuất, chưa triển khai.

---

## Lịch sử phiên bản trước

# Quick Jira Log V1.49.0 — Worklog Analytics & Quick Log After Create

## Đã bổ sung
- **Người logwork** trong Thống kê dự án: gõ tên/username, chọn tài khoản từ gợi ý Jira; để trống để xem tất cả. Lọc theo tác giả thực tế của worklog, không theo Reporter/Assignee. Phạm vi mặc định tất cả dự án, vẫn có tùy chọn một dự án.
- Bảng theo dự án: số dự án đã log, giờ thường, OT, giờ chưa xác định OT, tổng giờ và man-day. Man-day = tổng giờ / 8, gồm OT; không phải số ngày có mặt. Chọn thành viên trong dữ liệu đã tải cập nhật cả KPI và bảng dự án.
- Nút **Ẩn bộ lọc / Hiện bộ lọc** phía trên để tăng không gian danh sách. Ẩn không xóa điều kiện, không tự chạy lại truy vấn.
- **Biểu đồ thống kê** mở toàn màn hình từ Thống kê dự án, mỗi lần một báo cáo, tối đa ba KPI: Đối soát công; Công triển khai (dự án/task cha/Sub-task Type/ma trận nhân sự × dự án); Biến động & OT. Bấm dòng/cột để xem worklog. Đóng bằng X, giữ bộ lọc và vị trí màn thống kê. Worklog bản thân mở form sửa hiện có; worklog người khác chỉ xem.
- Đối soát công dùng lịch công ty và ngày lễ mặc định. Ngày nghỉ không đặt mục tiêu; ngày làm bù có mục tiêu 8h. OT không bù giờ thường, dư giờ một ngày không bù thiếu ngày khác. Chưa tính thiếu cho ngày tương lai; dữ liệu chưa đầy đủ/chưa rõ OT không kết luận đủ/thiếu.
- Biểu đồ dùng dữ liệu thống kê đã tải, không quét lại khi đổi cách nhóm. Riêng **Tải kỳ so sánh** đọc thêm kỳ liền trước có số ngày bằng phần kỳ hiện tại đã trôi qua. Hủy đọc khi đóng/đổi tài khoản. Dữ liệu Jira có thể thay đổi trong lúc đọc, cần tải lại để đối chiếu.
- Sau tạo subtask đã xác nhận, giữ màn kết quả và có **Logwork ngay**. App đọc lại đúng subtask, điền mã/dự án/summary vào form log hiện có. Chưa gửi log cho đến khi người dùng xác nhận theo luồng cũ. Kết quả tạo chưa xác định không cho log. Hủy form log vẫn có thể mở lại kết quả tạo trong phiên hiện tại.

## Phạm vi và giới hạn
Chỉ đọc dữ liệu tài khoản đăng nhập có quyền xem trên Jira Data Center. Quyền Browse Users ảnh hưởng gợi ý nhân sự; không dùng người được chọn làm tài khoản xác thực. Không thêm quyền quản trị hoặc mở rộng phạm vi Jira. Không suy ra hiệu suất nhân sự hay tiến độ dự án từ giờ log.

Đối soát theo ngày giới hạn tối đa một năm mỗi lần; các báo cáo tổng giờ vẫn hỗ trợ khoảng ngày/toàn thời gian hiện có. Task cha lấy trường parent thực tế; dữ liệu cũ khôi phục thiếu metadata sẽ ghi chưa xác định, hãy chạy lại thống kê để lấy mới. Sub-task Type là custom field riêng, không thay bằng Issue Type; chưa đọc được trường sẽ ghi chưa xác định. Báo cáo có thể cần thời gian ở Jira nhiều công việc vì vẫn đọc phân trang đầy đủ, không dùng chỉ mục worklog có nguy cơ thiếu lịch sử.

Không cần migration, biến môi trường hoặc dependency ứng dụng mới. Giữ nguyên cấu hình Vercel hiện tại. Source static + Node API không có lệnh production build riêng. Chưa push/deploy hoặc ghi dữ liệu trên Jira thật. Xem RELEASE-VALIDATION.md về kiểm tra thực tế.

---

## Lịch sử các phiên bản trước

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

Nâng cấp từ ZIP V1.46.0 Boss cung cấp. Chỉ chỉnh trên PC (viewport từ 900px): số ngày làm việc của thẻ Tuần này/Tháng này nằm cùng hàng với Còn thiếu và căn lề phải. Khi đã đủ giờ và dòng Còn thiếu ẩn, số ngày làm việc vẫn nằm bên phải. Dòng dài được phép xuống dòng để không chồng chữ.

Mobile dưới 900px giữ bố cục hiện tại: footer dùng display:contents, các phần tử tiếp tục tham gia flex layout cũ. Không đổi thẻ Hôm nay, công thức tính giờ, mục tiêu/lịch nghỉ, số liệu Jira hay thông báo.

**Không cần chạy migration mới.** Giữ toàn bộ database, biến môi trường, VAPID và cron. Deploy source, cập nhật app/PWA để dùng cache/worker V1.46.1.

---

# V1.46.0 — Day, Week & Month Dashboard

- Ba thẻ ngày/tuần/tháng theo thiết kế đã chốt; mobile Hôm nay dạng hàng gọn, số giờ bên phải; dấu ✓ không có chữ hoàn thành, không có dòng giải thích trừ giờ.
- Mục tiêu dựa trên lịch nghỉ mặc định và cấu hình công ty; thêm thống kê tháng với đọc dữ liệu thật, OT xác nhận, partial/error/rest rõ ràng.
- Chia phạm vi đọc không trùng, tuần hiển thị trước tháng; guard tài khoản/history/calendar revision, cache resume không xác nhận hoàn thành.
- Thu gọn khối Sub-task trống; giữ themes/countdown/datepicker/quyền và luồng Jira.
- Nâng version/cache/worker 1.46.0. Không đổi API ghi, SQL/migration, push hoặc cấu hình database. Không cần migration mới.

---

# V1.45.2 — Day-Month-Year Datepickers

- Đồng nhất ô ngày thành DD/MM/YYYY bằng lớp trình bày chung; date/time dùng DD/MM/YYYY HH:mm, giữ giây khi có.
- Giữ native calendar và ISO value/ID/name, form validation/min/max/disabled/readonly/reset và cập nhật bằng code; tự nhận trường date động.
- Giữ bộ chọn tuần dạng khoảng ngày; sửa selector nhãn để wrapper không bị ẩn trên mobile/calendar fullscreen.
- Không thay API/backend/migration/dữ liệu/lịch thông báo. Không cần migration mới.

---

# V1.45.1 — Centered Calendar Management & Summary Modals

- Chuyển quản lý lịch công ty sang native dialog độc lập; Settings còn launcher; giữ scroll/focus, header cố định và chỉ cuộn nội dung, dọn dialog khi đăng xuất.
- Sửa padding/line-height combobox Điều chỉnh để chữ không bị cắt trên PC.
- Chi tiết Tổng hợp dùng modal giữa màn hình, co theo nội dung; giữ luồng sửa worklog lồng và trạng thái bên dưới.
- Không thay API/schema/migration/quyền/lịch thông báo. Không cần migration mới.

---

# V1.45.0 — Shared Company Calendar & Working-Day Reminders

- Thêm lịch làm việc chung Supabase, quản trị HuyVD, nghỉ thêm/nghỉ bù/làm bù theo ngày/khoảng; read-only cho người khác; server-side identity + CSRF + service-only RPC/RLS; revision và audit.
- Giữ nguyên ngày nghỉ mặc định. Đồng bộ foreground/60s, áp dụng giờ mục tiêu và tự phân bổ; manual worklog và worklog Jira đã có không bị dịch chuyển.
- Đổi lịch tuần thành ngày làm việc cuối T2–CN; tháng thành ngày làm việc cuối tháng; bỏ nhắc ngày nghỉ và giữ làm bù cuối tuần. 21:00 dùng cùng ngày chốt cho mọi thiết bị đã bật. Nội dung ưu tiên tháng/tuần/ngày.
- Migration 008 (ASCII Unicode SQL) giữ subscriptions/VAPID/cron, đồng bộ lại queue chưa gửi và chặn lease không còn hợp lệ; không phát lại accepted campaign. Cần chạy trước deploy.
- Giữ toàn bộ UX Tổng hợp full-screen V1.44.2. Nâng version/cache/worker lên 1.45.0.

---

# Quick Jira Log V1.44.2 — Fullscreen Summary Details & Distribution Tabs

## Nội dung nâng cấp

- Bấm dự án/Sub-task Type mở native dialog chi tiết toàn màn hình trên PC/mobile, không chèn thêm danh sách dưới biểu đồ và không scrollIntoView màn Tổng hợp.
- Header chi tiết gồm kỳ thống kê, tên nhóm, số worklog, tổng giờ và nút ×; header đứng yên, danh sách dài cuộn trong body riêng. Dữ liệu lọc từ kết quả Tổng hợp đang có, không gọi Jira thêm chỉ để mở chi tiết.
- Màn Tổng hợp bên dưới được khóa tương tác và cuộn. Đóng chi tiết khôi phục vị trí cuộn, kỳ, dự án và tab đang chọn; focus trở lại dòng đã mở nếu còn tồn tại.
- Bấm worklog mở form xem/sửa native hiện có phía trên chi tiết. Đóng form giữ vị trí danh sách và focus đúng worklog, kể cả danh sách được dựng lại sau lưu; nếu worklog không còn trong nhóm thì focus nút đóng chi tiết.
- Sau sửa, luồng tải lại hiện có vẫn chạy; giữ dữ liệu/layout Tổng hợp đã hiển thị trong lúc cập nhật thay vì xóa và làm co vùng cuộn. Chi tiết có trạng thái đang cập nhật hoặc lỗi tải lại, không coi dữ liệu cũ là dữ liệu mới.
- Tổng hợp và chi tiết chỉ đóng bằng × trong thao tác người dùng thông thường. Không đóng khi bấm nền hoặc Escape. Escape trong form sửa vẫn chỉ đóng form như trước. Chuyển công cụ/đăng xuất/dọn phiên vẫn đóng và dọn modal để không giữ nội dung phiên cũ.
- Thay hai cột dài lệch bằng hai tab **Theo dự án / Theo Sub-task Type**, mỗi tab dùng toàn bộ chiều ngang. Giữ biểu đồ/tỷ trọng, giờ thường/OT/chưa xác nhận và bộ lọc dự án hiện có. Tab hỗ trợ Arrow Left/Right, Home/End và focus bàn phím.
- Dùng token màu app, responsive và safe area; không tự bật fullscreen của trình duyệt. Không thay API, phép tính tổng, quyền sửa Jira hoặc lịch thông báo.

## Nâng cấp từ ZIP V1.44.1

**Không cần chạy migration mới.** Giữ database, VAPID, cron, biến môi trường và bản sửa encoding 007 nếu đã chạy. Không chạy lại migration cũ. Deploy đầy đủ source V1.44.2 rồi cập nhật app/PWA.

Nếu đã xử lý encoding thông báo trực tiếp trên Supabase bằng 007 ở cuộc trao đổi trước, việc deploy giao diện này không hoàn nguyên thay đổi database đó. SQL trong ZIP là lịch sử của baseline Boss cung cấp, không phải yêu cầu chạy lại.

## Kiểm tra

- npm ci, node --check app.js và npm test đạt bộ hồi quy cùng tests/summary-modal-tests.js. Không có build frontend riêng trong stack này.
- DOM fixture thực thi controller gốc: 80 worklog, lọc theo dự án/type, tab, khóa nền, mở/đóng lồng form, dựng lại danh sách, khôi phục scroll/focus, giữ bộ lọc, chặn Escape và giữ dữ liệu trong lúc refresh.
- Toàn bộ kiểm thử API/quyền/giờ thường/OT, thông báo và lịch tháng hiện có vẫn đạt. Các migration, backend và ảnh không thay đổi.
- Môi trường có Playwright nhưng thiếu executable Chromium; chưa chạy nghiệm thu trực quan native dialog trên PC/iPhone thật. Không báo đã kiểm tra trình duyệt thật. Chưa push GitHub/deploy.

## Chạy local và triển khai

Giải nén vào thư mục Quick-Jira-Log, dùng Node.js 24.x, chạy `npm ci`, `npm test`; riêng phần modal chạy `npm run test:summary-modal`. Dự án dùng frontend tĩnh và API Node; giữ cấu hình Vercel và môi trường của bản đang vận hành. Các hướng dẫn local/API/GitHub/Vercel chi tiết ở README baseline phía dưới.

Để nghiệm thu sau deploy: mở Tổng hợp, chọn một kỳ/dự án, cuộn tới nhóm và mở chi tiết; cuộn danh sách, mở form sửa rồi hủy/lưu; đóng chi tiết để kiểm tra vị trí ban đầu. Thử bấm nền/Escape khi chỉ có Tổng hợp; thử hai tab ở PC/mobile và light/dark. Không tạo worklog mới chỉ để thử giao diện.

Có thể rollback source về V1.44.1 vì bản này không đổi database. Gửi lại ZIP V1.44.2 nếu muốn xây dựng tiếp.

## Phiên bản tiếp theo (đề xuất)

V1.44.3 — Summary Detail Search & Sorting: tìm kiếm và sắp xếp trong modal chi tiết. Chưa triển khai, chờ Boss chọn.

Phần dưới là lịch sử tài liệu baseline.

---

# Quick Jira Log V1.44.1 — Final Month-End Closing Reminders

## Nâng cấp từ ZIP V1.43.2 Boss cung cấp

- Thêm nhắc chốt tháng 21:00 và dời ngày chốt về Thứ Sáu liền trước nếu cuối tháng là T7/CN. Dùng đúng nội dung cuối cùng Boss chốt, không có số giờ còn lại trong tiêu đề.
- Nếu đã cài V1.44.0, bản này giữ lịch hiện có và thay nội dung thông báo 21:00. Các lượt pending được cập nhật nội dung; không tạo lại/gửi lại lượt accepted.

## Nội dung thông báo 21:00

Tiêu đề: **⚠️ Hoàn tất logwork tháng 11/2026**

Nội dung: **Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️**

Tháng/năm tự lấy theo kỳ chốt công, giờ Việt Nam. Không có dấu chấm sau ‼️.

## Ngày và giờ gửi

Ngày chốt = cuối tháng; T7 lùi 1 ngày, CN lùi 2 ngày về Thứ Sáu trong chính tháng đó. Không tự dời vì ngày lễ khác.

| Loại nhắc | Giờ Việt Nam | Đối tượng |
| --- | --- | --- |
| Hằng ngày | 17:30 mỗi ngày | Thiết bị chọn Hằng ngày |
| Hằng tuần | 17:30 Thứ Sáu | Thiết bị chọn Hằng tuần |
| Hằng tháng | 17:30 ngày chốt (cuối tuần dời về Thứ Sáu) | Thiết bị chọn Hằng tháng |
| Bổ sung chốt tháng | 21:00 ngày chốt | Mọi thiết bị đã bật, cả ba lựa chọn |

Ví dụ: 31/05/2026 là CN → nhắc chốt 17:30/21:00 vào 29/05/2026. 28/02/2026 là T7 → chuyển về 27/02/2026. 30/11/2026 là T2 → giữ ngày 30/11/2026. Khi chuyển về Thứ Sáu, hạn 00:00 trong nội dung là hết ngày Thứ Sáu chốt công đó.

Ngày chốt có thể nhận 17:30 và 21:00 có chủ đích; mỗi slot chỉ tạo một lượt cho mỗi thiết bị. Nếu chọn Hằng tuần và ngày chốt là T2–T5 thì ngày chốt chỉ có lượt 21:00. Nhắc chung kể cả đã log đủ, không đọc mật khẩu Jira để gửi.

Hằng ngày dùng nội dung tháng vào ngày chốt mới, còn T7/CN sau đó nhắc ngày bình thường. Hằng tuần giữ nội dung tuần ở 17:30. Lượt 21:00 có tag/topic riêng, không ghi đè thông báo chiều.

## Migration cần chạy — chỉ 006

Bản này cần **migrations/006_month_end_closing_final_copy.sql**. File TXT đính kèm giống hoàn toàn SQL, là một migration đầy đủ chạy được trực tiếp từ V1.43.2 hoặc V1.44.0; đã bao gồm cấu trúc idempotent cần thiết của 005.

1. Tạm đặt PUSH_REMINDERS_ENABLED=false và redeploy để dừng gửi khi nâng cấp.
2. Supabase → SQL Editor: chạy **006** từ TXT. Không cần chạy 005 trước đó; không chạy lại 001/002/003/004 và không chạy 005 sau 006. Giữ dữ liệu và lựa chọn lịch hiện tại.
3. Deploy toàn bộ source V1.44.1, giữ Supabase/VAPID/APP_PUBLIC_URL/PUSH_CRON_SECRET/Vault. Bật lại PUSH_REMINDERS_ENABLED=true và redeploy.
4. Mở/cập nhật app/PWA để worker dùng tag riêng cho 21:00. Thiết bị đã đăng ký không cần đăng ký lại. Cron hiện có qjl-month-end-logwork-reminders vẫn chạy mỗi phút; không tạo thêm cron.

006 chạy lại được, đặt schemaVersion=4 để API kiểm tra đúng bản mới. 005 vẫn nằm trong ZIP để giữ lịch sử migration; không sửa nội dung migration đã bàn giao. Cài mới chạy 001 → 003 → 004 → 006 rồi cấu hình/Vault và chạy 002. Muốn tạm dừng/rollback thì tắt PUSH_REMINDERS_ENABLED; rollback source không tự hoàn nguyên schema.

## Chống trùng, thời hạn và dữ liệu

- Unique theo thiết bị/ngày/slot 1730–2100 và campaign 21:00 theo tháng. Đổi radio không tạo thêm một lượt 21:00, không hủy lượt tối độc lập. Tắt nhận hoặc đăng xuất hủy cả hai.
- 17:30 ngày chốt hết hạn lúc 21:00 để không gửi dồn hai lượt nếu cron chạy lại muộn; 21:00 hết hạn lúc 00:00 ngày kế tiếp. Bật thiết bị sau mốc đến hạn không gửi bù kỳ đó; Gửi thử vẫn dùng riêng và không tiêu thụ lượt nhắc định kỳ.
- Giữ lease/retry, kiểm tra active/owner, TTL và giới hạn batch. Không gửi lại các lượt accepted. Không thể thu hồi thông báo đã chuyển cho provider; đúng giờ hiển thị còn phụ thuộc queue/mạng/hệ điều hành và không cam kết exactly-once khi có retry mất phản hồi.
- Giữ toàn bộ tối ưu lịch tháng và reset cuộn Cài đặt từ V1.43.2, không bổ sung chức năng tạo subtask trong bản này.

## Kiểm thử và giới hạn

- npm ci và npm test đạt bộ hồi quy, push/API/UI/worker, SQL PGlite và kiểm thử tối ưu tháng.
- SQL kiểm tra 36 tháng 2026–2028, năm nhuận, ngày chốt cuối tuần, chính xác 17:30/21:00 VN, Unicode title/body khớp mẫu, dedup từng slot, đổi radio/opt-in/off, claim/verify/finish.
- Kiểm tra cả nâng trực tiếp từ cấu trúc V1.43.2 (bỏ qua 005), nâng từ 005 với job pending còn nội dung cũ, chạy lại 006 giữ ID/lịch và không gửi lại job accepted. API kiểm tra schemaVersion=4.
- Chưa chạy SQL production, chưa push GitHub/deploy hoặc gửi Web Push thật cho bản này. Chưa nghiệm thu trình duyệt/iPhone thật; môi trường thiếu executable Chromium. Không có build frontend riêng.

## Phiên bản tiếp theo (đề xuất)

V1.44.2 — Notification Diagnostics & Device Management: quản lý thiết bị và xem trạng thái từng lượt nhắc. Chưa triển khai.

Phần dưới là lịch sử hướng dẫn bản cũ; ưu tiên quy tắc/nội dung và migration 006 ở đầu tài liệu này.

---

# Quick Jira Log V1.44.0 — Month-End Closing Reminders

## Lịch nhắc mới

Ngày chốt tháng = ngày cuối cùng của tháng; nếu là Thứ Bảy thì lùi 1 ngày, nếu là Chủ Nhật thì lùi 2 ngày về Thứ Sáu liền trước, vẫn trong tháng đó. Không tự dời theo ngày lễ khác.

| Loại nhắc | Giờ Việt Nam | Thiết bị nhận |
| --- | --- | --- |
| Hằng ngày | 17:30 mỗi ngày | Thiết bị chọn Hằng ngày |
| Hằng tuần | 17:30 Thứ Sáu | Thiết bị chọn Hằng tuần |
| Hằng tháng | 17:30 ngày chốt tháng mới | Thiết bị chọn Hằng tháng |
| Chốt tháng bổ sung | 21:00 ngày chốt tháng mới | Mọi thiết bị đã bật, dù chọn ngày/tuần/tháng |

- Ví dụ tháng 05/2026 kết thúc Chủ Nhật 31/05: nhắc chốt tháng 17:30 và 21:00 chuyển về Thứ Sáu 29/05. Tháng 02/2026 kết thúc Thứ Bảy 28/02: chuyển về Thứ Sáu 27/02. Tháng 11/2026 kết thúc Thứ Hai 30/11: giữ 30/11.
- Với Hằng ngày, nội dung ưu tiên chốt tháng ở ngày mới → Thứ Sáu → ngày thường. T7/CN cuối tháng sau khi đã chốt Thứ Sáu vẫn có nhắc hằng ngày thông thường, không nhắc lại chốt tháng. Hằng tuần giữ nội dung tuần cho lượt 17:30.
- Ngày chốt tháng có thể nhận hai lượt có chủ đích: 17:30 theo radio đã chọn và 21:00 bổ sung. Nếu chọn Hằng tuần mà ngày chốt rơi vào T2–T5, ngày chốt chỉ nhận lượt bổ sung 21:00.

## Nội dung 21:00

Tiêu đề: **⚠️ Còn 3 giờ để hoàn tất logwork tháng 11/2026**

Nội dung: **Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️.**

MM/YYYY tự lấy theo tháng được chốt, giờ Việt Nam. Khi dời về Thứ Sáu, 00:00 là hết ngày Thứ Sáu chốt công đó. Lượt 21:00 là nhắc chung, không kiểm tra đã log đủ hay chưa. Nút Gửi thử vẫn là lượt riêng; bản thử được cập nhật để nhắc cả tính năng 21:00.

## Chống trùng và thời hạn

- Unique theo thiết bị + ngày + slot 1730/2100; campaign 21:00 còn unique theo thiết bị + tháng. Tick lặp hoặc ngày cuối tháng trùng Thứ Sáu không tạo thêm lượt cùng slot.
- Tag/topic 21:00 tách khỏi 17:30, để nhắc tối không ghi đè thông báo chiều. Cập nhật app/PWA để service worker nhận cơ chế tag mới.
- Lượt 17:30 của ngày chốt hết hạn lúc 21:00. Nếu cron chỉ chạy lại từ 21:00, chỉ tạo lượt tối; không gửi hai lượt dồn cùng lúc. Lượt tối hết hạn lúc 00:00 ngày kế tiếp, không gửi bù sang cuối tuần/tháng sau.
- Thiết bị bật trước hoặc đúng 21:00 đủ điều kiện nhận lượt tối, kể cả bật sau 17:30. Bật sau 21:00 bắt đầu từ kỳ chốt tiếp theo; có thể Gửi thử ngay.
- Đổi radio chỉ hủy lượt 17:30 chờ của lịch cũ, không hủy lượt chốt 21:00 độc lập. Tắt công tắc/đăng xuất hủy cả hai như trước. Verify vẫn kiểm tra thiết bị active và đúng owner.
- Giữ lease, retry tối đa 5 lần, giới hạn batch và TTL hiện có. Đúng 21:00 là mốc đến hạn; độ trễ thực tế phụ thuộc cron, queue, mạng, provider và hệ điều hành. Copy “Còn 3 giờ” là nội dung cố định theo mốc 21:00 Boss yêu cầu, không phải đồng hồ đếm ngược khi thiết bị nhận muộn. Không cam kết exactly-once hiển thị khi provider mất phản hồi và phải retry.

## Nâng cấp từ V1.43.2 — cần migration 005

1. Tạm đặt PUSH_REMINDERS_ENABLED=false trên hosting và redeploy để dừng gửi trong lúc nâng cấp.
2. Supabase → SQL Editor: chạy **migrations/005_month_end_closing_reminders.sql** (file TXT migration 05 đính kèm giống SQL từng byte). Không chạy lại 001/002/003/004; không reset thiết bị hoặc lựa chọn radio.
3. Deploy đầy đủ source V1.44.0. Giữ các khóa Supabase/VAPID, APP_PUBLIC_URL, PUSH_CRON_SECRET và Vault. Đặt PUSH_REMINDERS_ENABLED=true rồi redeploy.
4. Mở/cập nhật app/PWA, kiểm tra lịch nhắc có giải thích thêm 21:00 và dời về Thứ Sáu. Thiết bị đang bật không cần đăng ký lại.

Giữ cron `qjl-month-end-logwork-reminders` đang gọi mỗi phút; tên lịch sử không ảnh hưởng giờ mới. Không tạo thêm cron để tránh chạy chồng. Backend kiểm tra schemaVersion=3: thiếu migration 005 sẽ báo cần cấu hình. Migration chạy lại được và giữ lịch đã chọn/lượt accepted; chỉ xử lý các lượt cũ chưa gửi phù hợp với quy tắc mới.

Nếu đã qua Thứ Sáu chốt của tháng mới triển khai thì không gửi bù vào T7/CN; bắt đầu ở kỳ tiếp theo. Cài mới chạy 001 → 003 → 004 → 005, cấu hình hosting/Vault rồi chạy 002. Muốn tạm dừng/rollback, tắt PUSH_REMINDERS_ENABLED; rollback source không tự hoàn nguyên schema/lịch.

## Kiểm thử và trạng thái

- npm ci, npm test đạt toàn bộ hồi quy, push/API/UI/worker, SQL và tối ưu tháng V1.43.2.
- SQL thực trong PGlite: ngày chốt của 36 tháng 2026–2028, năm nhuận, các mốc 17:30/21:00 VN, đúng nội dung Unicode, chống trùng từng slot, áp dụng cả ba lịch, cuối tuần không chốt lần hai, late opt-in/off, đổi radio, claim/verify/finish và migration chạy lại.
- Worker kiểm tra tag 21:00 khác 17:30; API kiểm tra lịch tiếp theo dời đúng Thứ Sáu và schema mới. Bộ đọc tháng/cài đặt cuộn từ bản trước được giữ nguyên.
- Chưa chạy migration production, chưa push GitHub/deploy hoặc gửi push thật cho bản này. Chưa nghiệm thu trình duyệt/iPhone thật; môi trường hiện tại thiếu executable Chromium. Stack không có build frontend riêng.

## Phiên bản tiếp theo (đề xuất)

V1.44.1 — Notification Diagnostics & Device Management: xem thiết bị và trạng thái từng lượt nhắc. Chưa triển khai. Tính năng tạo subtask cá nhân đang ở bước ý tưởng, không nằm trong bản này.

---

# Quick Jira Log V1.43.2 — Settings Scroll Reset & Faster Month Calendar

## Thay đổi

- Mở Cài đặt luôn cuộn sheet về đầu. Từ modal giới thiệu thông báo, mở Cài đặt rồi reset scroll trước/sau focus công tắc với preventScroll; bỏ scrollIntoView của section từng đưa công tắc lên sát dưới sticky header. Giữ đầy đủ tiêu đề và hàng Nhận thông báo / Gửi thử / Bật tắt.
- Lịch tháng có đường đọc `scope=calendar-month` riêng, cho cả lịch cá nhân và lịch xem người khác. Vẫn tìm issue, đọc đủ trang worklog, lọc đúng tác giả/ngày và đọc metadata; lưới tháng/tổng giờ không chờ truy vấn WorklogPRO từng worklog của cả tháng.
- Tổng giờ tháng vẫn là tổng toàn bộ worklog, gồm giờ thường và OT, như bản trước. Không suy đoán giờ thường từ OT chưa xác nhận. Các worklog tháng ban đầu giữ overtimeKnown=false; ngày đang chọn có nhãn OT: chưa xác nhận cho tới khi đối chiếu xong.
- Sau khi lưới hiện, đọc OT riêng ngày được chọn; chọn ngày khác chỉ đọc chi tiết ngày đó. Phản hồi của ngày/tài khoản/người xem/revision cũ bị bỏ qua. Chỉ gộp cờ OT theo key + id, không thay tổng phút hoặc mất cờ chỉ đọc.
- Lịch tuần, Danh sách, Tổng hợp, dashboard và kiểm tra trước khi sửa/log vẫn dùng đường đọc xác minh đầy đủ. Dữ liệu tháng tổng quan có cache riêng, không đi vào cache full/summary; ngày đã biết OT không gọi lại, cache hiện hành 20 giây và nút tải lại buộc đọc mới.
- Nếu plugin OT lỗi/chậm, lưới tháng vẫn dùng được; chi tiết giữ trạng thái chưa xác nhận. Thời gian lấy dữ liệu Jira thật vẫn phụ thuộc server, số issue/trang và mạng; không cam kết tổng thời gian cố định.

## Nâng cấp từ V1.43.1

**Không cần chạy migration mới.** Giữ Supabase/migration 004 đã áp dụng, các lịch nhắc, cron/Vault, biến môi trường và VAPID. Deploy đầy đủ source V1.43.2 rồi cập nhật app/PWA. Không chạy lại migration cũ hoặc tạo lại đăng ký thiết bị. Các file SQL trong ZIP dành cho cài đặt từ đầu/lịch sử.

## Kiểm thử

- npm ci và npm test: đạt bộ hồi quy cùng tests/month-fast-load-tests.js. Không có build frontend riêng trong stack hiện tại.
- Fixture thực thi hai handler với 94 worklog, giữ truy vấn OT chờ chủ động: cả hai đường tháng trả đủ số lượng/tổng phút và lọc bỏ worklog người khác, trong khi đường đầy đủ vẫn chờ xác minh OT. Thời gian đo từ fixture không đại diện Jira production.
- Kiểm tra cache full/tháng tách nhau, force refresh, phản hồi OT của ngày cũ không cập nhật ngày mới, giữ nguyên tổng phút và ngày đã biết không đọc lại.
- Thực thi handler mở Cài đặt từ modal với scrollTop cũ: reset về 0 và focus preventScroll, không scrollIntoView. Browser fixture được cập nhật cho luồng này; môi trường hiện tại thiếu executable Chromium nên chưa chạy được kiểm thử giao diện trực quan/trình duyệt/iPhone thật.
- Chưa push GitHub/deploy hoặc đo tốc độ với tài khoản Jira production. Hướng dẫn local/GitHub/Vercel nằm trong README lịch sử bên dưới; dependency/runtime giữ nguyên.

## Phiên bản tiếp theo (đề xuất)

V1.43.3 — Notification Diagnostics & Device Management: quản lý thiết bị và chẩn đoán lịch nhắc. Chưa triển khai.

---

# Quick Jira Log V1.43.1 — Settings Layout & Contextual Daily Reminders

## Nội dung nâng cấp

- Trong Cài đặt → Nhắc nhở logwork, đưa hàng **Nhận thông báo trên thiết bị này → Gửi thử → công tắc** lên ngay dưới tiêu đề, trước nhóm radio Hằng ngày/Hằng tuần/Hằng tháng. Giữ công tắc màu chủ đề, phản hồi trượt ngay và toast.
- Header Cài đặt phủ hết chiều ngang vùng sheet. Khắc phục quy tắc max-width:100% trên con của settings-sheet đã chặn header có margin âm phủ qua padding hai bên. Chỉ bỏ giới hạn cho header trực tiếp của Cài đặt, giữ giới hạn nội dung/form và các modal khác.
- Khi chọn **Hằng ngày**, nội dung tự đổi theo ưu tiên sau; vẫn chỉ có một lượt nhắc theo ngày:

| Ngày gửi | Tiêu đề | Nội dung |
| --- | --- | --- |
| Ngày cuối tháng (kể cả Thứ Sáu) | Nhắc hoàn tất logwork tháng MM/YYYY | Vui lòng kiểm tra và hoàn tất logwork tháng MM/YYYY trước khi chốt công. |
| Thứ Sáu, không phải cuối tháng | Nhắc hoàn tất logwork tuần | Đã 17:30 Thứ Sáu. Vui lòng kiểm tra và hoàn tất logwork tuần này. |
| Ngày khác | Nhắc logwork hằng ngày | Đã 17:30. Vui lòng kiểm tra và hoàn tất logwork hôm nay. |

- MM/YYYY lấy theo ngày/giờ Việt Nam ở database, ví dụ **11/2026**. Chỉ điều chỉnh nội dung/tiêu đề, không tự chuyển radio Hằng ngày thành Hằng tuần/Hằng tháng.
- Lịch Hằng tuần vẫn chỉ gửi Thứ Sáu với nội dung tuần. Lịch Hằng tháng vẫn chỉ gửi ngày cuối tháng với nội dung tháng. Giữ giờ 17:30, hàng đợi/lease/retry, unique thiết bị/ngày và cron hiện có.
- Migration cập nhật nội dung các lượt Hằng ngày còn pending, không tạo thêm lượt và không gửi lại lượt đã accepted. Giữ nguyên đăng ký thiết bị, lịch đã chọn và khóa VAPID.

## Nâng cấp từ V1.43.0 — cần migration 004

1. Tạm tắt PUSH_REMINDERS_ENABLED và redeploy nếu muốn dừng gửi trong lúc nâng cấp.
2. Supabase → SQL Editor: chạy **migrations/004_push_daily_context.sql**, tương ứng file TXT migration 04 đính kèm. Không chạy lại 001/002/003 và không tạo cron mới.
3. Deploy toàn bộ source V1.43.1; giữ nguyên các biến môi trường/Supabase/Vault/VAPID. Bật lại PUSH_REMINDERS_ENABLED nếu đã tắt rồi redeploy.
4. Mở/cập nhật app/PWA, kiểm tra hàng bật/tắt nằm trước radio, header kín chiều ngang, radio/lịch trước đó được giữ nguyên.

Migration có transaction, chạy lại được và không đổi lịch đã chọn. Cài mới chạy 001 → 003 → 004, sau cấu hình hosting/Vault chạy 002. Đọc các bước cài đầu ở phần lịch sử bên dưới nếu chưa có Supabase/cron.

## Kiểm thử và trạng thái

- npm ci và npm test: đạt bộ hồi quy, push/UI và SQL thực trong PGlite.
- SQL xác nhận ưu tiên tháng > Thứ Sáu > ngày thường, cuối tháng 28/29/30/31 ngày, giao năm, Thứ Sáu trùng cuối tháng; kind/lịch vẫn daily, không tạo thêm lượt, migration cập nhật pending và chạy lại giữ kết quả.
- Có browser fixture kiểm tra thứ tự hàng nhận thông báo/radio và chiều rộng header desktop/mobile. Môi trường hiện tại thiếu executable Chromium nên chưa chạy được nghiệm thu trực quan/trình duyệt/iPhone thật cho bản này.
- Chưa chạy migration production, chưa push GitHub/deploy và chưa gửi push thật cho bản này. Quy tắc chống trùng lịch giữ nguyên; giới hạn mạng/hệ điều hành/Web Push vẫn áp dụng như V1.43.0.

## Phiên bản tiếp theo (đề xuất)

V1.43.2 — Notification Diagnostics & Device Management: quản lý thiết bị và chẩn đoán lịch nhắc. Chưa triển khai.

---

# Quick Jira Log V1.43.0 — Daily, Weekly & Monthly Logwork Reminders

## Nội dung nâng cấp

| Lựa chọn radio | Lịch gửi theo giờ Việt Nam |
| --- | --- |
| Hằng ngày (mặc định) | 17:30 mỗi ngày, gồm cuối tuần/ngày lễ |
| Hằng tuần | 17:30 Thứ Sáu, không gửi hằng ngày |
| Hằng tháng | 17:30 ngày cuối cùng tháng, không gửi hằng ngày/hằng tuần |

- Mỗi thiết bị chỉ lưu một lịch. Thiết bị đang bật đổi radio sẽ tự lưu lên Supabase; trong lúc lưu khóa điều khiển, báo kết quả bằng toast. Lỗi sẽ trả radio về lịch đã lưu trước đó. Thiết bị đang tắt lưu lựa chọn trên trình duyệt theo tài khoản; lần bật tiếp theo gửi lựa chọn lên server.
- Thiết bị đã bật ở bản cũ chuyển sang Hằng ngày sau migration, theo mặc định mới Boss yêu cầu; không tạo lại VAPID/subscription. Người dùng có thể chọn lại tuần/tháng.
- Giữ công tắc theo màu chủ đề, một hàng nhãn → Gửi thử → công tắc, trượt ngay/mờ trong lúc xử lý và toast xác nhận; cập nhật modal giới thiệu ba lịch.
- Server dùng ngày/giờ từ database, Asia/Ho_Chi_Minh. Một campaign theo ngày và unique(endpoint_hash, reminder_date) chung cho cả ba loại lịch; Thứ Sáu trùng cuối tháng vẫn chỉ một lượt nhắc theo lịch thiết bị đã chọn. Gửi thử là thao tác riêng, không tính là lượt nhắc theo lịch.
- Đổi lịch hủy các lượt pending/leased cũ và verify kiểm tra lại loại lịch trước gửi. Đã có lượt cùng ngày thì không tạo lượt thứ hai khi đổi lịch. Lịch bật/đổi sau 17:30 có hiệu lực từ lần đến hạn tiếp theo, không gửi bù mốc đã qua.
- Cron mỗi phút hiện có được giữ nguyên, không tạo thêm ba cron. Job còn tên qjl-month-end-logwork-reminders để nâng cấp tương thích; nội dung RPC mới xử lý ba lịch.
- Nội dung thông báo phân biệt nhắc ngày/tuần/tháng; bấm vẫn mở Lịch worklog của tháng tương ứng. Queue hết hạn lúc 00:00 ngày kế tiếp; TTL tối đa 6 giờ, không vượt hạn queue.

## Nâng cấp từ V1.42.2 (cần migration 003)

1. Để tránh lịch thay đổi giữa lúc triển khai, tạm đặt PUSH_REMINDERS_ENABLED=false và redeploy bản hiện tại.
2. Supabase → SQL Editor: chạy **migrations/003_push_reminder_schedules.sql** (TXT migration V1.43.0 đính kèm có nội dung giống hệt). Không chạy lại 001/002, không reset dữ liệu, không tạo thêm Cron.
3. Deploy đầy đủ source V1.43.0, giữ URL, khóa Supabase/VAPID, PUSH_CRON_SECRET và Vault. Đặt PUSH_REMINDERS_ENABLED=true rồi redeploy nếu đang tắt.
4. Mở/cập nhật PWA, vào Cài đặt → Nhắc nhở logwork; kiểm tra Hằng ngày mặc định, chọn tuần/tháng nếu muốn và bấm Gửi thử. Thiết bị chưa bật vẫn phải cấp quyền/đăng ký.

Thiết bị đang dùng app cũ nên cập nhật app để nhìn thấy đúng lịch mới. App V1.43.0 kiểm tra phiên bản schema, chưa có migration 003 sẽ báo cần cấu hình thay vì đăng ký giả. Mặc định mới áp dụng từ mốc 17:30 phù hợp tiếp theo sau migration. Migration có transaction và chạy lại được, không reset lựa chọn đã lưu khi chạy lại.

Cài mới: chạy 001 → 003; cấu hình môi trường/Vault và chạy 002 để tạo Cron. Xem PUSH-SETUP.md cho hướng dẫn đầy đủ. Không cần thêm biến môi trường/dependency mới. Rollback giao diện về V1.42.x không tự hoàn nguyên schema/lịch; muốn giữ tháng, chọn Hằng tháng trước khi rollback hoặc tạm tắt PUSH_REMINDERS_ENABLED.

## Kiểm thử và giới hạn

- npm ci và npm test: đạt toàn bộ hồi quy, API/UI/worker và SQL thực trong PostgreSQL WASM (PGlite).
- SQL mới: migration nâng cấp/chạy lại giữ dữ liệu, mặc định ngày, 17:30 VN, tháng 28/29/30/31 ngày, Thứ Sáu trùng cuối tháng, dedup theo thiết bị/ngày, đổi lịch hủy lease, không gửi bù, owner/quyền server.
- UI: mặc định ngày, chọn tuần/tháng, đọc lại từ server, lưu lỗi rollback, giữ công tắc/toast. API kiểm tra ba giá trị hợp lệ, owner và Origin; client không được truyền thời gian của cron. Worker dùng tag theo ngày cho cả ba lịch.
- Chưa chạy migration/Supabase/Cron production, chưa push GitHub/deploy bản này và chưa nghiệm thu giao diện iPhone thật. Browser fixture tùy chọn cần Playwright/Chromium; môi trường hiện tại thiếu executable Chromium.
- Unique campaign ngăn chạy cả ba lịch hoặc tạo trùng khi tick lặp. Web Push vẫn có giới hạn mạng/hệ điều hành và retry khi mất phản hồi; không cam kết exactly-once hiển thị. Thiết bị có nhiều trình duyệt/đăng ký khác nhau có thể nhận theo từng đăng ký đã bật.

## Phiên bản kế tiếp (đề xuất)

V1.43.1 — Notification Diagnostics & Device Management: xem/quản lý thiết bị và chẩn đoán lịch nhắc. Chưa triển khai.

---

# Quick Jira Log V1.42.2 — Theme-Aware Push Toggle & Instant Feedback

## Nội dung nâng cấp

- Trong Cài đặt, một hàng theo thứ tự: Nhận thông báo trên thiết bị này → Gửi thử → công tắc bật/tắt. Màn hình hẹp cho nhãn xuống dòng bên trong cột nhãn, giữ nút Gửi thử và công tắc cùng hàng.
- Công tắc khi bật dùng màu nút của chủ đề: `--season-ink` khi có chủ đề mùa lễ, mặc định dùng `--action-primary`. Không cố định màu xanh lá; đổi chủ đề/chế độ màu cập nhật theo CSS của app.
- Bấm bật: trượt sang phải ngay, hiện vị trí bật với màu mờ/disabled và dòng Đang bật… trong lúc xin quyền/đăng ký. Khóa công tắc và Gửi thử để tránh bấm lặp.
- Đăng ký backend thành công: hết mờ, giữ bật và toast **Đã bật thông báo trên thiết bị này.** Không hiện toast thành công khi mới bấm hoặc khi chưa có phản hồi.
- Nếu quyền bị từ chối hoặc backend/worker lỗi: trở về trạng thái thực tế (tắt với lần bật thất bại), mở khóa, hiện toast lỗi và hướng dẫn trong Cài đặt. Tắt cũng trượt ngay về trái và có toast xác nhận khi thao tác hoàn tất.
- Dùng toast sẵn có của app, hỗ trợ bàn phím/aria-checked/aria-busy và giảm chuyển động. Refresh đang dở không ghi đè trạng thái của thao tác mới.
- Giữ modal giới thiệu V1.42.1, lịch nhắc 17:30 ngày cuối tháng và toàn bộ backend/Supabase/Cron.

## Nâng cấp từ V1.42.1

**Không cần chạy migration mới.** Giữ nguyên biến môi trường, VAPID, Supabase và Vault/Cron. Deploy đầy đủ source rồi cập nhật app/PWA lên V1.42.2. Thiết bị đã bật tiếp tục dùng đăng ký hiện tại.

## Kiểm thử và trạng thái

- `npm ci` và `npm test`: đạt toàn bộ hồi quy cùng kiểm thử push/intro.
- Kiểm tra bằng phản hồi đăng ký bị trì hoãn: công tắc trượt/disabled ngay; chưa đăng ký thì chưa toast thành công; sau phản hồi mới giữ bật/toast. Kiểm tra lỗi đăng ký trả về tắt/toast lỗi, thứ tự DOM của một hàng và biến màu chủ đề.
- Chưa nghiệm thu trực quan trên trình duyệt/iPhone thật: môi trường thiếu executable Chromium. Browser fixture tùy chọn trong tests/browser; cần cài Playwright/Chromium để chạy. Chưa push GitHub/deploy hoặc gửi push thật từ môi trường phát triển cho bản này.

## Phiên bản tiếp theo (đề xuất)

V1.42.3 — Notification Diagnostics & Device Management: chẩn đoán kết nối và quản lý thiết bị. Chưa triển khai.

---

# Quick Jira Log V1.42.1 — Push Toggle & Opt-in Introduction

## Nội dung nâng cấp

- Một công tắc kiểu iPhone trong Cài đặt thay hai nút Bật/Tắt. Màu xanh khi đã đăng ký thành công trên thiết bị, xám khi tắt; khóa trong lúc xử lý. Giữ Gửi thử.
- Sau đăng nhập/khôi phục phiên khi vào app, thiết bị hỗ trợ push nhưng chưa bật sẽ thấy modal giới thiệu lịch nhắc **17:30 ngày cuối cùng mỗi tháng, giờ Việt Nam**. Modal giới thiệu hiện khi vào app, không đợi đến 17:30 mới hiện.
- Hủy bỏ ở trái, Bật thông báo ngay ở phải. Hủy/Escape không hỏi lại tài khoản đó trong phiên tab (kể cả tải lại); đóng tab rồi mở phiên mới có thể được nhắc lại. Chủ động thao tác công tắc cũng bỏ nhắc lại trong phiên.
- Bật thông báo ngay mở Cài đặt, cuộn tới mục nhắc logwork và yêu cầu quyền trực tiếp từ thao tác bấm. Công tắc chỉ chuyển bật sau đăng ký backend thành công. Nếu bị từ chối/lỗi, giữ trạng thái tắt và hướng dẫn trong Cài đặt.
- Không hiện giới thiệu khi đã bật, chưa đăng nhập, server chưa cấu hình/đang tắt lịch, quyền bị chặn hoặc nền tảng không hỗ trợ. iPhone chưa cài app lên Màn hình chính xem hướng dẫn trong Cài đặt. Chờ popup khác/tác vụ ghi kết thúc rồi mới giới thiệu.
- Công tắc hỗ trợ bàn phím Space/Enter và role switch/aria-checked; modal có nền đen xuyên, focus native, dùng màu sáng/tối hiện tại. Không xin quyền khi chỉ mở app hoặc bấm Hủy.

## Nâng cấp từ V1.42.0

**Không cần chạy migration mới.** Giữ Supabase, Cron/Vault, các biến môi trường và cặp VAPID hiện có; không tạo lại khóa và không yêu cầu đăng ký lại thiết bị đã bật. Thay đầy đủ source, deploy lên Vercel rồi cập nhật PWA khi app báo bản mới. Lịch gửi, payload và dữ liệu backend giữ nguyên.

## Kiểm tra và giới hạn

- `npm ci` và `npm test`: bộ hồi quy và test UI/intro mới. `npm run test:push` chạy phần push riêng.
- Test luồng đăng ký/thử/tắt, quyền từ thao tác bấm, hủy/Escape, không hỏi lại trong phiên, đã bật/thiếu cấu hình/bị chặn, popup/tác vụ đang mở, đổi tài khoản, đăng xuất, lỗi đăng ký giữ công tắc tắt.
- Browser fixture tùy chọn: `npm run test:push-browser` (cần Playwright và Chromium, có thể đặt QJL_CHROMIUM_PATH). Môi trường bàn giao thiếu executable Chromium nên chưa chạy được kiểm thử trình duyệt/visual cho bản này. Không khẳng định đã nghiệm thu trên iPhone thật.
- Boss đã xác nhận Gửi thử thành công trên V1.42.0. V1.42.1 được kiểm tra cục bộ, chưa push GitHub/deploy hoặc gửi push thật từ môi trường phát triển.

## Phiên bản tiếp theo (đề xuất)

V1.42.2 — Notification Diagnostics & Device Management: hiển thị trạng thái kết nối và quản lý danh sách thiết bị. Chưa triển khai.

---

# Quick Jira Log V1.42.0 — Month-End Logwork Push Reminders

## Kết quả

Bổ sung nhắc logwork chung lúc **17:30 ngày cuối cùng mỗi tháng, giờ Việt Nam**, gửi tới các thiết bị đã bật nhận trước thời điểm đến hạn. Không kiểm tra đã log đủ hay chưa, không dời theo cuối tuần/ngày lễ.

- Cài đặt → Nhắc logwork cuối tháng: Bật/Tắt trên thiết bị này, Gửi thử và trạng thái đăng ký/gửi gần nhất.
- Web Push qua service worker; handshake chặn đăng ký khi worker cũ chưa hỗ trợ push. Bấm thông báo mở đúng tháng cần kiểm tra, giữ intent qua đăng nhập, không ép reload tab đang có bản nháp.
- Supabase lưu thiết bị và hàng đợi; Cron gọi backend mỗi phút. Unique campaign, khóa lease, kiểm tra active/owner, retry tối đa 5 lần và dọn đăng ký 404/410. Khóa server/cron chỉ ở backend/Vault.
- Giữ layout/countdown/footer và ảnh V1.41.6 Boss cung cấp. Mang theo bảng tên đếm ngược đầy đủ đã duyệt ở V1.41.7 để không đưa lại nhãn ngắn 30/04, 20/11.

## Cấu hình bắt buộc trước khi gửi thật

Xem **PUSH-SETUP.md** để làm từng bước. Cần Supabase project, khóa server, cặp VAPID, PUSH_CRON_SECRET và URL HTTPS của app. Không cần cung cấp mật khẩu Jira cho tác vụ gửi.

1. Chạy migrations/001_month_end_push.sql (TXT số 01) trong Supabase SQL Editor.
2. Node.js 24.x: trong Quick-Jira-Log chạy `npm ci`, `npm run push:keys`; đặt biến môi trường như .env.example, giữ PUSH_REMINDERS_ENABLED=false rồi deploy source.
3. Tạo hai secret trong Supabase Vault theo hướng dẫn; chạy migrations/002_month_end_push_cron.sql (TXT số 02).
4. Đặt PUSH_REMINDERS_ENABLED=true rồi redeploy. Mở từng thiết bị, cập nhật PWA, cấp quyền và bấm Gửi thử.

Bản này **cần migration mới**. Hai TXT đính kèm giữ nguyên nội dung SQL, chạy theo thứ tự 01 → cấu hình/deploy/Vault → 02. Không reset database hoặc chạy lại migration không liên quan. Đây vẫn là frontend tĩnh/API Node; không có npm run build frontend riêng. Các hướng dẫn GitHub/Vercel/biến Jira cũ nằm phía dưới.

## Kiểm thử và trạng thái thực

- npm test: đạt bộ hồi quy hiện có cùng các test mới.
- push-tests: config/endpoint/key validation, encrypted payload + giải mã thật trong test, HTTP result, múi giờ/cuối tháng, API auth/CSRF, owner, cron secret và secret key Supabase mới/cũ.
- push-sql-tests: chạy migration thật hai lần trên PostgreSQL WASM; tháng 28/29/30/31 ngày đúng 17:30, enqueue trùng, kích hoạt muộn, owner, cooldown, lease/recovery/retry/ack và quyền anon/service_role.
- push-worker-tests: thông báo hiển thị, URL same-origin, tag tháng, handshake, focus tab, tiếp tục sau login, bảo vệ draft/in-flight.
- push-ui-tests: permission từ thao tác người dùng, bật/thử/tắt, đổi tài khoản không tự opt-in, unsubscribe local khi server lỗi, logout, trạng thái bị chặn.
- Chưa gửi Web Push tới thiết bị thật, chưa chạy migration/cron trên Supabase production, chưa push GitHub hoặc deploy. Cấu hình thiếu thì UI báo Chưa cấu hình; lịch nhắc chưa hoạt động thật cho đến khi hoàn tất các bước trên.

## Phiên bản tiếp theo

Đề xuất V1.42.1 — Notification Diagnostics & Device Management: xem/quản lý nhiều thiết bị và lịch sử đợt nhắc rõ hơn. Chưa triển khai.

---

# Quick Jira Log V1.41.6 — Status Bar Countdown & Plain Footer

## Thay đổi

- Di chuyển duy nhất dòng đếm ngược vào thanh trạng thái Jira đã đăng nhập, ngay trước nút Đăng xuất, căn phải trên PC như vị trí Boss đánh dấu. Bỏ dòng cũ dưới Tiến độ giờ thường.
- Ở chiều rộng <=899px, đếm ngược xuống hàng trong cùng thanh trạng thái, căn trái, tránh chen lên tên tài khoản hoặc nút Đăng xuất. Khi có chủ đề, chừa vùng họa tiết của thanh trạng thái.
- Dòng `© 2026 HuyVo. All rights reserved.` ở footer dùng class `app-footer-copyright` riêng thay vì `app-copyright` của phần Cài đặt. Bỏ hoàn toàn nền, viền, bo góc, bóng đổ và padding khung. Font/cỡ/độ đậm/màu kế thừa cùng footer phiên bản, chỉ cách dòng trên 2px.
- Giữ nguyên đồng hồ server, đếm ngược realtime, lịch âm/dương, popup cập nhật và 92 asset cùng cách phối màu của V1.41.5. Cập nhật version/cache lên V1.41.6.

## Nâng cấp và triển khai

Baseline: source V1.41.5 vừa bàn giao trong cuộc trò chuyện này. Node.js 24.x. Trong Quick-Jira-Log chạy `npm ci`, `npm test`; kiểm tra riêng bằng `npm run test:release-experience`. Frontend tĩnh/API Node, không có script build frontend riêng.

Không cần chạy migration mới. Giữ dữ liệu/biến môi trường, cập nhật đầy đủ source rồi deploy theo cấu hình Vercel hiện tại; xác nhận footer V1.41.6 và cập nhật PWA khi có thông báo. Chưa push GitHub hoặc deploy production trong lần này.

## Xác minh

- Kiểm tra DOM bằng parser: countdown chỉ xuất hiện một lần, là con của statusCard, không còn trong dashboardCard; bản quyền footer dùng class riêng không còn khớp CSS khung của Cài đặt.
- release-experience-tests và countdown-controller-tests: PASS, giữ đồng hồ/server/timezone/timer bị trì hoãn và lifecycle popup.
- dashboard-seasonal-tests: PASS, giữ phân loại day/night và scope.
- tests/run-tests.js: PASS, gồm kiểm tra version và hồi quy nghiệp vụ chính. Syntax check app/controller/service worker đạt.
- Chưa nghiệm thu layout trên browser/PC/iPhone thật. Môi trường không có Chromium thực thi; giới hạn browser của các lần trước vẫn còn. Kiểm tra DOM không thay cho đo tọa độ/va chạm thực trên browser.

## Phiên bản tiếp theo

V1.41.7 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng, chưa triển khai. Ưu tiên nghiệm thu thanh trạng thái/copyright ở PC/mobile, light/dark và các chủ đề ngày/đêm.

---

# Quick Jira Log V1.41.5 — Update Modal & Event Countdown

## Nội dung nâng cấp

1. Thông báo có phiên bản mới chuyển thành dialog giữa màn hình. Lớp phủ đen alpha 62% nhìn xuyên phủ toàn app; native dialog đặt popup ở top layer, giữ focus trong popup và khôi phục khi đóng. Để sau ở trái, Cập nhật ở phải. Escape đóng như Để sau khi chưa yêu cầu kích hoạt bản mới. Không tự tải lại app.
2. Thêm dòng nguyên văn `© 2026 HuyVo. All rights reserved.` ngay dưới dòng Quick Jira Log · Version 1.41.5 / Icon ứng dụng. Font, cỡ chữ, độ đậm và màu kế thừa footer; không dùng màu nhấn riêng.
3. Dashboard có dòng sự kiện gần nhất: `Giáng sinh: Còn N ngày X giờ Y phút Z giây nữa`. Số thay đổi realtime mỗi giây, không gọi API mỗi giây.

## Quy tắc ngày và đồng hồ

- Dùng ngày lễ chính thay vì khoảng bật chủ đề: Giáng sinh 25/12, Halloween 31/10, 20/11 đúng 20/11, Trung thu 15/8 âm lịch, Tết Nguyên đán mùng 1/1 âm lịch. Các ngày khác lấy từ cùng dữ liệu chủ đề và danh sách ngày lễ hiện có, bổ sung Quốc tế Lao động 1/5 và Thương binh – Liệt sĩ 27/7 từ lịch nghỉ của app. Không đổi quy tắc nghỉ hoặc phân bổ logwork.
- Sinh nhật/Nghỉ mát chỉ tham gia khi có lịch đã lưu hợp lệ và được bật. Lấy ngày bắt đầu lịch cho các sự kiện cá nhân này. Không dùng bản cấu hình đang chỉnh nhưng chưa lưu. Tắt chủ đề trang trí của ngày lễ không xóa ngày lễ khỏi lịch đếm ngược.
- Lấy sự kiện hôm nay hoặc tương lai gần nhất; các sự kiện cùng ngày được ghép tên. Đến ngày lễ hiển thị `Hôm nay`, không đếm số âm; sau nửa đêm chọn ngày lễ tiếp theo. Tự chuyển năm, tính âm lịch Việt Nam UTC+7 và bỏ 29/2 nếu năm không nhuận.
- Mốc đích là 00:00 ngày sự kiện theo giờ Việt Nam (UTC+7), không phụ thuộc timezone hệ điều hành.
- API GET `/api?action=clock` trả giờ UTC máy chủ, không lấy thông tin tài khoản, không gọi Jira, không ghi dữ liệu. Response no-store, các method khác bị chặn 405.
- Khi online: lấy mốc giờ máy chủ và bù nửa thời gian round-trip; dùng performance.now làm đồng hồ chạy liên tục để chống sai đồng hồ thiết bị/thay đổi giờ máy. Đồng bộ lại khi trở về foreground/focus/online và định kỳ 15 phút. Trường hợp mạng lỗi được thử lại theo nhịp phút, không chặn giao diện.
- Nếu chưa đồng bộ được, dùng giờ thiết bị và mô tả trong tooltip. Nếu đã đồng bộ rồi mất mạng, tiếp tục từ mốc đã có. Độ chính xác phụ thuộc đồng hồ máy chủ và độ trễ mạng; không phải dịch vụ chuẩn giờ NTP.
- Mỗi tick tính lại `target - now`, không trừ dần 1 giây. Khi tab/dashboard ẩn thì dừng timer từng giây; quay lại tính lại ngay để bắt kịp.

## Popup cập nhật và dữ liệu đang làm

Giữ cơ chế service worker hiện tại. Có bản mới không đồng nghĩa tự kích hoạt. Chặn cập nhật trong lúc ghi log/bulk/move; thông báo lý do bên trong popup. Nếu còn bản nháp hoặc form logwork đang mở, vẫn hỏi trước khi tải lại. Bấm Cập nhật mới gửi SKIP_WAITING; chờ controllerchange rồi reload. Kích hoạt lỗi cho phép thử lại/để sau; cùng worker đã chọn Để sau không tự bật popup lại ở mỗi lần kiểm tra, worker mới hơn vẫn có thể thông báo.

Popup giao diện mới có hiệu lực khi đang chạy source V1.41.5; một tab còn chạy code V1.41.4 có thể vẫn dùng thông báo kiểu cũ cho lần nâng cấp lên V1.41.5.

## Chạy, nâng cấp và triển khai

Baseline: ZIP Quick-Jira-Log-V1.41.4-Dashboard-Day-and-Night-Themes(1).zip Boss cung cấp. Giữ nguyên 92 asset ảnh/video/vector và phân loại màu day/night V1.41.4.

Node.js 24.x. Giải nén vào thư mục Quick-Jira-Log, chạy `npm ci` rồi `npm test`. Kiểm tra riêng: `npm run test:release-experience`. Frontend HTML/CSS/JS tĩnh và API Node không có bước npm run build riêng; giữ các hướng dẫn local/GitHub/Vercel và biến môi trường trong README phía dưới.

Không cần chạy migration mới. Cập nhật đầy đủ source frontend/API, giữ biến môi trường và dữ liệu hiện tại, deploy theo cấu hình Vercel đang dùng. Sau deploy, xác nhận footer V1.41.5, chấp nhận cập nhật PWA nếu có. Không chỉ upload file HTML vì widget cần handler clock cùng các JS/CSS mới. Chưa push GitHub hoặc deploy production trong lần này.

## Kiểm tra thực tế đã chạy

- Bộ npm test hiện có đạt sau khi thêm chức năng. Các test mới được chạy riêng và đưa vào script npm test.
- release-experience-tests: ngày lễ chính, ranh giới nửa đêm Việt Nam/cuối năm/năm nhuận, ngày âm, ngày cá nhân, API clock, mốc monotonic và lifecycle popup (chặn khi đang ghi, bảo vệ draft, Để sau, worker mới, SKIP_WAITING, lỗi kích hoạt/thử lại, Escape).
- countdown-controller-tests: controller realtime dùng giờ server dù thiết bị lệch 2h, timer chậm 5 phút vẫn bắt kịp, tạm ngưng khi ẩn, tiếp tục sau 2h, đổi cấu hình/tài khoản và ẩn/hiện dashboard.
- Syntax check các JS thay đổi đạt. 92 asset ảnh/video/vector gốc trùng byte với baseline.
- Chưa chạy nghiệm thu layout/browser/Safari/iPhone thật. Môi trường hiện không có Chromium thực thi; các lần thử tải/kết nối browser trước đó không thành công. Kiểm tra logic bằng DOM fixture không được coi là kiểm tra focus, vị trí giữa màn hình hoặc backdrop qua browser thực.

## Tham chiếu xác minh âm lịch

Lịch âm Việt Nam dùng UTC+7; Intl Chinese calendar có thể lệch một ngày ở tháng Giêng 2027 do mốc trăng mới UTC+8. Giữ thuật toán lịch Việt của source. Kiểm tra mùng 1 Tết 2027 = 06/02/2027 và Nguyên Tiêu = 20/02/2027; nguồn đối chiếu:
- https://xaydungchinhsach.chinhphu.vn/lich-nghi-tet-nghi-le-2027-119261115134738791.htm
- https://vov.vn/doi-song/tet-nguyen-dan-2027-duoc-nghi-may-ngay-roi-vao-ngay-nao-duong-lich-post1353342.vov

## Tiếp theo

V1.41.6 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng, chưa triển khai. Nghiệm thu ưu tiên V1.41.5: popup khi có worker mới, Để sau/ESC/cập nhật khi có draft, footer trên mobile, countdown khi ẩn/quay lại tab, offline/online và ngày lễ âm lịch.

---

# Quick Jira Log V1.41.4 — Dashboard Day & Night Themes

## Phạm vi và hành vi

Baseline: Quick Jira Log V1.41.1 — FIFO Auto Logwork & Holiday Calendar, ZIP (3) Boss cung cấp. Theo lựa chọn của Boss, khi app ở light mode, toàn bộ dashboard của nhóm cảnh đêm dùng bảng màu dark (nền, thẻ, chữ, icon/input/nút) và banner gốc dark. Không ghi đè lựa chọn light/dark đã lưu của app.

Các thay đổi màu và banner mới chỉ áp dụng cho dashboard: vùng header, trạng thái phiên, tiến độ giờ, danh sách Subtask và taskbar. Dialog cấu hình chủ đề/xem trước nhỏ, splash, Tra cứu, Tổng hợp, Lịch và các màn công cụ tiếp tục dùng chế độ đã chọn cùng cách hiển thị của baseline. Nút xem trước toàn dashboard trong cấu hình vẫn thể hiện dashboard mới để Boss nghiệm thu.

## Phân loại đủ 20 chủ đề

| Chủ đề | Cách hiển thị trên dashboard khi app ở light |
| --- | --- |
| Halloween | Giữ ảnh dark gốc; toàn dashboard dùng bảng màu dark |
| Trung thu | Giữ mặt trăng và đèn ông sao của ảnh dark gốc; bảng màu dark |
| Tết Nguyên Tiêu | Giữ cảnh phố Hội, trăng và đèn lồng của ảnh dark gốc; bảng màu dark |
| Vu Lan | Giữ cảnh hồ/chùa và nến của ảnh dark gốc; bảng màu dark |
| Tết Dương lịch | Giữ cảnh pháo hoa ban đêm của ảnh dark gốc; bảng màu dark |
| Giáng sinh | Giữ cảnh tuyết/đèn trang trí của ảnh dark gốc; bảng màu dark |
| Sinh nhật | Bổ sung vào nhóm đêm vì banner lấy nến cháy làm điểm nhấn; giữ ảnh dark gốc và bảng màu dark |
| Tết Nguyên đán | Ảnh light nền hồng kem, giữ hoa mai/bao lì xì |
| Nghỉ mát | Ảnh light nền xanh ngọc nhạt và bờ biển sáng |
| 30/4 | Ảnh light nền sáng, giữ Dinh Độc Lập/cờ |
| Quốc tế Thiếu nhi | Ảnh light nền xanh nhạt, diều/bong bóng |
| Khai giảng | Ảnh light nền xanh ngọc nhạt, giữ trống/hoa phượng/sách |
| 8/3 | Ảnh light nền hồng nhạt, hoa tulip |
| Giỗ Tổ Hùng Vương | Ảnh light nền kem, đền và trống đồng |
| Tết Đoan Ngọ | Ảnh light xanh nhạt với bánh/hoa quả, phù hợp hoạt động ban ngày |
| Gia đình Việt Nam | Ảnh light xanh kem nhạt với gia đình đọc sách |
| Quốc khánh | Ảnh light nền hồng kem nhạt, giữ quảng trường/cột cờ |
| 20/10 | Ảnh light nền hồng nhạt, hoa và nón lá |
| Văn hóa Việt Nam | Ảnh light nền kem, trống đồng/quạt/nón; không xếp đêm chỉ vì có hiệu ứng ánh đèn |
| 20/11 | Giữ nguyên cặp ảnh sáng/tối đã có trong baseline |

Nghỉ mát có thể diễn ra ban ngày, dù banner gốc có hoàng hôn; Đoan Ngọ cũng được xếp ban ngày thay vì giữ mặt trăng từ ảnh dark. Các chủ đề Quốc khánh/Văn hóa/Giỗ Tổ lấy cảnh kiến trúc, vật thể văn hóa làm chính nên không bắt buộc cảnh đêm.

## Kỹ thuật

- `lib/dashboard-seasonal.js`: phân loại 7 đêm/12 ban ngày; xác định mode theo scope canvas, không đổi data-theme hoặc localStorage.
- `seasonal-dashboard.css`: chỉ đổi palette cho các vùng dashboard; không sửa token global của dialog/công cụ.
- `dashboard-light/`: 12 ảnh light WebP độc lập 1536×512. Không thay ảnh gốc của 20 chủ đề.
- WebGL chọn texture light chỉ cho canvas ban ngày trên dashboard; nhóm đêm dùng mode dark. Splash/xem trước nhỏ tiếp tục đường texture cũ. Cờ Quốc khánh giữ sprite gốc, chỉ thay ảnh nền sáng.
- Video dự phòng dark không phủ lên ảnh light mới của dashboard. Khi WebGL không có, nhóm ban ngày dùng ảnh light tĩnh và lớp CSS hiện hữu; nhóm đêm giữ fallback cũ.
- Service worker cache V1.41.4 bao gồm policy/CSS và 12 ảnh light.

## Chạy, nâng cấp và triển khai

Node.js 24.x. Giải nén, vào thư mục Quick-Jira-Log, chạy `npm ci`, `npm test`. Đây là frontend tĩnh và API Node, không có bước build frontend riêng. Giữ biến môi trường/cấu hình Jira và hướng dẫn local/GitHub/Vercel của README phía dưới.

Không cần chạy migration mới. Cập nhật toàn bộ source, deploy theo Vercel hiện tại; sau deploy, xác nhận footer V1.41.4 và cập nhật PWA khi có thông báo. Chưa push GitHub hoặc deploy production trong lần này.

## Xác minh

- Bộ `npm test` hiện có đạt; test phân loại/scope riêng cũng đạt và đã thêm vào script test.
- `node tests/dashboard-seasonal-tests.js`: 20 chủ đề, 30 trường hợp renderer theo scope, tải texture chậm và đổi light–dark–light. Splash/xem trước không tải texture light mới.
- `python3 tests/dashboard-seasonal-gpu.py`: 80 frame GPU thực trên 10 chủ đề có shader; nhóm đêm tại dashboard light trùng pixel với bản dark; đường dark không đổi.
- `python3 tests/seasonal-gpu-render.py`: 27 frame baseline; so sánh cả 27 frame ngoài dashboard trùng với V1.41.1.
- 80 file ảnh/video/vector gốc trùng byte với ZIP baseline; chỉ bổ sung 12 ảnh light, không thay ảnh dark.
- Đã rà trực quan ảnh và phân loại. Chưa chạy nghiệm thu layout trên trình duyệt/PC/iPhone thật: môi trường thiếu Chromium; lần thử tải và kết nối browser trước đó không thành công. Kiểm tra GPU/scope không thay cho kiểm tra layout thực.

## Phiên bản tiếp theo

V1.41.5 — Work Holiday Settings là đề xuất cấu hình ngày nghỉ riêng, chưa triển khai. Ưu tiên nghiệm thu V1.41.4: bật light, thử 7 chủ đề đêm và 12 chủ đề sáng, chuyển dark/light, bật/tắt hiệu ứng, mở Lịch/Tra cứu/cấu hình để kiểm tra scope.

---

# Quick Jira Log V1.41.1 — FIFO Auto Logwork & Holiday Calendar

Sửa phân bổ tự động để Subtask tạo trước trên Jira nằm trước trên dòng thời gian; cân đối giờ còn trống cho đủ 8h/ngày được sử dụng. Tô đỏ ngày nghỉ và hiện tên ngày lễ trong ô lịch tuần/tháng.

## Thứ tự và quỹ giờ

- Giữ `created` và issue ID từ Jira trong bản nháp, kể cả task chọn lẻ hoặc Log tất cả. Mở danh sách Log tất cả theo thứ tự tạo tăng dần; bước phân bổ luôn sắp xếp lại theo thời điểm tạo để không phụ thuộc thứ tự danh sách nguồn.
- Bộ phân bổ cân đối số task cho từng ngày trước, sau đó gán từng nhóm liên tiếp theo thứ tự tạo trước và ngày/giờ tăng dần. Sửa lỗi task thứ sáu bị gán ngược về đầu ngày đầu tiên rồi chen trước task thứ hai.
- Ví dụ 6 Subtask tạo lần lượt A–F, tuần trống: thứ Hai A 4h rồi B 4h; thứ Ba C 8h; thứ Tư D 8h; thứ Năm E 8h; thứ Sáu F 8h. Tổng 40h, giữ A→F trên dòng thời gian.
- Giờ mới chỉ bù phần còn trống: tổng worklog cũ trong giờ thường + lịch nháp = 480 phút ở từng ngày được phân bổ. Tự tách qua giờ nghỉ trưa, không chồng lịch hoặc vượt 8h. Phần giờ lẻ 1–29 phút cũng được sử dụng thay vì bỏ trống vì ngưỡng 30 phút.
- Vẫn giữ một Subtask trên một ngày. Nếu số task ít hơn số ngày còn trống, không nhân bản task để lấp cả tuần; chọn các ngày theo quỹ giờ của bộ cân đối và giữ thứ tự tạo trong các ngày được dùng. Nếu không còn phút trống, hiển thị task chưa phân bổ, không log ngầm.
- Thời điểm tạo thiếu/sai định dạng: dùng issue ID dạng số, rồi mã Jira theo thứ tự số làm phương án dự phòng. Không coi mã Jira là ngày tạo khi có timestamp thật.
- Chỉ sửa thứ tự lập lịch tự động ban đầu. Không sắp xếp lại những thay đổi Boss kéo tay; giữ chế độ nhập TimeSpent thủ công và worklog đã tồn tại.

## Ngày nghỉ trên lịch

- Nền đỏ nhạt ở lightmode, đỏ trầm ở darkmode, chữ tương phản. Ngày trùng cuối tuần/hôm nay vẫn giữ màu nghỉ, không bị màu tím/xanh ghi đè.
- Hiện tên ngay trong ô lịch tháng và tiêu đề ngày của lịch tuần, kể cả ngày chưa có log; phần xem chi tiết ngày cũng có tên. Chữ được xuống dòng, không chỉ nằm trong tooltip.
- Tên ngày gồm Tết Dương lịch; Giỗ Tổ Hùng Vương (10/3 âm lịch); Giải phóng miền Nam, thống nhất đất nước; Quốc tế Lao động; Ngày Thương binh – Liệt sĩ; Quốc khánh Việt Nam; Ngày Văn hóa Việt Nam.
- Lịch nghỉ vẫn theo quy tắc Boss giao ở V1.41.0. Không bổ sung hoặc thay ngày nghỉ. Bấm ô lịch, chọn ngày, kéo thả thủ công vẫn hoạt động; không chặn ngày nghỉ.

## Nâng cấp và kiểm thử

Node.js 24.x, giải nén vào Quick-Jira-Log, chạy `npm ci`, `npm test`. Kiểm tra riêng: `npm run test:fifo`. Giữ biến môi trường, triển khai source như bản hiện tại và cập nhật PWA để nhận V1.41.1. Không cần chạy migration mới.

Đạt toàn bộ bộ kiểm thử npm; kiểm tra thứ tự tạo thật/các múi giờ, đầu vào đảo thứ tự, số task 1–20, lịch có ngày nghỉ, quỹ giờ trống/hết/đã log một phần, phần dư 1–29 phút, phạm vi ngày trùng, tách qua trưa và tổng 8h/ngày. Kiểm tra đầu ra thực của hai hàm dựng lịch với bảy tên ngày nghỉ, tên hiển thị trực tiếp, lớp tô đỏ và ô log thủ công còn hoạt động. API ghi tay vào ngày nghỉ vẫn đạt kiểm tra hiện có. Kiểm tra cú pháp JavaScript và tài nguyên cache PWA đạt.

Chưa nghiệm thu hình thức/độ vừa chữ trên PC/iPhone thật; môi trường chưa khởi chạy được Chromium. Không có thao tác ghi lên Jira thật, chưa push GitHub hoặc deploy trong lần bàn giao.

Bản tiếp theo đề xuất: V1.41.2 — Work Holiday Settings, cấu hình ngày nghỉ riêng/khoảng nghỉ Tết sau khi Boss chốt phạm vi. Chưa xây dựng.

---

# Quick Jira Log V1.41.0 — Holiday-Aware Auto Logwork

Bổ sung lịch nghỉ ứng dụng để phân bổ logwork tự động né các ngày Boss yêu cầu; kéo thả và chọn ngày thủ công vẫn được phép.

| Mốc nghỉ hằng năm | Cách xác định |
| --- | --- |
| 01/01 | Dương lịch |
| Giỗ Tổ Hùng Vương | Mùng 10 tháng 3 âm lịch Việt Nam (UTC+7), tính lại từng năm |
| 30/04 | Dương lịch |
| 01/05 | Dương lịch |
| 27/07 | Dương lịch theo lịch nghỉ Boss yêu cầu |
| 02/09 | Dương lịch |
| 24/11 | Dương lịch theo lịch nghỉ Boss yêu cầu |

Lịch nghỉ này là quy tắc vận hành của ứng dụng theo danh sách đã giao, độc lập với chủ đề giao diện. Không suy ra ngày nghỉ từ theme, không tự thêm nghỉ bù hoặc kỳ nghỉ Tết chưa được cấu hình phạm vi.

## Hành vi

- Theo tuần: vẫn phân bổ trong các ngày T2–T6 của tuần đã chọn, nhưng bỏ các ngày nghỉ kể trên. Thiếu chỗ thì hiển thị các task chưa xếp; không tự log các task này hoặc lấn sang tuần khác.
- Theo ngày: nếu ngày chọn là ngày nghỉ, lịch nháp chuyển tới ngày làm việc tiếp theo, đi qua cả chuỗi ngày nghỉ/T7/CN. Ví dụ 30/04/2026 → 04/05/2026; 01/01/2027 → 04/01/2027. Hiển thị ngày nguồn/ngày đích trước khi xác nhận ghi Jira.
- Mở form log một task: ngày mặc định trùng ngày nghỉ được gợi ý sang ngày làm việc tiếp theo; hiển thị thông tin ngày đã bỏ qua. Nếu mở từ một ô lịch có ngày/giờ cụ thể, giữ đúng lựa chọn thủ công.
- Kéo tay trong lịch xem trước được dùng cả bảy ngày đang hiển thị, kể cả ngày nghỉ/T7/CN. Lịch kiểm tra trùng giờ, phạm vi và khung giờ như trước; không có rào chặn mới đối với ngày nghỉ.
- Vẫn có thể chọn ngày nghỉ trực tiếp trong form. Gửi chính xác ngày/giờ thủ công đã chọn, không tự chuyển ngày ở backend.
- Khi ngày nghỉ đẩy lịch sang tuần khác, phần xem trước và đối chiếu Jira mở ở tuần chứa ngày đích. Kéo tay giới hạn trong bảy ngày của tuần xem trước đó; muốn log ngày ở tuần khác dùng lịch thông thường hoặc chọn ngày trên form.
- Hiển thị giải thích ở form đơn, form hàng loạt, lịch nháp và tooltip ngày nghỉ. Không thay đổi worklog cũ, target tiến độ, dữ liệu tài khoản hoặc chủ đề.

## Cài đặt / kiểm tra

Dùng Node.js 24.x. Giải nén và vào thư mục Quick-Jira-Log, chạy `npm ci`, `npm test`. Có thể chạy riêng `npm run test:work-holidays`. Giữ cấu hình môi trường và cách deploy của bản hiện tại. Không cần chạy migration mới. Sau deploy cập nhật PWA để tải cache V1.41.0 và module lịch nghỉ mới.

Kiểm thử đã đạt: toàn bộ `npm test`; lịch dương và đối chiếu âm lịch độc lập nhiều năm; chuỗi ngày nghỉ/cuối tuần và chuyển năm; tự phân bổ đủ/thiếu chỗ; giữ thời lượng; phạm vi preview; kéo tay cả Chủ nhật Giỗ Tổ; dùng cùng module trên browser/Node; API/router thật với Jira giả lập ghi đúng ngày nghỉ thủ công. Không gửi dữ liệu lên Jira thật. Kiểm tra cú pháp JavaScript và đủ tài nguyên PWA đạt.

Chưa nghiệm thu thao tác thực tế trên PC/iPhone: Chromium trong môi trường kiểm thử không khởi chạy được. Chưa push GitHub hoặc deploy trong lần bàn giao này.

Bản kế tiếp đề xuất: V1.41.1 — Work Holiday Settings: thêm/sửa ngày nghỉ riêng và khoảng nghỉ Tết, sau khi Boss chốt phạm vi. Chưa xây dựng.

---

# Quick Jira Log V1.40.5 — Holiday Motion & Motif Refinement

Cải tiến 10 chủ đề mới: bốn họa tiết riêng cho mỗi chủ đề, hai lựa chọn chuyển động khác nhau về nội dung, và cờ Quốc khánh dùng chuyển động vải theo cách xử lý cờ 30/04.

- 40 hình họa tiết có nền trong suốt, chất liệu tự nhiên. Card giờ hôm nay/tuần dùng hình khác nhau; trạng thái, đăng nhập và card danh sách phân bố theo vai trò; các dòng công việc luân phiên bốn hình. Giữ vùng dành cho chữ và nút, không chặn click.
- Hiệu ứng chuyển động liên tục theo thời gian. Cánh hoa là từng cánh có sắc độ/gân và độ chao, không còn cả bông hoa rơi. Pháo hoa có quỹ đạo tỏa, rơi và tắt theo trọng lực. Nến dao động không đều, hơi trà mảnh hơn.
- Bốn cảnh có lớp GPU tác động lên chính vật thể trong ảnh: tulip, hoa hồng, tán lá ngoài cửa sổ và cờ hội. Kiến trúc, thiệp và gương mặt không bị uốn cả cảnh.
- Cờ Quốc khánh: texture vải tách nền, mép neo cố định vào cột sẵn có trong background, sóng gió nhiều thành phần và ánh sáng nếp gấp. Dùng chung bộ dựng WebGL với 30/04; không biến dạng Lăng hoặc cột cờ. Bỏ bước đặt lại pha định kỳ để tránh giật lúc lặp.
- Giữ banner thấp, mép hòa nền V1.40.4, hình nền sáng/tối đã duyệt, lịch và dữ liệu tài khoản. Mỗi tùy chọn vẫn dùng chỉ số 0/1, không cần cấu hình lại lịch.
- Có bật/tắt theo chủ đề/toàn app, hỗ trợ giảm chuyển động, dừng khi trang ẩn/ngoài màn hình/modal mở, giải phóng tài nguyên khi tháo cảnh. Khi WebGL không dùng được: cờ dùng dự phòng Canvas2D 96 dải; cảnh khác giữ ảnh gốc và lớp hiệu ứng CSS. Chất lượng dự phòng không tương đương WebGL.

| Chủ đề | Hiệu ứng 1 | Hiệu ứng 2 |
| --- | --- | --- |
| Tết Dương lịch | Kim đồng hồ chuyển động | Đồng hồ và pháo hoa tỏa/rơi |
| Tết Nguyên Tiêu | Đèn lồng đung đưa | Ánh đèn phản chiếu mặt nước |
| Quốc tế Phụ nữ | Cánh tulip chao rơi | Tulip đung đưa trong nắng |
| Giỗ Tổ Hùng Vương | Sương quanh bậc đền | Cờ hội lay bên đền |
| Tết Đoan Ngọ | Nhánh tre lay | Lá tre xoay rơi |
| Gia đình Việt Nam | Hơi trà bốc lên | Tán lá lay ngoài cửa sổ |
| Lễ Vu Lan | Nến cháy và gợn nước | Nến cháy và cánh sen trôi |
| Quốc khánh | Cờ lụa gợn gió | Cờ lụa và nắng quảng trường |
| Phụ nữ Việt Nam | Cánh hồng chao rơi | Hoa hồng lay trong nắng |
| Văn hóa Việt Nam | Ánh sáng trên trống đồng | Ánh đèn lồng dao động |

Nâng cấp: giải nén, Node.js 24.x, chạy `npm ci` và `npm test`, tích hợp source vào nhánh deploy hiện tại, giữ biến môi trường. Không cần chạy migration mới. Sau deploy cập nhật PWA để nhận cache V1.40.5 và hai atlas mới. Chưa push GitHub/deploy trong lần bàn giao.

Kiểm tra: bộ npm test đạt; 40 trường hợp hòa ảnh và 40 ô họa tiết trong suốt đạt; GLSL thật biên dịch/liên kết và dựng 27 frame của 9 tổ hợp cảnh/chế độ trên Mesa EGL đạt, kiểm tra chuyển động theo thời gian và mép cảnh giữ nguyên. Browser test chưa chạy được vì Chromium bị môi trường chặn socket. Chưa nghiệm thu toàn trang/điện thoại thật, chưa xác nhận 60fps thực tế; mức độ chân thực cần Boss đánh giá khi sử dụng.

Kiểm tra bổ sung khi có công cụ QA: `npm run test:blend-render`, `npm run test:motif-render` cần Sharp; `npm run test:gpu-render` cần Python Pillow và Mesa EGL. Các thư viện này không phải dependency chạy ứng dụng. Nguồn hình và prompt thiết kế nằm trong `ASSET_PROVENANCE_V1.40.5.md`.

Bản tiếp theo đề xuất: V1.40.6 — Theme Device QA: kiểm tra PC/iPhone, chuyển chế độ và thời gian khung hình trên thiết bị thật; chưa xây dựng.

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

Áp dụng mẫu banner thấp vừa duyệt cho đủ 10 chủ đề mới, cả darkmode và lightmode. Ảnh nền được bố trí lại theo panorama 3:1, giữ các điểm nhấn trong khung ngang thấp để dành thêm chỗ cho dữ liệu dashboard.

- Mobile: chiều cao vùng banner `clamp(104px,31vw,142px)`, khoảng121px tại viewport390px. Chỉ thu gọn ảnh, không thu nhỏ chữ, nút hoặc các card dữ liệu. So với V1.40.2 tại390px, vùng ảnh giảm từ241.8px xuống120.9px theo CSS.
- PC: header và vùng ảnh của 10 chủ đề mới trở về chiều cao136px thay cho204px. Menu vẫn ở vùng riêng, ảnh không đè logo/nút.
- Tái tạo 20 biến thể ảnh (10 chủ đề × sáng/tối) thành10 tài nguyên panorama. Mỗi tài nguyên gồm hai panel1536×512 xếp trên/dưới. Đổi chế độ dùng cùng vùng hiển thị và tọa độ lớp động.
- Căn lại đồng hồ, đèn lồng, lá tre, hơi trà, nến và cờ theo mặt phẳng3:1. Kiến trúc, mặt trăng và gương mặt giữ nguyên hình dạng.
- Giữ clip từng panel bằng tọa độ nguồn, không lọt ảnh lân cận, không kéo méo ảnh. Ảnh hòa mềm vào nền.
- Dùng đường dẫn mới `seasonal-banners/`; giữ ảnh V1.40.2 ở `seasonal-backgrounds/` để client cũ đang mở không đọc nhầm định dạng trong lúc cập nhật PWA. Cache mới chỉ nạp bộ banner mới.
- Áp dụng đồng bộ ở dashboard, đăng nhập, splash và hai kiểu xem trước. Khi không có chủ đề, mobile tiếp tục về header gọn; không tạo khoảng trống ảnh.
- Giữ 10 chủ đề cũ, palette sáng/tối, card/họa tiết, lịch và cấu hình tài khoản, thứ tự ưu tiên. Tổng cộng vẫn20 chủ đề.

Nâng cấp từ V1.40.2: Node.js24.x, giải nén và chạy `npm ci`, `npm test`; tích hợp source vào nhánh deploy hiện tại, giữ biến môi trường. Không cần chạy migration mới. Sau deploy cập nhật ứng dụng PWA để nhận V1.40.3 và bộ banner mới. Chưa push GitHub/deploy trong lần bàn giao.

Đã qua kiểm thử logic/lifecycle và105 trường hợp render ảnh. Đã kiểm tra bản ghép tĩnh của các lớp đồng hồ/đèn lồng/nến/cờ; chưa nghiệm thu toàn trang hoặc đo FPS trên thiết bị thật vì Chromium môi trường này không khởi chạy được. Mục tiêu60fps chưa được xác nhận thực tế.

Bản kế tiếp đề xuất: V1.40.4 — Compact Device QA, hiệu chỉnh sau nghiệm thu PC/iPhone; V1.41.0 — Lookup & Logwork vẫn là đề xuất chưa xây dựng.

---

# Quick Jira Log V1.40.2 — Scenic Holiday Themes

Thay cách ghép vật thể rời của 10 chủ đề mới bằng background liền cảnh theo bộ mẫu darkmode/lightmode đã duyệt. Ảnh được tái tạo với chất liệu, chiều sâu và ánh sáng chân thực hơn; không dùng ảnh chụp mockup chứa giao diện làm background.

| Chủ đề | Background | Chuyển động phù hợp |
| --- | --- | --- |
| Tết Dương lịch | Skyline bên sông, pháo hoa, lịch 01/01 trên bàn gỗ | Đồng hồ lớp riêng, kim chạy, ánh pháo hoa |
| Tết Nguyên Tiêu | Phố cổ bên sông, trăng tròn, mái hiên và ánh đèn | Đèn lồng lớp riêng đung đưa, sương nhẹ |
| Quốc tế Phụ nữ | Hiên vườn, tulip, thiệp 8/3 trên bàn | Cánh tulip rơi |
| Giỗ Tổ Hùng Vương | Cổng đền, bậc đá, núi và trống đồng | Sương trôi, tùy chọn cờ hội |
| Tết Đoan Ngọ | Sân nhà Việt, tre, bánh ú tro và trái cây | Lá tre lay/rơi |
| Ngày Gia đình Việt Nam | Gia đình đọc sách trong nhà, cửa sổ và bộ trà | Hơi trà, ánh nắng dịu |
| Lễ Vu Lan | Hồ sen, đền bên nước, bệ đá | Nến lớp riêng cháy động, gợn nước/cánh sen |
| Quốc khánh Việt Nam | Lăng Chủ tịch Hồ Chí Minh, quảng trường, trời thu | Cờ đỏ sao vàng lớp riêng bay theo gió |
| Ngày Phụ nữ Việt Nam | Hiên nhà, hoa hồng, nón lá và thiệp 20/10 | Cánh hồng rơi |
| Ngày Văn hóa Việt Nam | Không gian di sản, trống đồng, quạt, nón và thiệp 24/11 | Ánh đồng lướt nhẹ/chậm |

- Mỗi chủ đề có hai ảnh nền sáng/tối trong cùng một tài nguyên; vùng ảnh và các lớp chuyển động dùng chung mặt phẳng 3:2. Đổi chế độ không remount scene, không đổi kích thước hoặc vị trí giao diện.
- Ảnh nền đứng yên; chỉ đối tượng/sương/cánh hoa/ánh sáng được chuyển động. Không bóp méo kiến trúc, mặt trăng hoặc gương mặt.
- Clip ảnh theo tọa độ nguồn riêng cho từng lớp và từng mode, giữ bản sửa lỗi lọt ô ảnh V1.40.1. Không fade nối các khung ảnh để giả chuyển động.
- Lightmode có nền pastel riêng theo chủ đề; darkmode giữ tông đậm. Có thể đổi chế độ bình thường.
- Áp dụng chung tại dashboard, đăng nhập, splash, preview nhỏ và xem trước dashboard tạm. Cập nhật kích thước hero khi có 10 chủ đề mới để thể hiện đủ cảnh; mobile không có chủ đề vẫn quay về header gọn.
- Giữ 10 chủ đề cũ, họa tiết card, lịch mặc định/lịch riêng, thứ tự ưu tiên và cấu hình theo tài khoản. Hệ thống dừng hiệu ứng khi tắt chuyển động, tab ẩn hoặc vùng ảnh không được thấy.

Nâng cấp từ V1.40.1: Node.js 24.x, giải nén, `npm ci`, `npm test`; tích hợp source vào nhánh deploy hiện tại và giữ nguyên biến môi trường. Không cần chạy migration mới. Sau deploy cập nhật PWA để nhận cache V1.40.2 và 10 tài nguyên background mới. Chưa push GitHub/deploy trong lần bàn giao này.

Đã chạy bộ kiểm thử logic, lifecycle và render ảnh. Mục tiêu chuyển động 60fps; chưa xác nhận FPS hoặc nghiệm thu toàn trang trên thiết bị thật vì Chromium môi trường này không khởi chạy được. Xem TESTING.md để kiểm tra sau deploy.

Bản tiếp theo đề xuất: V1.40.3 — Scenic Device QA, hiệu chỉnh sau nghiệm thu PC/iPhone. V1.41.0 — Lookup & Logwork tiếp tục là đề xuất chưa xây dựng.

---

# Quick Jira Log V1.40.1 — Holiday Artwork Clipping Fix

Sửa lỗi các chủ đề mới bị lặp ảnh, xuất hiện nửa đồng hồ/thiệp/hoa ở cạnh ảnh trên PC và các khung có tỷ lệ rộng. Nguyên nhân là SVG giữ tỷ lệ ô vuông trong một viewport chữ nhật, nhưng trước đây chỉ cắt theo viewport; ô liền kề trong sprite sheet vẫn vẽ được vào phần trống hai bên.

- Mỗi lớp ảnh được cắt đúng một ô bằng clipPath theo tọa độ nguồn 0..1. Không còn ô ảnh lân cận lọt vào khoảng trống.
- Mỗi vùng cắt có ID riêng, không xung đột khi dashboard, splash và preview cùng tồn tại.
- Áp dụng cả 10 chủ đề mới: Tết Dương lịch, Nguyên Tiêu, 8/3, Giỗ Tổ Hùng Vương, Đoan Ngọ, Gia đình Việt Nam, Vu Lan, Quốc khánh, 20/10 và Văn hóa Việt Nam.
- Không đổi ảnh đã duyệt, bảng màu light/dark, tỷ lệ đối tượng, hiệu ứng, lịch và cấu hình tài khoản. Các họa tiết card và 10 chủ đề cũ giữ nguyên.

Nâng cấp từ V1.40.0: giải nén, tích hợp source vào nhánh deploy hiện tại, giữ biến môi trường. Dùng Node.js 24.x, `npm ci`, `npm test`. Sau deploy cập nhật ứng dụng PWA để nhận cache V1.40.1. Không cần chạy migration mới. Chưa push GitHub/deploy trong lần bàn giao.

Kiểm tra: toàn bộ `npm test` và syntax JS; thêm kiểm thử render 90 trường hợp bằng ảnh thật ở khung rộng/dọc/vuông. Lỗi bản cũ tái hiện ở 30 trường hợp khung rộng, bản sửa không còn pixel ô lân cận và không có lớp ảnh trống. Đây là kiểm thử raster SVG, chưa thay thế nghiệm thu toàn trang hoặc đo FPS trên thiết bị thật.

Bản kế tiếp đề xuất: V1.40.2 — Holiday Device QA, nghiệm thu PC/iPhone và hiệu chỉnh sau phản hồi. V1.41.0 — Lookup & Logwork vẫn là đề xuất chưa xây dựng.

---

# Quick Jira Log V1.40.0 — Vietnamese Holiday Collection

Bổ sung 10 chủ đề đã duyệt, nâng tổng số lên 20. Mỗi chủ đề mới có ảnh tách lớp trong suốt, họa tiết card phù hợp và hai lựa chọn hiệu ứng; áp dụng chung tại dashboard, đăng nhập, splash, xem trước nhỏ và xem trước tạm trên dashboard.

| Chủ đề mới | Lịch mặc định hằng năm | Chuyển động |
| --- | --- | --- |
| Tết Dương lịch | 01/01 | Kim đồng hồ, pháo hoa nhẹ; tùy chọn ruy băng |
| Tết Nguyên Tiêu | 15/01 âm lịch | Đèn lồng đung đưa, mây trôi; mặt trăng giữ tròn |
| Quốc tế Phụ nữ | 08/03 | Cánh tulip rơi; tùy chọn lụa bay |
| Giỗ Tổ Hùng Vương | 10/03 âm lịch | Mây trôi, tùy chọn cờ hội; đền và trống đứng yên |
| Tết Đoan Ngọ | 05/05 âm lịch | Cành tre lay nhẹ; tùy chọn lá tre rơi |
| Ngày Gia đình Việt Nam | 28/06 | Hơi trà bay, rèm lay hoặc nắng ấm |
| Lễ Vu Lan | 15/07 âm lịch | Nến cháy, gợn nước; tùy chọn cánh sen trôi |
| Quốc khánh Việt Nam | 02/09 | Cờ đỏ sao vàng bay trên lớp riêng; Lăng giữ nguyên |
| Ngày Phụ nữ Việt Nam | 20/10 | Cánh hồng rơi; tùy chọn lụa bay |
| Ngày Văn hóa Việt Nam | 24/11 | Ánh đồng lướt và lụa lay |

- Giữ 10 chủ đề cũ, bảng màu light V1.39.3, ảnh 20/11 sáng/tối cùng vùng hiển thị và nút đổi chế độ hoạt động bình thường.
- Các chủ đề mới dùng chung hình học đối tượng ở cả light/dark; màu nền và ánh sáng theo chế độ. Không làm méo kiến trúc/mặt trăng, không chuyển chuỗi ảnh bằng fade.
- Giữ lịch và thứ tự ưu tiên đã lưu theo từng tài khoản; tự bổ sung lịch mặc định cho chủ đề mới. Lịch âm tính lại theo năm ở múi giờ Việt Nam. Khi trùng lịch, theo thứ tự ưu tiên trong cấu hình.
- Lịch áp dụng vẫn chỉ có Lịch mặc định / Ngày cụ thể. Checkbox lặp hằng năm chỉ dành cho Ngày cụ thể. Sinh nhật tiếp tục cấu hình riêng.
- Họa tiết card nằm trong vùng trống đã dành sẵn và không nhận click. Mobile có chủ đề thì ảnh ở hàng riêng; không có chủ đề thì header gọn như trước.
- Hiệu ứng tự dừng khi tắt chuyển động, tab ẩn, vùng ảnh ngoài màn hình hoặc bị modal che. Có hỗ trợ giảm chuyển động của hệ điều hành.

Nâng cấp từ V1.39.13: Node.js 24.x, `npm ci`, `npm test`, tích hợp source vào nhánh đang deploy và giữ biến môi trường. Cập nhật PWA sau deploy để nhận cache V1.40.0 và tài nguyên mới. Không cần migration cơ sở dữ liệu. Chưa push GitHub hoặc deploy trong lần bàn giao này.

Mục tiêu chuyển động 60fps; chưa xác nhận FPS thực tế trên thiết bị vì Chromium môi trường kiểm thử không khởi chạy được. Xem TESTING.md để nghiệm thu sau deploy.

Bản kế tiếp đề xuất: V1.40.1 — Holiday Visual QA, hiệu chỉnh sau nghiệm thu PC/iPhone. Kế hoạch Tra cứu & Logwork trước đây được chuyển sang đề xuất V1.41.0; chưa triển khai.

---

# Quick Jira Log V1.39.13 — Theme Artwork Size Alignment

- Sửa vùng ảnh 20/11 trên PC: light/dark cùng chiếm 40% header, dùng chung grid, chiều cao, mask và cách căn ảnh. Đổi chế độ không còn làm vùng ảnh co/giãn hoặc dịch vị trí menu.
- Hai ảnh dùng chung `object-fit: contain` và neo phải/giữa ở header, splash và xem trước, tránh cách cắt ảnh khác nhau. Giữ nguyên hai tài nguyên ảnh hiện có, không vẽ lại chủ đề.
- Giữ header mobile có điều kiện V1.39.11: không có chủ đề thì trở về bố cục cũ, không chừa vùng ảnh trống.

Nâng cấp từ V1.39.12: dùng Node.js 24.x, `npm ci`, `npm test`; tích hợp source vào nhánh deploy hiện tại và giữ biến môi trường. Cập nhật PWA sau deploy để nhận V1.39.13. Không cần chạy migration mới. Chưa push GitHub/deploy.

Bản kế tiếp đề xuất: tách ảnh light/dark cho các chủ đề khác sau khi Boss duyệt.

---

# Quick Jira Log V1.39.12 — Teachers Day Dual Artwork

- Chủ đề 20/11 có hai ảnh riêng: dark mode giữ nguyên ảnh nâu hiện tại; light mode dùng ảnh nền kem, ánh vàng nhẹ theo mẫu đã duyệt, thiệp có chữ 20/11.
- Đổi sáng/tối chuyển ngay ảnh tương ứng bằng CSS, không thay lịch, không remount hiệu ứng cánh hoa. Dùng chung tại dashboard, header đăng nhập, splash và cả hai kiểu xem trước.
- Trên PC, ảnh light 20/11 mở rộng phần nền sang trái tới 40% header, hòa cả bốn cạnh vào nền. Menu có thể xuống hàng trong vùng riêng.
- Bao gồm sửa mobile V1.39.11: ảnh phía trên, logo/nút bên dưới; ngày không có chủ đề không tạo vùng ảnh trống. ZIP nền Boss gửi là V1.39.10, phần sửa mobile đã bàn giao được mang tiếp sang bản này.
- Chỉ chủ đề 20/11 được tách ảnh light/dark trong bản này. Các chủ đề khác và bảng màu hiện tại giữ nguyên.

Nâng cấp từ V1.39.10 hoặc V1.39.11: tích hợp source vào nhánh deploy, giữ biến môi trường. Dùng Node.js 24.x, `npm ci`, `npm test`; cập nhật PWA sau deploy để nhận cache V1.39.12 và ảnh mới `seasonal-art/teachers-light.webp`. Không cần chạy migration mới. Chưa push GitHub/deploy trong lần bàn giao này.

Phiên bản kế tiếp đề xuất: mở rộng hai bộ ảnh light/dark cho các chủ đề còn lại theo mẫu Boss duyệt; chưa triển khai trong bản này.

---

# Quick Jira Log V1.39.11 — Mobile Theme Header

- Mobile có chủ đề hoạt động: ảnh chủ đề nằm riêng phía trên; logo, tên app, version và hai nút sáng/tối, cài đặt ở hàng bên dưới. Ảnh hòa mềm vào nền, không bị tiêu đề hoặc nút che.
- Áp dụng chung cho 10 chủ đề và xem trước tạm trên dashboard. Giữ chữ 20/11 trên thiệp và hiệu ứng hiện có.
- Khi không có chủ đề hoạt động (hoặc sau khi thoát xem trước), mobile quay về header cũ; không tạo hàng ảnh, chiều cao hay padding thừa. Không đổi cấu hình lịch theo tài khoản.
- Giữ bố cục PC V1.39.9 và bảng màu light/dark hiện tại.

Nâng cấp từ V1.39.10: dùng Node.js 24.x, chạy `npm ci` và `npm test`, tích hợp source vào repository đang deploy và giữ biến môi trường. Cập nhật PWA sau deploy để nhận V1.39.11. Không cần chạy migration mới. Chưa push GitHub/deploy trong lần bàn giao này.

Bản kế tiếp đề xuất: V1.40.0 — Tra cứu & Logwork, chọn nhiều Sub-task từ Tra cứu đưa vào Log tất cả.

---

# Quick Jira Log V1.39.10 — Teachers Day Card Lettering

- Bổ sung chữ **20/11** màu nâu vàng, căn theo mặt thiệp cạnh hoa hướng dương trong ảnh chủ đề Ngày 20/11, theo mẫu đã duyệt.
- Thay ảnh nguồn dùng chung `seasonal-art/teachers.webp`: dashboard, header màn đăng nhập, splash, xem trước nhỏ và xem trước dashboard đều nhận ảnh mới.
- Giữ hiệu ứng cánh hoa, bố cục V1.39.9, các họa tiết card, lịch áp dụng và bảng màu light/dark hiện tại.
- Tăng version/cache PWA để nhận ảnh mới sau cập nhật ứng dụng.

Nâng cấp từ V1.39.9: tích hợp source vào nhánh deploy hiện tại, giữ biến môi trường. Dùng Node.js 24.x, chạy `npm ci` và `npm test`. Sau deploy, cập nhật PWA, kiểm tra version V1.39.10 và chọn xem trước Ngày 20/11. Không cần chạy migration mới. Chưa push/deploy trong lần bàn giao này.

Bản kế tiếp đề xuất: V1.40.0 — Tra cứu & Logwork, chọn nhiều Sub-task từ Tra cứu để đưa vào Log tất cả.

---

# Quick Jira Log V1.39.9 — Seamless Theme Cards

- Áp dụng bố cục PC đã duyệt cho đủ 10 chủ đề: logo và menu bên trái, ảnh chủ đề riêng bên phải; menu tự xuống hàng khi cửa sổ hẹp.
- Ảnh header hòa vào nền bằng lớp mask hai chiều; bỏ khung, viền và bo góc của ảnh header.
- Thêm hai họa tiết PNG nền trong suốt cho mỗi chủ đề. Luân phiên họa tiết trên card giờ và từng hàng Sub-task; bổ sung điểm nhấn ở card đăng nhập, trạng thái và khối danh sách.
- Chừa vùng riêng cho họa tiết, tránh vùng chữ, số giờ, thanh tiến độ và nút thao tác. Họa tiết tự thu nhỏ trên mobile, không nhận thao tác chuột/chạm và ẩn trong chế độ forced colors.
- Giữ nguyên hiệu ứng động header, lịch áp dụng theo tài khoản, tắt/bật chuyển động, nút đổi sáng/tối, bảng màu light V1.39.3, xem trước nhỏ và xem trước dashboard thật có ESC.
- Họa tiết card là ảnh tĩnh; không thêm vòng lặp animation, DOM observer hoặc xử lý mỗi hàng theo frame.

| Chủ đề | Họa tiết card |
| --- | --- |
| Tết Nguyên đán | Hoa mai và bao lì xì |
| Nghỉ mát | Lá dừa, vỏ sò, sao biển và sóng |
| Ngày 30/04 | Cờ đỏ sao vàng và nhánh nguyệt quế |
| Quốc tế Thiếu nhi | Diều giấy, chong chóng và bong bóng |
| Sinh nhật | Bánh nến và hộp quà |
| Tết Trung thu | Đèn ông sao, bánh trung thu và đèn lồng |
| Khai giảng | Sách và hoa phượng |
| Halloween | Bí ngô và dơi |
| Ngày 20/11 | Hoa hướng dương, hoa trắng và phong thư |
| Giáng sinh | Cành thông phủ tuyết, quả châu xanh, quà và bông tuyết trắng |

Nâng cấp từ V1.39.8: tích hợp source vào repository đang deploy, giữ biến môi trường và cấu hình Vercel hiện tại. Dùng Node.js 24.x, chạy `npm ci` rồi `npm test`. Sau deploy, cập nhật ứng dụng/PWA để nhận cache V1.39.9 và đầy đủ thư mục `seasonal-ornaments`.

Không cần chạy migration mới. Chưa push GitHub hoặc deploy trong lần bàn giao này.

Kiểm tra: bộ `npm test` đã qua. Chromium trong môi trường bàn giao bị chặn tạo socket nên chưa xác nhận hiển thị trình duyệt thật và FPS trên thiết bị; xem kịch bản nghiệm thu trong TESTING.md.

Phiên bản kế tiếp đề xuất: V1.40.0 — Tra cứu & Logwork, chọn nhiều Sub-task từ Tra cứu và đưa vào Log tất cả.

---

# Quick Jira Log V1.39.8 — Original Light Palette & Inline Preview

- Khôi phục 10 bộ mã màu light mode từ V1.39.3.
- Thêm lại xem trước nhỏ trong cấu hình cùng hiệu ứng đang chọn.
- Giữ xem trước dashboard thật và thao tác thoát bằng nút hoặc ESC.

---

# Quick Jira Log V1.39.7 — Seasonal Light Palettes

- Thiết kế 10 bảng màu light mode có nền và thẻ mang màu riêng.
- Bảng màu chủ đề theo lựa chọn sáng/tối ở dashboard, đăng nhập và splash.
- Đồng bộ nền, chữ và màu hover của các hàng Sub-task có dữ liệu, ô nhập và nút làm mới.

---

# Quick Jira Log V1.39.6 — Live Dashboard Preview

- Dùng màu tối riêng cho dashboard và đăng nhập theo chủ đề. Bật lại nút sáng/tối và lưu lựa chọn bình thường.
- Bỏ dashboard mẫu trong cấu hình. Xem trước bằng dashboard hiện tại với chủ đề tạm, quay lại bằng nút hoặc ESC và giữ bản nháp.
- Chặn thao tác trên dashboard trong lúc xem trước, khôi phục chủ đề theo lịch khi kết thúc.

---

# Quick Jira Log V1.39.5 — Dashboard Preview & Theme Scope

- Sửa cắt chữ ô chọn trên PC.
- Thay bản xem trước một thẻ bằng dashboard mẫu có đủ các khối chính và hiệu ứng của chủ đề.
- Giới hạn dark mode theo chủ đề vào dashboard và đăng nhập, trả các dialog, form và màn chức năng về tùy chọn người dùng.

---

# Quick Jira Log V1.39.4 — Stable Scenes & Seasonal Dark Mode

- Cố định dark mode khi chủ đề hoạt động, khôi phục lựa chọn đã lưu khi hết lịch.
- Khóa biên mặt trăng và vùng sáng gần mặt trăng. Giới hạn chuyển động mây và đèn ông sao theo vị trí riêng.
- Ràng buộc cả điểm gốc và điểm lấy mẫu vào vùng vải cờ để chuyển động không kéo theo nền.
- Dựng lại bốn video dự phòng 60 FPS và đổi phiên bản cache PWA.

---

# Quick Jira Log V1.39.3 — Scene Motion Refinement

- Dựng hiệu ứng theo kết cấu tranh gốc với WebGL và các đoạn video dự phòng 60 khung hình/giây.
- Tạo cánh có hình dáng và màu riêng cho hoa mai, hoa phượng và hoa hướng dương. Thêm dơi vỗ cánh. Giữ chuyển động tuyết Giáng sinh.
- Giữ cấu hình lịch, hiệu ứng theo tài khoản và hỗ trợ Giảm chuyển động của hệ điều hành.

---

# Quick Jira Log V1.39.2 — Seasonal Motion & Entry Screens

- Thay hiệu ứng đổi độ mờ của ảnh bằng vật thể chuyển động độc lập. Cờ 30/04 được vẽ theo từng dải vải biến dạng. Tuyết Giáng sinh rơi theo quỹ đạo riêng.
- Bỏ Chế độ áp dụng. Quyết định dùng chủ đề theo khoảng ngày, checkbox từng chủ đề và thứ tự ưu tiên.
- Áp dụng tranh và bảng màu theo ngày cho màn hình tải và đăng nhập. Dùng lịch mặc định trước khi biết tài khoản.

---

# Quick Jira Log V1.39.1 — Seasonal Preview & Artwork

- Thay minh họa 10 chủ đề bằng bộ tranh có chiều sâu nén WebP, chia lớp chuyển động và đóng gói trong cache PWA.
- Khung xem trước có chiều cao tối thiểu, cuộn cùng nội dung cấu hình và cập nhật theo chủ đề đang chỉnh.
- Rút lịch còn Lịch mặc định và Ngày cụ thể. Checkbox Lặp lại hằng năm chỉ hiện khi chọn Ngày cụ thể. Dữ liệu lịch V1.39.0 tương thích trực tiếp.

---

# Quick Jira Log V1.39.0 — Seasonal Themes

- Thêm Cấu hình giao diện với 10 chủ đề theo mockup. Cảnh đầu trang dùng SVG theo từng chủ đề, khối Sub-task trống có điểm nhấn ở góc. Giáng sinh dùng xanh dương và trắng.
- Thêm chế độ mặc định, theo lịch và chọn thủ công. Các ngày lễ có lịch sẵn. Hai dịp âm lịch được quy đổi theo giờ Việt Nam. Có lịch một lần, lặp hằng năm và ưu tiên khi lịch trùng.
- Sinh nhật do người dùng đặt và lưu riêng theo từng tài khoản Jira trên trình duyệt. Nghỉ mát áp dụng theo khoảng ngày được đặt.
- Mỗi chủ đề có hai hiệu ứng, xem trước trước khi lưu, công tắc chuyển động riêng và toàn app, hỗ trợ Giảm chuyển động của thiết bị. Tài nguyên giao diện có trong cache PWA.
- Không cần chạy migration mới.

---


# Quick Jira Log V1.38.6 — Visual QA

- Rà soát màn chính và taskbar. Giữ thứ tự, nhãn, vùng bấm và quy tắc ẩn thanh công cụ khi mở màn chức năng hoặc form.
- Chỉnh điểm tràn chữ ở thẻ Tra cứu, dòng Subtask trong Chi tiết và số liệu dài trên thẻ thành viên. Giữ quy tắc cắt tên và vùng hiển thị hiện có.
- Cải thiện khả năng tiếp cận thanh nút Logwork khi cuộn. Trên mobile, popup xác nhận bám theo vùng nhìn khi bàn phím mở. Phần tóm tắt được cuộn riêng nếu không đủ chỗ. **Hủy**, **Xác nhận** và **Log & Next** giữ thứ tự hiện có.
- Giới hạn độ rộng nhãn trên block lịch ngắn để mã và nhãn trạng thái cùng có chỗ hiển thị. Giữ trục giờ, khung lịch, thao tác kéo, chỉnh thời lượng và xác nhận theo V1.38.5.
- Kiểm tra tính nhất quán màu biểu đồ và chú giải. Giữ công thức, bộ lọc và luồng **Tổng hợp → Tuần → Sub-task Type**.

---

# Quick Jira Log V1.38.5 — Calendar & Reports Polish

- Đổi nhãn **Worklog đã log** thành **Lịch** trên thanh công cụ PC, taskbar mobile và tiêu đề màn lịch. Sau khi ghi lịch nháp, tiêu đề trở lại **Lịch**.
- Tăng tương phản trục giờ, vạch chia và ngày hiện tại. Dùng màu kèm nhãn **Đã log**, **Chưa log** hoặc **Chưa lưu**. Trạng thái cần kiểm tra có nhãn riêng. Lưới giờ và thao tác kéo, chỉnh thời lượng, xác nhận giữ theo V1.38.4.
- **Tổng hợp → Tuần** giữ vị trí mở từ taskbar và thao tác xem chi tiết theo Sub-task Type. Màu Giờ thường, OT và Chưa rõ đồng bộ giữa cột biểu đồ và chú giải.
- Làm rõ tên thành viên, số thứ tự, giờ và man-days trong Thống kê dự án. Số liệu dùng chữ số độ rộng đều.
- Trạng thái tải, trống, tạm tính và lỗi dùng màu và nội dung giải thích. Bộ lọc, công thức và API giữ theo bản nền.

---

# Quick Jira Log V1.38.4 — Jira Cards & Forms Polish

- Tăng tương phản của mã Jira và tên công việc trong Tra cứu. Thông tin dự án, người phụ trách và dòng phụ dùng màu chữ phụ. Vẫn áp dụng quy tắc hiển thị tên dài hiện có.
- Đồng bộ kiểu chữ và nhãn trạng thái giữa Tra cứu và Chi tiết. Jira Done dùng sắc xanh lá, nhóm In Progress dùng xanh dương. Nhãn chữ và vị trí giữ theo bố cục V1.38.3.
- Form Logwork đồng bộ ô ngày, thời lượng, OT và mô tả. Viền focus rõ hơn. Hiện lỗi cạnh ô ngày, thời lượng hoặc mô tả. Mô tả chỉ có khoảng trắng được báo ngay trước bước xác nhận, phù hợp với điều kiện hiện có của máy chủ.
- Nút gửi đang xử lý có nhãn và trạng thái trợ năng riêng. Hủy, Xác nhận, Log Work và Log & Next giữ vị trí và trình tự thao tác.

---

# Quick Jira Log V1.38.3 — Home & Toolbar Polish

- Màn chính làm nổi số giờ thường hôm nay và tuần này. Các nhãn kỳ, mục tiêu và số giờ còn thiếu dễ phân biệt hơn.
- Rãnh thanh tiến độ và phần đã log dùng màu theo giao diện sáng/tối. Giữ cách tính và các nhãn hiện có, gồm thông báo cuối tuần và dữ liệu tạm tính.
- Thẻ giờ, trạng thái tài khoản và danh sách Subtask dùng viền dịu hơn và bóng nhẹ. Thanh công cụ dùng cùng màu icon, nét và độ tương phản nhãn.
- Giữ bố cục, thứ tự nút, vùng bấm và quy tắc hiện taskbar của V1.38.2. Vào **Tổng hợp → Tuần** từ taskbar để xem giờ thường, OT, tổng giờ và phân bổ theo Sub-task Type.

---

# Quick Jira Log V1.38.2 — Visual Foundation

- Đồng bộ bảng màu sáng/tối cho nền, thẻ, popup, ô nhập, chữ và viền. Các nhãn trạng thái hiện có dùng chung màu thành công, cảnh báo, lỗi và đang thực hiện.
- Chuẩn hóa màu và độ đậm của tiêu đề, mã Jira, tên Subtask và chữ phụ. Số giờ trong dashboard, form, lịch và báo cáo dùng chữ số có độ rộng đều.
- Dùng màu viền theo nền, độ bo theo nhóm thẻ và nút, bóng nhẹ cho popup. Các icon nét của thanh công cụ và hộp thoại dùng chung độ dày nét trong vùng bấm hiện tại.
- Đồng bộ màu rê chuột, màu nhấn, viền focus bằng bàn phím và màu nút vô hiệu hóa.
- Bố cục, vùng bấm, luồng và quy tắc ẩn taskbar lấy theo V1.38.1. **Tổng hợp → Tuần** vẫn mở trực tiếp từ taskbar để xem giờ thường, OT và Sub-task Type.

---

# Quick Jira Log V1.38.1 — Original Toolbar & Personal Summary

- Khôi phục bố cục PC và mobile theo V1.37.7. Trên mobile, taskbar ở màn hình chính gồm **Tra cứu**, **Dự án**, **Tổng hợp** và **Worklog đã log**. Trên PC, các nút nằm lại ở cụm công cụ trên đầu màn hình chính.
- **Tổng hợp** mở lại từ thanh công cụ, hiển thị tổng giờ cá nhân theo tuần hoặc tháng, giờ thường, OT, phân bổ theo dự án và **Sub-task Type**. Có thể mở chi tiết từng loại để xem worklog.
- Thanh công cụ của màn hình chính được ẩn khi mở màn chức năng hoặc form chỉnh sửa. Đóng màn hoặc form sẽ thấy thanh công cụ trở lại.
- Phần làm mới giao diện áp dụng cho màu, kiểu chữ, viền và trạng thái focus. Giữ trạng thái Tra cứu, Lịch và Thống kê trong phiên.

---

# Quick Jira Log V1.38.0 — Design System & Navigation

- Điều hướng giữa **Tổng quan, Tra cứu, Lịch và Thống kê**. Thanh điều hướng nằm trên ở PC, nằm dưới ở mobile, đánh dấu màn hiện tại. Trên mobile, mở **Cài đặt và công cụ** để vào **Tổng hợp giờ & Overtime**.
- Tổng quan, Tra cứu và Logwork dùng chung kiểu tiêu đề, màu sáng/tối, viền, ô nhập và focus. Tên Subtask dài xuống dòng. Kết quả Tra cứu hiển thị điều kiện lọc đang dùng, trạng thái tải, rỗng và lỗi.
- Bộ lọc Tra cứu trên PC mở trong panel. Trên mobile, bottom sheet có vùng cuộn, **Hủy** hoàn lại lựa chọn cũ và **Áp dụng** thực hiện tìm kiếm.
- Form Logwork tách vùng cuộn khỏi thanh hành động. **Hủy** ở trái, **Xác nhận** ở phải. Trên mobile, chiều cao form và hộp xác nhận bám theo vùng nhìn khi bàn phím mở. **Log & Next** vẫn có ở form log đơn thông thường.
- Giữ từ khóa, bộ lọc và vị trí cuộn của kết quả Tra cứu, ngày và kiểu xem Lịch, dự án và kỳ Thống kê trong phiên. Luồng lịch nháp vẫn yêu cầu xử lý bản nháp trước khi chuyển sang màn khác.

**Không cần chạy migration mới.**

---

# Quick Jira Log V1.37.7 — Faster Bulk Preview

- **Log tất cả → Lịch sắp log** mở ngay sau khi đối chiếu xong giờ đã log. Các khung đã xác minh xuất hiện dưới nhãn **ĐÃ LOG**, sau đó bổ sung mã, mô tả và phân loại OT trong nền.
- Dò issue của người dùng bằng một truy vấn JQL theo khoảng tuần thay cho bảy truy vấn theo ngày. Nếu truy vấn khoảng tuần lỗi hoặc bị cắt kết quả, máy chủ quay lại dò từng ngày. Dùng chung kết quả đọc worklog theo issue trong lần đối chiếu và giới hạn tối đa 12 lượt đọc issue đồng thời.
- Lịch tuần tiếp tục hiển thị đủ bảy ngày. Chế độ Theo tuần chỉ phân bổ vào thứ Hai đến thứ Sáu. Bước **Xác nhận log** vẫn đối chiếu dữ liệu mới và máy chủ kiểm tra lại vị trí chính xác trước khi ghi Jira.

**Không cần chạy migration mới.**

---

# V1.37.6 — Member Man-days & Ranking

- **Thống kê dự án → thẻ thành viên** hiển thị Man-days ở góc dưới bên phải, sau phần phân loại giờ.
- Man-days bằng tổng giây đã log của thành viên trong kỳ chia 28.800, gồm giờ thường, OT và giờ chưa xác định OT. Hiển thị tối đa hai chữ số thập phân theo định dạng tiếng Việt. Ví dụ 8h thường + 2h OT = 1,25 Man-days.
- Số thứ tự đứng trước tên và bắt đầu từ 1 theo danh sách đang hiển thị. Với **Giờ đã log**, người có nhiều giờ nhất đứng đầu. Số thứ tự cập nhật khi đổi sang Subtask đã log, Tên thành viên hoặc lọc một thành viên.

**Không cần chạy migration mới.**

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

# V1.37.4 — Desktop Bulk Workspace — 2026-11-03

- Thay các lớp CSS bulk desktop cũ chồng nhau bằng một nhóm quy tắc trong desktop-workspace.css. Giữ nguyên toàn bộ quy tắc Tra cứu/form khác và media mobile.
- Hộp thoại nhiều thẻ dùng chiều cao/chiều rộng cửa sổ với lề nhỏ; form/list flex:1, header/footer cố định. Compact hàng điều khiển và dải capacity; cửa sổ thấp dùng nhãn ngày nằm cạnh ô ngày.
- bulk-desktop-grid.js đọc list.clientHeight, dùng offsetHeight cho header/footer khung ít thẻ, quan sát ResizeObserver cả list/header/footer và tránh đo transform animation. Tối đa 6 thẻ đồng chiều cao; cập nhật theo viewport/progress/nội dung.
- PC TimeSpent cùng hàng ô nhập, summary mô tả giảm padding; giữ cuộn, mở mô tả/OT và màu thẻ từ V1.37.3. API/ghi dữ liệu không đổi.
- Thêm browser bulk-desktop-space.cjs và script npm run test:bulk-space; cập nhật version/PWA/tài liệu. Không cần chạy migration mới.

---

# V1.37.3 — Desktop Bulk Scroll & Card Clarity — 2026-11-03

- Sửa wheel guard PC trong app.js: chuyển cuộn dọc toàn hộp thoại Log tất cả đến bulkItems thay vì chặn ở header/footer hoặc kẹt trong bulk-item-fields. Giữ native scroll cho mô tả/OT mở, chuyển sang danh sách khi tới mép; chuẩn hóa delta pixel/line/page, giữ Ctrl/Cmd-wheel và modal con.
- desktop-workspace.css: chỉ từ 900px, tăng phân biệt thẻ bằng nền/viền/bóng/nét nhấn, hover/focus tĩnh, hỗ trợ sáng/tối. Không đổi chiều cao thẻ hoặc khoảng cách lưới/mobile.
- Thêm regression browser bulk-desktop-scroll.cjs, script npm run test:bulk-scroll, cập nhật version/PWA/tài liệu. Không đổi API/dependency/DB. Không cần chạy migration mới.

---

# Quick Jira Log V1.37.2 — Working Tree Search & Desktop Lookup

## Sửa tìm kiếm Working Tree

- Một lần bấm Tìm hoặc nhập từ khóa (đợi 350ms) sẽ tự đọc tiếp toàn bộ các trang trong phạm vi đã chọn, cộng dồn kết quả. Áp dụng danh sách Epic, Story/Task/Bug và danh sách trong Epic.
- Tìm một phần mã hoặc tên, không phân biệt hoa/thường và dấu tiếng Việt. Nhiều từ được tìm đồng thời, không bắt buộc đúng thứ tự. Đây là tìm chứa nội dung, chưa có sửa lỗi gõ sai chính tả.
- Sửa hai lỗi: server dừng ở trang đầu có kết quả và ghi đè kết quả của trang trước; giao diện chờ người dùng bấm tìm tiếp thay vì tự đọc hết.
- Mỗi lượt API quét tối đa 5 trang Jira × 25 dòng, có thời hạn xử lý; trình duyệt tiếp tục theo cursor đến hết. Không kéo một truy vấn server dài vượt thời gian hosting. Cursor của Working Tree không dùng giới hạn 10.000 dòng của Tra cứu thường.
- Hiển thị số kết quả và X/Y dòng nguồn đã đọc. Lỗi giữa chừng giữ kết quả đã tìm, ghi rõ Chưa đọc hết và có Thử lại từ trang lỗi. Không báo hết kết quả khi chưa quét xong.
- Đổi từ khóa, Project, bộ lọc, tài khoản hoặc đóng/chuyển khỏi Working Tree sẽ hủy lượt tìm cũ hoặc bỏ qua kết quả cũ. Không trộn kết quả giữa hai điều kiện/tài khoản.
- Duyệt không nhập từ khóa vẫn giữ Tải thêm để tránh tự tải hết dự án khi chỉ đang duyệt. Với tìm kiếm có từ khóa, app tự đọc tiếp, không cần bấm Tìm lại.
- Quan hệ Epic Link, quyền Jira, bộ lọc Status/Assignee, ghim, tạo Subtask và các luồng logwork giữ nguyên.

## Giao diện PC

- CSS riêng `desktop-lookup.css`, chỉ từ 900px. Không áp dụng stylesheet mới trên mobile.
- Tra cứu gần trọn màn hình, nhóm Tìm / Filter Jira / Working Tree cùng hàng tiêu đề; bộ lọc Tìm mặc định thu gọn, vẫn hiện số điều kiện đang áp dụng.
- Thu gọn form Project/từ khóa/phạm vi, Filter Jira, khu ghim và lịch sử vừa xem; ẩn lịch sử vừa xem trên PC khi đã có kết quả. Các bộ lọc vẫn mở được đầy đủ.
- Danh sách dùng 2/3/4 cột theo màn hình; thẻ gọn, tên tối đa 2 dòng trên PC và có tooltip xem đủ. Chỉ vùng kết quả cuộn, không bị co thành khung nhỏ.
- Mở Epic trong khung lớn với bộ lọc thu gọn, giữ nút tạo công việc đúng Epic và + tạo Subtask trên từng công việc. Chi tiết công việc PC rộng hơn, nhóm thông tin 4 cột; giữ luồng sửa/tạo/xem ảnh hiện có.
- Các nút tìm/input/select giữ kích thước và màu hiện có.

## Cách dùng

Chọn Project và phạm vi → nhập một phần mã/tên, ví dụ `QUAN ho SO` → đợi danh sách tự tìm và tiếp tục đọc các trang. Có thể bấm Tìm/Enter ngay. Theo dõi dòng Đang tìm / Đã tìm xong; nếu Jira lỗi, bấm Thử lại để đọc tiếp phần còn thiếu.

Khi không nhập từ khóa, bấm Tìm để duyệt và dùng Tải thêm khi cần. Dự án lớn có thể cần thời gian để quét toàn bộ; kết quả chỉ gồm công việc tài khoản được phép xem, không suy luận quan hệ BigPicture ngoài Epic Link.

## Nâng cấp và kiểm tra

- File bàn giao: `Quick Jira Log V1.37.2 — Working Tree Search & Desktop Lookup.zip`.
- Dựa trên ZIP V1.37.1 Boss gửi. Không đổi dependency runtime hoặc biến môi trường. **Không cần chạy migration mới.**
- Triển khai toàn bộ source theo phần hướng dẫn bên dưới, Node 24; PWA nhận V1.37.2 và tải stylesheet desktop mới. Có thể rollback bằng ZIP V1.37.1, không cần xóa dữ liệu.
- Source đã xây dựng; chưa push GitHub/deploy. Kiểm tra API/browser dùng dữ liệu Jira mô phỏng, chưa xác minh Jira công ty và iPhone/Safari vật lý. Xem TESTING.md.

## Phiên bản tiếp theo — đề xuất, chưa xây dựng

**V1.38.0 — Logwork từ Tra cứu:** chọn nhiều Subtask đủ điều kiện rồi chuyển sang Log tất cả hiện có, xem trước lịch và xác nhận trước ghi Jira.

---

# V1.37.1 — Thống kê dự án: Hiệu chỉnh block chỉ số

- Khôi phục nền KPI như trước V1.37.0: xanh nhạt theo primary-soft ở giao diện sáng, #1b3555 ở giao diện tối, áp dụng cả bốn block.
- Mobile dưới 900px hiển thị nhãn thành hai dòng: Ngày / (Man-days); không tách riêng chữ days.
- Giá trị thập phân được phép xuống dòng sau dấu phẩy, toàn bộ phần thập phân luôn đi cùng nhau. Ví dụ 1.202,95 → dòng trên 1.202, và dòng dưới 95 nếu không đủ chỗ; đủ rộng thì vẫn một dòng.
- Không mất/làm tròn thêm chữ số. Nếu riêng phần nguyên quá dài so với block, co cỡ chữ vừa đủ cho phần nguyên; tự tính lại khi thay đổi chiều rộng. Giữ bốn block cùng hàng.
- Không đổi thuật toán, API, dữ liệu thống kê, quyền Jira, logwork hoặc OT.

Nâng cấp: triển khai toàn bộ source như README với Node 24; PWA sẽ nhận V1.37.1. Không đổi biến môi trường/DB/dependency. Có thể rollback bằng source V1.37.0. Chưa push/deploy.

Kiểm tra: 50 bộ nghiệp vụ/API, browser thống kê 1440/390/320/844px (sáng/tối, màu nền, hai dòng nhãn, số 1.202,95 / 12.345.678,95 / 0,05 / 1.202,9 / số nguyên, không tràn block, giữ phần thập phân), hồi quy các luồng thống kê và native PWA live-update. Jira dùng dữ liệu mô phỏng; chưa xác minh Jira công ty hoặc iPhone/Safari vật lý.

Đề xuất kế tiếp vẫn là V1.38.0 — Logwork từ Tra cứu: chọn nhiều Subtask rồi chuyển sang Log tất cả hiện có. Chưa xây dựng.

---

# V1.37.0 — Thống kê dự án: Man-days & mốc log đầu tiên

## Đã bổ sung

- Bốn block cùng hàng: Tổng giờ, Ngày (Man-days), Thành viên có log, Subtask. Đổi tên “Subtask duy nhất” thành “Subtask”; vẫn đếm số mã Subtask khác nhau, không cộng trùng theo người.
- Man-days = tổng giây worklog trong kỳ / 28.800. Bao gồm giờ thường và OT như Tổng giờ; hiển thị tối đa 2 số thập phân, tính từ giây gốc. Ví dụ 16h = 2 Man-days. Không phải số ngày lịch hoặc ngày có phát sinh worklog.
- Ô Thành viên cho phép nhập tên/tài khoản, tìm không dấu và chọn gợi ý. Chỉ tìm thành viên có worklog trong kết quả đang xem, không tự thêm người không có log. Chọn Tất cả hoặc nút × để xóa lọc. Hỗ trợ bàn phím ↑/↓, Enter, Escape.
- Mốc Log Subtask đầu tiên gồm ngày giờ Việt Nam, người ghi worklog, mã Subtask mở Jira. Dùng thời điểm `worklog.started`, không dùng ngày tạo Subtask hay ngày nhập bản ghi.
- Mốc lấy trên toàn thời gian của phạm vi Một dự án/Tất cả dự án đã áp dụng, không bị giới hạn bởi kỳ thống kê hoặc thành viên đang lọc. Khi xem tất cả dự án, đây là mốc sớm nhất chung trong phạm vi đó; muốn mốc riêng từng dự án hãy chọn Một dự án.
- Giữ mốc đầu tiên từ các trang worklog đã đọc, kể cả trang không có worklog trong kỳ. So sánh thời điểm thực theo múi giờ, không so sánh chuỗi ISO. Bỏ qua Story/Task/Bug khi tìm mốc, dù giờ của chúng vẫn được cộng vào Tổng giờ.
- Giữ toàn bộ kết quả/tiến độ/mốc đầu tiên qua checkpoint tải nền. Checkpoint từ bản cũ chưa có mốc sẽ hiển thị “Cập nhật thống kê để xác định mốc log đầu tiên”; bấm Xem thống kê để đọc lại. Không tự dùng mốc đầu kỳ thay thế.
- Chuẩn hóa input/select 44px, viền, khoảng cách, focus, mũi tên chọn và màu nút; hàng Thành viên/Sắp xếp/Mốc log rộng đầy đủ trên PC. Mobile thu gọn theo chiều rộng, 4 KPI cùng hàng; gợi ý có cuộn và chọn phía trên/dưới theo khoảng trống. Hỗ trợ sáng/tối.

## Cách dùng

1. Mở Thống kê dự án, chọn phạm vi/dự án/kỳ và bấm Xem thống kê.
2. Đọc Man-days cạnh Tổng giờ. Nhập tên hoặc tài khoản vào Thành viên rồi chọn gợi ý để lọc danh sách đã tải.
3. Xem mốc Log Subtask đầu tiên bên cạnh bộ lọc trên PC; trên mobile nằm ngay dưới cùng nhóm. Đổi tháng/năm không đổi mốc toàn thời gian nếu dữ liệu Jira không đổi.

## Độ chính xác và giới hạn

Mốc chỉ phản ánh worklog Subtask còn tồn tại và tài khoản hiện tại có quyền xem. Không thể kết luận đây là ngày khởi động chính thức của dự án nếu có dữ liệu bị xóa, ẩn hoặc được ghi lùi ngày. Thiếu trang, lỗi quyền hoặc danh sách thay đổi khi tải sẽ ghi “Tạm tính”; dùng Thử lại phần lỗi/Xem thống kê để đối chiếu. Lỗi đối chiếu OT không tự làm thay đổi ngày worklog gốc.

Không tăng số lượt đọc Jira để tìm mốc: tái sử dụng quy trình đọc worklog có phân trang hiện hữu, giữ một bản ghi sớm nhất cho mỗi issue. Tìm thành viên chạy trên kết quả đã tải, không gọi thêm API nhân sự. Không thay đổi luồng ghi/sửa/xóa logwork, OT, lịch và Working Tree; không đổi DB, dependency runtime hay biến môi trường.

## Nâng cấp

Giải nén, triển khai toàn bộ source theo README với Node 24. Khi PWA báo V1.37.0, bấm Cập nhật. Source chưa push/deploy. Có thể quay lại source V1.36.0; không cần reset dữ liệu. Chạy lại thống kê nếu đang xem checkpoint được tạo trước bản này.

## Kiểm tra

Xem TESTING.md: unit/API, phân trang/múi giờ, browser PC/mobile/sáng/tối, tải nền/khôi phục và cập nhật PWA. API Jira dùng dữ liệu mô phỏng; chưa xác minh Jira công ty và iPhone/Safari vật lý.

## Đề xuất tiếp theo — chưa xây dựng

V1.38.0 — Logwork từ Tra cứu: chọn nhiều Subtask đủ điều kiện rồi chuyển sang luồng Log tất cả hiện có, xem trước và xác nhận. Đề xuất cũ mang số V1.37.0 được chuyển thành V1.38.0; không nằm trong bản nâng cấp thống kê này.


---

# V1.36.0 — Working Tree: Truy cập nhanh

## Chức năng
- Icon ☆/★ ghim/bỏ ghim Epic, Story, Task, Bug từ danh sách Working Tree và chi tiết công việc. Mục Đã ghim dạng thẻ gọn, thu gọn được, có icon loại và Status. Không ghim Subtask trong bản này. Tối đa 30 mục/tài khoản/thiết bị.
- Bấm Epic ghim mở danh sách con; Story/Task/Bug ghim mở chi tiết để tiếp tục tạo Subtask bằng luồng hiện có. Đọc lại quyền/thông tin công việc trên Jira trước khi mở mục ghim/tiếp tục; ghim không cấp thêm quyền truy cập.
- Nhớ Project, phạm vi, từ khóa và vị trí cuộn trong danh sách gốc; nhớ Epic gần nhất, từ khóa, Status/Assignee và vị trí cuộn trong Epic. Khi đóng chi tiết, danh sách và vị trí vẫn giữ nguyên.
- Sau tải lại app, mở Working Tree tự tải lại danh sách Project gần nhất. Bấm Tiếp tục · EPIC-KEY để mở lại Epic gần nhất, không tự mở modal khi vào app.
- Khôi phục phân trang tối đa 10 trang đã xem (250 công việc) mỗi danh sách để tránh tải lại quá nhiều khi vừa vào app. Vị trí có thể dịch chuyển nếu Jira thay đổi dữ liệu hoặc vượt phạm vi khôi phục này. Dữ liệu danh sách lấy mới từ Jira, không lưu toàn bộ task/description/worklog.
- Bộ lọc thu gọn trong Epic: Status, Assignee (Tất cả/Tôi/Chưa được giao/Chọn người khác). Chọn người từ kết quả Jira. Hiển thị điều kiện đang áp dụng và nút Xóa lọc. Không tự focus ô nhập khi mở.
- Lọc Status/Assignee bằng JQL phía Jira, giữ đúng quan hệ Epic Link và hỗ trợ công việc khác Project thuộc cùng Epic; kết hợp tìm gần đúng mã/tên và phân trang. Không lọc riêng những mục đã tải về.
- Ghim/vị trí lưu localStorage theo username, có kiểm tra và giới hạn dữ liệu. Không lưu mật khẩu/token, không đồng bộ ghim điện thoại-PC, không thêm database. Khi trình duyệt chặn lưu, thông báo và giữ trong phiên. Đăng xuất đổi tài khoản xóa trạng thái đang hiển thị nhưng giữ tùy chọn riêng của từng tài khoản trên thiết bị.

## Hướng dẫn
Working Tree → chọn Project → Tìm → ☆ trên Epic hoặc Story để ghim. Mở mục trong Đã ghim để đi thẳng vào danh sách/chi tiết. Trong Epic, mở Bộ lọc rồi chọn Status/Assignee; xóa lọc để quay lại toàn bộ danh sách. Đóng/mở app → Working Tree → Tiếp tục để quay lại Epic trước đó.

## Nâng cấp / triển khai
Không đổi dependency runtime, DB hoặc biến môi trường. Node 24; `npm test`; kiểm tra UI `npm run test:tree-quick` khi đã cài Playwright/Chromium. Deploy như README phía dưới; PWA báo V1.36.0 thì Cập nhật. Chưa push/deploy trong lần bàn giao. Rollback bằng source V1.35.8; tùy chọn mới nằm riêng namespace và không ảnh hưởng logwork cũ.

## Kiểm tra
Xem TESTING.md. Jira/API được mô phỏng; chưa xác minh Jira công ty hoặc iPhone/Safari vật lý. Giữ nguyên logwork, OT, kéo thả/lưu lịch và luồng tạo công việc/Subtask.

## Đề xuất tiếp theo — chưa xây dựng
V1.37.0 — Logwork từ Tra cứu: chọn nhiều Subtask đủ điều kiện trong kết quả/chi tiết rồi chuyển sang Log tất cả hiện có, giữ xem trước và xác nhận. Chỉ triển khai khi Boss chọn.

---

# V1.35.8 — Tra cứu đồng nhất & chi tiết Jira

## Chức năng
- Nút thực thi tìm kiếm cùng label Tìm, chiều cao 44px, rộng 72px, cùng nền xanh/chữ trắng. Ô input/select đơn cùng chiều cao 44px trong Tra cứu, Epic và form Jira; textarea/checkbox/radio/thanh zoom giữ kiểu phù hợp. Nút mở bộ lọc vẫn là icon để phân biệt với tìm kiếm.
- Nút + trong Epic giữ vùng bấm 44px, dấu + SVG giảm từ 28 xuống 20px, nét mảnh hơn, không gửi form tìm kiếm.
- Chi tiết Story/Task/Bug/Subtask có Project, Type, Status, Assignee, Reporter, Priority, Created, Updated. Reporter/Created lấy từ Jira; không có dữ liệu hiển thị —.
- Type dùng bộ icon Jira chung. Priority dùng icon thực tế từ REST priority theo ID; tải ảnh qua proxy cố định Jira, kiểm tra định dạng/dung lượng/SVG như icon loại. Có icon dự phòng khi Jira không trả icon. Không đoán ID theo tên.
- Xem ảnh gốc: ảnh <=3 MB dùng nguyên tệp. Ảnh lớn tới 20 MB tải từng phần 2 MB, ghép trên thiết bị rồi xem/zoom ảnh gốc. Server xác minh tệp thuộc issue hiện tại, đúng Content-Range và độ dài, không nhận URL tùy ý. Jira không hỗ trợ Range hoặc ảnh >20 MB thì dùng ảnh xem trước và thông báo mở Jira để xem gốc.
- Zoom điều chỉnh kích thước raster hiển thị, tránh phóng lớn bitmap đã thu nhỏ bằng scale; giữ kéo/pinch/zoom cũ. Đóng/đổi ảnh hủy tải và thu hồi blob URL. Không thể tạo thêm chi tiết nếu ảnh gốc đã mờ.
- Upload và tải xuống thường vẫn giữ giới hạn 3 MB; không thay đổi luồng logwork, Epic Link hoặc phân quyền.

## Nâng cấp
Không thêm dependency, DB, biến môi trường. Node 24: npm test. Deploy như README phía dưới; PWA báo V1.35.8 thì cập nhật. Chưa push/deploy. Quay lại bằng source V1.35.7 nếu cần.

## Kiểm tra và giới hạn
Xem TESTING.md. API Jira được mô phỏng; chưa kiểm chứng trực tiếp Jira công ty/iPhone vật lý. Ảnh lớn cần Jira hỗ trợ HTTP Range, nếu không có sẽ báo rõ thay vì báo đang xem bản gốc.

## Đề xuất tiếp theo — chưa xây dựng
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story thường dùng khi Boss chọn triển khai.

---

# V1.35.7 — Đồng nhất nút tìm kiếm

- Nút Tìm trong Working Tree/Epic và Tìm filter dùng nền xanh #2164ca, chữ trắng như nút Logwork. Nút tìm người phụ trách, Reporter, công việc cha cũng dùng cùng kiểu primary.
- Màu hành động tách khỏi màu chữ nhấn/accent: theme tối không làm nút Tìm chuyển thành xanh nhạt. Hover #1953ad; giữ trạng thái disabled/focus hiện có.
- Chuyển + tạo công việc trong Epic từ header xuống cùng hàng tìm kiếm, ngay sau nút Tìm. Nút type=button, không gửi tìm kiếm. Dấu + SVG 28px, vùng bấm tối thiểu 44px; có nhãn đọc màn hình.
- Giữ nguyên liên kết Epic, quyền Jira, luồng logwork, progress và dữ liệu. Không thêm API, dependency, biến môi trường/database.

## Nâng cấp
Deploy source như hướng dẫn README phía dưới. PWA báo V1.35.7 thì bấm Cập nhật. Chưa push/deploy. Có thể quay lại source V1.35.6.

## Kiểm tra
Kiểm tra giao diện sáng/tối và bố cục PC/mobile, Epic tạo công việc đúng ngữ cảnh, Working Tree và PWA update. Chi tiết trong TESTING.md. Không gọi Jira công ty hoặc thiết bị iPhone thật.

## Đề xuất tiếp theo — chưa xây dựng
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story thường dùng theo tài khoản khi Boss chọn xây dựng.

---

# V1.35.6 — Tiến trình log & tạo công việc theo Epic

## Thay đổi
- Log theo ngày/tuần từ lịch xem trước dùng popup tiến trình có thanh chạy và phần trăm, nhận các mốc xử lý từ API. Không giả lập phần trăm bằng thời gian. Có bước đối chiếu giờ trống, ghi Jira và tải lịch thật.
- Gộp các Subtask độc lập cùng ngày vào một lần gửi (tối đa 100 mục, giới hạn dung lượng nhóm); nhóm nháp xếp trùng vẫn giữ cùng phạm vi ghi/hoàn tác. Giảm số lần đối chiếu lặp, giữ kiểm tra giờ trống mới nhất trên server.
- Ghi thành công toàn bộ: đóng xác nhận, xóa nháp lịch, ẩn thanh xem trước/nút lưu, mở Worklog đã log và tải lại Jira. Đóng lịch không còn hỏi lưu nháp.
- Khi một nhóm lỗi hoặc mất phản hồi: không báo thành công toàn bộ; giữ phần chưa gửi. Nhóm chưa xác định kết quả bị khóa để tránh gửi trùng; cần kiểm tra Jira. Nếu ghi xong nhưng tải lịch thật lỗi, hiển thị lỗi tải, không quay lại nháp đã log.
- Vừa xem lưu thêm loại công việc theo từng tài khoản. Dữ liệu cũ chỉ có mã được bổ sung bằng một truy vấn giới hạn tối đa 10 mã khi mở Tra cứu; không gọi riêng từng công việc. Nếu Jira không cho đọc một mục, mục vẫn mở được nhưng không đoán loại.
- Bỏ nút + chung; trong Working Tree, chọn Epic rồi dùng + ở đầu popup để tạo Story/Task/Bug trực tiếp trong Epic đó. Giữ nút tạo Subtask ở công việc cha.
- Dự án cố định theo Epic; danh sách loại bỏ Epic/Subtask. Xem lại thể hiện Epic đích. Server xác minh Epic thật, cùng dự án, quyền Create Issues và Epic Link trên Create Screen; gán và đọc lại Epic Link sau tạo. Không gán bằng trường parent của Subtask, không hardcode customfield.
- Nếu Epic Link chưa có/không cho nhập trên Create Screen, app báo rõ và chưa gửi tạo; cần quản trị Jira cấu hình trường này. Không tạo công việc rời Epic âm thầm.
- Nút Tìm trong Epic nền xanh chữ trắng; nhãn Tra cứu thay Tra cứu Jira.

## Cài đặt / nâng cấp
Không đổi database, biến môi trường hay dependency runtime. Giải nén, chạy `npm test` với Node 24. Deploy source như README phía dưới; cập nhật PWA qua thông báo phiên bản mới. Chưa push/deploy trong lần bàn giao. Quay lại bằng source V1.35.5 nếu cần.

## Kiểm tra
Xem TESTING.md cho kết quả và giới hạn. Jira được mô phỏng trong test; chưa kiểm chứng trên Jira công ty/iPhone thật. Tốc độ thực tế còn phụ thuộc mạng và Jira; không cam kết số giây.

## Đề xuất kế tiếp — chưa xây dựng
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story và lọc nhanh khi Boss yêu cầu.

---

# V1.35.5 — Lưới Subtask đồng đều, tối đa 6 thẻ

## Thay đổi
Áp dụng riêng cho Log tất cả trên PC, từ source V1.35.4.
- Các thẻ trong lưới có cùng chiều rộng và chiều cao ở chế độ đang chọn, không phụ thuộc tên hoặc mô tả dài/ngắn. Nơi nhập giờ/OT và nút thao tác được căn đồng nhất.
- Tên Subtask tối đa 2 dòng, dài hơn rút gọn bằng “…”. Rê chuột vào tên để xem nội dung đầy đủ qua tooltip. Không cắt dữ liệu Summary hoặc Description khi gửi Jira.
- Màn hình từ 1280px có ít nhất 3 Subtask: 3 cột, tối đa 2 hàng đầy đủ trong khung nhìn. Bỏ chế độ 4 cột của bản trước. PC hẹp hơn dùng 2 cột, tối đa 3 hàng nếu đủ chiều cao. Màn hình thấp có thể hiển thị ít hơn để giữ vùng nhập và nút thao tác không tràn.
- Chiều cao thẻ/vùng lưới tự tính theo viewport, header, footer và chế độ Phân bổ tự động. Quá 6 Subtask tiếp tục cuộn danh sách để xem.
- Khi mở Sửa mô tả, phần nhập cuộn trong thẻ cố định; không kéo dài một thẻ làm lệch các thẻ khác. Vẫn sửa và gửi đầy đủ nội dung được nhập.
- Không đổi giao diện mobile hoặc luồng phân bổ, xem trước, xác nhận và ghi Jira.

## Kỹ thuật
- desktop-workspace.css: quy tắc thẻ đồng đều, rút gọn tiêu đề và vùng cuộn nội bộ riêng PC.
- bulk-desktop-grid.js: quan sát danh sách/header/footer, đổi chế độ và resize để tính số hàng phù hợp; giới hạn tối đa sáu thẻ đầy đủ trong khung. Không gọi API, không đổi draft logwork.
- PWA shell bổ sung module mới; version V1.35.5.

## Kiểm tra
- npm test: 48 bộ kiểm tra nghiệp vụ/API qua.
- npm run test:desktop-ui: các độ rộng PC 1920/1366/1024, tên ngắn xen tên dài; thẻ cùng kích thước, không quá 6 thẻ đầy đủ; 1920/1366 hiển thị đủ 6 với fixture nhiều mục. Mở mô tả và nhập nội dung không đổi chiều cao thẻ. Danh sách 40 mục cuộn nội bộ, footer trong khung.
- Mobile 390/320: bật/tắt stylesheet PC không thay đổi hình học popup.
- Browser batch-review: xem trước/chỉnh sửa/xác nhận với API mô phỏng ở 4 viewport. Browser live-update: cập nhật PWA.
- Chưa kiểm thử trực tiếp Jira công ty hoặc thiết bị iPhone/Safari thật.

## Triển khai
Không thêm database, biến môi trường hoặc dependency runtime. Deploy theo README và bấm Cập nhật khi PWA báo V1.35.5. Chưa push/deploy trong lần bàn giao. Có thể deploy lại V1.35.4 để quay lại.

## Đề xuất kế tiếp — chưa xây dựng
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story và lọc nhanh khi Boss yêu cầu.


---

# V1.35.4 — Mở rộng lưới Log tất cả trên PC

## Thay đổi
Chỉ điều chỉnh giao diện Log tất cả ở desktop (từ 900px), trên source V1.35.3 Boss cung cấp.
- Popup có từ 3 Subtask trên màn hình >=1280px mở rộng đến 1760px hoặc chiều rộng màn hình trừ 48px; từ 3 cột, thay vì hai thẻ rất rộng.
- Màn hình >=1800px và có ít nhất 4 Subtask: 4 cột; dưới 1280px vẫn hai cột dễ nhập.
- Tận dụng tối đa 94% chiều cao viewport khi cần. Ít Subtask vẫn co theo nội dung, tránh vùng trống cao không cần thiết.
- Giảm padding/khoảng cách thẻ, làm gọn nút bỏ dòng, nhãn TimeSpent, các nút giờ nhanh và phần sửa mô tả. Giữ vùng nhập giờ và toggle OT đủ lớn để thao tác.
- Header/footer gọn hơn, vùng ngày/tuần và nút xác nhận luôn trong khung; chỉ danh sách dài cuộn bên trong.
- Không thay đổi mobile, Working Tree, form Jira, API hoặc thuật toán log/phân bổ.

## Kiểm tra
- npm test: 48 bộ test nghiệp vụ/API qua.
- npm run test:desktop-ui: 1920×1080, 1366×768, 1024×768. Kiểm tra 3 thẻ nhập giờ thấy đủ ở màn hình >=1280px; 8 thẻ nhập giờ trong hai hàng không cuộn ở 1920×1080 với dữ liệu mô phỏng; 40 thẻ cuộn nội bộ, footer không tràn. Nội dung mô tả dài hoặc mở chi tiết có thể cần cuộn.
- Mobile 390×844 và 320×683: bật/tắt stylesheet desktop không thay đổi kích thước popup.
- Browser batch-review: kéo, sửa thời lượng, xác nhận và ghi dữ liệu kế hoạch mô phỏng; 4 viewport. Browser live-update: cập nhật PWA.
- Xem ảnh kiểm tra chế độ sáng/tối nội bộ; chưa kiểm tra trực tiếp Jira công ty hoặc Safari/iPhone thật.

## Nâng cấp
Không thêm biến môi trường, database hoặc dependency runtime. Deploy source theo README, bấm Cập nhật khi app thông báo V1.35.4. Chưa push/deploy trong lần bàn giao này. Có thể deploy lại V1.35.3 để quay lại.

## Kế tiếp — đề xuất, chưa xây dựng
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story và lọc nhanh khi Boss yêu cầu.


---

# V1.35.3 — Chuẩn hóa giao diện PC

## Nội dung
- Log tất cả: giới hạn chiều rộng 1120px, bỏ chiều cao cố định gần hết màn hình. Popup ngắn khi ít Subtask; danh sách dài cuộn trong vùng giới hạn, nút Hủy/Xem trước không giãn hết chiều ngang.
- Header Log tất cả: tiêu đề và số Subtask chung một dòng; chế độ/phân bổ tự động bên trái, ngày/tuần bên phải; progress giờ nhập thủ công dùng hàng riêng đủ rộng. Giữ hai cột thẻ Subtask và khoảng cách dễ đọc.
- Công việc Jira: workspace tối đa 1220px, nhóm thao tác có chiều rộng phù hợp PC, vùng tìm Working Tree trên một hàng; kết quả Epic hai cột.
- Popup Epic: co theo nội dung, tối đa 1060px, danh sách Story/Task/Bug hai cột với vùng cuộn riêng.
- Chi tiết công việc: khung tối đa 1080px, tab có độ rộng vừa nội dung; thông tin ba cột, Subtask hai cột, mô tả có giới hạn độ rộng đọc, footer gọn.
- Tạo/sửa: form tối đa 1000px, các trường ngắn chia hai cột; Summary và Description toàn hàng; editor và nội dung có vùng cuộn giới hạn. So sánh trước/sau hai cột, nút xác nhận vừa nội dung.
- Cập nhật nhanh/xác nhận: popup gọn theo nội dung. Thống kê dự án: thanh điều kiện linh hoạt, danh sách thành viên hai cột trên PC.

## Cách triển khai
Thay đổi giao diện nằm riêng trong desktop-workspace.css, toàn bộ áp dụng từ 900px trở lên. Không chỉnh CSS mobile, API, thuật toán phân bổ hoặc thao tác ghi Jira. Thêm stylesheet vào PWA shell và nâng version V1.35.3. Không thêm database, biến môi trường hoặc dependency runtime.

Deploy source theo README hiện có, sau đó bấm Cập nhật khi PWA thông báo. Có thể deploy lại source V1.35.2 để quay lại. Chưa push GitHub hoặc deploy trong lần bàn giao này.

## Kiểm tra
- npm test: 48 bộ kiểm tra nghiệp vụ/API.
- npm run test:desktop-ui: desktop 1920×1080, 1366×768, 1024×768; hai Subtask không tạo vùng trống toàn màn hình, 40 Subtask cuộn nội bộ, footer không tràn. Mobile 390×844 và 320×683 so sánh kích thước khi bật/tắt stylesheet desktop: không đổi.
- Browser Working Tree, tạo công việc, sửa Story/Task/Bug, Filter Jira, xem trước và log batch, thống kê dự án, cập nhật PWA.
- Kiểm tra ảnh PC mô phỏng; API test giả lập. Chưa kiểm thử trực tiếp Jira công ty hoặc Safari/iPhone vật lý.

## Đề xuất tiếp theo — chưa xây dựng
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story, lọc trạng thái/người phụ trách khi Boss chọn nâng cấp.


---

# V1.35.2 — Đồng nhất icon trong danh sách công việc

## Phạm vi
- Dùng chung icon cho Working Tree/danh sách trong Epic, kết quả tìm kiếm và Filter Jira, Subtask trong chi tiết, công việc cha gợi ý khi tạo Subtask, mục vừa xem.
- Bổ sung icon vào danh sách Subtask chờ log, Log tất cả, lịch sử worklog, danh sách công việc trong lịch dạng agenda, chi tiết Tổng hợp giờ và danh sách công việc theo thành viên trong Thống kê dự án.
- Không thêm icon loại công việc vào danh sách nhân sự, dự án, tệp đính kèm hoặc biểu đồ phân loại Sub-task Type (đây là các loại dữ liệu khác). Không thay đổi block của lưới lịch tuần.

## Cách hoạt động
- Thành phần jira-issue-icons.js/.css duy nhất thay cho renderer riêng của Working Tree. Tất cả dùng cùng kích thước, vị trí và bộ icon dự phòng.
- Ưu tiên icon từ Jira theo issueTypeId qua API đã bảo vệ; icon dùng chung được tải một lần mỗi loại trong phiên tài khoản, tối đa 4 yêu cầu đồng thời. Lỗi đọc icon không chặn danh sách.
- Cache và metadata của mục vừa xem chỉ giữ trong RAM, xóa khi đổi tài khoản. Không thêm dữ liệu đăng nhập vào localStorage.
- Nếu bản ghi cũ thiếu loại công việc, hiển thị icon trung tính “Chưa rõ loại công việc”, không đoán Story/Task. Mục vừa xem có thể dùng loại đã đọc trong cùng phiên; sau mở lại app có thể trung tính đến khi đọc lại chi tiết.
- API Subtask, lịch user khác và thống kê trả thêm tên/ID loại từ metadata sẵn có. Không đọc từng issue chỉ để lấy icon, không đổi cách tính giờ, OT hoặc số Subtask.
- SVG và nguồn ảnh tiếp tục dùng kiểm tra an toàn của V1.35.1.

## Kiểm tra
- npm test: 48 bộ kiểm tra nghiệp vụ/API hiện có.
- npm run test:icons-ui: icon đúng loại, dữ liệu thiếu dùng trung tính, nhãn an toàn, dùng chung cache, tối đa 4 lượt đọc, đổi tài khoản không dùng lại cache; bốn viewport 1440×900, 390×844, 320×683, 844×390.
- Browser hồi quy Working Tree, tìm kiếm, Filter Jira, tạo công việc, batch-review và cập nhật PWA.
- API giả lập cho QA; chưa kiểm thử trực tiếp Jira công ty và Safari/iPhone vật lý.

## Triển khai
Không thêm database/biến môi trường/dependency runtime. Deploy source theo README hiện có, cập nhật PWA lên V1.35.2. Có thể deploy lại V1.35.1 nếu muốn quay lại.

## Đề xuất tiếp theo (chưa xây dựng)
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story và lọc trạng thái/người phụ trách, chỉ triển khai khi Boss yêu cầu.


---

# V1.35.1 — Working Tree: Danh sách trong Epic

## Thay đổi
- Bấm thẻ Epic mở popup trên PC, bottom sheet gần toàn màn hình trên mobile; bỏ cơ chế xổ cây nhánh. Không tự mở bàn phím khi mở danh sách.
- Trong Epic có ô tìm riêng: nhập một phần mã hoặc tên, đợi 350ms hoặc bấm Tìm. Khớp không phân biệt hoa/thường, có dấu/không dấu; nhiều từ có thể ở các vị trí khác nhau trong mã/tên. Đây là tìm chứa từ, chưa là sửa lỗi gõ sai theo độ tương đồng.
- Ô tìm ở Working Tree cũng hỗ trợ tìm chứa từ trên mã/tên Epic hoặc Story/Task/Bug theo phạm vi đã chọn.
- Tìm trên các trang nguồn Jira, không chỉ lọc những thẻ đã tải. Mỗi lượt đọc tối đa 5 trang, 25 công việc/trang; khi chưa hết nguồn, nút Tìm tiếp trong danh sách cho biết còn dữ liệu cần đọc. Không coi số công việc nguồn là tổng kết quả khớp. Danh sách trong Epic vẫn bao gồm Story từ dự án khác khi liên kết Epic tương ứng.
- Hiển thị icon loại công việc: ưu tiên icon do Jira trả về qua API cùng nguồn app, có icon dự phòng phân biệt Epic/Story/Task/Bug/Subtask nếu không tải được. Đường dẫn ngoài Jira hoặc SVG có nội dung chủ động bị từ chối; icon không làm hỏng danh sách khi tải lỗi.
- Nút tạo công việc đổi thành + có title/aria-label; cùng hàng với Tìm kiếm | Filter Jira | Working Tree ở PC/mobile.
- Bấm công việc mở chi tiết hiện có; + ở thẻ mở form tạo Subtask đúng công việc cha. Đóng chi tiết/form quay lại danh sách Epic. Đóng Epic giữ danh sách ngoài và vị trí cuộn.
- Xóa dữ liệu cửa sổ Epic và bỏ phản hồi cũ khi đổi tài khoản; chặn cuộn xuyên nền khi mở popup.

## Triển khai
Không thêm database, biến môi trường hoặc dependency runtime. Deploy source như README hiện có. V1.35.1 cập nhật version PWA; bấm Cập nhật khi app báo bản mới. Có thể deploy lại ZIP V1.35.0 để quay lại.

## Kiểm tra
- npm test: 48 bộ kiểm tra nghiệp vụ/API, gồm partial code, tìm tên không dấu qua nhiều trang, phân trang nguồn, quyền, không ghi Jira, icon allowlist/bounded/SVG.
- Browser: Working Tree, jira-search, jira-filters, jira-create trên 1440×900, 390×844, 320×683, 844×390. Kiểm tra mở Epic/không bật bàn phím/tìm trong Epic/tạo đúng cha/đóng trở về/không tràn khung/cùng hàng nút +/reset tài khoản.
- Browser live-update: cập nhật PWA.
- QA dùng API mô phỏng, không ghi lên Jira thật. Chưa xác minh icon tùy chỉnh của Jira công ty hoặc Safari/iPhone vật lý. Quan hệ vẫn theo Epic Link Jira, không phải Box/WBS thủ công BigPicture.
- Lệnh: npm test; npm run test:tree-ui; npm run test:search-ui; npm run test:filters-ui; npm run test:create-ui; npm run test:update-live. Cần Playwright/Chromium riêng cho browser QA.

## Đề xuất tiếp theo — chưa xây dựng
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story, nhớ mục vừa duyệt theo tài khoản, lọc trạng thái/người phụ trách. Chỉ triển khai khi Boss yêu cầu.


---

# V1.35.0 — Working Tree (25/10/2026)
- Thêm duyệt dự án/Epic/Story/Task/Bug/Subtask, tìm kiếm và phân trang theo nhánh.
- Tạo Subtask đúng công việc cha bằng form hiện có; tải lại nhánh đã mở sau tạo xác nhận.
- Giữ cây khi xem chi tiết, bảo vệ trạng thái tài khoản, thử lại lỗi tại nhánh, responsive PC/mobile.
- API đọc cây dùng Epic Link/parent Jira; không mô phỏng cây thủ công BigPicture.
- Xem RELEASE_V1.35.0.md cho giới hạn xác minh và hướng dẫn.

# V1.34.7

- Stream tiến độ range day-audit theo discovery/issue/ngày; JSON compatibility giữ.
- Preview progress tăng đơn điệu theo server, hoàn tất100% sau render; gián đoạn/lỗi không mở preview thiếu dữ liệu.
- Lỗi403 streamed không báo100%;401 xử lý khi headers đã gửi.
- Lớp phủ lịch đã log preview45%.
- Thêm test stream phát progress trước kết quả, nhiều mức %, lỗi không giả thành công; UI thu thập % tăng và test màu45%.

# V1.34.6

- Icon i mở modal bằng hiệu ứng bay ra; X thu về i như Đã hiểu, không ghi checkbox khi X.
- Bỏ câu nhắc một Subtask/một ngày trong help; dùng nhãn Bật/Tắt Phân bổ tự động đầy đủ.
- Veil lịch đã log trong preview tăng55%; lịch thật thông thường không đổi.
- Multi-day audit tối đa7 ngày, shared read trong một request; không cache snapshot sang lần lưu, giữ fail-closed và stabilization fresh.
- Kiểm thử mới range audit7→1 GET worklog/issue, auth/validation/freshness/permission; cập nhật UI animation và màu/PWA.

# V1.34.5

- Lớp đen trong suốt28% phủ toàn block đã log ở preview, giữ hue/OT; không tác động lịch thật ngoài preview.
- Viết lại hướng dẫn theo ngày/tuần, auto/manual, ví dụ và bước review/xác nhận; nhắc một Subtask/một ngày ở đầu.
- Đã hiểu thu modal về i380ms, fade backdrop, trả focus; có giảm chuyển động, hủy khi đóng/đổi tài khoản và chống bấm lặp.
- Giữ ghi nhớ hướng dẫn theo tài khoản/thiết bị; giữ nguyên allocator, swap lịch thật và guard nháp-vs-thật.
- Version/cache/PWA1.34.5; cập nhật test UI màu/animation/hướng dẫn và hồi quy.

# V1.34.4

- Giữ palette gốc của lịch đã log, phủ nền nhẹ thay nền đen/xám; chữ rõ.
- Chỉ cho swap/overlap giữa nháp chưa ghi; cấm chạm giờ đã log ở UI và API.
- Gom các nháp chồng giờ vào cùng request/rollback scope, giữ replay/partial/unknown theo nhóm.
- Hướng dẫn5 bước + ví dụ tuần, tự mở khi vào Log tất cả.
- Checkbox Không hiện lại theo tài khoản trên thiết bị; chỉ commit sau Đã hiểu, X/Escape không commit; i mở lại được.
- Thêm kiểm thử account switch/reload/storage failure, màu light/dark/OT và guard fresh Jira.

# V1.34.3

- Khoảng tuần hiển thị trong ô chọn, chọn qua native calendar ngày.
- Icon i và modal hướng dẫn phân bổ tự động/ngày/tuần/chỉnh lịch.
- Nút Đang xử lý không lặp %, progress giữ %.
- Sửa dấu ngang resize trên block khi nhấn giữ/edit mode.
- Day allocation giữ một ngày ban đầu; preview load cả7 ngày và cho chuyển ngày trong tuần, lưu đúng target.date.
- Worklog cũ có nhãn Đã log, nền disable, không sửa/xóa; vẫn giữ cảnh báo xếp trùng.
- Đọc lịch sử song song với audit, bounded2 lanes; fresh guard ngày đích trước ghi, backend giữ nguyên.
- Thêm browser test ngày20→21, readonly logs, inline week/help/handle và progress.

# V1.34.2

- Nút Xem trước logwork, trạng thái Đang xử lý và progress theo %.
- Chọn tuần qua calendar ngày, app tự xác định và hiển thị khoảng tuần.
- Resize theo nhóm split, kéo cả ngày tự bỏ giờ nghỉ, thu ngắn có thể gom lại.
- Bỏ Subtask khỏi lượt review, không xóa issue/Jira thật.
- Đổi chỗ nhóm nhiều block và hai nhóm 8h đã tách sáng/chiều.
- Xếp trùng chỉ sau cảnh báo; ghi exact-plan có chấp nhận rõ, giữ guard legacy và quyền Jira.
- Giờ trống tính theo union khi có chồng thời gian; tổng worklog vẫn cộng từng dòng.
- Bổ sung pure review planner và tests API/browser; không thêm runtime dependency.

# V1.34.1

- Radio Theo ngày/Theo tuần; chọn tuần qua khoảng từ ngày–đến ngày.
- Checkbox Phân bổ tự động, ẩn TimeSpent khi bật; nhập tay giữ thời lượng khi tắt. Đổi label TimeSpent.
- Một nút phân bổ ở chân form; lịch xem trước gọn, giữ zoom/fullscreen và xác nhận ghi.
- Đóng preview quay lại editor, giữ dữ liệu/cuộn; loại dòng đã gửi/không rõ kết quả khỏi lần mới.
- Kiểm tra bản mới khi app đang mở/foreground, kích hoạt và reload ngay sau bấm cập nhật; bảo vệ lượt ghi/bản nháp.
- Giữ API và cơ chế OT hiện có. Không thay đổi database hay dependency runtime.

# V1.34.0 — Log tất cả theo ngày/tuần

- Phân bổ giờ trống ngày/T2–T6; tự chia hoặc giữ thời lượng, một Subtask một ngày, tách qua giờ nghỉ và danh sách chưa xếp được.
- Preview bằng lịch tuần, chỉ chỉnh block mới; tái dùng kéo/nhấn giữ/đổi chỗ/gom/tách/resize, kiểm tra scope/khung giờ/collision trước staging.
- Xem lại từng dòng rồi ghi đúng exactPlan, preflight fresh và guard server từng Subtask; kết quả riêng từng dòng, thử lại phần lỗi xác định, khóa unknown và không gửi lại phần thành công.
- Bảo vệ snapshot lịch/phiên/account, không lưu block ảo vào checkpoint, không phát lại lệnh ghi sau reload. Giữ luồng OT native riêng.
- Runtime/env/database không đổi. Version/cache1.34.0; source đã xây dựng, chưa push/deploy.

# V1.33.2

- Giới hạn kéo đóng Log tất cả ở tay nắm; chặn cuộn nền/ngoài danh sách/biên bằng wheel và touch. Không khóa thao tác nhập liệu hay lệnh ghi xác nhận.
- Thêm thứ cạnh ngày; nền cuối tuần riêng ở form/lịch tuần, không mục tiêu8h cho cuối tuần.
- Bảo đảm thanh giờ thường ngày thường có ba màu dưới/đủ/vượt8h.
- Chặn mở form từ ô ngoài hai vùng giờ làm, feedback đỏ + toast; giữ luồng OT/sửa worklog cũ.
- Version/cache1.33.2; không đổi backend/dependency/env.

# V1.33.1 — Log tất cả & tương tác ô lịch

- Tối ưu không gian form Log tất cả: header/footer tách khỏi danh sách cuộn; OT cùng hàng thời lượng, bỏ giải thích OT từng dòng; footer một hàng và bố cục ngang/PC riêng.
- Form đơn/hàng loạt không hiển thị thiếu8h/mục tiêu ngày vào T7/CN. Giữ validation và quy tắc ghi hiện có.
- Lịch luôn hiển thị đủ 7 ngày, bỏ toggle; phục hồi phiên cũ không ẩn cuối tuần.
- Ô trống 30 phút có press/focus/selection feedback và ngày/giờ chính xác, không làm tròn click sang ô sau. Giữ snap kéo thả và lịch chỉ xem.
- Thêm kiểm thử UI luồng gửi, responsive, trạng thái cuối tuần, read-only; version/PWA1.33.1. Không đổi backend/dependency/env.

# V1.33.0

- Tăng tốc đối chiếu OT bằng đọc trực tiếp có kiểm chứng, fallback native, lô50 và concurrency có giới hạn; giữ unknown/quyền/xác thực.
- Kéo thẻ nền hai trục trong modal, thu sát mép, vòng tiến độ/check hoàn tất, khôi phục receipt đã dock.
- ETA lấy mẫu thực tế theo giai đoạn; % tổng thể có trọng số, không reset khi chuyển bước.
- Thêm unit/API/cảm ứng Chromium; giữ luồng ghi Jira và checkpoint. Không thêm runtime dependency/env.

# V1.32.1 — Khóa cuộn & đọc worklog hiệu quả hơn

- Khóa nền cố định, wheel/touch guard, giữ vị trí khi đóng thống kê; sửa xung đột timer unlock của lịch/tool overlay.
- Tận dụng worklog đầy đủ đã có trong search, bỏ GET riêng thừa; fallback cho thiếu/ẩn/cắt/sai/mâu thuẫn dữ liệu. Giữ OT thật và quy tắc tính.
- Thẻ nền có viền, bóng nổi, tay nắm và trạng thái đang kéo; tương phản sáng/tối.
- Logo làm mới dashboard/Subtask tại chỗ, không reload/reset phiên/form/tác vụ thống kê.
- Checkpoint ngừng tăng cursor sau lỗi lưu, chẩn đoán lỗi và mở lại kết nối khi phù hợp; kiểm tra liên tục và đọc bù trang thiếu khi phục hồi.
- Kiểm thử request reduction, embedded/partial fallback/restore, scroll/touch/position/soft refresh, quota/repair và hồi quy. Chưa deploy.

# V1.32.0 — Loading animation & khôi phục thống kê

- Skeleton shimmer tại các vùng đọc, dashboard animation; chỉ thống kê dùng thẻ tiến độ nổi. Giữ bảo vệ khi ghi/xác thực.
- Thẻ bấm trực tiếp, bỏ Mở/chevron, kéo di chuyển và nhớ vị trí trong viewport; tiến độ màn hình thống kê gọn, cách tính thu gọn.
- Trang issue 100/worklog 500, 5 hàng đợi đọc; giờ làm trả trước, OT native đối chiếu riêng theo nhóm; giảm tần suất vẽ tiến độ.
- Checkpoint trang + cursor atomic trong IndexedDB theo username/runID; khôi phục đọc tiếp sau reload, không cộng trùng; view/dashboard/lịch cá nhân chỉ đọc được phục hồi.
- Chủ động cập nhật PWA sau lưu checkpoint; không tự reload khi controller đổi. Logout xóa cục bộ, phiên hết hạn giữ để đăng nhập cùng tài khoản.
- Không cam kết thực thi khi iOS treo app; không tự gửi lại thao tác ghi. Chi tiết dữ liệu cục bộ/giới hạn trong README.

# V1.31.0 — Loading nền & bộ lọc thống kê

- Chuyển mọi API đọc sang trạng thái nền không khóa toàn app; có khay tác vụ, spinner/tên, danh sách tác vụ đồng thời; bảo vệ ghi Jira/xác thực được giữ lại.
- Thống kê: tất cả/một dự án, toàn thời gian/năm/tháng/tuần/tùy chọn; ngày mốc và năm chọn được. Lọc từng worklog theo ngày Việt Nam, không lấy tổng lịch sử thay cho kỳ.
- Đọc issue/worklog theo trang, không còn các giới hạn tổng/ngày của bản trước; tối đa 3 công việc đồng thời. Tiến độ thật X/Y và %, badge xuyên màn hình/modal/fullscreen.
- Tạm dừng/tiếp tục/thử lại phần lỗi theo cursor; snapshot bộ lọc cho mỗi tác vụ; đổi phạm vi hủy lượt cũ, chống kết quả cũ/phiên cũ ghi đè hoặc đăng xuất phiên mới.
- Dọn trạng thái/badge khi đổi tài khoản, giữ dữ liệu trong RAM; cảnh báo rõ quyền xem/partial/unknown OT và dữ liệu thay đổi giữa các lượt.
- Kiểm tra API, browser 4 viewport sáng/tối và hồi quy lịch/editor ảnh/sửa công việc; không thêm dependency/migration, chưa push/deploy.

# V1.30.0 — Thống kê dự án

- Thêm công cụ PC và mục Dự án trong taskbar mobile 4 cột; màn hình riêng cho dự án/tuần/tháng/ngày tùy chọn.
- Tổng hợp giây theo tác giả worklog, đếm Subtask duy nhất theo người và toàn dự án, tỷ trọng giờ; gồm giờ công việc cha nhưng không đếm chúng như Subtask.
- Biểu đồ thanh, lọc/sắp xếp tại chỗ, chi tiết thành viên → công việc → từng worklog; OT thật hoặc chưa xác định.
- API đọc chuyên biệt: quét project/id ASC theo nhóm, đọc đủ trang worklog, giới hạn đồng thời/deadline; không dựa worklogDate/Author index; session/no-store, không ghi Jira.
- Cảnh báo dữ liệu tạm tính/giới hạn/quyền/lỗi trang; giữ dữ liệu đã đọc, luôn ghi phạm vi quyền xem. Loading khóa nền xuyên suốt; dọn bộ nhớ khi đổi tài khoản/đăng xuất.
- Thêm API/aggregation tests và browser PC/mobile/ngang/CSP/khóa nền/light-dark. Không sửa core scheduling, ghi worklog hay editor ảnh; không thêm runtime dependency/migration.

# V1.29.0 — Ảnh trong trình soạn thảo

- Chọn/paste/drop ảnh, chèn tại caret, cỡ ảnh, xóa/chèn lại vị trí và preview cục bộ; metadata ảnh Jira hiện có; codec giữ wiki ảnh.
- Xác nhận rồi tải ảnh; tạo mới ba bước tạo issue/tải/hoàn thiện Description, biên nhận tiếp tục trên issue đã tạo, không tạo lại khi phần ảnh lỗi.
- Đối chiếu ảnh chưa rõ kết quả, không tự retry mutation; giữ dấu vết ảnh đã tải. Scope Description backend riêng có quyền/metadata/revision/readback.
- Popup ảnh zoom 100–500%, nút/slider/wheel/pinch/pan/fit. CSP img-src thêm blob cho preview, giới hạn proxy giữ nguyên.
- API/Chromium bốn viewport với Jira giả lập và hồi quy các luồng liên quan. Không đổi luồng lịch/logwork/OT.

# V1.28.0 — Sửa thông tin Story/Task/Bug

- Mở form Summary/Original Estimate/Description trong Cập nhật cho Story/Task/Bug; editor trực quan, xem lại trước/sau và xác nhận.
- Dùng chung validation với Subtask theo scope server, endpoint riêng; không gọi custom field Sub-task Type cho công việc cha.
- Quyền/editmeta/updated/revision kiểm tra trước PUT; chỉ gửi trường đổi; đối chiếu type/parent và dữ liệu sau ghi, giữ khóa khi kết quả chưa rõ.
- Bổ sung test API và Chromium xuyên router/session/Jira giả lập; hồi quy Subtask/cập nhật nhanh; giữ luồng lịch/logwork/OT.

# V1.27.0 — Sửa thông tin Subtask

- Sửa Summary, custom Sub-task Type, Original Estimate và Description theo edit metadata/quyền Jira; editor trực quan, giữ mô tả không sửa.
- Xem lại trước/sau; chỉ gửi trường đổi; kiểm tra updated/schema trước PUT, đối chiếu sau ghi, khóa khi kết quả chưa rõ.
- Cập nhật chi tiết và thẻ kết quả sau thành công; bố cục PC/mobile và dark/light.
- Test API và Chromium xuyên router/session/editmeta/PUT/readback; giữ backend logwork/OT/lịch nguyên vẹn.

# V1.26.0 — Soạn mô tả trực quan

- Editor đậm/nghiêng, tiêu đề, danh sách, bảng, màu; Soạn thảo/Wiki/Xem trước, chuyển về Jira wiki trước tạo. Giữ nguyên macro chưa hỗ trợ trong Wiki.
- Chọn filter tự tải, bỏ kính lúp xanh trùng chức năng.
- Gợi ý mã/tên dự án và đồng bộ combobox, tự tải loại.
- Bổ sung kiểm thử editor/codec/project picker trên PC và mobile; không đổi backend ghi logwork.

# V1.25.1 — Sửa tạo Subtask & đọc mô tả

- Khởi tạo Subtask theo context cha trên server, tự chọn loại con hợp lệ đầu tiên, giữ cha khi đổi loại, thông báo lỗi/tải lại. Tương thích last/isLast và bổ sung cờ subtask theo ID danh mục Jira nếu create metadata thiếu.
- Filter dùng icon kính lúp; bổ sung ảnh trong HTML/wiki mô tả qua attachment proxy đúng issue, click xem lớn, thumbnail cho ảnh lớn và fallback mở Jira.
- Hai nút lên đầu/xuống cuối mô tả fade in khi cuộn, ngừng 1 giây fade out; giới hạn trong khung, hỗ trợ reduced motion/bàn phím.
- Chip trạng thái có màu theo category/colorName Jira, bảng màu dark/light.
- Test API/HTTP và luồng Chromium xuyên router/session/create/readback; hồi quy filter/create/attachments, không đổi các handler logwork/OT/lịch.

# V1.25.0 — Ảnh & tệp, Filter gọn & Subtask

- Tab tệp, xem ảnh, tải xuống qua session hoặc mở Jira; tải <=3 MiB theo quyền, tuần tự tối đa 10 tệp, đối chiếu ID/tên/size, chống lặp theo request và khóa khi kết quả chưa rõ.
- Backend multipart Jira với X-Atlassian-Token no-check; giới hạn request/response, kiểm tra issue/quyền, cùng host, không retry mutation, không cache nội dung riêng tư.
- Thu gọn bộ lọc sau tìm; bỏ mô tả dài, ẩn Vừa xem trong filter và thông báo dư khi đã có kết quả.
- Render mô tả bằng HTML đã lọc an toàn từ Jira; fallback wiki có màu, giữ cấu trúc phổ biến.
- Subtask shortcut khóa đúng cha/dự án, chỉ loại con và giữ cha khi đổi loại; ưu tiên sáu trường, thêm Estimate, icon Assign to me mobile, Reporter current user và đổi theo quyền.
- Kiểm thử API/Jira giả lập, browser PC/mobile/ngang và hồi quy; README/ROADMAP/TESTING cập nhật. Chưa deploy hoặc kiểm chứng Jira công ty/Safari thật.

## V1.24.0 — Filter Jira & giao diện tạo mới

- Thay roadmap Công việc của tôi bằng truy cập filter đã lưu: sở hữu/yêu thích, tìm tên/ID, giữ nguyên JQL và ORDER BY, phân trang và kiểm tra revision/quyền. Không sửa luồng chọn task để logwork.
- Sắp xếp lại workspace Jira: tiêu đề, thanh nguồn/tạo, điều kiện, vùng kết quả cuộn độc lập; đóng chi tiết giữ vị trí.
- Form tạo: chọn dự án tự tải loại, nhóm rõ ràng, PC hai khối đầu cạnh nhau/mobile một cột, footer xem lại cố định và nút gắn đúng form. Giữ xác nhận/receipt chống gửi lặp.
- Cho phép metadata create screen không có operations; vẫn tôn trọng restriction rõ ràng và quyền/required/allowedValues. Có test HTTP và form cho trường hợp này.
- Sửa animation làm khung mobile lệch viewport, nền/arrow select và dark/light. Thêm CSS workspace vào cache shell, version 1.24.0.
- Kiểm thử Chromium thực tế trên 4 viewport và kiểm tra ảnh PC/mobile light/dark, cùng API/logic hồi quy. Chưa kiểm chứng Jira công ty/Safari thật; chi tiết trong TESTING.md.

## V1.23.0 — Tạo công việc Jira

- Nút Tạo trong tra cứu, shortcut tạo Subtask từ chi tiết công việc cha, form PC/mobile theo metadata dự án/loại và ID custom field thực tế.
- Hỗ trợ văn bản/số/ngày/ngày giờ/boolean/chọn một/chọn nhiều/nhãn/assignee/reporter hiện tại; lấy allowedValues và required/default từ Jira. Báo rõ và chặn khi trường bắt buộc chưa hỗ trợ, không đoán default hay ID Sub-task Type.
- Kiểm tra quyền Create Issues, cha cùng dự án và không phải Subtask, người nhận assignable; xem trước/xác nhận trước khi ghi, đọc lại schema để phát hiện cấu hình thay đổi.
- Đối chiếu các trường đã gửi sau tạo; mở chi tiết khi đã xác nhận, giữ mã/link nếu chưa kiểm chứng; không retry POST khi mất phản hồi, receipt và chống lặp bằng store hiện có.
- Giữ nháp trong bộ nhớ trang, dọn khi logout/đổi tài khoản, báo trước khi thay nháp bằng shortcut. Không đổi các handler logwork/OT/lịch/cập nhật nhanh cũ.
- Version/cache shell 1.23.0, API/UI và test mới; README/ROADMAP/TESTING cập nhật phạm vi và giới hạn xác minh.

## V1.22.0 — Cập nhật nhanh công việc Jira

- Tab Bình luận: đọc phân trang, hiển thị an toàn, gửi với bước xem lại/xác nhận, kiểm tra quyền Add Comments.
- Cập nhật từng thông tin: transition thực tế, người phụ trách có thể nhận issue, priority từ editmeta; không sửa tùy ý field hoặc giả định ID.
- Đọc lại quyền/metadata và chặn khi issue đã đổi; transition có trường bắt buộc dẫn người dùng sang Jira với tên trường cụ thể.
- Đối chiếu sau ghi, phân biệt kết quả đã xác nhận/đã nhận chưa kiểm chứng/chưa rõ/bị từ chối. Không tự retry mutation; lưu receipt chống lặp theo store sẵn có, khóa gửi tiếp khi chưa rõ và yêu cầu kiểm tra Jira.
- Bổ sung API có session/origin check, chọn lọc dữ liệu, no-store; các handler ghi logwork không thay đổi.
- Nâng version/cache shell 1.22.0, bổ sung script UI, README/ROADMAP/TESTING và bộ test API/UI mới.

## V1.21.0 — Chi tiết công việc

- Mở chi tiết từ thẻ/mục vừa xem, gồm tab Mô tả, Subtask, Worklog; bố cục PC/mobile, điều hướng cha/con/Quay lại, đóng giữ vị trí tra cứu.
- Hiển thị an toàn Jira wiki và văn bản ADF, giới hạn nội dung dài và mở Jira gốc để xem phần không hỗ trợ. Không nhúng HTML/script/ảnh tùy ý.
- Tải từng tab và phân trang 25; worklog giữ chính xác số giây, hiển thị người log/ngày giờ/nội dung và tổng giờ đã tải. Hỗ trợ Jira Server bỏ qua tham số phân trang worklog.
- Kiểm tra quyền khi đọc từng phần, dữ liệu phản hồi được chọn lọc, không lưu mô tả vào local storage; lỗi từng tab có thử lại, không khóa các phần đọc được.
- Logwork từ chi tiết kiểm tra lại danh sách ứng viên và mở form hiện có, không tự ghi Jira; giữ nguyên luồng lịch, sửa giờ, kéo thả, Overtime.
- Bổ sung test API/nội dung và fixture UI, cập nhật app/manifest/cache shell lên 1.21.0. Kiểm thử thực tế được ghi trong TESTING.md.

## V1.20.0 — Tra cứu Jira

- Thêm màn hình tra cứu riêng trên PC/mobile, truy vấn theo mã chính xác hoặc cụm nội dung; lọc dự án, trạng thái, loại công việc và người phụ trách.
- Bộ lọc lấy từ Jira theo phiên đăng nhập; người phụ trách hỗ trợ Tôi, chưa được giao và chọn từ kết quả tìm nhân sự hiện có. Lỗi metadata từng phần vẫn cho tìm bằng phần còn dùng được.
- Kết quả dạng thẻ, mỗi trang tối đa 25, Tải thêm, tránh lặp mã giữa các trang; có trạng thái rỗng, thử lại, cảnh báo bộ lọc thay đổi và loading khóa toàn app.
- Xem nhanh thông tin cơ bản và mở Jira gốc; đọc lại theo mã khi mở để kiểm tra quyền hiện tại. Chưa có màn hình mô tả/subtask/worklog đầy đủ của V1.21.0.
- Tối đa 10 mã vừa xem trên thiết bị, tách riêng theo username; có xóa, không lưu bản sao mô tả/email, không đồng bộ cloud. Đăng xuất dọn dữ liệu màn hình và vô hiệu phản hồi cũ.
- API mới chỉ GET ở app; truy vấn Jira theo quyền người đăng nhập, escape JQL và Lucene phrase, kiểm tra độ dài/phân trang, no-store, không ghi hoặc thay đổi issue/worklog.
- Tăng version UI/manifest/service worker lên 1.20.0; cache shell bổ sung stylesheet/script tra cứu. Có package-lock cho project không có runtime dependency.
- Test API mới và hồi quy được thực hiện với Jira giả lập; không thực hiện thao tác trên Jira công ty, chưa deploy GitHub/Vercel hoặc kiểm thử Safari/iPhone vật lý.

## V1.19.4 — Tối ưu không gian lịch PC

- Chế độ lịch thường trên PC dùng tiêu đề gọn, bỏ hướng dẫn lặp lại bên dưới tiêu đề. Giữ nút lưu nháp, chuyển lịch/danh sách, tải lại, fullscreen và đóng ở hàng trên.
- Gom kỳ xem, điều hướng ngày và các tùy chọn vào toolbar gọn. Khoảng trống giữa kỳ xem và ô ngày được loại bỏ; màn hình laptop hẹp tự xuống hai hàng.
- Số worklog và hướng dẫn thao tác chuột cùng một hàng. Thu gọn tiêu đề ngày bằng cách đặt ngày và tổng giờ cạnh nhau, progress phía dưới.
- Tăng chiều rộng tối đa vùng lịch PC và giảm lề ngoài để dành thêm diện tích cho lịch. Lịch mobile, fullscreen và danh sách tiếp tục dùng bố cục hiện có.
- Thêm stylesheet vào bộ nhớ offline; cập nhật phiên bản app/service worker 1.19.4.

## V1.19.3 — Thẻ kéo lịch tránh che vùng xem trước

- Kéo xuống ưu tiên thẻ thông tin phía trên; kéo lên ưu tiên phía dưới. Ở giữa, chọn phía còn chỗ trong khung lịch.
- Né toàn bộ highlight, bao gồm các phần tách và đối tác swap; không chỉ phần đầu tiên. Giới hạn trong vùng lịch nhìn thấy, bên dưới tiêu đề và bên trên thông báo đáy.
- Nếu thiếu chỗ, thử vị trí bên cạnh hoặc thu gọn chiều cao. Khi không còn vùng trống tối thiểu, tạm ẩn thẻ thay vì che điểm đến; nhãn giờ trên highlight vẫn còn.
- Không thay đổi dữ liệu, luồng lưu tạm/xác nhận hoặc API Jira. Giữ cơ chế gom nhóm V1.19.2.

## V1.19.2 — Kéo gom lại nhóm tách chưa lưu

- PC kéo bất kỳ phần nào của nhóm tách; mobile nhấn giữ rồi kéo. App gom các phần thuộc **đúng nhóm nháp** thành một block kéo với tổng thời lượng. Không gom các worklog khác chỉ vì trùng mã subtask.
- Ví dụ nhóm 11:00–12:00 (1h) + 13:30–15:00 (1h30): kéo tới 08:00 → lưu tạm thành 08:00–10:30. Kéo từ phần thứ hai hoặc phần thứ tư vẫn dùng tổng giờ của cả nhóm.
- Các phần nguồn mờ đi trong lúc kéo, hiển thị một ghost tổng giờ và highlight bố cục đích. Khi hủy/Escape/touchcancel/thả không hợp lệ, các phần trở lại bố cục trước lần kéo; không thay bản nháp một phần.
- Nếu đích đi qua giờ nghỉ, tự tính lại các phần theo chỗ trống cùng ngày. Hơn 2 phần vẫn hỏi xác nhận. Hủy popup giữ nguyên nhóm cũ; trước khi đồng ý kiểm tra lại nhóm và bố cục để tránh dùng proposal cũ.
- Swap vẫn preview bay đi/quay về. Với nguồn là nhóm tách, từng đối tác phải đặt nguyên block vào một khoảng nguồn thực sự đủ chỗ. Có thể đổi thứ tự đối tác để xếp vừa các khoảng. Không giả định nguồn là một vùng liền mạch qua giờ nghỉ và không tự tách đối tác để ép swap.
- Nhóm quá phức tạp hoặc không có phương án đặt từng đối tác sẽ bị từ chối trước lưu; giới hạn swap 12 worklog kế thừa. Không cắt ngắn/đổi tổng thời lượng để ép vừa.
- Nhóm chưa lưu giữ snapshot Jira gốc xuyên suốt các lần kéo/gom/tách. Gom thành một block dùng luồng sửa worklog hiện có khi bấm icon Lưu và xác nhận, giữ ID gốc, mô tả và Overtime. Còn nhiều phần thì dùng luồng tách có xác nhận/đọc lại/khôi phục hiện có.
- Kéo trở về đúng vị trí và thời lượng thật trên Jira sẽ bỏ nháp của worklog đó; các nháp khác vẫn giữ. Không có request ghi khi chỉ kéo, preview, hủy hoặc lưu tạm.
- Các phần chưa lưu không có tay nắm resize riêng; gom về một block rồi chỉnh cạnh như thông thường. Mobile dành thao tác chạm trên các phần nhóm cho nhấn giữ/kéo; cuộn lịch từ vùng trống hoặc các vùng không thuộc nhóm. Khai báo touch-action trước khi chạm để tránh trình duyệt chiếm thao tác kéo ngang sang ngày khác.
- Chưa hỗ trợ tự gom các phần **đã lưu thành các worklog riêng trên Jira**. Sau khi lưu/tải lại, chúng vẫn là từng worklog thật và không được tự liên kết theo issue key. Nhóm có trạng thái chưa rõ/xung đột phải đối chiếu trước khi kéo.
- Giữ bản sửa khóa loading V1.19.1; không đổi endpoint/handler Jira, cấu hình hoặc dependency. Version UI/manifest/service worker: 1.19.2.

## V1.19.1 — Khóa tương tác khi đang tải/xử lý

- Sửa nguyên nhân loading cũ chỉ là lớp hiển thị `pointer-events: none`, nên nút và phím tắt phía sau vẫn hoạt động; đồng thời bổ sung các luồng trước đó chưa có loading chung.
- Dùng một modal loading thực sự cho các API trong app: đăng nhập/đăng xuất, tải Sub-task, tổng giờ/dashboard, lịch cá nhân/người khác, tổng hợp, tra thông tin task/nhân sự, kiểm tra giờ trống, log đơn/hàng loạt, sửa/xóa, swap và tách lịch.
- Khóa ngay khi bắt đầu chờ, gồm cả 140ms trước khi card loading xuất hiện. Chặn chuột, cảm ứng, bàn phím/phím tắt, gửi form, kéo thả và cuộn nền; không cho đóng hoặc chuyển chức năng trong lúc chờ.
- Nhiều request đồng thời dùng bộ đếm; hoàn thành một request không mở khóa nếu vẫn còn request hoặc công đoạn UI đang xử lý. GET trùng request vẫn dùng cơ chế gộp hiện có.
- Thu hồi khóa trong `finally` khi hoàn tất hoặc lỗi (HTTP/mạng/dữ liệu không hợp lệ). Các nút thử lại, đóng, nhập liệu và điều hướng hoạt động trở lại; không ghi đè trạng thái disabled/inert của màn hình gốc.
- Native dialog/bottom sheet và fullscreen cũng được che bằng lớp khóa ở top layer. Hủy gesture/nhấn giữ đang dở khi bắt đầu request để không thả nhầm vào nền.
- Khi logwork đang có popup tiến trình, dùng lớp chắn trong suốt để giữ đúng **một** tiến trình đang hiển thị; không thêm card/spinner thứ hai. Khóa giữ xuyên suốt khi đọc NDJSON tới kết quả cuối.
- Giữ loading giữa màn hình, nền tối, light/dark và reduced motion. Khi rảnh, gỡ toàn bộ listener chặn thao tác; không thêm vòng RAF hoặc listener chặn cuộn thường trực cho lịch.
- Giữ nguyên backend Jira, phân bổ giờ, Overtime, swap/tách và luồng xác nhận logwork. Không thêm dependency hoặc cấu hình môi trường. Service worker/UI/manifest được tăng lên 1.19.1.

## V1.19.0 — Multi-Swap & Smart Split

### Kéo đổi chỗ nhiều block

- Một block có thể đổi chỗ với một nhóm block nằm gọn trong vùng đích. Ví dụ **2h tại 15:00–17:00** đổi với **08:00–09:30 + 09:30–10:00**: block 2h sang 08:00–10:00, hai block kia sang 15:00–16:30 + 16:30–17:00.
- Nhóm được xếp theo thứ tự giờ cũ vào vùng nguồn, giữ từng worklog ID, thời lượng, mô tả và Overtime. Không rút ngắn block để cố vừa chỗ.
- Preview bay cong ngay khi kéo qua: tất cả block bị thay thế bay về vị trí dự kiến. Khi kéo đi chỗ khác, chúng bay về chỗ cũ. Highlight bao gồm mọi vị trí kết quả; nhả tay mới lưu nháp.
- Chặn nếu một phần nhóm vượt vùng thả, tổng nhóm không vừa vùng nguồn, trùng worklog khác, qua giờ nghỉ hoặc chưa lưu các phần tách. Một lượt hỗ trợ tối đa 12 worklog.
- Server kiểm tra dữ liệu mới nhất và xếp thứ tự cập nhật an toàn. Khi cần swap vòng, chọn block giải phóng được nhiều vị trí để chuyển tạm; không lặp chuyển tạm một block ngắn. Nếu không có khoảng trống trung gian an toàn thì không ghi.

### Tự tách và ráp qua giờ nghỉ

- Kéo block **2h30 tới 11:00**: preview 11:00–12:00 và 13:30–15:00 nếu trống. Nếu có lịch bên dưới, tìm các khoảng trống tiếp theo trong cùng ngày.
- Tự ráp trong **08:00–12:00 và 13:30–17:30**. Giữ đúng tổng số giây; không tự chuyển phần dư sang ngày khác hoặc tự thêm giờ Overtime. Di chuyển nguyên block ngoài giờ vẫn theo quy tắc OT cũ.
- Đến 2 phần: lưu nháp trực tiếp. Hơn 2 phần: mở popup nêu số phần và từng khoảng giờ, với **Hủy / Tiếp tục tách**. Hủy giữ nguyên lịch và các nháp trước đó. Nếu không đủ toàn bộ thời lượng, cảnh báo và không áp dụng phần thiếu.
- Nháp tách có nhiều block xem trước nhưng là một thay đổi gốc. Bấm icon Lưu để xem toàn bộ các phần rồi xác nhận. Các phần tách chưa lưu phải lưu hoặc bỏ trước khi kéo/resize tiếp; sau lưu, mỗi phần là worklog Jira thật và có thể chỉnh riêng như trước.
- Hỗ trợ tối đa 32 phần mỗi lần tách. Không tự xóa/gộp các worklog đã tồn tại của cùng subtask.

### Lưu Jira và xử lý lỗi

- Endpoint `calendar-split` giữ ID gốc cho phần đầu, tạo thêm worklog cho các phần còn lại trong **cùng issue**, không đổi trạng thái task. Giữ tổng giờ yêu cầu, mô tả và checkbox Overtime thật của WorklogPRO; không thêm marker vào mô tả.
- Đọc native WorklogPRO trước khi tách; sao chép các thuộc tính scalar khác qua đúng control trong form thật và đọc lại để xác nhận. Không đoán thuộc tính khi không đọc được. Worklog có giới hạn hiển thị hoặc thuộc tính phức hợp chưa hỗ trợ sẽ bị chặn trước ghi.
- Kiểm tra tài khoản sở hữu, phiên đăng nhập, same-origin, giờ cũ/thời lượng cũ, ngày/giờ đích, tổng giây và khoảng trống mới nhất. Lịch người khác vẫn chỉ xem.
- Nếu một bước lỗi, thử xóa phần mới đã xác định đúng và phục hồi worklog gốc; chỉ báo đã phục hồi sau khi đọc lại xác nhận. Không tự ghi đè worklog đã thay đổi bên ngoài. Đây là cơ chế bù trừ, không phải transaction của Jira; lỗi quyền/mạng hoặc giới hạn thời gian vẫn có thể cần đối chiếu thủ công.
- POST tạo mới không được retry mù khi mất phản hồi. Tìm bản ghi mới duy nhất phù hợp nếu xác định được; nếu chưa rõ, giữ trạng thái cần đối chiếu. Nút kiểm tra sau lỗi của split chỉ đọc xác nhận, không tạo lại các phần còn thiếu. Khi trạng thái chưa rõ, không cho kéo tiếp; hiển thị dữ liệu Jira đọc lại thay vì nhân đôi các phần nháp.
- Idempotency kế thừa memory/Redis hiện có; Redis được cấu hình sẽ dùng chung giữa các instance. Không có Redis thì không có distributed lock giữa các instance. Vẫn kiểm tra snapshot và đọc kết quả trước khi xác nhận lại; không cam kết transaction nguyên tử khi có thao tác đồng thời ngoài app.
- Nhóm tách rất phân mảnh hoặc Jira chậm có thể vượt thời gian xử lý; server ngừng thêm bước để dành thời gian phục hồi, và báo rõ nếu chưa xác nhận được kết quả.

### Triển khai

- Version UI, manifest và service worker: **1.19.0**; không đổi logo, dữ liệu đăng nhập hay cấu hình zoom.
- Giữ cấu trúc Vercel hiện có, router `api/index.js`, không thêm runtime dependency hoặc biến môi trường bắt buộc mới.
- Chỉ tạo gói source; chưa deploy và chưa ghi vào Jira công ty. Xem `TESTING.md` để biết phạm vi kiểm thử.

# V1.18.0 — Smooth Calendar & Save Results

- Native contained scrolling; loại bỏ listener chặn không cần thiết trên đường cuộn bình thường, giữ fallback engine cũ và khóa nền modal.
- Zoom gộp theo frame, debounce/flush tùy chọn; lookup/index block, delegated clicks, tái sử dụng grid không đổi, loading observer chỉ theo dõi owner trạng thái.
- Drag đứng yên không chạy loop; ghost di chuyển bằng transform, auto-scroll theo thời gian và chờ ý định ở mép 110ms. Giữ swap/reversal, resize, snap và kiểm tra trước ghi.
- Tải lại cùng kỳ giữ grid dưới loading và phục hồi tâm theo ngày/phút, kể cả dải giờ đổi, retry lỗi và responses cũ.
- Kết quả lưu từng dòng: confirmed/failed/conflict/not sent/unknown/rolled back, tổng kết và retry chỉ phần chưa xác nhận; giữ unknown khi đọc đối chiếu lỗi, không ghi lặp.
- Version/manifest/precache/docs/tests được cập nhật; backend Jira/WorklogPRO và logo giữ nguyên.

# V1.17.0 — Calendar Zoom Controls

- Hai trục thu phóng độc lập: Khung giờ/Cột ngày, nút −/+ 25%, thanh kéo 5%, phạm vi 75–200%, đặt lại từng trục/cả hai về 100%.
- Icon mở bảng gọn trên toolbar tuần; hỗ trợ lịch thường/fullscreen, PC/touch, light/dark, keyboard, reduced motion và viewport dọc/ngang. Lịch tháng/danh sách ẩn icon.
- Giữ vùng nhìn theo tọa độ ngày/phút, giới hạn tại biên; lưu riêng lựa chọn PC/mobile trong localStorage, giữ profile khi xoay máy.
- Lưới dùng kích thước thật; giữ draft, snap, highlight, kéo/swap, resize và xác nhận lưu. Zoom không có truy vấn/ghi Jira; lịch người khác vẫn chỉ xem.
- Giữ backend, phiên đăng nhập, logo và luồng logwork hiện có; cập nhật version/manifest/cache PWA, tài liệu và kiểm thử.

# V1.16.0 — Resize Worklogs on Calendar

- Tay nắm cạnh dưới cho lịch tuần: PC kéo trực tiếp, mobile hiện khi nhấn giữ vào chế độ chỉnh sửa. End-time snap 30 phút, min 30 phút, highlight/tooltip thời lượng, không swap khi resize.
- Bản nháp chứa thời lượng đích; so sánh trước/sau gồm thời lượng. Giữ resize khi tiếp tục di chuyển/swap và chỉ ghi sau xác nhận.
- API correction thêm calendarEdit/targetSeconds có xác thực expected snapshot, giữ comment/OT, fresh conflict guard, readback và native fallback. Hợp đồng moveOnly cũ giữ nguyên.
- Calendar-moves hỗ trợ duration-aware cycles/replay và phục hồi cả thời lượng/vị trí. Planner phát hiện phụ thuộc giữa thu ngắn/mở rộng và các block đang di chuyển.
- Mở rộng lưới tạm cho resize buổi tối; giữ scale trong gesture, cleanup khi hủy/repaint/resize. Toast trạng thái không chặn tay nắm sát đáy. Lịch người khác không có tay nắm.
- Nâng version/cache V1.16.0; precache calendar-resize.css, bổ sung API/planner và browser gesture regressions.

# V1.15.6 — Adaptive Calendar Fullscreen

- Bỏ Screen Orientation lock/unlock và toast yêu cầu xoay ngang khi bật fullscreen. Resize tiếp tục đồng bộ visual viewport và tỷ lệ phút.
- Gom chọn user vào thanh công cụ lịch; bố cục một hàng khi rộng, hai hàng khi hẹp, giữ tên/trạng thái chỉ xem cho lịch người khác.
- Fullscreen giảm lề, header ngày, khoảng trống và dòng phụ; tôn trọng safe area. Hướng dẫn kéo thả chuyển vào tùy chọn khi fullscreen.
- Giữ nút lưu nháp trong hàng icon, điều chỉnh chỗ dành cho nút theo trạng thái. Bố cục ngang thấp khi chưa fullscreen cũng gọn hơn.
- Không đổi backend hoặc thư viện nghiệp vụ; không ghi Jira khi xoay/đổi fullscreen. Nâng UI/service-worker lên V1.15.6 và precache calendar-fullscreen.css.

# V1.15.5 — Dimmed Loading & Fresh Jira Reads

- Nền tối dưới thẻ loading, phù hợp light/dark; foreground giữ sáng, không blur hay thêm thanh tiến trình.
- Gộp chỉ các read in-flight giống nhau trong một API request; tách auth/options, clone dữ liệu cho consumer, không cache kết quả hoàn tất.
- Mọi ghi REST và form WorklogPRO native là ranh giới đọc mới. Không gộp hoặc tự retry ghi; readback không dùng lượt đọc trước ghi.
- Nhớ GET search thành công trong một lần xử lý khi POST bị từ chối; phân trang vẫn đầy đủ, lựa chọn reset ở request mới.
- Revision lịch/day audit ngăn phản hồi trước cập nhật hoặc trước đổi tài khoản ghi đè cache mới. Không tăng TTL cache.
- Nâng UI/PWA lên V1.15.5, thêm regression API scope/fresh reads và browser race cases.

# V1.15.4 — Centered Loading & Faster Jira Reads

- Thẻ loading trung tâm với spinner và chữ dễ đọc, theo busy state của màn hình, không chặn thao tác/focus; dữ liệu cache trả nhanh không nháy thẻ.
- Popup tiến trình logwork thêm vòng xoay/cỡ chữ, giữ một thanh tiến trình thật.
- Guard worklog chuyển từ các batch chờ nhau sang worker pool liên tục (12); metadata batch song song tối đa 3.
- Discovery log đơn/Bulk chạy sớm cùng metadata; barrier bảo đảm task hợp lệ trước khi đọc worklog thật và trước mọi ghi.
- Tổng hợp đọc worklog đồng thời với tra Sub-task Type/metadata. Không thay dữ liệu/OT/guard/idempotency/readback/rollback.
- Cache PWA/nội dung phiên bản V1.15.4; thêm kiểm thử performance và loading.

# V1.15.3 — Subtle Calendar Hours

- Tô xám nhẹ nền lịch ngoài hai ca 08:00–12:00 và 13:30–17:30, có màu phù hợp light/dark.
- Tọa độ màu đồng bộ độ giãn fullscreen và thời điểm bắt đầu lịch khi có worklog sớm/muộn.
- Giữ lưới 30 phút, màu block dự án/OT và toàn bộ tương tác/luồng logwork hiện có; không bổ sung ràng buộc mới.
- Cache PWA và nhãn phiên bản tăng lên V1.15.3, precache stylesheet mới.

# V1.15.2 — Clock & Green Check Identity

- Thay toàn bộ logo/icon bằng đồng hồ + dấu check xanh lá đã chốt, SVG source và PNG sẵn dùng.
- URL icon theo phiên bản; cập nhật cả URL cũ, root Apple aliases, manifest/shortcut, cache worker và Vercel headers.
- Thêm hướng dẫn Icon ứng dụng với xem trước, sao chép link sạch và fallback khi clipboard không được phép; co vừa màn hình, hỗ trợ theme và giảm chuyển động.
- Phân biệt rõ cập nhật web app với icon Home Screen do iOS quản lý. Không tự xóa dữ liệu hoặc hứa ép đổi icon đã cài.
- Không đổi các handler/API/logic logwork cá nhân hay lịch người khác.

# V1.15.1 — Calendar Bounds & Personnel Suggestions (2026-10-18)

- Thay local overscroll/scroll chaining trong khung lịch bằng overscroll none; bổ sung touch/wheel edge guard và clamp negative offsets. Giữ native pan ở vùng hợp lệ, giữ drag/long-press auto-scroll.
- Gợi ý nhân sự tự chạy khi gõ (2 ký tự, debounce 250ms), có IME composition và stale-response guards, keyboard selection.
- Bổ sung canonical lookup cho picker thiếu key/key là username, hỗ trợ dạng mảng/nested và fallback user/search. Chỉ trả định danh/tên cần thiết, không HTML/email hoặc thông tin đăng nhập.
- Ưu tiên kết quả gợi ý khi nhập và popup theo visual viewport, giữ 3 recent theo tài khoản.
- Nâng version/cache lên 1.15.1; không đổi handler ghi Jira hay luồng logwork cá nhân.

# V1.15.0 — Fullscreen User Calendars (2026-10-18)

- Chỉ fullscreen của Lịch có bộ chọn user. Mở lại lịch hoặc thoát fullscreen reset về tài khoản đăng nhập.
- Tìm user trên Jira và lưu tối đa 3 người đã xem gần đây, tách theo tài khoản trên thiết bị.
- API đọc riêng cho lịch người khác, giữ nguyên caller auth, nhận diện tác giả bằng stable key/name và lọc đúng ngày, đọc đủ trang.
- Lịch người khác chỉ xem, có chi tiết riêng; chặn kéo thả, sửa/xóa và log từ ô trống. API ghi hiện có vẫn kiểm tra tác giả.
- Cache và phản hồi bất đồng bộ được tách theo user/kỳ; không hiển thị phản hồi cũ sau khi đổi user/đóng fullscreen.
- Giữ bản nháp cá nhân khi mở bộ chọn, yêu cầu giải quyết bản nháp trước khi đổi người.
- Không đổi các handler logwork/Bulk/correction/day audit hoặc lịch sử cá nhân; không thêm cấu hình/database/dependency.

# V1.14.5 — Navigation Icons & Calendar Hint (2026-10-18)

- Dùng SVG biểu đồ thống kê cho Tổng hợp và SVG lịch cho Worklog đã log ở PC/mobile.
- Thêm chú thích nhỏ, luôn thấy trên lịch tuần và fullscreen: “Nhấn giữ block để kéo thả lịch.”
- Giữ nguyên nghiệp vụ và live swap preview. Nâng version UI/PWA cache lên 1.14.5.

# V1.14.4 — Live Swap Preview (2026-10-18)

- Block bị thay thế bay ngay khi hover hợp lệ, giữ tại ô gốc của block đang kéo; rời hover thì bay ngược về ô ban đầu.
- Nhiều partner được quản lý độc lập: B quay về và C bay đi đồng thời; đổi hướng giữa chừng bắt đầu từ frame hiện tại.
- Giữ logical slots ổn định để hit test không dao động; không mutate draft/history hay gọi API lúc hover.
- Thả tay tiếp nhận hiệu ứng hiện tại sau render, chỉ chốt bản nháp của vị trí thả; không replay từ ô cũ. Nhãn giờ clone theo preview.
- Cleanup khi cancel/render/navigation/resize/scroll; Reduce Motion preview tức thời. Không đổi backend hoặc dependency runtime.
- Nâng version PWA/cache/UI lên 1.14.4. Thêm browser regression live-swap-preview cho PC và touch.

# V1.14.3 — Animation swap theo đường cong (2026-10-18)

- Block bị thay thế bay về vị trí mới theo đường Bézier, thay đổi độ cong nhẹ mỗi lần; điểm đến giữ chính xác.
- Chuyển động 480–660ms, transform/scale/rotate trên clone riêng, dừng êm; primary block có hiệu ứng đặt xuống 200ms.
- Chụp màu/font/ribbon từ block gốc để giữ theme, màu dự án và Overtime khi bay.
- Dọn animation/clone/opacity khi xong, thao tác tiếp, scroll/resize/fullscreen, close/Escape, blur và reduced motion.
- Giữ highlight, bản nháp, lưu/xác nhận và API swap từ V1.14.2. Không thay backend hoặc thêm dependency.
- Cập nhật version/PWA cache và bổ sung kiểm thử đường cong, tọa độ hạ, interruption và reduced motion.

# V1.14.2 — Highlight vùng thả & Swap lịch (2026-10-18)

- Highlight vùng giờ đích chính xác khi kéo, hai vị trí khi swap; trạng thái hợp lệ/cảnh báo đỏ và tooltip tránh che vùng thả.
- Thả vào một block khác để đổi ngày/giờ bắt đầu của hai block ở bản nháp. Giữ duration riêng, comment và native OT; chặn trùng với block thứ ba/giờ nghỉ.
- Giữ icon lưu/xác nhận/toast V1.14.1. Swap ngược tự bỏ bản nháp; Escape/pointer cancel xóa highlight và chặn click thừa.
- API calendar-moves cho chu kỳ đổi chỗ: dữ liệu mới/tác giả/guard trước ghi; tự tìm ô trung gian trong ngày liên quan, cùng adapter sửa và readback; không tạo/xóa log.
- Phục hồi có kiểm tra khi bước giữa lỗi, giữ kết quả chưa rõ khi không xác nhận được, idempotency và đọc trạng thái cuối chống lặp.
- Cập nhật cache/PWA V1.14.2; thêm kiểm thử swap logic/API/PC/mobile, native WorklogPRO fallback và giữ chính xác giây.

# V1.14.1 — Kéo thả lưu tạm & xác nhận lưu lịch (2026-10-18)

- Thả block chỉ tạo bản nháp, hiển thị viền/dấu chấm; không PATCH Jira trước xác nhận.
- Icon lưu mặc định ẩn, hiện khi có ít nhất một thay đổi; đặt trong thanh trên cùng, hỗ trợ fullscreen và mobile hẹp.
- Dialog xem giờ cũ/mới, lưu/quay lại/bỏ thay đổi; toast thành công và ẩn icon khi không còn bản nháp.
- Đưa block về vị trí gốc tự bỏ bản nháp; mobile chạm ngoài chỉ thoát chế độ rung.
- Đọc lịch mới trước ghi, kiểm tra stale/trùng, sắp thứ tự giải phóng ô; giữ nguyên duration/comment/OT. Chặn hoán đổi vòng cần vị trí trung gian.
- Lỗi một phần giữ bản nháp còn lại, không gửi lại các lịch đã xác nhận; mất phản hồi đọc lại Jira trước lần ghi tiếp theo.
- Bảo vệ đóng lịch/reload/đăng xuất, giữ bản nháp khi tải lại lịch hoặc chuyển kỳ; bản nháp chỉ trong phiên hiện tại.
- PWA assets và version V1.14.1; thêm calendar-drafts helper, kiểm thử logic và UI.

# V1.14.0 — Logwork trực tiếp trên lịch (2026-10-18)

- Bấm khoảng trống lịch tuần, chọn Sub-task và dùng lại form logwork với ngày/giờ bắt đầu được điền sẵn.
- Single-worklog API hỗ trợ giờ bắt đầu chính xác; guard và đọc lại Jira, không auto-shift/split qua giờ nghỉ. Giữ luồng tự xếp và log đơn/Bulk hiện có khi không chọn giờ từ lịch.
- PC kéo thả đổi giờ/ngày thật; mobile giữ 550ms bật chế độ rung rồi kéo; chạm ngoài block để thoát.
- Preview snap 30 phút, tự cuộn sát mép, cảnh báo trùng/ngoài khung; server kiểm tra lại trước khi ghi.
- Move-only giữ giây, mô tả và OT; kiểm tra dữ liệu gốc để phát hiện stale; xác minh readback, không optimistic move hoặc auto retry kết quả chưa rõ.
- Native form trong dialog, không autofocus input, feedback chế độ sửa không xê dịch grid. Cập nhật lịch/dashboard/Tổng hợp sau tạo và di chuyển.
- PWA/cache assets và nhãn phiên bản V1.14.0. README/TESTING có hướng dẫn và giới hạn xác minh.

# V1.13.2 — Tỷ trọng tổng giờ theo dự án (2026-10-17)

- Thay nhãn thời lượng dưới thanh dự án bằng phần trăm tổng giờ của kỳ/bộ lọc hiện tại.
- Giữ tổng thời lượng bên phải; thanh regular/OT/unknown cùng dùng mẫu số tổng giờ để phản ánh đúng tỷ trọng.
- Hiển thị tối đa hai chữ số thập phân; cập nhật PWA và nhãn phiên bản.
- Kiểm thử ví dụ 31h30/40h = 78,75%, 8h30/40h = 21,25%, trường hợp một dự án 100%, responsive và light/dark.

# V1.13.1 — Đúng custom field Sub-task Type (2026-10-17)

- Sửa nguyên nhân gộp mọi giờ thành “Sub-task”: dùng custom field Sub-task Type, không dùng Issue Type.
- Tự phát hiện field ID theo tên qua GET /rest/api/2/field; tùy chọn mapping khi tên trùng/quyền hạn chế. Không đoán ID.
- Request custom field trong metadata batch, đọc option id/value, cộng thời lượng worklog trong kỳ và drill-down đúng nhóm.
- Null/None → Chưa phân loại; field thiếu/đọc lỗi → Chưa xác định kèm thông báo; không fallback issuetype, không mất giờ.
- Giữ các tính năng và cơ chế native Overtime V1.13.0; cập nhật PWA, history cache, README và kiểm thử custom field.

# V1.13.0 — Tổng hợp giờ & Overtime (2026-10-17)

- Thay giao diện Kiểm tra bằng Tổng hợp tuần/tháng, lọc dự án và ba KPI giờ.
- Biểu đồ dự án phân tách regular/OT/unknown; phân bổ theo Issue Type thực tế của sub-task, nhóm theo ID.
- Drill-down nhóm → worklog → editor/xóa hiện có; làm mới cache sau mutation và bảo vệ navigation race.
- Overtime chưa xác nhận được giữ riêng; dashboard/lịch tuần không cộng OT vào mục tiêu giờ thường.
- Đọc tiếp trang worklog/metadata khi Jira giảm page size; phát hiện trang lặp/thiếu và giới hạn discovery; phạm vi summary hỗ trợ trên 500 task với cảnh báo giới hạn.
- Tổng hợp chính xác giây, khử trùng, lọc author/ngày Việt Nam; tải tháng theo nhiều khoảng nhỏ.
- Responsive, light/dark, empty/loading/error/partial, native editor không autofocus input.
- PWA cache và các nhãn phiên bản cập nhật V1.13.0. Giữ adapter native form/token V1.12.1.

# V1.12.1 — Correct Native Edit Action & Token Bootstrap

- Sửa lỗi GET action POST `.jspa` khi mở form: dùng native `!update.jspa` theo tài nguyên WorklogPRO.
- Bootstrap token mới từ trang issue, giữ cookie giữa các bước và token lưu từ form thực tế.
- Bổ sung header AJAX/Origin/Referer, xử lý read redirect cùng origin có giới hạn.
- Phân biệt bước bootstrap, mở form và lưu; phát hiện login/anonymous/XSRF mà không lộ token/cookie/HTML.
- Regression fixture từ chối GET action lưu bằng 403, chỉ cho mở `!update` có token. Giữ tạo OT đơn/Bulk và read-back sau lưu.
- Chưa kiểm tra trực tiếp Jira của Boss; không khẳng định mọi nguyên nhân HTTP 403 đã được loại bỏ.

# V1.12.0 — Native WorklogPRO Form & Overtime Creation

- Thay REST PUT cập nhật OT bằng form native có token/cookie động và GET xác minh.
- Tạo Overtime ngay từ log đơn hoặc từng task trong Bulk; hỗ trợ ngày đã đủ 8h và giờ xếp tùy chọn.
- Giữ guard trùng giờ/khung giờ, idempotency, thuộc tính worklog khác và estimate.
- Core edit 403 được thử qua form khi giữ nguyên OT; không retry write chưa rõ kết quả.
- Hoàn tác worklog vừa tạo nếu đồng bộ OT lỗi; báo rõ khi hoàn tác chưa hết.
- Cập nhật phiên bản app, PWA cache, tài liệu và kiểm thử. Chưa thử Jira thật.

# Changelog

## V1.11.9 — Independent Worklog Editing & WorklogPRO Auth Fix

- Sửa coupling `overtime` luôn có trong payload: chỉ đổi OT mới đi WorklogPRO. Ngày/giờ/thời lượng/mô tả đi Jira core, giữ native OT, không gọi plugin khi không có ý định đổi OT.
- Sau auth Jira thành công, thêm Basic dành riêng WorklogPRO vào cookie phiên mã hóa HttpOnly; không trả JSON/log. Gửi no-check cho PUT plugin, không retry write hay fallback auth tự động. Phiên cũ có thông báo đăng nhập lại khi bị từ chối.
- Một GET riêng xác minh thông tin sau PUT Jira core; xử lý kết quả chưa rõ và cache như OT. Bỏ revalidation lịch nếu không đổi lịch/thời lượng; giữ giây bắt đầu gốc khi chỉ đổi OT/mô tả.
- Cho bỏ thay đổi OT đang nháp bằng Giữ nguyên Overtime mà không mất thông tin khác. Không tự lưu một phần khi request đổi OT thất bại.
- Chẩn đoán stage/method/endpoint/HTTP và thông báo Jira đã lọc; không gán mọi 403 thành lỗi quyền/kỳ khóa. Mapping ID do quản trị xác nhận hỗ trợ khi chỉ danh sách thuộc tính bị chặn.
- Kiểm tra API/HTTP login cookie và trình duyệt qua handler thật: core edit vẫn hoạt động dưới plugin 403, OT on/off, header Basic/no-check, quyền thật vẫn chặn, không lộ credential, bảo toàn nháp và xác minh.

## V1.11.8 — Native WorklogPRO Overtime Synchronization

- Thay cơ chế nhãn mô tả bằng thuộc tính BOOL WorklogPRO đúng worklog. Tự tìm Over Time?/Overtime, có override ID để giải quyết trùng tên; không gọi issue field/editmeta.
- Một PUT WorklogPRO lưu công việc và thuộc tính; giữ author/thuộc tính khác, adjustEstimate=leave. GET riêng kiểm tra lại OT/ngày giờ/thời lượng/nội dung/thuộc tính giữ lại trước trả success. Không retry PUT, không tự rollback khi kết quả chưa rõ.
- History lấy OT native, đánh dấu unknown khi không đọc được, không lấy marker làm nguồn; giữ native OT khi chỉ sửa nội dung. Dọn marker cũ ở worklog được lưu, không migration hàng loạt.
- UI từ chối success thiếu xác nhận native; phản hồi lỗi không đóng form/mất bản nháp khi refresh lịch để đối soát. Tách cache lịch cũ; giữ Lưu đăng nhập và giao diện V1.11.7.
- API fixture kiểm tra quyền, kỳ khóa/403, schema/ID trùng, preserve attrs, overlap, timeout sau commit, read-back không khớp. Browser đi qua handler thật đến fixture WorklogPRO trên PC/mobile.

## V1.11.7 — Random Hue Families, Clean Calendar Header & Remember Login

- Bảng màu ngẫu nhiên 13 họ màu/52 swatch, không ép xanh lá; ưu tiên các hue tách nhau khi còn lựa chọn, tránh lặp ngay hue của dự án, giữ vàng riêng OT.
- Bỏ underline ngày đang chọn, giữ nền chọn và thanh tiến trình log.
- Checkbox Lưu đăng nhập: chỉ lưu sau auth thành công; AES-GCM/IndexedDB với khóa không export; logout/401/mở lại điền form, không auto-login. Bỏ chọn xóa bản lưu.
- Đọc/ghi tuần tự, chống ghi đè bản nháp khi đọc chậm; lỗi auth không đổi bản lưu cũ, lỗi storage không làm mất phiên đã xác thực. Cập nhật PWA cache/script.
- Kiểm tra PC/mobile, lưu sau thành công, không plaintext, hết phiên/reload/logout, bỏ lưu, auth lỗi, đọc chậm và trình duyệt thiếu bộ nhớ.

## V1.11.6 — Refined Random Project Colors & No ETA

- Màu nền dịu, ít bão hòa; viền và KEY rõ, chỉnh riêng Sáng/Tối.
- Cấp màu ngẫu nhiên theo lần mở/làm mới/bật lại, cùng dự án giữ cùng màu trong lần xem; tránh lặp ngay màu trước đó.
- Bỏ ETA/countdown/giờ hoàn thành dự kiến và các mẫu thời gian; giữ %/bước/thời gian đã chạy.
- Kiểm tra mở lại/refresh/reload, ổn định khi đổi theme, ưu tiên OT và không còn ETA ở trạng thái active/lỗi.

## V1.11.5 — Post-log OT, Centered Progress & Full-height Sheets

- Bỏ OT ở form tạo đơn/Bulk, chặn yêu cầu OT tạo từ client cũ trước khi gọi Jira.
- Thay cơ chế field issue bằng nhãn riêng trong comment worklog; không gọi field/editmeta, không ảnh hưởng worklog khác cùng issue. Lưu OT và nội dung trong cùng một lần sửa.
- Không còn suy OT chỉ vì giờ bắt đầu hoặc field issue.
- Tiến trình chuyển vào native dialog giữa màn hình, backdrop tối, khóa đóng khi đang xử lý; hỗ trợ fade và giảm chuyển động.
- Sheet đơn/Bulk phủ hết chiều cao viewport; kéo grip/tiêu đề để đóng, giữ cuộn nội dung. Sheet chi tiết kéo tiêu đề xuống để đóng.
- Giới hạn input/date/time trong khung, loại màu xanh dương khỏi palette dự án và chuyển registry v3.
- Kiểm tra bổ sung API không field OT, roundtrip nhãn, modal progress, full-height/snap/dismiss và picker bounds.

## V1.11.4 — Cool Project Colors & Unified Worklog Editor

- Bảng màu mới ưu tiên mint/sky/lavender, chọn theo khoảng cách OKLab, đổi bảng màu cũ và giữ lựa chọn bật/tắt.
- Nhãn Overtime thống nhất ở Logwork, Bulk và form sửa.
- Form sửa có 5 preset nhanh, tăng/giảm 30 phút, công tắc OT và cùng kiểu trường nhập Logwork.
- Preset không bật bàn phím và không ghi đè bản nháp Logwork mới.
- Sửa OT dùng trường issue Jira, chỉ ghi khi đổi công tắc; kiểm tra giờ/overlap/quyền trước ghi.
- Preflight OT, hoàn tác worklog nếu field thất bại và báo rõ trường hợp hoàn tác chưa đầy đủ.
- Kiểm tra API bật/tắt/kiểu field/rollback và UI PC/mobile, sáng/tối, giữ nháp/đổi hướng.

## V1.11.3 — Adaptive Fullscreen, OT & Project Colors

- PWA cho phép xoay ngang/dọc thay vì khóa portrait.
- Giãn lưới fullscreen theo viewport thực tế, giảm lề/cột giờ và giữ đúng tỷ lệ block.
- OT vàng nhạt cố định ở cả hai theme; ribbon góc và nhãn gọn cho block ngắn.
- Đọc trường OverTime cấp issue theo lô, cache ID trường; fallback theo giờ bắt đầu 17:30, không suy OT chỉ từ cuối tuần.
- Progress T2–T6 xanh lá khi đạt 8h; thời lượng gọn và bỏ block 0 phút.
- Icon bật/tắt màu dự án, cấp màu ổn định/persist, loại dải vàng và ưu tiên OT.
- Thêm kiểm tra metadata/cache OT, bảng màu, thời lượng và fullscreen trên nhiều màn hình.

## V1.11.2 — Fixed Week Calendar, Scroll Lock & Motion

- Bỏ hoàn toàn agenda/danh sách chi tiết dưới lịch tuần; giữ agenda ở lịch tháng.
- Khóa nền khi mở chi tiết bằng inert + overflow + touch/wheel boundary guard; giữ cuộn dọc trong sheet, chặn kéo ngang và scroll chaining.
- Sheet trượt lên/rõ dần 240ms, trượt xuống/mờ dần 190ms; chỉ mở khóa sau khi đóng xong.
- PC popup fade nhẹ; cửa sổ công cụ fade in/out; chuyển kỳ/cách xem lịch fade nhẹ.
- Hủy animation cũ an toàn khi đóng/mở nhanh; lưu/xóa chờ đóng sheet rồi làm mới lịch.
- Giữ focus ở nút Đóng, không tự bật bàn phím; hỗ trợ Reduce Motion.
- Kiểm tra bổ sung: week-only grid, touch/wheel, biên cuộn, animation/rapid reversal và giảm chuyển động.


## V1.11.1 — Mobile Worklog Sheet & Fullscreen Calendar

- Chi tiết worklog mobile chuyển thành native dialog dạng bottom sheet; PC giữ popup.
- Bỏ tự focus vào thời lượng khi mở/đổi hướng màn hình; chạm trường mới nhập.
- Sheet rộng, nội dung cuộn, tiêu đề và lưu/xóa cố định; thích ứng visual viewport khi bàn phím thay đổi.
- Thu gọn thanh lịch mobile, chuyển Danh sách/Lịch vào icon tùy chọn; giữ tải lại, chọn ngày, Tuần/Tháng, T7/CN và tổng giờ.
- Thêm icon toàn màn hình với Native Fullscreen/landscape lock nếu được hỗ trợ; dự phòng chế độ tràn màn hình trong trang nếu bị từ chối.
- Điều hướng ngang gọn, 5 ngày vừa màn 844px; giữ lịch và vị trí cuộn khi thoát.
- Thêm kiểm tra tự động bottom sheet, focus, xoay màn hình, fullscreen, native/denied/unsupported và giữ nháp.


## V1.11.0 — Professional UI & Calendar First

- Mặc định mở Lịch tuần hiện tại, tự tải và giữ tìm KEY khi chuyển chế độ.
- Chuẩn hóa theme, màu chữ, kích thước, nhãn form, dashboard và Sub-task.
- Thời lượng Bulk 208px; preset tách hàng, kiểm tra lỗi ngay cạnh trường.
- Lịch có cột giờ cố định và một vùng cuộn trên PC/mobile; PC dùng popup, mobile giữ form dưới lịch.
- Giữ vị trí cuộn sau tải lại/sửa/xóa cùng kỳ; có nút Thử lại, báo dữ liệu tạm tính, toolbar ổn định khi tải/lỗi.
- Footer Bulk gọn, dễ tiếp cận; cho phóng to trang mobile và focus bàn phím rõ.
- Gom 155 khai báo CSS trùng, gỡ khóa kích thước input PC, đưa ui.css vào PWA shell.
- Sửa đặt focus trễ khi mở nhanh popup chi tiết để không ngắt thao tác nhập.
- Giữ logic API Jira, phân bổ giờ, OT, xác nhận và tiến trình hiện có.


## V1.10.5 — Desktop Worklog Details Popup

- Hiển thị cùng form chi tiết/sửa/xóa trong native dialog trên PC từ 900px; mobile giữ form inline.
- Popup có tên công việc đầy đủ, lỗi thao tác hiển thị tại chỗ, Escape/nền/Đóng, focus bàn phím và giữ vị trí lịch.
- Dùng chung form và dữ liệu khi đổi kích thước PC/mobile, không trùng ID hoặc handler.
- Giữ API, xác nhận xóa, làm mới dữ liệu sau mutation; đồng bộ version/PWA cache.

## V1.10.4 — Readable Mobile Duration

- Tăng chiều rộng ô TimeSpent trong Bulk mobile lên tối đa 192px để không cắt giá trị giờ/phút.
- Chuyển preset giờ xuống hàng riêng, cho phép xuống dòng, giữ nút tăng/giảm 30 phút.
- Trên mobile ngang thấp, cho header/footer Bulk cuộn theo nội dung để vẫn thao tác được ô nhập.
- Giữ nguyên giao diện PC và nghiệp vụ/API. Đồng bộ version và cache PWA.

## V1.10.3 — Desktop Calendar Workspace

- Tái bố cục lịch PC từ 900px: chuyển kiểu xem lên header, toolbar ngang và ô ngày 144px.
- Mở rộng cửa sổ và chiều cao lịch; PC hẹp tự xếp toolbar hai hàng.
- Một vùng cuộn nội dung lịch, bỏ cuộn lồng của lưới tuần; giữ header ngày sticky.
- Lưới 5/7 ngày vừa chiều rộng PC, tăng cỡ chữ block và thu gọn header ngày.
- Mobile giữ nguyên CSS/bố cục V1.10.2; không thay đổi xử lý worklog hoặc API.
- Đồng bộ version app và cache PWA.

## V1.10.2 — Compact Calendar Navigation

- Ẩn bộ lọc ngày/KEY và nút Tìm của Danh sách khi xem Lịch.
- Thêm ô Đến ngày trong thanh điều hướng cố định; tự chuyển đến tuần/tháng chứa ngày được chọn.
- Đồng bộ ngày giữa ô chọn, trước/sau, Hôm nay và ngày trong lưới.
- Lịch không dùng KEY ẩn; giữ KEY khi quay lại Danh sách. Thêm nút ↻ tải lại lịch.
- Đồng bộ version và PWA cache; không thay đổi API.

## V1.10.1 — Fixed Calendar Controls

- Đưa điều hướng kỳ và cụm Tuần/Tháng ra ngoài historyResults để không bị cuộn khuất hoặc header lưới lịch che trên mobile.
- Giữ cụm điều khiển hiển thị khi lịch đang tải; ẩn trong chế độ Danh sách và ẩn tổng tuần cũ khi dữ liệu chưa sẵn sàng.
- Đồng bộ version app/manifest/PWA cache, giữ nguyên nghiệp vụ và API.

## V1.10.0 — Weekly Calendar, Dashboard & Live Progress

### Added
- Lịch tuần/tháng; tuần mặc định T2–T6, bật thêm T7/CN; điều hướng qua tháng/năm.
- Tổng giờ /8h trong tiêu đề từng ngày, tổng tuần /40h phía trên lưới và số giờ còn thiếu.
- Block theo giờ bắt đầu/thời lượng, chia cột khi overlap; mở form xem/sửa/xóa trực tiếp từ block.
- Dashboard hôm nay/tuần này với định dạng Xh Ym, mục tiêu và giờ còn thiếu; giờ cuối tuần riêng.
- Tiến trình server qua NDJSON trên POST đơn/Bulk, % theo giai đoạn, số worklog đã tạo, thời gian đã chạy và ETA.
- Test tuần giao tháng/năm, tổng giờ, layout overlap và HTTP streaming tích hợp.

### Improved
- Dashboard làm mới sau ghi/sửa/xóa, khi quay lại app và khi đổi ngày Việt Nam.
- Cache range dùng chung giữa lịch/dashboard, chống phản hồi cũ ghi cache sau đổi tài khoản hoặc mutation.
- Stream thiếu kết quả cuối được phân loại chưa xác định; chỉ đạt 100% khi nhận thành công.
- Giữ khả năng gọi API bằng JSON; không thêm runtime dependency, database hoặc biến môi trường bắt buộc.
- Đồng bộ version app, manifest, PWA cache và tài liệu triển khai.

## V1.9.0 — Time Stepper & Worklog Calendar

### Added
- Nút tăng/giảm 30 phút và ArrowUp/ArrowDown trong TimeSpent của form đơn, Bulk và sửa worklog.
- Icon hiện/ẩn mật khẩu đăng nhập, nhãn trợ năng và trạng thái aria-pressed.
- Chuyển kiểu xem Danh sách/Lịch, lịch tháng từ Thứ 2 đến Chủ nhật, tổng giờ/số worklog từng ngày, danh sách giờ trong ngày và mở form sửa từ sự kiện.
- API lịch sử hỗ trợ khoảng ngày tối đa 31 ngày; truy vấn tháng theo issue một lần, lọc tác giả/timestamp theo giờ Việt Nam.
- Test helpers, tháng nhuận, timezone, lọc tác giả và tình huống API tải một phần/lỗi.

### Improved
- Worklog đã log gần toàn màn hình mobile; desktop rộng/cao hơn; bộ lọc gọn và một vùng cuộn chính.
- Mở lịch sử tự tải dữ liệu; làm mới sau sửa/xóa và bỏ cache tháng sau mutation.
- Mô tả trùng Summary không lặp lại trong thẻ lịch sử.
- Phân biệt lỗi truy vấn, tải thiếu và kết quả rỗng; bỏ phản hồi request cũ khi đổi ngày/kiểu xem.
- Cập nhật version, manifest và cache PWA; bổ sung helper mới vào app shell.

### Deployment
- Không thêm thư viện runtime, database hoặc biến môi trường bắt buộc mới.
- Tiếp tục dùng một Vercel Function qua api/index.js và các biến môi trường của V1.8.0.
