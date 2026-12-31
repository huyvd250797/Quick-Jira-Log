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

Trong thư mục Quick-Jira-Log, dùng Node 24.x: `npm ci`, `npm test` hoặc `npm run test:dashboard-progress`. Stack static + Node API không có script frontend build riêng; giữ vercel.json và kết nối GitHub → Vercel hiện tại. Không force push.

Kiểm tra phiên bản/cấu trúc và controller dashboard hiện có; chưa nghiệm thu hình học bằng browser vì thiếu executable Chromium. Chưa push GitHub/deploy. Có thể rollback source về V1.46.0 mà không đổi database.

Đề xuất kế tiếp V1.46.2 — Company Calendar Import & Review (CSV + xem trước), chưa duyệt/chưa xây dựng.

---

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

# Quick Jira Log V1.45.0 — Shared Company Calendar & Working-Day Reminders

Nâng cấp từ ZIP V1.44.2 Boss cung cấp. Giữ nguyên Tổng hợp chi tiết full-screen, lịch tháng đọc nhanh, các chủ đề và chức năng Jira hiện có.

## Thay đổi phiên bản

- Cài đặt → **Lịch làm việc công ty**: xem ngày nghỉ mặc định theo năm; thêm/sửa ngày hoặc khoảng ngày nghỉ bổ sung/nghỉ bù, làm bù; xóa điều chỉnh để trở về lịch mặc định.
- Chỉ username Jira **HuyVD** được sửa mặc định. Biến Vercel `APP_ADMIN_JIRA_USERS=HuyVD` được đọc phía server, không phải quyền admin Jira. Backend lấy danh tính từ cookie mã hóa và xác thực lại `/myself` trước khi ghi. Bảng/RPC không cho anon/authenticated ghi trực tiếp.
- Một lịch chung cho mọi tài khoản trên **cùng app/Supabase project**. Không bao gồm nghỉ phép cá nhân. Lịch khác công ty cần project riêng hoặc thiết kế tenant riêng; phiên bản này không trộn nhiều công ty.
- Đồng bộ khi đăng nhập, mở Cài đặt, quay lại app và mỗi 60 giây khi app đang hiển thị. Trước các luồng tính toán quan trọng kiểm tra lịch không cũ quá 30 giây. Không phải Supabase Realtime. Không tự thay nội dung hoặc vị trí worklog đã xác nhận trên Jira.
- Giờ mục tiêu ngày/tuần/tháng và tự phân bổ dùng lịch chung; tuần có làm bù T7/CN sẽ tính cả ngày đó. Thông báo được tính trực tiếp trong database, không phụ thuộc app đang mở.
- Giữ đúng **7 quy tắc nghỉ mặc định đang có trong source**: 01/01, Giỗ Tổ Hùng Vương 10/3 âm lịch, 30/04, 01/05, 27/07, 02/09, 24/11. Không tự bổ sung/bỏ ngày hay suy diễn nghỉ bù. Đây là lịch hiện có của app, không phải tuyên bố về danh sách nghỉ theo luật. Các sự kiện/chủ đề khác không mặc nhiên được coi là ngày nghỉ.
- Hỗ trợ năm 1900–2199, mỗi lần điều chỉnh tối đa 366 ngày; ghi chú tối đa 160 ký tự. Có revision chống lưu đè và nhật ký thay đổi server. Một ngày chỉ có một điều chỉnh; cấu hình làm bù ưu tiên trên cuối tuần/ngày nghỉ mặc định.

## Quy tắc thông báo — giờ Việt Nam

| Lựa chọn duy nhất của thiết bị | 17:30 |
| --- | --- |
| Hằng ngày (mặc định) | Mỗi ngày làm việc |
| Hằng tuần | Ngày làm việc cuối tuần, tuần T2–CN |
| Hằng tháng | Ngày làm việc cuối tháng |

Ngày nghỉ không gửi nhắc theo lịch. T7/CN làm bù là ngày làm việc. Tuần/tháng không có ngày làm việc thì bỏ lượt tương ứng. Tuần được tính đầy đủ cả khi đi qua ranh giới tháng/năm.

Nội dung: ngày làm việc cuối tháng ưu tiên chốt tháng; sau đó ngày làm việc cuối tuần dùng nội dung tuần; các ngày thường dùng nội dung hôm nay. Lịch tuần vẫn chỉ gửi khi đến ngày làm việc cuối tuần; ngày chốt tháng nằm giữa tuần không tự sinh thêm lượt 17:30 cho lựa chọn tuần.

**21:00 ngày làm việc cuối tháng** gửi nhắc bổ sung cho tất cả thiết bị đã bật, bất kể radio ngày/tuần/tháng:

> ⚠️ Hoàn tất logwork tháng 11/2026
> Hôm nay chốt công cuối tháng. Vui lòng kiểm tra và hoàn tất logwork trước 00:00‼️

Tháng/năm động. Nhắc chung dù log đủ hay chưa. Mỗi thiết bị tối đa một lịch 17:30/ngày; 21:00 là lượt riêng. Giữ lease/retry/expiry, không catch-up 17:30 lúc 21:00 ngày chốt, không tạo cron thứ hai. Khi sửa lịch, hủy các lượt chưa gửi không còn hợp lệ, cập nhật nội dung và vô hiệu hóa lease cũ; cron tính lượt kế tiếp theo lịch mới. Thay đổi lịch sau khi một mốc đã qua có thể tạo lượt trong cửa sổ gửi còn hiệu lực; không phát lại lượt đã được dịch vụ push chấp nhận. Lượt đã chuyển tới dịch vụ push không thể thu hồi; không bảo đảm tuyệt đối exactly-once khi mất ACK mạng.

## Nâng cấp từ V1.44.2 đang chạy

1. Sao lưu database và giữ ZIP/biến môi trường của bản đang chạy.
2. Trong **Supabase → SQL Editor**, chạy toàn bộ **`migrations/008_company_work_calendar.sql`** hoặc file TXT tương ứng, một lần. Đây là migration tăng dần sau 006 (hoặc sau bản sửa Unicode 007 nếu Boss đã chạy). **Không chạy lại 001–006/007, không reset bảng/thiết bị.** Có thể chạy lại 008 an toàn; dữ liệu điều chỉnh và revision được giữ. File SQL dùng ASCII với biểu thức `U&` và mã Unicode: đây là cú pháp đúng, copy nguyên nội dung, không sửa các dấu gạch chéo/mã ký tự.
3. Trên **Vercel → Settings → Environment Variables**, thêm `APP_ADMIN_JIRA_USERS` = `HuyVD`, giữ nguyên `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (hoặc key service_role cũ), `APP_PUBLIC_URL`, VAPID và cron secret hiện có. Các khóa đặc quyền chỉ ở server; không thêm vào frontend hay Git.
4. Push source mới vào repo đang dùng rồi deploy lại Vercel. Root Directory là thư mục chứa `package.json`. Node **24.x**, cài `npm ci`; **không có frontend build command/output directory riêng**. Không tự thêm `npm run build` vì dự án static + `/api/index.js` không khai báo script đó. Vercel cấu hình giữ trong `vercel.json`.
5. Migration trước deploy để app mới đọc được lịch và `scheduleVersion=5`. Nếu chưa migrate, UI báo lỗi và không âm thầm tính lịch công ty bằng dữ liệu mặc định cũ.
6. Đăng nhập `HuyVD` → Cài đặt → Lịch làm việc công ty. Thêm nghỉ hoặc làm bù, bấm **Lưu lịch chung**. Tài khoản khác chỉ xem. Nút **Xóa** trong danh sách chỉ điền thao tác khôi phục; bấm **Lưu lịch chung** mới thực sự xóa điều chỉnh.
7. Kiểm tra trên tài khoản khác sau **Tải lại** hoặc trong 60 giây, rồi gửi thử thông báo. Thông báo thử là thao tác thủ công nên vẫn dùng được ngày nghỉ, không thuộc lịch tự động.
8. Cron cũ tiếp tục mỗi phút; không đổi tên/job, không tạo thêm scheduler. `PUSH_REMINDERS_ENABLED=false` chỉ dừng gửi push; chức năng lịch công ty vẫn lưu/đọc độc lập nếu Supabase đã cấu hình.

### Cài dependency và kiểm tra source

```bash
npm ci
npm test
npm run test:company-calendar
```

Chạy lệnh trong thư mục `Quick-Jira-Log`. Frontend có thể xem qua HTTP server local; các thao tác Jira/Supabase cần API Vercel và biến môi trường thật (không dùng file://). Hướng dẫn chạy local/API, GitHub và triển khai nền tảng đầy đủ nằm trong các phần hướng dẫn gốc bên dưới. Không force push để ghi đè lịch sử repo.

Nếu lịch không tải: kiểm tra migration 008, khóa server, URL Supabase, log Function. Nếu lưu lỗi phiên Jira: đăng nhập lại Jira; quyền chỉ hiện ở UI chưa đủ, backend còn xác thực lại khi lưu. Nếu báo lịch thay đổi: tải lại rồi kiểm tra điều chỉnh trước khi lưu lại. Nếu app cũ bị cache: chấp nhận bản cập nhật/reload, shell cache V1.45.0.

**Rollback:** ưu tiên rollback source V1.45.0 chỉ sau khi đã sao lưu và quyết định lịch gửi cần dùng. Rollback frontend không tự rollback database/cron. Nếu muốn trở về hoàn toàn hành vi V1.44.2, tắt `PUSH_REMINDERS_ENABLED`, khôi phục bộ hàm push từ backup đã xác minh (giữ sửa Unicode nếu có), kiểm tra queue rồi mới bật lại; không xóa subscriptions hay tự chạy ngược các migration lịch sử trên production.

## Xác minh và trạng thái

Kiểm thử tự động gồm PostgreSQL WASM (PGlite) chạy SQL thật, phân quyền, lịch mặc định/âm lịch, nghỉ nối cuối tuần, T7/CN làm bù, tháng nhuận, tuần/tháng toàn ngày nghỉ, queue pending/leased và chống phát lại, revision, UI lifecycle và hồi quy toàn app. Chưa chạy migration trên Supabase thật, chưa kiểm tra giao diện trực quan bằng browser hoặc gửi thông báo thật trong phiên nâng cấp này; Chromium thực thi không có trong môi trường. Không tuyên bố đã deploy/push.

Phiên bản kế tiếp đề xuất **V1.45.1 — Company Calendar Import & Review**: nhập lịch từ CSV, xem trước xung đột trước khi lưu. Chưa được Boss duyệt và chưa xây dựng.

---

## Tài liệu các phiên bản trước (lịch sử; quy tắc mới ở trên được ưu tiên)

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

- Khôi phục đúng mã màu light mode của 10 chủ đề từ V1.39.3, gồm nền, thẻ và màu nhấn. Nút sáng/tối tiếp tục đổi chế độ và lưu lựa chọn.
- Thêm lại khung xem trước nhỏ trong cấu hình, có hình chủ đề, tên và thanh giờ mẫu. Chọn chủ đề hoặc hiệu ứng sẽ cập nhật ngay khung này.
- Nút **Xem trước** vẫn mở dashboard hiện tại với chủ đề tạm. Bấm **Tắt xem trước** hoặc **ESC** để quay về cấu hình, giữ bản nháp.
- Giữ cách hiển thị chữ và nền hàng Sub-task đồng bộ để dữ liệu dễ đọc ở hai chế độ.

Nâng cấp bằng cách tích hợp source vào nhánh deploy hiện có, giữ cấu hình Vercel và biến môi trường. Dùng Node.js 24.x, chạy `npm ci` và `npm test`. Cập nhật PWA sau deploy và kiểm tra V1.39.8. Không cần migration.

Bản kế tiếp đề xuất là V1.40.0 — Tra cứu & Logwork.

---

# Quick Jira Log V1.39.7 — Seasonal Light Palettes

Light mode và dark mode có bảng màu riêng cho mỗi chủ đề. Nút đổi chế độ tiếp tục lưu lựa chọn của người dùng. Dashboard, đăng nhập, splash và chức năng xem trước áp dụng bảng màu tương ứng chế độ đó.

| Chủ đề | Light mode |
| --- | --- |
| Tết Nguyên đán | Đào đỏ, kem cam và nhấn đỏ rượu |
| Nghỉ mát | Xanh ngọc biển, mint và nhấn teal |
| Ngày 30/04 | San hô, kem cam và nhấn đỏ cờ |
| Quốc tế Thiếu nhi | Xanh trời và nhấn xanh cobalt |
| Sinh nhật | Hồng phấn, hồng mauve và nhấn tím mận |
| Tết Trung thu | Tím lavender và nhấn tím chàm |
| Khai giảng | Xanh lá sage và nhấn xanh rêu |
| Halloween | Tím lilac và nhấn tím nho |
| Ngày 20/11 | Vàng mật ong, vàng kem và nhấn nâu ấm |
| Giáng sinh | Xanh băng và nhấn xanh dương |

Thẻ giờ, hàng Sub-task có dữ liệu, ô tìm kiếm và nút làm mới dùng cùng bảng màu. Xem trước trên dashboard thật sử dụng chế độ sáng/tối hiện tại.

Nâng cấp bằng cách tích hợp source vào nhánh deploy hiện có. Giữ Node.js 24.x, cấu hình Vercel và biến môi trường hiện tại. Chạy `npm ci`, `npm test` rồi cập nhật PWA sau deploy. Không cần migration.

Bản kế tiếp đề xuất là V1.40.0 — Tra cứu & Logwork.

---

# Quick Jira Log V1.39.6 — Live Dashboard Preview

- Nút sáng/tối luôn hoạt động, kể cả khi chủ đề đến ngày áp dụng. Lựa chọn này vẫn được lưu và dùng cho các màn chức năng. Dashboard và đăng nhập sử dụng bảng màu tối riêng của chủ đề.
- Nút **Xem trước** trong cấu hình tạm áp dụng chủ đề đang chọn lên chính dashboard và dữ liệu hiện có của app. Có thanh **Tắt xem trước**. Trên PC có thể nhấn **ESC**. Cả hai cách đều trở về cấu hình đang chỉnh với nội dung và vị trí cuộn đã giữ lại.
- Trong thời gian xem trước, dashboard hiển thị để xem và cuộn. Các thao tác ghi dữ liệu hoặc điều hướng được chặn. Chủ đề tạm chỉ tồn tại trong bộ nhớ. Bấm **Lưu cài đặt** sau khi trở lại cấu hình để lưu.
- Sửa ghi đè padding native select trên PC do quy tắc CSS cũ có !important.

Nâng cấp bằng cách tích hợp source vào nhánh deploy đang dùng, giữ Node.js 24.x, biến môi trường và cấu hình Vercel. Trong thư mục source chạy `npm ci`, `npm test`. Sau deploy, bấm **Cập nhật** ở PWA và kiểm tra V1.39.6. Không cần migration.

Bản kế tiếp đề xuất là V1.40.0 — Tra cứu & Logwork.

---

# Quick Jira Log V1.39.5 — Dashboard Preview & Theme Scope

- Sửa ô chọn chủ đề, hiệu ứng và lịch bị cắt chữ trên PC bằng chiều cao cố định 46 px, line-height native và padding dọc bằng 0.
- Xem trước hiển thị dashboard với dữ liệu minh họa, gồm header, trạng thái Jira, hai thẻ giờ, Sub-task và thanh điều hướng. Chọn chủ đề và hiệu ứng chỉ thay đổi mẫu này. Bấm Lưu cài đặt để lưu theo lịch.
- Khi chủ đề hoạt động, dashboard và trang đăng nhập dùng dark mode. Các màn chức năng, form và Cài đặt sử dụng chế độ sáng/tối đã lưu. Đổi tùy chọn trong Cài đặt có hiệu lực trên các màn đó. Trở về dashboard sẽ dùng màu tối của chủ đề.

Nâng cấp từ V1.39.4 bằng cách tích hợp toàn bộ source vào nhánh deploy hiện có. Giữ Node.js 24.x, biến môi trường và cấu hình Vercel hiện tại. Chạy `npm ci`, `npm test`, sau đó cập nhật PWA và kiểm tra nhãn V1.39.5. Không cần migration.

Bản kế tiếp đề xuất là V1.40.0 — Tra cứu & Logwork.

---

# Quick Jira Log V1.39.4 — Stable Scenes & Seasonal Dark Mode

Khi chủ đề đang đến ngày áp dụng và được bật, app tự cố định dark mode ở màn Tổng quan, đăng nhập và màn tải. Các màn dùng chung bảng màu của app cũng theo dark mode. Nút sáng/tối được khóa và có nhãn “Tối · Theo chủ đề”. Khi hết lịch, app khôi phục lựa chọn sáng/tối đã lưu.

Bản này sửa hai cảnh **Tết Trung thu** và **Ngày 30/04**. Mây và đèn ông sao chuyển động trong vùng riêng, hình tròn của mặt trăng được khóa. Chuyển động lá cờ chỉ tác động lên phần vải và ngôi sao. Dinh Độc Lập, đài phun nước và cột cờ đứng yên.

Bốn video dự phòng của các hiệu ứng này đã được dựng lại và đổi tên để PWA tải đúng bản mới. Đưa toàn bộ thư mục lên nhánh deploy hiện có rồi bấm **Cập nhật** trong PWA. Thử cả hai hiệu ứng của mỗi chủ đề tại **Cài đặt → Giao diện → Cấu hình giao diện → Xem trước**. Không cần migration.

---

# Quick Jira Log V1.39.3 — Scene Motion Refinement

- Tết, Khai giảng và 20/11 dùng hình cánh mai, cánh phượng đỏ và cánh hướng dương. Halloween có dơi vỗ cánh bay ngang, với ánh sáng thay đổi tại đúng hai mắt bí ngô.
- Nghỉ mát, 30/04, Sinh nhật, Trung thu và Halloween dùng kết cấu từ chính tranh gốc. App biến dạng vùng bọt sóng, tàu dừa, cờ, lửa nến và đèn ông sao hoặc thay đổi độ sáng vùng được chọn. Từng bông tuyết Giáng sinh dùng hiệu ứng cũ.
- Nếu WebGL không khả dụng, app thử phát video H.264 không tiếng, lặp 6 giây, 60 khung hình/giây. Video này tải khi cần từ máy chủ. Nếu trình duyệt chặn tự phát hoặc chưa tải được video, tranh tĩnh vẫn xuất hiện và hiệu ứng CSS của chủ đề tiếp tục chạy theo cài đặt.
- Khung Xem trước và giao diện áp dụng dùng chung ảnh và hiệu ứng. Tắt chuyển động, bật Giảm chuyển động hoặc ẩn tab sẽ dừng việc dựng khung hình động.

## Nâng cấp

1. Dùng Node.js 24.x. Trong thư mục source, chạy `npm ci` và `npm test`.
2. Tích hợp source vào nhánh deploy với cấu hình Vercel và biến môi trường hiện có. Giữ thư mục `seasonal-motion/` để máy chủ phục vụ video dự phòng. Khi mở lại PWA, bấm **Cập nhật**.
3. Kiểm tra trong **Cài đặt → Giao diện → Cấu hình giao diện → Xem trước**. Kiểm tra V1.39.3 trên màn tải sau khi cập nhật. Không cần migration.

---

# Quick Jira Log V1.39.2 — Seasonal Motion & Entry Screens

- Chủ đề tự áp dụng đúng lịch khi đã tích **Áp dụng chủ đề theo lịch**. Khi trùng lịch, app dùng thứ tự ưu tiên. Các khoảng ngày và checkbox lặp hằng năm từ bản cũ vẫn dùng được. Giá trị Chế độ áp dụng cũ không còn chi phối kết quả.
- Khung xem trước dùng cùng cảnh và hiệu ứng với màn chính. Ảnh nền đứng yên, các vật thể trang trí dịch chuyển trên lớp riêng. Cờ 30/04 có hình học vải thay đổi theo thời gian trên Canvas. Hai hiệu ứng Giáng sinh đều có bông tuyết rơi, với mật độ khác nhau.
- Màn tải và màn đăng nhập dùng lịch lễ mặc định khi chưa xác định tài khoản. Khi đăng nhập, app chuyển sang lịch riêng của tài khoản Jira. Khi tắt chuyển động hoặc thiết bị yêu cầu giảm chuyển động, vẫn xem được cảnh tĩnh.

## Nâng cấp

1. Giải nén ZIP, mở thư mục có `package.json`. Dùng Node.js 24.x, chạy `npm ci` rồi `npm test`.
2. Tích hợp source vào nhánh triển khai hiện có. Vercel dùng Framework Other, Node.js 24.x, file `vercel.json` và biến môi trường hiện có. Nếu chạy local, cài Vercel CLI, thiết lập biến theo `.env.example` rồi chạy `vercel dev`.
3. Khi PWA báo phiên bản mới, bấm **Cập nhật**. Kiểm tra V1.39.2, mở **Cài đặt → Giao diện → Cấu hình giao diện → Xem trước** và thử chủ đề Giáng sinh, 30/04 và công tắc chuyển động.
4. Không cần migration. Có thể triển khai lại V1.39.1 nếu cần quay về bản trước.

Bản kế tiếp đề xuất là **V1.40.0 — Tra cứu & Logwork**.

---

# Quick Jira Log V1.39.1 — Seasonal Preview & Artwork

- Mười chủ đề dùng minh họa có chiều sâu theo mẫu giao diện. Hình đầu trang và ảnh xem trước dùng chung tệp WebP. Chuyển động nằm trong một lớp riêng với transform/opacity và tôn trọng tùy chọn Giảm chuyển động. Giáng sinh dùng xanh dương và trắng.
- Trong **Cài đặt → Giao diện → Cấu hình giao diện**, ảnh xem trước hiện ngay khi chọn chủ đề hoặc hiệu ứng. Nút **Xem trước** cuộn về khung ảnh để xem lại mà chưa cần lưu.
- **Lịch mặc định** tự lặp hằng năm ở các dịp đã có sẵn lịch. **Ngày cụ thể** cho phép chọn khoảng ngày một lần. Bật **Lặp lại hằng năm** để nhập ngày/tháng, có thể nhập trùng hai mốc cho một ngày. Sinh nhật và Nghỉ mát tự nhập. Các thiết lập đã lưu từ V1.39.0 tương thích với các ô mới.

## Nâng cấp

1. Mở thư mục chứa `package.json` với Node.js 24.x rồi chạy `npm ci` và `npm test`.
2. Tích hợp source vào nhánh triển khai hiện có. Vercel giữ cấu hình **Other**, Node.js 24.x, `vercel.json` và biến môi trường hiện có. Để chạy local với API Jira, đặt biến theo `.env.example` và chạy `vercel dev`.
3. Sau khi deploy, bấm **Cập nhật** nếu PWA báo có phiên bản mới. Kiểm tra nhãn **V1.39.1** rồi thử đổi chủ đề, xem trước và chỉnh một lịch ngày cụ thể.
4. Không cần chạy migration mới. Có thể redeploy V1.39.0 nếu cần quay về phiên bản trước.

Bản kế tiếp đề xuất là **V1.40.0 — Tra cứu & Logwork**, chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả.

---


# Quick Jira Log V1.39.0 — Seasonal Themes

Vào **⚙ Cài đặt → Giao diện → Cấu hình giao diện** sau khi đăng nhập Jira. Chọn **Theo lịch** để đổi chủ đề tự động, **Chọn thủ công** để áp dụng một chủ đề liên tục, hoặc **Mặc định** để trở về giao diện sáng/tối thông thường. Sáng/tối vẫn được chọn bằng nút hiện có. Trong cửa sổ cấu hình, mẫu xem trước cập nhật theo chủ đề và hiệu ứng đang chọn. Bấm **Lưu cài đặt** ở góc phải để áp dụng.

## Lịch và hiệu ứng

| Chủ đề | Lịch mặc định | Hiệu ứng chọn được |
| --- | --- | --- |
| Tết Nguyên đán | 27 tháng Chạp đến mùng 5 Tết theo âm lịch Việt Nam | Cánh mai rơi, cành mai lay nhẹ |
| Nghỉ mát | Đặt theo lịch nghỉ thực tế | Sóng vỗ chậm, lá dừa lay nhẹ |
| Ngày 30/04 | 30/04–01/05 | Quốc kỳ bay nhẹ, ánh sáng trên mặt cờ |
| Quốc tế Thiếu nhi | 01/06 | Diều lượn nhẹ, bong bóng bay lên |
| Sinh nhật | Tự đặt theo từng tài khoản Jira | Nến lung linh, giấy màu chúc mừng |
| Tết Trung thu | 13–15 tháng 8 âm lịch Việt Nam | Đèn ông sao đung đưa, mây trôi ngang mặt trăng |
| Khai giảng | 05/09 | Trang vở lật nhẹ, lá rơi |
| Halloween | 30–31/10 | Nến bí ngô lung linh, sương trôi chậm |
| Ngày 20/11 | 19–20/11 | Cánh hoa rơi, ánh sáng lướt trên thiệp |
| Giáng sinh | 20–25/12 | Tuyết rơi thưa, dây đèn trắng sáng dịu |

- **Sinh nhật hằng năm.** Chọn **Sinh nhật → Lặp hằng năm**, nhập ngày/tháng theo dạng `DD/MM`. Nhập cùng một ngày ở hai ô để áp dụng đúng ngày đó. Mốc 29/02 chỉ được áp dụng vào năm nhuận. Mỗi tài khoản Jira có cấu hình riêng trong trình duyệt hiện tại. Muốn dùng trên thiết bị khác, nhập lại tại thiết bị đó.
- **Khoảng ngày tùy chỉnh.** Lịch dương tùy chỉnh có thể lặp hằng năm hoặc áp dụng một lần. Lịch lặp từ tháng 12 đến tháng 1 tự qua năm. Chọn **Lịch mặc định** để trả Tết hoặc Trung thu về lịch âm của app. Các khoảng tính cả ngày đầu lẫn ngày cuối.
- **Lịch trùng nhau.** Dùng các nút mũi tên để chỉnh ưu tiên. Số 1 là cao nhất. Theo mặc định, Sinh nhật đứng đầu, Nghỉ mát đứng cuối. App dùng giờ Việt Nam để đánh giá khi mở, khi quay lại app hoặc qua nửa đêm trong phiên đang mở.
- **Chuyển động.** Có công tắc cho toàn app và riêng từng chủ đề. Cài đặt Giảm chuyển động của thiết bị có hiệu lực với cả màn chính và xem trước. Các cảnh đầu trang được vẽ SVG theo mockup, tách lớp theo vật thể. Chỉ tối đa ba lớp chuyển động với transform/opacity, tạm dừng cảnh màn chính khi có modal, ngừng chuyển động khi trang vào nền. Giáng sinh dùng xanh dương và trắng. Nội dung trong thẻ dữ liệu dùng nền trơn.
- Cấu hình giao diện dùng bộ nhớ trình duyệt, gắn với tài khoản Jira đang đăng nhập. Tính năng không gửi ngày sinh lên Jira hoặc máy chủ.

## Chạy và nâng cấp

1. Giải nén ZIP, mở thư mục `Quick-Jira-Log` bằng Node.js 24.x. Chạy `npm ci` rồi `npm test`. App dùng HTML/CSS/JavaScript tĩnh và Vercel Function tại `/api`, không có bước biên dịch frontend.
2. Để chạy với Jira trên máy, đặt `APP_SESSION_SECRET` từ 32 ký tự trở lên và các biến hiện có theo `.env.example`, sau đó chạy `vercel dev` từ thư mục source. Không dùng `file://` vì cần API. Xem ghi chú trong `.env.example` về thời hạn phiên, Redis/KV và WorklogPRO.
3. Với repo có sẵn, clone/fetch nhánh deploy, tích hợp source và giữ thay đổi riêng trước khi commit/push. Nếu tạo repo mới, chạy `git init -b main`, `git add .`, `git commit -m "Release v1.39.0"`, thêm remote GitHub và `git push -u origin main`. Giữ file môi trường thật ngoài Git.
4. Vercel dùng repo/nhánh hiện có hoặc Import Project từ GitHub. Đặt Framework **Other**, Node.js **24.x**, root chứa `index.html`, `package.json` và `api/`. Giữ `vercel.json`, Build Command và Output Directory theo mặc định. Dùng cùng biến môi trường đang hoạt động rồi deploy. Bản sau có thể deploy tự động khi push vào nhánh đã kết nối.
5. Mở URL deploy, kiểm tra nhãn **V1.39.0**, đăng nhập và thử chọn Giáng sinh, bật/tắt chuyển động, sửa lịch Sinh nhật và chuyển lại **Theo lịch**. Nếu dùng PWA, bấm **Cập nhật** khi có thông báo. Nếu trang vẫn hiện bản cũ, kiểm tra deployment và chờ service worker tải xong trước khi bấm cập nhật.
6. **Không cần chạy migration mới.** Có thể redeploy V1.38.6 để quay về bản trước. Để phát triển tiếp, dùng lại ZIP V1.39.0.

Xem `TESTING.md` để chạy bộ kiểm tra trên trình duyệt và đo FPS trên thiết bị mục tiêu. **Bản kế tiếp đề xuất** là **V1.40.0 — Tra cứu & Logwork**, chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả.

---


# Quick Jira Log V1.38.6 — Visual QA

- Rà soát màn chính và taskbar. Giữ thứ tự, nhãn, vùng bấm và quy tắc ẩn thanh công cụ khi mở màn chức năng hoặc form.
- Chỉnh điểm tràn chữ ở thẻ Tra cứu, dòng Subtask trong Chi tiết và số liệu dài trên thẻ thành viên. Giữ quy tắc cắt tên và vùng hiển thị hiện có.
- Cải thiện khả năng tiếp cận thanh nút Logwork khi cuộn. Trên mobile, popup xác nhận bám theo vùng nhìn khi bàn phím mở. Phần tóm tắt được cuộn riêng nếu không đủ chỗ. **Hủy**, **Xác nhận** và **Log & Next** giữ thứ tự hiện có.
- Giới hạn độ rộng nhãn trên block lịch ngắn để mã và nhãn trạng thái cùng có chỗ hiển thị. Giữ trục giờ, khung lịch, thao tác kéo, chỉnh thời lượng và xác nhận theo V1.38.5.
- Kiểm tra tính nhất quán màu biểu đồ và chú giải. Giữ công thức, bộ lọc và luồng **Tổng hợp → Tuần → Sub-task Type**.

## Nâng cấp

1. Giải nén ZIP, mở thư mục chứa `package.json` bằng Node.js 24.x, chạy `npm ci` và `npm test`.
2. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh deploy và dùng cấu hình hiện tại. Nếu chạy local, dùng `.env.example` và `vercel dev`.
3. Kiểm tra footer hiển thị V1.38.6. Nếu dùng PWA, bấm **Cập nhật** khi có thông báo. Kiểm tra màn chính, Jira, Logwork, Lịch và báo cáo ở cả hai chế độ sáng/tối. Trên mobile, thử mở bàn phím và cuộn nội dung trước khi xác nhận.
4. **Không cần chạy migration mới.** Có thể triển khai lại V1.38.5 để quay về bản trước.

**Bản kế tiếp đề xuất** là V1.40.0 — Tra cứu & Logwork, chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả.

---

# Quick Jira Log V1.38.5 — Calendar & Reports Polish

- Đổi nhãn **Worklog đã log** thành **Lịch** trên thanh công cụ PC, taskbar mobile và tiêu đề màn lịch. Sau khi ghi lịch nháp, tiêu đề trở lại **Lịch**.
- Tăng tương phản trục giờ, vạch chia và ngày hiện tại. Dùng màu kèm nhãn **Đã log**, **Chưa log** hoặc **Chưa lưu**. Trạng thái cần kiểm tra có nhãn riêng. Lưới giờ và thao tác kéo, chỉnh thời lượng, xác nhận giữ theo V1.38.4.
- **Tổng hợp → Tuần** giữ vị trí mở từ taskbar và thao tác xem chi tiết theo Sub-task Type. Màu Giờ thường, OT và Chưa rõ đồng bộ giữa cột biểu đồ và chú giải.
- Làm rõ tên thành viên, số thứ tự, giờ và man-days trong Thống kê dự án. Số liệu dùng chữ số độ rộng đều.
- Trạng thái tải, trống, tạm tính và lỗi dùng màu và nội dung giải thích. Bộ lọc, công thức và API giữ theo bản nền.

## Nâng cấp

1. Giải nén ZIP, mở thư mục chứa `package.json` bằng Node.js 24.x, chạy `npm ci` và `npm test`.
2. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh deploy và dùng cấu hình hiện tại. Nếu chạy local, dùng `.env.example` và `vercel dev`.
3. Sau khi cập nhật, kiểm tra footer V1.38.5. Mở **Lịch**, **Tổng hợp → Tuần** và **Thống kê dự án** ở cả giao diện sáng và tối. Dùng cùng bộ lọc để đối chiếu số liệu với V1.38.4.
4. **Không cần chạy migration mới.** Có thể triển khai lại V1.38.4 để quay về bản trước.

**Bản tiếp theo** là V1.38.6 — Visual QA.

---

# Quick Jira Log V1.38.4 — Jira Cards & Forms Polish

- Tăng tương phản của mã Jira và tên công việc trong Tra cứu. Thông tin dự án, người phụ trách và dòng phụ dùng màu chữ phụ. Vẫn áp dụng quy tắc hiển thị tên dài hiện có.
- Đồng bộ kiểu chữ và nhãn trạng thái giữa Tra cứu và Chi tiết. Jira Done dùng sắc xanh lá, nhóm In Progress dùng xanh dương. Nhãn chữ và vị trí giữ theo bố cục V1.38.3.
- Form Logwork đồng bộ ô ngày, thời lượng, OT và mô tả. Viền focus rõ hơn. Hiện lỗi cạnh ô ngày, thời lượng hoặc mô tả. Mô tả chỉ có khoảng trắng được báo ngay trước bước xác nhận, phù hợp với điều kiện hiện có của máy chủ.
- Nút gửi đang xử lý có nhãn và trạng thái trợ năng riêng. Hủy, Xác nhận, Log Work và Log & Next giữ vị trí và trình tự thao tác.

## Nâng cấp

1. Giải nén ZIP, mở thư mục chứa `package.json` bằng Node.js 24.x rồi chạy `npm ci` và `npm test`.
2. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh deploy và dùng cấu hình hiện tại. Nếu chạy local, dùng `.env.example` và `vercel dev`.
3. Sau khi cập nhật, kiểm tra footer hiển thị V1.38.4. Dùng Tra cứu để kiểm tra tên dài và nhãn trạng thái. Trong Logwork, thử thời lượng sai và mô tả trống, sau đó sửa lại để kiểm tra lỗi biến mất.
4. **Không cần chạy migration mới.** Có thể triển khai lại V1.38.3 để quay về bản trước.

**Bản kế tiếp** là V1.38.5 — Calendar & Reports Polish.

---

# Quick Jira Log V1.38.3 — Home & Toolbar Polish

- Màn chính làm nổi số giờ thường hôm nay và tuần này. Các nhãn kỳ, mục tiêu và số giờ còn thiếu dễ phân biệt hơn.
- Rãnh thanh tiến độ và phần đã log dùng màu theo giao diện sáng/tối. Giữ cách tính và các nhãn hiện có, gồm thông báo cuối tuần và dữ liệu tạm tính.
- Thẻ giờ, trạng thái tài khoản và danh sách Subtask dùng viền dịu hơn và bóng nhẹ. Thanh công cụ dùng cùng màu icon, nét và độ tương phản nhãn.
- Giữ bố cục, thứ tự nút, vùng bấm và quy tắc hiện taskbar của V1.38.2. Vào **Tổng hợp → Tuần** từ taskbar để xem giờ thường, OT, tổng giờ và phân bổ theo Sub-task Type.

## Nâng cấp

1. Giải nén ZIP và dùng Node.js 24.x. Chạy `npm ci` rồi `npm test` trong thư mục chứa `package.json`.
2. Để chạy local với Jira, cấu hình theo `.env.example` rồi chạy `vercel dev`. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh deploy và giữ cấu hình hiện tại.
3. Xác nhận footer hiển thị **V1.38.3**. Nếu dùng PWA, bấm **Cập nhật** khi có thông báo. Kiểm tra màn chính ở cả hai chế độ, mở **Tổng hợp → Tuần**, sau đó đóng để kiểm tra taskbar hiện lại.
4. **Không cần chạy migration mới.** Có thể triển khai lại V1.38.2 để quay về bản trước.

Bản tiếp theo theo roadmap là **V1.38.4 — Jira Cards & Forms Polish**.

---

# Quick Jira Log V1.38.2 — Visual Foundation

- Đồng bộ bảng màu sáng/tối cho nền, thẻ, popup, ô nhập, chữ và viền. Các nhãn trạng thái hiện có dùng chung màu thành công, cảnh báo, lỗi và đang thực hiện.
- Chuẩn hóa màu và độ đậm của tiêu đề, mã Jira, tên Subtask và chữ phụ. Số giờ trong dashboard, form, lịch và báo cáo dùng chữ số có độ rộng đều.
- Dùng màu viền theo nền, độ bo theo nhóm thẻ và nút, bóng nhẹ cho popup. Các icon nét của thanh công cụ và hộp thoại dùng chung độ dày nét trong vùng bấm hiện tại.
- Đồng bộ màu rê chuột, màu nhấn, viền focus bằng bàn phím và màu nút vô hiệu hóa.
- Bố cục, vùng bấm, luồng và quy tắc ẩn taskbar lấy theo V1.38.1. **Tổng hợp → Tuần** vẫn mở trực tiếp từ taskbar để xem giờ thường, OT và Sub-task Type.

## Nâng cấp

1. Giải nén ZIP, mở thư mục source với Node.js 24.x. Chạy `npm ci` và `npm test`.
2. Nếu chạy local với API, cấu hình biến từ `.env.example` rồi chạy `vercel dev`. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh deploy, dùng cấu hình và biến môi trường hiện tại.
3. Kiểm tra footer hiện **V1.38.2**. Với PWA, bấm **Cập nhật** khi có thông báo. Đối chiếu màn chính, form Logwork và Tổng hợp ở hai chế độ sáng/tối trên PC và mobile.
4. **Không cần chạy migration mới.** Có thể triển khai lại source V1.38.1 để quay về bản trước.

**Bản tiếp theo đề xuất** là V1.38.3 — Home & Toolbar Polish, tinh chỉnh hình thức màn chính và taskbar.

---

# Quick Jira Log V1.38.1 — Original Toolbar & Personal Summary

- Khôi phục bố cục PC và mobile theo V1.37.7. Trên mobile, taskbar ở màn hình chính gồm **Tra cứu**, **Dự án**, **Tổng hợp** và **Worklog đã log**. Trên PC, các nút nằm lại ở cụm công cụ trên đầu màn hình chính.
- **Tổng hợp** mở lại từ thanh công cụ, hiển thị tổng giờ cá nhân theo tuần hoặc tháng, giờ thường, OT, phân bổ theo dự án và **Sub-task Type**. Có thể mở chi tiết từng loại để xem worklog.
- Thanh công cụ của màn hình chính được ẩn khi mở màn chức năng hoặc form chỉnh sửa. Đóng màn hoặc form sẽ thấy thanh công cụ trở lại.
- Phần làm mới giao diện áp dụng cho màu, kiểu chữ, viền và trạng thái focus. Giữ trạng thái Tra cứu, Lịch và Thống kê trong phiên.

## Nâng cấp

1. Giải nén ZIP, mở thư mục source bằng Node.js 24.x và chạy `npm ci`, sau đó chạy `npm test`.
2. Triển khai theo cấu hình Vercel hiện tại hoặc chạy `vercel dev` với các biến trong `.env.example`.
3. Kiểm tra footer hiển thị **V1.38.1**. Trên PWA, bấm **Cập nhật** khi có thông báo. Mở **Tổng hợp → Tuần**, kiểm tra tổng giờ và **Phân bổ theo Sub-task Type** rồi đóng để kiểm tra taskbar trở lại.
4. **Không cần chạy migration mới.** Có thể quay về source V1.38.0 khi cần.

Bản kế tiếp theo roadmap là **V1.40.0 — Tra cứu & Logwork**.

---

# Quick Jira Log V1.38.0 — Design System & Navigation

- Điều hướng giữa **Tổng quan, Tra cứu, Lịch và Thống kê**. Thanh điều hướng nằm trên ở PC, nằm dưới ở mobile, đánh dấu màn hiện tại. Trên mobile, mở **Cài đặt và công cụ** để vào **Tổng hợp giờ & Overtime**.
- Tổng quan, Tra cứu và Logwork dùng chung kiểu tiêu đề, màu sáng/tối, viền, ô nhập và focus. Tên Subtask dài xuống dòng. Kết quả Tra cứu hiển thị điều kiện lọc đang dùng, trạng thái tải, rỗng và lỗi.
- Bộ lọc Tra cứu trên PC mở trong panel. Trên mobile, bottom sheet có vùng cuộn, **Hủy** hoàn lại lựa chọn cũ và **Áp dụng** thực hiện tìm kiếm.
- Form Logwork tách vùng cuộn khỏi thanh hành động. **Hủy** ở trái, **Xác nhận** ở phải. Trên mobile, chiều cao form và hộp xác nhận bám theo vùng nhìn khi bàn phím mở. **Log & Next** vẫn có ở form log đơn thông thường.
- Giữ từ khóa, bộ lọc và vị trí cuộn của kết quả Tra cứu, ngày và kiểu xem Lịch, dự án và kỳ Thống kê trong phiên. Luồng lịch nháp vẫn yêu cầu xử lý bản nháp trước khi chuyển sang màn khác.

## Chạy và nâng cấp

1. Giải nén ZIP rồi mở thư mục chứa `package.json` bằng Node.js 24.x. Chạy `npm ci` rồi `npm test`.
2. Để chạy local với API, cấu hình biến trong `.env.example`, chạy `vercel dev`, mở URL Vercel CLI hiển thị và đăng nhập Jira.
3. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh deploy rồi push. Dùng Framework Preset **Other**, Node 24.x, Build Command để trống và Output Directory mặc định. Giữ các biến môi trường của dự án hiện tại.
4. Sau deploy, kiểm tra phiên bản **V1.38.0** ở footer. Nếu đã cài PWA, bấm **Cập nhật** khi app báo có bản mới. Kiểm tra bộ lọc và vị trí cuộn khi chuyển màn, sau đó mở Logwork trên điện thoại để thử nút **Xác nhận** khi bàn phím đang hiện.

**Không cần chạy migration mới.** Có thể triển khai lại source V1.37.7 để quay về bản trước.

**Phiên bản kế tiếp đề xuất** là V1.40.0 — Tra cứu & Logwork, bổ sung chọn nhiều Subtask từ Tra cứu và đưa vào Log tất cả.

---

# Quick Jira Log V1.37.7 — Faster Bulk Preview

- **Log tất cả → Lịch sắp log** mở ngay sau khi đối chiếu xong giờ đã log. Các khung đã xác minh xuất hiện dưới nhãn **ĐÃ LOG**, sau đó bổ sung mã, mô tả và phân loại OT trong nền.
- Dò issue của người dùng bằng một truy vấn JQL theo khoảng tuần thay cho bảy truy vấn theo ngày. Nếu truy vấn khoảng tuần lỗi hoặc bị cắt kết quả, máy chủ quay lại dò từng ngày. Dùng chung kết quả đọc worklog theo issue trong lần đối chiếu và giới hạn tối đa 12 lượt đọc issue đồng thời.
- Lịch tuần tiếp tục hiển thị đủ bảy ngày. Chế độ Theo tuần chỉ phân bổ vào thứ Hai đến thứ Sáu. Bước **Xác nhận log** vẫn đối chiếu dữ liệu mới và máy chủ kiểm tra lại vị trí chính xác trước khi ghi Jira.

## Chạy và nâng cấp

1. Giải nén source. Dùng Node.js 24.x và chạy `npm ci` rồi `npm test` trong thư mục chứa `package.json`.
2. Để chạy local với API, lấy cấu hình từ `.env.example`, chạy `vercel dev` và đăng nhập Jira ở URL Vercel CLI hiển thị.
3. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh deploy rồi push. Giữ Framework Preset **Other**, Node.js 24.x và các biến môi trường đang dùng. Để trống Build Command và dùng Output Directory mặc định. Xem phần **Triển khai Vercel** bên dưới để biết cấu hình chi tiết.
4. Sau khi deploy, kiểm tra footer hiển thị V1.37.7. Nếu dùng PWA, bấm **Cập nhật** khi có thông báo. Mở **Log tất cả → Theo tuần**, chọn vài Subtask rồi kiểm tra lịch nháp mở trước khi mô tả worklog xuất hiện. Kiểm tra việc đổi vị trí lịch nháp và xác nhận bằng dữ liệu thử.

**Không cần chạy migration mới.** Có thể quay lại source V1.37.6 khi cần rollback.

**Đề xuất tiếp theo:** V1.38.0 — Logwork từ Tra cứu, chọn Subtask và đưa sang **Log tất cả** để xem trước và xác nhận.

---

# Quick Jira Log V1.37.6 — Member Man-days & Ranking

- **Thống kê dự án → thẻ thành viên** hiển thị Man-days ở góc dưới bên phải, sau phần phân loại giờ.
- Man-days bằng tổng giây đã log của thành viên trong kỳ chia 28.800, gồm giờ thường, OT và giờ chưa xác định OT. Hiển thị tối đa hai chữ số thập phân theo định dạng tiếng Việt. Ví dụ 8h thường + 2h OT = 1,25 Man-days.
- Số thứ tự đứng trước tên và bắt đầu từ 1 theo danh sách đang hiển thị. Với **Giờ đã log**, người có nhiều giờ nhất đứng đầu. Số thứ tự cập nhật khi đổi sang Subtask đã log, Tên thành viên hoặc lọc một thành viên.

## Chạy và nâng cấp

1. Giải nén ZIP, mở thư mục chứa `package.json` và `vercel.json`, dùng Node.js 24.x. Chạy `npm ci` và `npm test`.
2. Để chạy local với API, cấu hình biến trong `.env.example` rồi chạy `vercel dev` tại thư mục source. Mở URL do Vercel CLI hiển thị và đăng nhập Jira.
3. Với Vercel đã kết nối GitHub, tích hợp source vào nhánh triển khai rồi đẩy commit. Dùng Framework Preset **Other**, Node 24.x, Build Command để trống và Output Directory mặc định. Nếu dự án đã có cấu hình, tiếp tục dùng các biến môi trường hiện tại. Xem mục **Triển khai Vercel** bên dưới để biết các biến dùng trên máy chủ.
4. Kiểm tra phiên bản V1.37.6 ở footer rồi mở **Thống kê dự án**, tải một báo cáo và đổi tùy chọn **Sắp xếp**. Nếu đã cài PWA, bấm **Cập nhật** khi ứng dụng báo có bản mới.

**Không cần chạy migration mới.** Có thể quay về source V1.37.5 nếu cần rollback.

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

# Quick Jira Log V1.37.4 — Desktop Bulk Workspace

## Đã tối ưu Log tất cả trên PC

- Từ 3 Subtask, hộp thoại dùng gần trọn cửa sổ PC: lề ngang 16px, lề trên/dưới 12px. Bỏ giới hạn chiều cao danh sách ngắn làm các hàng bị ép như ảnh.
- Gom tiêu đề/số lượng, Theo ngày/Theo tuần, Phân bổ tự động và ngày/tuần vào một hàng điều khiển. Giờ thường, thanh progress, số đã log/đang nhập và cảnh báo nằm trong một dải gọn phía dưới; vẫn giữ màu xanh dương/xanh lá/đỏ và nền cuối tuần.
- Tính chiều cao thẻ theo **chiều cao thực của vùng danh sách**, không ước lượng bằng 94% màn hình rồi cắt ở một chiều cao ưu tiên. Tự cập nhật khi đổi kích thước, zoom trình duyệt, header xuống dòng hoặc progress xử lý hiện/ẩn.
- Lưới 3 cột từ 1100px, 2 cột ở PC hẹp hơn. Giữ tối đa 6 thẻ trọn vẹn, đồng kích thước và tóm tắt 2 dòng có tooltip. Với cửa sổ quá thấp/hẹp, tự giảm số hàng để thẻ và nút vẫn thao tác được.
- TimeSpent đặt cùng hàng ô giờ và OT; thu gọn khoảng đệm Sửa mô tả trên PC. Giữ viền/nền/bóng phân biệt thẻ và cuộn toàn hộp thoại của V1.37.3. Mở mô tả/OT vẫn sửa và cuộn bên trong được.
- Header/footer đứng yên, chỉ danh sách cuộn. Một hoặc hai Subtask vẫn dùng hộp thoại gọn theo nội dung; không tạo khung toàn màn hình trống.
- Không đổi giao diện mobile, API, quyền, dữ liệu, cách phân bổ hoặc ghi logwork.

## Kết quả kiểm tra diện tích

Trong Chromium với cùng 6 Subtask và cửa sổ CSS 1523×707 (mô phỏng ảnh 1904×884 khi zoom 125%), vùng danh sách tăng từ **256px lên 499px**, hiển thị **6 thẻ trọn vẹn thay vì 3** ở đầu danh sách. Đây là số đo trong môi trường kiểm tra; font, hệ điều hành và zoom thực tế có thể khác.

## Nâng cấp

- Dựa trên ZIP V1.37.3 Boss gửi. File bàn giao: `Quick Jira Log V1.37.4 — Desktop Bulk Workspace.zip`.
- Không đổi dependency, biến môi trường hoặc database. **Không cần chạy migration mới.**
- Triển khai toàn bộ source với Node 24 theo hướng dẫn bên dưới. Service worker đổi cache sang V1.37.4; dùng cơ chế cập nhật PWA đang có.
- Rollback bằng source V1.37.3, không cần xóa dữ liệu. Source chưa push GitHub/deploy.
- Đã kiểm tra tự động với Jira mô phỏng/Chromium; chưa thử Jira công ty hoặc iPhone/Safari vật lý. Xem TESTING.md.

## Phiên bản tiếp theo — đề xuất, chưa xây dựng

**V1.38.0 — Logwork từ Tra cứu:** chọn Subtask từ kết quả tra cứu, đưa sang Log tất cả hiện có, xem trước và xác nhận trước khi ghi Jira.

---

# Quick Jira Log V1.37.3 — Desktop Bulk Scroll & Card Clarity

## Đã sửa

- Trên PC (từ 900px), cuộn bánh xe/trackpad ở tiêu đề, bộ chọn ngày/tuần, thẻ Subtask, ô TimeSpent, OT, preset, khoảng trống và footer đều cuộn danh sách Log tất cả. Không cần đưa chuột đúng thanh cuộn.
- Loại bỏ bẫy cuộn trong vùng trường của thẻ khi đang duyệt danh sách. Khi mở mô tả dài hoặc ô giờ OT, vẫn cuộn được nội dung riêng; đến mép sẽ tiếp tục cuộn danh sách. Không làm đổi giờ đã nhập bằng bánh xe.
- Chặn cuộn lan ra trang nền ở đầu/cuối danh sách. Hộp thoại hướng dẫn/xác nhận vẫn nhận thao tác riêng; Ctrl/Cmd + wheel không bị chuyển thành cuộn danh sách.
- PC: nền vùng danh sách tách khỏi nền thẻ, viền rõ hơn, nét nhấn bên trái và bóng nhẹ. Hover/focus tăng độ rõ, không phóng to/dịch chuyển thẻ. Có màu riêng phù hợp sáng/tối.
- Giữ bố cục mobile, thẻ đồng kích thước, tên tối đa 2 dòng và tối đa 6 thẻ trọn vẹn trong khung PC theo không gian hiện có. Không thay đổi thuật toán phân bổ, API, quyền, logwork hoặc OT.

## Cách dùng và nâng cấp

Mở Log tất cả trên PC, dùng bánh xe/trackpad ở bất kỳ vùng nào trong hộp thoại để duyệt Subtask; bấm Sửa mô tả để sửa nội dung như trước. Nút Hủy và Xem trước logwork giữ vị trí/luồng hiện có.

- Source dựa trên ZIP V1.37.2 Boss gửi. Không đổi dependency, biến môi trường hay DB. **Không cần chạy migration mới.**
- Bàn giao `Quick Jira Log V1.37.3 — Desktop Bulk Scroll & Card Clarity.zip`; triển khai toàn bộ source theo hướng dẫn Node 24 bên dưới. Service worker đổi cache sang V1.37.3.
- Rollback: triển khai lại source V1.37.2; không cần xóa dữ liệu. Chưa push GitHub/deploy.
- Kiểm tra dùng API Jira mô phỏng và Chromium; chưa thử Jira công ty hoặc thiết bị iPhone/Safari vật lý. Chi tiết TESTING.md.

## Phiên bản tiếp theo — đề xuất, chưa xây dựng

**V1.38.0 — Logwork từ Tra cứu:** chọn các Subtask từ kết quả tra cứu rồi chuyển sang luồng Log tất cả hiện có để xem trước và xác nhận logwork.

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

# V1.35.0 — Working Tree: Duyệt Epic & tạo Subtask

Phát triển từ source V1.34.7 Boss cung cấp ngày 25/10/2026. Không bao gồm đợt củng cố bảo mật API đã hủy.

## Sử dụng
1. Mở Công việc Jira → Working Tree.
2. Nhập/chọn mã dự án (có gợi ý từ danh sách Jira), nhập mã/tên công việc nếu cần.
3. Chọn phạm vi Epic và bấm Tìm. Mở mũi tên cạnh Epic để tải công việc trực thuộc; mở tiếp Story/Task/Bug để xem Subtask.
4. Có thể chọn phạm vi Story / Task / Bug để tìm trực tiếp, rồi bấm mã Epic dưới kết quả để mở đúng nhánh. Công việc chưa gắn Epic được ghi rõ.
5. Bấm tên công việc để xem chi tiết hiện có. Đóng chi tiết giữ nguyên cây và vị trí cuộn.
6. Bấm + tại Story/Task/Bug để tạo Subtask. Form hiện có tự gắn công việc cha, đọc cấu hình và quyền tạo từ Jira, cho xem lại trước khi ghi. Sau kết quả tạo được xác nhận, nhánh Subtask đã mở được tải lại. Đóng cửa sổ công việc mới để trở về cây.
7. Tải thêm để xem tiếp từng trang 25 mục; các nhánh đã mở được giữ nguyên. Khi tìm Story và mở Epic từ kết quả, bấm Xem tất cả trong Epic để bỏ lọc Story chính xác.

## Nguồn dữ liệu và giới hạn
- Cây dựng từ Epic Link (schema Jira Software) và quan hệ parent–Subtask. Đây không phải đồng bộ cây Box/WBS thủ công của BigPicture.
- Tự phát hiện ID Epic Link và loại Epic tên Epic/untranslatedName Epic; không cố định customfield ID theo máy. Thiếu/không rõ cấu hình sẽ báo lỗi thay vì đoán quan hệ.
- Nếu công ty đổi tên loại Epic và Jira không cung cấp untranslatedName tương ứng, cần bổ sung cấu hình sau khi xác minh Jira thực tế.
- Epic có thể chứa Story từ dự án khác; API tải nhánh không loại bỏ các công việc này. Chỉ trả dữ liệu tài khoản được Jira cho phép đọc.
- Duyệt cây chỉ đọc. Không kéo đổi quan hệ, không thêm công cụ lập kế hoạch. Chức năng tạo dùng luồng xác thực, quyền, xác nhận và đối chiếu sẵn có.
- Không có database hoặc biến môi trường mới. Dùng cấu hình triển khai V1.34.7 hiện có.
- Không có tài khoản Jira sản xuất để kiểm tra cấu hình Epic Link/BigPicture thực tế hoặc ghi Subtask thật. Cần xác minh một Epic mẫu trên môi trường của Boss sau triển khai.

## Cấu trúc bổ sung
- lib/jira-working-tree.js: phát hiện quan hệ, JQL an toàn, đọc nhánh, phân trang và dữ liệu công khai tối thiểu.
- handlers/jira-working-tree.js: GET /api?action=jira-working-tree, yêu cầu phiên Jira, xử lý hết phiên/quyền/lỗi.
- jira-working-tree.js và .css: cây tải từng nhánh, tìm kiếm, mở chi tiết/tạo Subtask, bảo vệ phản hồi cũ khi đổi tài khoản hoặc điều kiện.
- jira-search.js: chế độ thứ ba Working Tree; jira-create.js: thông báo cập nhật nhánh sau tạo xác nhận.
- Service worker cập nhật shell V1.35.0, cache hai asset mới; vẫn bỏ qua API.

## Kiểm tra
- npm test: toàn bộ bộ kiểm tra nghiệp vụ hiện có + Working Tree API.
- npm run test:tree-ui: bốn viewport 1440×900, 390×844, 320×683, 844×390; mở nhánh/phân trang giữ cây/tìm Story/định vị Epic/cha của form tạo/lỗi thử lại/reset tài khoản/không tràn ngang.
- Browser hồi quy: jira-search, jira-create, jira-filters, batch-review, live-update. Test filters được sửa điều kiện chờ để chờ cả yêu cầu nền (QuickJiraBusy.count), không chỉ loading chặn nền.
- Dữ liệu API được mô phỏng trong kiểm tra, không ghi vào Jira thật. Không thay cho kiểm tra Safari/iPhone thật hoặc cấu hình riêng của công ty.
- Có thể đặt QJL_CHROMIUM_PATH để trỏ Chromium; Playwright dùng cho QA, không là dependency runtime của app.

## Nâng cấp / quay lại
Dùng hướng dẫn GitHub/Vercel trong README; thay source bằng ZIP này, triển khai, chờ thông báo cập nhật PWA và bấm Cập nhật. Không cần migration. Có thể triển khai lại ZIP V1.34.7 nếu muốn quay lại.

## Đề xuất phiên bản kế tiếp (chưa xây dựng)
V1.36.0 — Working Tree: Truy cập nhanh. Ghim Epic/Story thường dùng, nhớ nhánh vừa duyệt theo tài khoản, bộ lọc trạng thái/người phụ trách trong cây. Chỉ triển khai khi Boss chọn.


---

# Quick Jira Log V1.34.7 — Progress xem trước tăng theo xử lý thực tế

## Đã chỉnh

- Đối chiếu nhiều ngày truyền tiến độ NDJSON ngay khi xử lý, thay vì đợi toàn bộ kết quả JSON. Progress tăng sau các nguồn khám phá issue, đọc worklog và hoàn thành từng ngày. Giữ API JSON khi client không yêu cầu stream.
- Client nhận tiến độ cập nhật thanh %, chỉ tăng không lùi; chừa phần tiến độ cho tạo nháp/tải lịch và chỉ đạt100% khi lịch xem trước đã được dựng. Nút giữ Đang xử lý…, progress hiển thị %.
- Không dùng timer để tự tăng %; mạng/Jira chưa có bước hoàn thành thì % có thể tạm dừng. Không tự gửi lại request khi stream bị gián đoạn; thông báo đối chiếu chưa hoàn tất, không mở preview thiếu dữ liệu.401/403 được trả ở kết quả stream; lỗi không báo100% thành công.
- Giữ tối ưu đối chiếu nhiều ngày và shared read theo issue trong từng request của1.34.6; không cache snapshot sang lần lưu. Dữ liệu mới vẫn được đối chiếu trước ghi Jira.
- Giảm lớp phủ đen trên lịch đã log trong xem trước từ55% về **45%**. Màu dự án/OT vẫn nhìn xuyên qua; lịch nháp mới và lịch thật ngoài preview không bị đổi.

## Chạy / cập nhật

Giải nén **Quick-Jira-Log_v1.34.7.zip**, vào **Quick-Jira-Log-V1.34.7**. Dùng Node24.x và cấu hình Vercel/APP_SESSION_SECRET hiện tại.

```bash
npm ci
npm test
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:update-live
```

Không thêm dependency, database hoặc env. Version/cache/PWA1.34.7. README kế thừa bên dưới có hướng dẫn local/GitHub/Vercel. Chưa push/deploy, chưa thử Jira công ty hoặc iPhone/Safari vật lý. Proxy/hosting cần giữ streaming (đã gửi Cache-Control no-transform và X-Accel-Buffering no); nếu hạ tầng đệm toàn bộ response, tiến độ chỉ nhận được khi proxy trả dữ liệu.

**Kế tiếp đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên:** giờ, tỷ trọng, số Subtask và chi tiết nhóm theo custom field Jira thật. Chưa xây dựng.

---

## Tài liệu các phiên bản trước / triển khai kế thừa

# Quick Jira Log V1.34.6 — Hướng dẫn bay từ icon i & đối chiếu giờ trống gọn hơn

## Thay đổi

- Bấm icon **i**: modal hướng dẫn bay từ vị trí icon ra giữa màn hình. Bấm **Đã hiểu** hoặc **X**: thu modal về icon, backdrop nhạt dần. Chuyển động380ms bằng transform/opacity, trả focus về i; giảm chuyển động thì mở/đóng ngay. Mở tự động khi vào Log tất cả vẫn giữ cơ chế cũ.
- **X không lưu checkbox**. Chỉ Đã hiểu lưu Không hiện lại lần sau theo tài khoản trên thiết bị. Escape/đổi tài khoản hủy hiệu ứng; không ghi lựa chọn.
- Bỏ câu nhắc “mỗi Subtask chỉ log trong một ngày” khỏi hướng dẫn và đoạn giải thích liên quan. Đổi nhãn thành **Bật Phân bổ tự động / Tắt Phân bổ tự động**. Chỉ sửa cách diễn đạt, không đổi quy tắc phân bổ đang hoạt động.
- Lịch đã log trong xem trước có lớp đen trong suốt **55%** (từ28%), giữ hue dự án/OT nhưng trầm rõ so với nháp mới. Không tác động màu hoặc swap lịch thật ở lịch thông thường.

## Tối ưu đối chiếu giờ trống

- Frontend gửi các ngày cần đối chiếu trong một request `day-audit&dates=...` (tối đa7 ngày), thay cho7 request riêng.
- Backend vẫn khám phá/đối chiếu từng ngày, nhưng chia sẻ đọc worklog theo issue và nguồn recent trong cùng một request chỉ đọc. Một issue xuất hiện cả7 ngày chỉ đọc worklog một lần thay vì7 lần. Tối đa3 ngày song song,4 luồng issue/ngày để hạn chế tải Jira.
- Snapshot chỉ tồn tại trong request hiện tại, không dùng lại khi xác nhận lưu, request sau hoặc tài khoản khác. Kiểm tra ngày/tác giả, pagination, nguồn bổ trợ, guard dữ liệu mới và dừng khi thiếu quyền vẫn giữ. Nếu cần stabilization scan hôm nay, vòng hai đọc mới, không tái dùng snapshot.
- Backend cũ chưa hỗ trợ request nhiều ngày: client có fallback từng ngày. Lỗi401/403/server không được bỏ qua bằng fallback. Progress vẫn phản ánh hoàn tất các ngày, không dùng thời gian giả.
- Kiểm thử fixture7 ngày cùng một issue: giảm số lần GET worklog **7→1**, tổng giờ/ngày và tác giả đúng. Đây là giảm truy vấn lặp trong fixture; chưa đo tốc độ mạng/Jira công ty, không cam kết tỷ lệ thời gian thực tế.

## Chạy / nâng cấp

Giải nén **Quick-Jira-Log_v1.34.6.zip**, vào **Quick-Jira-Log-V1.34.6**. Node24.x; giữ cấu hình Vercel và APP_SESSION_SECRET hiện có.

```bash
npm ci
npm test
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:update-live
```

Không thêm database, dependency runtime hoặc env. Giữ lựa chọn hướng dẫn và dữ liệu đăng nhập hiện có. Version/cache/PWA1.34.6. Hướng dẫn local/GitHub/Vercel đầy đủ ở phần triển khai kế thừa bên dưới. Chưa push/deploy/Jira thật/iPhone thật.

**Kế tiếp đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên:** giờ, tỷ trọng, số Subtask theo custom field Jira thật và mở chi tiết nhóm. Chưa xây dựng.

---

## Tài liệu phiên bản trước / triển khai kế thừa

# Quick Jira Log V1.34.5 — Lớp tối lịch đã log & hướng dẫn ngày/tuần

## Thay đổi

- Trong **xem trước Log tất cả**, worklog đã log giữ màu gốc nhưng có lớp đen trong suốt **28% phủ toàn bộ block**, gồm cả nội dung, thay cho inset shadow chỉ làm tối nền. Nháp mới không phủ lớp này; lịch thường ngoài xem trước giữ nguyên màu và cơ chế swap lịch thật khi đáp ứng.
- Hướng dẫn chia thành **Theo ngày**, **Theo tuần**, rồi **Xem trước → chỉnh → xác nhận**. Mỗi chế độ giải thích bật/tắt Phân bổ tự động và có ví dụ: ngày còn6h/3 Subtask; tuần trống40h/5 Subtask. Nhắc trường hợp không đủ chỗ/ít Subtask và ngày cuối cùng sau khi kéo.
- Khung nhắc ở đầu: **Mỗi Subtask chỉ log trong một ngày**; được tách sáng/chiều cùng ngày, không chia qua hai ngày. Quy tắc kiểm tra dữ liệu hiện có không thay đổi.
- Bấm **Đã hiểu**: modal thu nhỏ và di chuyển về đúng icon **i** trong380ms, nền tối nhạt dần, icon sáng nhẹ khi nhận. Giữ modal trong lúc chuyển động, chống bấm lặp, trả focus về i. Tôn trọng Giảm chuyển động: đóng ngay, không thu/phóng. Nếu icon ở ngoài màn hình, chỉ fade ngắn tại chỗ.
- Giữ tự mở hướng dẫn và ghi nhớ Không hiện lại theo tài khoản trên thiết bị. Chỉ Đã hiểu ghi lựa chọn; X/Escape không ghi. Đóng/đổi tài khoản hủy chuyển động, không trả focus về màn hình cũ.

## Quy tắc thao tác lịch

- **Lịch thông thường của mình:** vẫn đổi chỗ các lịch thật nếu đủ chỗ, lưu tạm rồi xác nhận cập nhật Jira.
- **Xem trước Log tất cả:** chỉ lịch nháp được đổi chỗ hoặc xếp trùng có xác nhận với nhau. Lịch đã log chỉ xem; không sửa, xóa hoặc đặt nháp đè lên. Backend đối chiếu lại trước khi ghi như1.34.4.
- Không đổi thuật toán phân bổ, dữ liệu/API, quyền Jira, Overtime, request ID hay xử lý lỗi một phần/unknown. Không thêm dependency runtime, database hoặc biến môi trường.

## Chạy và nâng cấp

Giải nén **Quick-Jira-Log_v1.34.5.zip**, mở thư mục **Quick-Jira-Log-V1.34.5**; dùng Node24.x và cấu hình Vercel/APP_SESSION_SECRET hiện có.

```bash
npm ci
npm test
# UI dùng Playwright/Chromium riêng cho QA, không đóng gói trong source:
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:update-live
```

Giữ dữ liệu đăng nhập/cài đặt và checkbox hướng dẫn cũ. Version shell/cache được tăng1.34.5 để luồng cập nhật PWA tải tài nguyên mới. Hướng dẫn local, GitHub, Vercel và xử lý lỗi đầy đủ ở phần triển khai kế thừa bên dưới. Chưa push/deploy; chưa thử Jira công ty hoặc Safari/iPhone thật. Xem `TESTING.md` cho kết quả kiểm tra.

**Tiếp theo đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên:** thống kê giờ, tỷ trọng, số Subtask theo trường Jira thật; bấm nhóm để xem chi tiết. Chưa xây dựng.

---

## Tài liệu phiên bản trước / hướng dẫn triển khai kế thừa

# Quick Jira Log V1.34.4 — Màu lịch đã log, bảo vệ giờ cũ & hướng dẫn theo tài khoản

## Đã thay đổi

1. **Màu lịch đã log:** giữ nguyên màu dự án/màu mặc định/màu Overtime của lịch thường. Chỉ thêm lớp phủ nền đen nhẹ khoảng12% ở light và14% ở dark để màu trầm hơn; không đổi thành nền đen/xám, không làm mờ toàn bộ chữ. Nhãn Đã log và cơ chế chỉ xem được giữ.
2. **Chỉ đổi chỗ/xếp trùng giữa các lịch nháp:** không được kéo, co giãn hoặc đặt đè lịch nháp lên giờ đã log. Nếu chạm vùng đã log, vùng kéo báo lỗi và khi thả có thông báo; bản nháp không đổi, không có nút chấp nhận xếp đè giờ cũ.
3. **Hướng dẫn mới:** 5 bước, ví dụ auto theo tuần40h/5 Subtask; giải thích bật/tắt tự động, xem trước, kéo/nhấn giữ, dấu ngang, bỏ khỏi lượt log và xác nhận ghi. Không hứa chia đủ40h khi thiếu Subtask hoặc thiếu giờ trống.
4. **Tự mở hướng dẫn:** mỗi lần mở Log tất cả sẽ hiện modal, trừ khi tài khoản đã lưu lựa chọn Không hiện lại lần sau. Checkbox và Đã hiểu luôn nằm ở chân modal, không phải cuộn tìm.
5. **Lưu lựa chọn sau Đã hiểu:** tick Không hiện lại rồi bấm Đã hiểu mới ghi nhớ. Đóng bằng X/Escape không lưu thay đổi. Icon i vẫn mở lại hướng dẫn; bỏ tick rồi Đã hiểu để bật lại hướng dẫn tự động.

## Ghi nhớ theo tài khoản

Lựa chọn được giữ riêng bằng username/ID tài khoản Jira, trên trình duyệt/thiết bị hiện tại; không dùng tên hiển thị. Đổi tài khoản không dùng nhầm lựa chọn của nhau. Đổi thiết bị hoặc xóa dữ liệu web sẽ hiện hướng dẫn lại. Không thêm database hoặc đồng bộ thiết lập lên Jira. Nếu trình duyệt không cho lưu, app thông báo và vẫn dùng được; lần sau hướng dẫn sẽ hiện lại.

## Chặn xếp đè ở cả giao diện và khi ghi

- Validator không cho bỏ qua `occupied` (giờ đã log), dù request có cờ chấp nhận xếp trùng. Backend vẫn đọc giờ Jira thật trước khi tạo. Khi có worklog mới xuất hiện sau lúc xem trước, lần lưu bị chặn nếu đụng giờ đó.
- Các lịch nháp chồng giờ có xác nhận được gom theo nhóm liên quan cùng ngày và gửi chung một request. Chỉ các đoạn mới trong request đó được phép chồng nhau; không tạo ngoại lệ cho worklog đã có trên Jira.
- Nhóm độc lập tiếp tục gửi riêng. Giữ request ID ổn định cho nhóm, không gửi lại nhóm thành công. Lỗi đã hoàn tác đầy đủ cho chỉnh/xác nhận lại cả nhóm; mất phản hồi/hoàn tác chưa đủ khóa cả nhóm để kiểm tra Jira, tránh gửi trùng.
- Jira không có transaction nguyên tuần. Backend dùng cơ chế hoàn tác các đoạn vừa tạo của nhóm nếu lỗi; không sửa/xóa worklog cũ. Quyền Jira, TimeSpent/một Subtask một ngày, khung giờ và OT legacy được giữ.

Các chức năng ngày→ngày khác trong tuần, chọn tuần trong ô calendar, resize/tách trưa, màu dự án, xem trước rồi xác nhận của V1.34.3 vẫn có.

## Cài đặt và kiểm thử

Giải nén **Quick-Jira-Log_v1.34.4.zip**, vào **Quick-Jira-Log-V1.34.4**. Node24.x; giữ nguyên Vercel và APP_SESSION_SECRET:

```bash
npm ci
npm test
# UI cần Playwright/Chromium riêng cho QA:
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:compact
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:update-live
```

Không thêm dependency runtime, env, database hay migration. Version/cache/PWA1.34.4. Hướng dẫn local/GitHub/Vercel đầy đủ được kế thừa trong README bên dưới. Chưa push/deploy; chưa có Jira công ty hoặc Safari/iPhone thật để thử.

**Kế tiếp đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên**: giờ/tỷ trọng/số Subtask theo custom field thật và xem chi tiết nhóm. Chưa xây dựng.

---

## Tài liệu lịch sử / hướng dẫn triển khai kế thừa

# Quick Jira Log V1.34.3 — Tuần trong ô chọn & kéo lịch ngày sang ngày khác

## Thay đổi chính

- **Tuần logwork**: khoảng tuần nằm ngay trong khung chọn, không còn dòng bên ngoài. Bấm vào ô vẫn mở calendar ngày; chọn ngày nào thì ô hiển thị T2–CN của tuần chứa ngày đó. Ví dụ chọn 28/10/2026 → **26/10/2026 – 01/11/2026**. Dùng native date input trong lớp hiển thị khoảng tuần, có focus/nhãn hỗ trợ truy cập.
- Cạnh **Phân bổ tự động** có icon **i**. Bấm mở modal hướng dẫn bật/tắt tự động, nhập TimeSpent, log theo ngày/theo tuần, co giãn, đổi chỗ, xếp trùng và xác nhận ghi.
- Nút giữ tên **Xem trước logwork**. Khi chuẩn bị đổi thành **Đang xử lý…**; chỉ thanh progress hiển thị %, không lặp % trên nút.
- Nhấn giữ trên mobile vào chế độ chỉnh sửa sẽ thấy dấu ngang ở cạnh dưới block, để kéo tăng/giảm giờ. Sửa CSS từng ghi đè grid bằng block khiến dấu ngang không được vẽ rõ. Vùng kéo vẫn đủ rộng; dấu ngang gọn trong cạnh dưới, không lấn sang block kế tiếp.

## Log theo ngày: phân bổ một ngày, chỉnh trong cả tuần

1. Chọn **Theo ngày**, ví dụ 20/10/2026; auto hoặc nhập TimeSpent như trước.
2. **Xem trước logwork** chỉ phân bổ ban đầu vào ngày20/10. App đồng thời đọc lịch/giờ đã log của cả tuần T2–CN để có ngữ cảnh khi chỉnh, không tự rải Subtask sang các ngày khác ở bước ban đầu.
3. Các worklog đã có được hiện bằng nền trung tính tối/nhạt hơn và nhãn **Đã log**. Không có tay nắm sửa/xóa; không bị đổi chỗ khi thao tác bản nháp. Nếu không đọc được tên worklog nhưng day-audit có giờ bận, vẫn hiện khung giờ bận chỉ xem.
4. Có thể kéo Subtask nháp sang ngày khác **trong tuần đang xem**, kể cả T7/CN ở chế độ ngày. Tổng thời lượng và tất cả các phần của cùng Subtask chuyển cùng ngày, không chia một Subtask qua hai ngày.
5. Ví dụ kéo từ20/10 sang21/10 lúc13:30: dòng xác nhận hiển thị21/10; app kiểm tra lại21/10 và POST exact-plan với `date=2026-10-21`, không dùng ngày20/10 ban đầu.
6. Giữ đổi chỗ giữa nhóm nháp, co giãn/tách trưa, bỏ khỏi lượt log và cảnh báo xếp trùng của V1.34.2. Worklog đã có trên Jira vẫn nguyên trạng; nếu đặt đè thì phải chấp nhận cảnh báo xếp trùng. Không tự sửa/xóa worklog cũ.

**Theo tuần** vẫn tự phân bổ/chỉnh nháp trong **T2–T6**, trừ T7/CN; lịch đã có ở cuối tuần vẫn được hiển thị để tham khảo. Ngày nghỉ trưa/ngoài khung08:00–12:00,13:30–17:30 vẫn không được log giờ thường. Mỗi Subtask vẫn tối đa8h trong một ngày.

## Tính chính xác và tải dữ liệu

- Tách `allocationDates` (ngày phân bổ ban đầu), `reviewDates` (7 ngày hiển thị) và `dates` (ngày được thả vào:7 ngày cho mode ngày, T2–T6 cho mode tuần).
- Đọc day-audit cả7 ngày với tối đa2 lane; lịch sử chạy song song, có kiểm tra tài khoản. Chỉ dựng preview khi đã biết đầy đủ giờ bận; lỗi đọc audit không tự mở vùng chưa xác định để ghi.
- Trước khi ghi, đối chiếu lại những ngày đích có Subtask chưa gửi, server tiếp tục guard exact-plan. Quyền Jira/idempotency/rollback/unknown và xác nhận xếp trùng giữ nguyên. Không tự retry dòng không rõ kết quả.
- Chưa xác nhận thì không ghi. Đóng preview quay lại cấu hình ban đầu; bản nháp chỉ trong phiên đang mở, không tự phát lại sau reload.

## Cài đặt và kiểm thử

Giải nén **Quick-Jira-Log_v1.34.3.zip**, vào **Quick-Jira-Log-V1.34.3**. Node24.x, giữ nguyên Vercel và APP_SESSION_SECRET:

```bash
npm ci
npm test
# UI cần Playwright + Chromium riêng cho QA:
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:compact
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:update-live
```

Không thêm dependency runtime/database/env/migration. Version/cache/PWA đồng bộ1.34.3. Giữ cơ chế cập nhật khi app đang mở; cần deploy source mới để thiết bị nhận bản này. README phía dưới kế thừa hướng dẫn GitHub/Vercel/local.

Đã kiểm thử API với Jira giả lập và Chromium PC/mobile bốn kích thước, chuột/cảm ứng mô phỏng; chưa thử Jira công ty hoặc Safari/iPhone thật. Chưa push/deploy.

**Kế tiếp đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên**: giờ, tỷ trọng và số Subtask theo custom field thật; mở nhóm xem worklog. Chưa xây dựng.

---

## Tài liệu các phiên bản trước / hướng dẫn triển khai kế thừa

# Quick Jira Log V1.34.2 — Xem trước & chỉnh lịch logwork

## Luồng sử dụng

1. Mở **Log tất cả**, chọn Theo ngày/Theo tuần. Nút cuối form luôn là **Xem trước logwork**, không còn tên Phân bổ giờ/Phân bổ giờ tự động.
2. Theo tuần: mở calendar của ô **Tuần logwork**, chọn một ngày bất kỳ. App xác định tuần chứa ngày đó và hiển thị từ T2 đến CN ngay dưới ô. Khi phân bổ chỉ dùng T2–T6. Không còn combobox danh sách tuần cố định.
3. Bật **Phân bổ tự động** để app tự chia giờ; bỏ bật để nhập **TimeSpent**, giữ nguyên thời lượng từng Subtask.
4. Bấm Xem trước logwork: nút đổi thành **Đang xử lý… N%**, có thanh tiến độ và pha xử lý. Tiến độ tính theo các ngày đối chiếu và các bước chuẩn bị/lấy lịch, không phải thời gian ước tính. Khóa các điều khiển của form khi đang chuẩn bị để tránh đổi dữ liệu giữa chừng. Lỗi trả về nút Xem trước, không ghi Jira.
5. Lịch nháp mở sau khi chuẩn bị xong. PC kéo block/nhóm đổi vị trí; mobile giữ để vào chế độ chỉnh rồi kéo. Kéo tay nắm dưới của block để giảm/tăng TimeSpent, kể cả khi Subtask đã có hai phần sáng/chiều.
6. Kéo cạnh đến 17:30 từ 08:00 tạo đúng 8h, chia **08:00–12:00 + 13:30–17:30**. Giờ nghỉ không được tính. Thu ngắn nhóm có thể gom lại thành một block.
7. Bấm block chưa log → **Bỏ khỏi lịch xem trước** để bỏ toàn bộ các phần của Subtask khỏi lượt log. Không xóa issue/Subtask trên Jira, không gọi API xóa worklog thật. Danh sách đã bỏ được liệt kê khi xác nhận.
8. Kéo vào vùng vừa: tự đổi chỗ nguyên nhóm. Hỗ trợ nhiều block nhỏ vừa vị trí nguồn và cả lịch 8h đã chia hai phần sáng/chiều. Các phần của mỗi Subtask vẫn nằm cùng một ngày; hiệu ứng đổi chỗ dùng cơ chế bay của lịch hiện tại.
9. Nếu không thể đổi chỗ, app cảnh báo **xếp trùng**. Hủy → giữ nguyên lịch; đồng ý → đặt đúng vị trí đã chọn, không di chuyển/xóa lịch bị trùng. Đánh dấu các nhóm liên quan và nhắc lại ở bước xác nhận cuối.
10. Chỉ **Xác nhận log** mới ghi. Đóng lịch nháp quay về form Log tất cả, giữ dữ liệu đã nhập như V1.34.1.

## Xếp trùng: phạm vi và kiểm tra

- Cơ chế này chỉ mở rộng nhánh **exactPlan** của xem trước, có cờ chấp nhận thật từ giao diện và xác nhận cuối. Cả hai Subtask nháp liên quan nhận chấp nhận xếp trùng để thứ tự ghi không làm dòng thứ hai bị chặn sai.
- Backend vẫn đọc quyền/dữ liệu thật, kiểm tra Subtask, ngày, thời lượng và khung giờ. Không thể dùng cờ xếp trùng để log giờ nghỉ, quá 8h cho một Subtask, tự trùng hai đoạn của cùng Subtask hoặc sai tổng TimeSpent.
- Nếu xếp trùng được chấp nhận, tổng giờ các Subtask của ngày có thể vượt 8h do cộng cả thời gian chồng nhau. Tổng giờ vẫn cộng đúng các worklog; **giờ trống** được tính theo phần thời gian còn trống thực tế, không trừ hai lần chỗ bị chồng.
- Worklog đã có trên Jira/đã gửi trong lượt hiện tại vẫn chỉ xem, không bị resize/xóa/đổi chỗ trong preview. Có thể chọn xếp trùng vào giờ đã log sau cảnh báo, lịch đã có được giữ nguyên.
- Lượt ghi không chấp nhận xếp trùng vẫn chặn xung đột; log đơn/Bulk Overtime legacy giữ guard hiện tại. Luồng ngày nhập tay có OT vẫn dùng xác nhận native WorklogPRO cũ, không đi qua phân bổ giờ thường.
- Giữ idempotency, rollback theo Subtask và trạng thái từng dòng. Unknown khóa, không tự retry; cần đối chiếu Jira. Không cam kết transaction toàn tuần.

## Cài đặt / kiểm tra

Giải nén **Quick-Jira-Log_v1.34.2.zip**, vào **Quick-Jira-Log-V1.34.2**. Giữ nguyên cấu hình Vercel/APP_SESSION_SECRET. Node24.x:

```bash
npm ci
npm test
# UI cần Playwright/Chromium riêng cho QA:
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:compact
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:update-live
```

Không thêm dependency runtime, database, migration hay env mới. SW/cache/version đồng bộ 1.34.2 và có thêm lib/batch-review.js. Cập nhật PWA khi đang mở được giữ từ V1.34.1; lần đầu dùng tính năng mới cần deploy source này. Không tự reload trong lượt ghi.

Đã kiểm thử unit/API với Jira giả lập và Chromium PC/mobile, gồm pointer chuột và cảm ứng mô phỏng. Chưa có Jira công ty hoặc iPhone/Safari thật để đối chiếu, chưa push/deploy. Bản nháp chỉ giữ trong phiên, không tự gửi lại sau reload.

**Kế tiếp đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên**: giờ, tỷ trọng, số Subtask theo custom field thật và mở nhóm xem chi tiết. Chưa xây dựng.

---

## Tài liệu lịch sử và hướng dẫn triển khai kế thừa

# Quick Jira Log V1.34.1 — Phân bổ giờ gọn hơn & cập nhật ngay trong app

## Thao tác mới

1. Mở **Log tất cả**, chọn radio **Theo ngày** hoặc **Theo tuần**.
2. Theo ngày dùng **Ngày logwork** và hiển thị thứ; theo tuần dùng một combobox **Tuần logwork**, mỗi lựa chọn hiển thị từ thứ Hai đến Chủ nhật. App chỉ phân bổ T2–T6. Danh sách tuần trải từ 104 tuần trước đến 104 tuần sau ngày đang chọn; chọn một ngày khác ở chế độ ngày để chuyển vùng tuần.
3. Checkbox **Phân bổ tự động** mặc định bật. Danh sách ẩn TimeSpent/preset/OT và thẻ tổng giờ đang nhập; app tự chia phần giờ trống cho Subtask. Dữ liệu đã nhập trước đó được giữ, không bị đổi khi bật/tắt.
4. Bỏ checkbox để nhập **TimeSpent** cho từng Subtask. App giữ nguyên thời lượng, tìm ngày đủ chỗ và ghép các khoảng trống trong cùng ngày. Mỗi Subtask chỉ nằm trong một ngày; không đủ chỗ sẽ báo chưa phân bổ.
5. Chỉ một nút **Phân bổ giờ tự động** (hoặc **Phân bổ giờ** khi nhập tay) ở chân form. Không còn nút phân bổ trên đầu, Log tất cả/Xem lịch tuần cho luồng giờ thường.
6. Bấm phân bổ giờ thường → lịch **Lịch sắp log**. Thanh thông tin chỉ còn hai dòng nhỏ, ẩn nút đổi ngày/chế độ không sử dụng, giữ màu dự án, zoom và fullscreen. Xác nhận mới ghi Jira; các block cũ chỉ xem.
7. Bấm **X** → xác nhận rời bản xem trước → quay lại đúng form Log tất cả, giữ ngày/tuần, checkbox, TimeSpent, mô tả và vị trí danh sách. Các dòng đã ghi thành công hoặc chưa rõ kết quả bị loại khỏi lần phân bổ tiếp theo để tránh log trùng. Không thay đổi/xóa worklog đã ghi.

## Bảo toàn quy tắc và luồng cũ

- Giờ thường 08:00–12:00, 13:30–17:30; tuần chỉ T2–T6; mỗi Subtask tối đa 8h/ngày và không trải hai ngày.
- Có thể tách qua giờ nghỉ trong cùng ngày; không xếp đè giờ đã log. Giữ kiểm tra trước ghi và trạng thái từng dòng của V1.34.0.
- Phân bổ tuần không hỗ trợ OT. Khi nhập tay ở chế độ ngày và có OT, giữ luồng xác nhận Bulk Overtime native WorklogPRO hiện có (không dùng lịch phân bổ giờ thường). Log đơn/OT và các API ghi cũ được giữ.
- Bản nháp xem trước chỉ trong phiên đang mở. Reload không tự phát lại lệnh ghi.

## Cập nhật không cần đóng app

- Kiểm tra service worker mới khi mở app; kiểm tra nền mỗi 60 giây khi app đang hiển thị và khi quay lại app/focus/online (có hạn chế lặp truy vấn trong 15 giây).
- Khi bản mới tải thành công, hiện banner Cập nhật. Bấm cập nhật → lưu checkpoint thống kê hiện có → kích hoạt worker chờ → tự tải lại giao diện mới ngay, không cần thoát/mở lại app.
- Không tự reload. Nếu đang ghi/đang đối chiếu phân bổ, yêu cầu đợi xong; nếu có bản nháp thì hỏi trước khi tải lại. Không báo nhầm lần cài service worker đầu tiên là có bản cập nhật.
- Trình duyệt chỉ kiểm tra được khi app đang hoạt động/có mạng; không cam kết phát hiện ngay thời điểm deploy. Để có cơ chế này, bản V1.34.1 cần được triển khai và tải lên thiết bị trước.
- Tham khảo vòng đời chính thức: https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/update và https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerRegistration/updatefound_event.

## Cài đặt / kiểm tra

Giải nén **Quick-Jira-Log_v1.34.1.zip**, mở thư mục **Quick-Jira-Log-V1.34.1**. Giữ nguyên cấu hình Vercel và APP_SESSION_SECRET. Node24.x:

```bash
npm ci
npm test
# Kiểm thử giao diện cần Playwright và Chromium riêng cho QA:
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:compact
QJL_CHROMIUM_PATH=/path/to/chromium npm run test:update-live
```

Không thêm dependency runtime, database, migration hoặc biến môi trường. SW/cache/version đồng bộ 1.34.1. Hướng dẫn local/GitHub/Vercel chi tiết kế thừa ở README bên dưới. Chưa push/deploy; chưa thử Jira công ty hoặc Safari/iPhone thật.

**Tiếp theo đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên:** giờ, tỷ trọng và số Subtask theo trường thật trên Jira; mở nhóm để xem worklog. Chưa xây dựng.

---

## Tài liệu các phiên bản trước

# Quick Jira Log V1.34.0 — Log tất cả theo ngày/tuần trên lịch xem trước

## Cách sử dụng

1. Mở **Log tất cả**, chọn ngày và chế độ **Theo ngày** hoặc **Theo tuần**. Ngày được chọn xác định tuần T2–T6; chế độ ngày vẫn cho chọn riêng T7/CN như trước.
2. Mặc định bỏ chọn **Giữ giờ đã nhập**: app chia giờ trống cho các Subtask trong phạm vi. Bật tùy chọn này nếu muốn giữ thời lượng đã nhập, rồi app tìm ngày đủ chỗ cho từng Subtask.
3. Bấm **Phân bổ giờ**, hoặc nút Log tất cả/Xem lịch tuần khi tất cả dòng là giờ thường. App kiểm tra giờ trống ở nền, tối đa hai ngày song song, rồi mở lịch tuần xem trước; chưa gửi lệnh ghi Jira.
4. Các block **Chưa log** là bản nháp. PC kéo thả; mobile nhấn giữ để chỉnh. Dùng cơ chế đổi chỗ, gom nhóm tách khi kéo, tự tách qua giờ nghỉ và kéo cạnh block đơn đổi thời lượng như lịch hiện tại. Block đã có trên Jira chỉ xem và không được thay đổi/đổi chỗ trong bản xem trước này. Có thể thu phóng và fullscreen.
5. Bấm **Xác nhận & Log tất cả** hoặc icon lưu để xem danh sách ngày/giờ từng Subtask. Xem kỹ mục chưa phân bổ; các mục này không được ghi. Bấm **Xác nhận log** mới ghi lên Jira.
6. App đối chiếu lại các ngày cần ghi trước khi bắt đầu, sau đó server kiểm tra quyền/loại Subtask/giờ trống và ghi đúng từng đoạn đã xác nhận. Lưu lần lượt từng Subtask; các đoạn cùng một Subtask dùng cơ chế rollback của Bulk hiện có nếu lỗi tạo.

## Quy tắc phân bổ

- Mỗi Subtask chỉ thuộc **một ngày trong lượt phân bổ**. Có thể nhiều đoạn trong cùng ngày, không tách sang ngày thứ hai. Khi kéo nhóm tách, di chuyển toàn bộ nhóm; không giữ một phần ở ngày cũ.
- Phạm vi tuần chỉ T2–T6; giờ thường chỉ 08:00–12:00 và 13:30–17:30. Không xếp đè giờ đã log, không dùng OT để bù giờ thường, không đổi worklog đã có.
- Chế độ chia tự động ưu tiên phủ các ngày còn trống (ngày nhiều chỗ trước), sau đó chia thêm Subtask theo mức giờ trống trên mỗi Subtask; chia giờ trong mỗi ngày theo mốc 30 phút và dùng phần dư cuối cùng. Giữ thứ tự ngày khi mức khả dụng bằng nhau. Không hứa chia bằng nhau tuyệt đối giữa mọi ngày vì mỗi Subtask phải nằm trọn một ngày.
- Nếu số Subtask quá ít để dùng hết giờ trống của cả tuần, app để lại phần giờ chưa dùng, không trải một Subtask qua nhiều ngày. Ví dụ 2 Subtask không thể phủ 40h tuần nếu mỗi ngày tối đa 8h.
- Chế độ giữ giờ: tìm ngày sớm nhất còn đủ tổng chỗ trong một ngày; có thể ghép các khoảng trống cùng ngày. Dòng sai thời lượng/không đủ chỗ được ghi rõ ở mục chưa phân bổ. Auto tối thiểu 30 phút/Subtask, giữ giờ cho phép phút lẻ theo quy tắc nhập hiện có.
- Trong preview, mọi đổi giờ/ngày/đổi chỗ/thời lượng đều được kiểm tra lại toàn bộ nhóm, khung giờ và các khoảng đã log; không chỉ đổi hình vẽ.
- OT không nằm trong tính năng phân bổ tuần này. Luồng log đơn và log ngày có chọn OT vẫn dùng cơ chế native WorklogPRO đã có; nếu chọn OT rồi bấm phân bổ tuần, app yêu cầu tách xử lý OT.

## Kết quả từng Subtask và chống gửi trùng

- **Đã log**: khóa block, chuyển nhãn; không gửi lại khi tiếp tục phần còn lại. Nếu ghi giờ thành công nhưng chuyển trạng thái Jira chưa được, hiển thị ghi chú riêng.
- **Lỗi đã xác định chưa ghi/đã rollback**: giữ bản nháp; có thể chỉnh rồi chủ động xác nhận thử lại.
- **Cần kiểm tra Jira**: mất phản hồi, lỗi máy chủ hoặc hoàn tác chưa xác định; khóa dòng, không tự gửi lại. Có liên kết mở Jira để kiểm tra thủ công. Các dòng chưa gửi vẫn có thể tiếp tục sau xác nhận.
- Dùng request ID ổn định của từng Subtask và cơ chế idempotency hiện có; không coi riêng idempotency trong RAM là bảo đảm qua mọi lần khởi động server.
- Đóng preview cần xác nhận. Các bản nháp chưa ghi bị bỏ; worklog đã ghi được giữ nguyên. Bản này giữ preview trong phiên đang mở, **không tự phục hồi hay tự phát lại lệnh ghi sau reload**. Checkpoint thống kê dự án vẫn giữ nguyên, không lưu block ảo của preview vào lịch được phục hồi.

## Cài đặt và cập nhật

Giải nén **Quick-Jira-Log_v1.34.0.zip**, mở **Quick-Jira-Log-V1.34.0**. Node24.x:

```bash
npm ci
npm test
```

Giữ nguyên APP_SESSION_SECRET và cấu hình Vercel đang dùng. Không thêm dependency runtime, biến môi trường, database hoặc migration. PWA/cache 1.34.0 bổ sung batch-calendar.js/css và lib/batch-plan.js. Không cần xóa dữ liệu website. Hướng dẫn GitHub/Vercel/local được kế thừa bên dưới; chưa push/deploy.

Kiểm thử UI cần Playwright/Chromium cài riêng cho QA: `QJL_CHROMIUM_PATH=/path/to/chromium npm run test:batch-ui`. Xem TESTING.md và RELEASE_V1.34.0.md. Đã kiểm thử Jira giả lập và cảm ứng mô phỏng; chưa kiểm chứng Jira công ty/Safari trên iPhone vật lý.

**Kế tiếp đề xuất V1.35.0 — Phân tích Sub-task Type theo thành viên:** giờ/tỷ trọng/số Subtask theo trường thật trên Jira và mở từng nhóm. Đề xuất cũ V1.34.0 được dời sang V1.35.0; chưa triển khai.

---

## Tài liệu nền V1.33.2 (thông tin V1.34.0 ở trên được ưu tiên)

# Quick Jira Log V1.33.2 — Cố định form & nhận biết ngày log

- Cố định khung Log tất cả: kéo ở header/footer/vùng ngoài danh sách không làm trôi giao diện. Chặn wheel/touch truyền cuộn ra nền và tại biên danh sách; danh sách và textarea vẫn cuộn bên trong. Chỉ tay nắm trên cùng còn cho phép chủ động kéo đóng sheet.
- Hiển thị thứ cạnh ngày trong Log tất cả, form log đơn và phần chọn Subtask trên lịch.
- Ngày thường có thanh tiến độ: dưới 8h xanh dương, đúng 8h xanh lá, trên 8h đỏ; tính từ giờ thường đã log + đang nhập, không cộng OT. Giữ giới hạn/kiểm tra ghi hiện có.
- Theo yêu cầu cập nhật cuối cùng: T7/CN không có thanh mục tiêu 8h hoặc nhắc thiếu giờ, dùng nền tím xám nhẹ riêng ở form và cột/tiêu đề lịch tuần. Giữ trạng thái ngày đang chọn bằng viền.
- Bấm ô trống ngoài 08:00–12:00 và 13:30–17:30: phản hồi đỏ khoảng 1,2 giây, thông báo giờ hợp lệ và không mở form/không gửi lệnh ghi. Các ô hợp lệ giữ đúng giờ bắt đầu; xem/sửa worklog OT đã có và luồng log OT riêng vẫn giữ nguyên.

## Cập nhật

Giải nén **Quick-Jira-Log_v1.33.2.zip**, mở **Quick-Jira-Log-V1.33.2**, Node24.x: `npm ci`, `npm test`. Giữ cấu hình Vercel và APP_SESSION_SECRET. Không thêm dependency runtime, biến môi trường, database hoặc migration; không cần xóa dữ liệu website. Version/cache PWA 1.33.2. Hướng dẫn local/GitHub/deploy chi tiết được kế thừa bên dưới; chưa push/deploy.

Đã chạy unit/API và Chromium PC 1440px, mobile 390/320px, ngang 844px; kiểm tra kéo/wheel/cảm ứng thực qua mô phỏng, màu 2h/8h/9h, ngày cuối tuần, form/payload OT, ô hợp lệ và ô ngoài giờ. Chưa kiểm chứng Safari/iPhone vật lý hoặc Jira công ty. Xem TESTING.md.

**Kế tiếp đề xuất V1.34.0 — Phân tích Sub-task Type theo thành viên:** phân bổ giờ theo trường thật trên Jira và mở công việc trong từng loại; chưa chốt/chưa triển khai.

---

## Tài liệu nền V1.33.1 (thay đổi V1.33.2 ở trên được ưu tiên)

# Quick Jira Log V1.33.1 — Log tất cả gọn hơn & chọn ô lịch chính xác

## Thay đổi của bản này

- Thiết kế lại Log tất cả trên PC/mobile: tiêu đề và số Subtask gọn; ngày và Phân bổ giờ cùng hàng; khối giờ thường rút gọn. Header/footer cố định trong khung, chỉ danh sách cuộn, không còn tiêu đề Subtask bị header đè lên. PC hai cột, điện thoại một cột; màn hình ngang dùng header hai phần.
- Mỗi dòng Subtask có OT cạnh ô thời lượng, bỏ mô tả giải thích OT lặp lại; giữ preset 30m/1h/2h/3h/4h, nút tăng/giảm, giờ OT tùy chọn và phần sửa mô tả có thể mở. Giữ khoảng cách giữa thẻ và vùng bấm. Footer gộp Tổng, Hủy và Log tất cả trên một hàng.
- Khi ngày log là T7/CN, form đơn và Log tất cả không nhắc còn thiếu giờ để đủ 8h, không hiển thị mục tiêu /8h hoặc thanh tiến độ mục tiêu ngày. Vẫn hiển thị giờ đã log/đang nhập, lỗi tải và cảnh báo vượt giới hạn hiện có. Không thay quy tắc ghi/giới hạn backend hoặc cách phân bổ giờ khi chủ động bấm nút.
- Lịch tuần luôn hiển thị T2–CN; bỏ nút bật/tắt T7/CN. Cấu hình cũ của phiên phục hồi không ẩn cuối tuần trở lại. Mục tiêu tuần 40h vẫn theo T2–T6, giờ cuối tuần được theo dõi riêng như trước.
- Ô trống 30 phút có phản hồi sáng/viền khi nhấn và giữ chọn trong lúc mở form. Bấm bất kỳ vị trí nào trong ô 08:00–08:30 lấy giờ bắt đầu 08:00; ô tiếp theo lấy 08:30. Form và request logwork dùng đúng ngày/giờ đã chọn. Kéo thả vẫn snap gần nhất như cũ; lịch người khác chỉ xem, ô trống không mở form ghi.

## Cài đặt, cập nhật và phạm vi

Giải nén **Quick-Jira-Log_v1.33.1.zip**, mở **Quick-Jira-Log-V1.33.1**. Node24.x: `npm ci`, `npm test`. Chạy kiểm thử giao diện mới (môi trường QA riêng có Playwright/Chromium): `QJL_CHROMIUM_PATH=/path/to/chromium npm run test:compact`.

Giữ nguyên cấu hình Vercel/APP_SESSION_SECRET và dữ liệu trình duyệt. Không thêm dependency runtime, biến môi trường, database hoặc migration. PWA shell/version 1.33.1, bổ sung logwork-compact.css. Có thể thay source và deploy theo hướng dẫn bên dưới; không cần xóa dữ liệu website. Chưa push/deploy.

Đã kiểm thử unit/API, giao diện Chromium PC 1440px/mobile 390px/320px/ngang 844px ở light/dark, luồng gửi form đơn/hàng loạt, OT, mô tả, ngày/giờ ô lịch, chỉ xem người khác, cuộn riêng và hồi quy lịch/sửa/xóa/lưu nháp. Chưa kiểm chứng trực tiếp Jira công ty hoặc Safari/iPhone vật lý. Xem TESTING.md và RELEASE_V1.33.1.md.

**Kế tiếp đề xuất: V1.34.0 — Phân tích Sub-task Type theo thành viên:** phân bổ giờ theo trường thật trên Jira và mở các công việc trong từng nhóm. Chưa chốt/chưa triển khai.

---

## Tài liệu nền V1.33.0 (thay đổi V1.33.1 ở trên được ưu tiên)

# Quick Jira Log V1.33.0 — Đối chiếu Overtime & thẻ tiến độ linh hoạt

## Thay đổi chính

- Đọc Overtime trực tiếp từ thuộc tính WorklogPRO khi endpoint hỗ trợ; tự quay về luồng đọc native nếu không tương thích. Kiểm tra đúng worklog ID, metadata thuộc tính mới theo từng lô và quyền Jira; dữ liệu chưa đọc được vẫn là **Chưa rõ OT**. Không suy ra Overtime từ mô tả hoặc giờ làm.
- Thăm dò một worklog trước, sau đó xử lý tối đa 50 ID/lô, hai lô song song, tối đa 10 lượt đọc/lô. Tránh lặp thăm dò endpoint không hỗ trợ. Không thay đổi luồng ghi/sửa/logwork hoặc xác minh sau ghi.
- Thẻ nền kéo được **ngang và dọc ngay trong màn hình thống kê**, cũng như ở màn hình khác. Trên mobile, kéo đến mép trái/phải để thu thành nút nhỏ có phần trăm; kéo vào trong để mở rộng, chạm để mở thống kê.
- Nút sát mép tiếp tục tăng tiến độ; hoàn tất hiện check xanh và giữ đến khi mở/xác nhận hoặc bắt đầu báo cáo mới. Nếu báo cáo và vị trí đã lưu thành công, mở lại app khôi phục trạng thái này. Kết quả thiếu/lỗi có dấu cảnh báo, không dùng check thành công.
- Ước tính thời gian dựa trên tốc độ thực tế, xuất hiện sau ít nhất hai lần tăng tiến độ và hai giây lấy mẫu. Giai đoạn đầu hiển thị thời gian **của bước hiện tại**; khi đối chiếu OT là bước cuối thì hiển thị thời gian còn lại. Tạm dừng/mở lại phải học tốc độ mới; chờ quá 15 giây không tiến lên sẽ báo đang chờ Jira. Đây là ước tính, có thể thay đổi theo mạng và máy chủ.

## Cách đọc tiến độ

Trong màn hình thống kê, X/Y và % là tiến độ bước đang chạy. Thẻ nổi dùng % tổng thể theo trọng số: tìm công việc 0–20%, đọc worklog 20–60%, đối chiếu OT 60–100%. Các giá trị tăng theo số bản ghi thực tế, không tự chạy theo thời gian; chưa biết tổng thì hiển thị dấu chờ. 100% xử lý không có nghĩa dữ liệu thiếu quyền hoặc lỗi đã trở thành đầy đủ.

## Cập nhật và kiểm thử

Giải nén **Quick-Jira-Log_v1.33.0.zip**, mở **Quick-Jira-Log-V1.33.0**; Node24.x, chạy `npm ci` và `npm test`. Giữ nguyên cấu hình/APP_SESSION_SECRET. Không thêm package runtime, database, biến môi trường hoặc migration. PWA version/cache tăng 1.33.0 và bổ sung lib/progress-eta.js. Không cần xóa dữ liệu website; checkpoint báo cáo được kế thừa. Vị trí thẻ lưu bằng qjl-task-position-v2 và đọc tương thích vị trí cũ, không lưu thêm thông tin đăng nhập.

Đã kiểm thử unit/API và Chromium ở PC, mobile dọc/ngang, gồm cảm ứng mô phỏng thực sự để kéo hai trục trong modal, dock/undock, check sau hoàn tất và reload, ETA, pause/resume, checkpoint và hồi quy luồng ghi. Benchmark giả lập 200 ID với độ trễ cố định cho kết quả OT khớp tuyệt đối, giảm khoảng 175ms xuống 105ms trong một lượt chạy; không đại diện thời gian trên Jira thật. Chưa kiểm chứng Jira công ty/Safari trên iPhone vật lý; chưa push/deploy. Xem TESTING.md và RELEASE_V1.33.0.md.

**Kế tiếp đề xuất: V1.34.0 — Phân tích Sub-task Type theo thành viên:** phân bổ giờ theo custom field thật và mở công việc trong từng loại. Chưa xây dựng/chưa chốt.

---

## Tài liệu nền V1.32.1 (thông tin V1.33.0 ở trên được ưu tiên)

# Quick Jira Log V1.32.1 — Khóa cuộn & đọc worklog hiệu quả hơn

## Đã sửa theo yêu cầu Boss

- Thống kê cố định trong viewport; khóa nền bằng body fixed và chặn wheel/touch ở ngoài hoặc tại biên vùng cuộn. Chỉ thanh bộ lọc/nội dung bên trong được cuộn; đóng trả lại vị trí trang. Xử lý chuyển quyền khóa từ lịch/tool overlay và chặn timer đóng màn hình cũ gỡ khóa của thống kê.
- Thẻ thống kê nền có nền riêng sáng/tối, viền, bóng đổ nổi và tay nắm nhỏ. Khi kéo tăng độ nổi; bấm mở/kéo di chuyển, vị trí và giới hạn viewport giữ nguyên.
- **Bấm logo góc trên để làm mới dữ liệu:** cập nhật dashboard và danh sách Subtask ở nền, giữ bộ lọc tìm tại chỗ/vị trí cuộn/form đang nhập; không location.reload, không đăng nhập lại, không reset báo cáo đang chạy hoặc gửi lại lệnh ghi Jira. Logo có animation và chống bấm lặp khi đang làm mới. Các màn hình khác vẫn có nút tải lại riêng như cũ.

## Thuật toán đọc thống kê

Search yêu cầu thêm trường worklog. Nếu Jira trả một danh sách worklog **đầy đủ và hợp lệ** (startAt=0, số bản ghi bằng total), app dùng luôn trang đó để cộng giờ, thay cho GET riêng trên từng issue. Trường rỗng có total=0 chỉ được dùng khi không mâu thuẫn với timespent dương. Không dùng riêng timespent hay JQL worklogDate để suy ra tổng kỳ.

Trường thiếu/ẩn, danh sách bị cắt, sai metadata/ID/ngày/tác giả/thời lượng hoặc vượt ngân sách dữ liệu phản hồi sẽ quay về đọc đầy đủ endpoint worklog theo trang. Mỗi trang search dành tối đa khoảng 1,5MB cho dữ liệu worklog chuẩn hóa; phần không vừa không bị coi là rỗng. Nếu Jira từ chối trường worklog bằng HTTP400, search thử lại không có trường này rồi dùng luồng đọc cũ. Trang issue/worklog, múi giờ, tác giả, OT thật và quyền vẫn theo bản trước.

Fixture 1.000 issue, mỗi issue có một log đầy đủ trong search: cần **10 request đọc giờ thay vì 1.010** theo cách cũ, tổng giây giữ nguyên. Con số này không gồm request metadata/OT, không phải cam kết nhanh hơn 99% theo thời gian thực. Hiệu quả trên Jira thật phụ thuộc tỷ lệ issue được trả đầy đủ, độ trễ mạng và pha đối chiếu OT; issue nhiều log bị cắt vẫn phải đọc riêng.

## Checkpoint và cảnh báo trong ảnh

Ảnh không chứa mã lỗi lưu trữ gốc nên chưa thể kết luận là hết dung lượng hay lỗi kết nối kho trình duyệt. Bản này không che cảnh báo:
- Tự mở lại kết nối IndexedDB và thử một lần đối với InvalidStateError/UnknownError.
- Hiển thị mã lỗi chuẩn; QuotaExceededError thông báo thiếu bộ nhớ, SecurityError thông báo trình duyệt chặn lưu.
- Khi lưu thất bại, ngừng đẩy cursor mới của lượt đó: app vẫn tính trong RAM, mốc trên thiết bị dừng ở lần commit thành công. Không để cursor pha hoàn tất vượt qua trang chưa lưu.
- Khi phục hồi, kiểm tra các trang liên tục; checkpoint V1.32 bị thiếu trang được đọc bù trước khi chốt. Trang hợp lệ vẫn dùng lại, không cộng trùng.
- Worklog lấy sẵn từ search được lưu trong checkpoint trang issue, được phục hồi chính xác và không lưu trùng sang trang worklog riêng.

Không thể bảo đảm khôi phục dữ liệu mà trình duyệt chưa ghi thành công hoặc đã xóa. Không thêm lưu mật khẩu/token/request ghi. Giữ quy tắc logout chủ động xóa, hết phiên có thể đăng nhập cùng account để tiếp tục; JavaScript có thể bị hệ điều hành tạm dừng.

## Cài đặt và cập nhật

Giải nén **Quick-Jira-Log_v1.32.1.zip**, mở **Quick-Jira-Log-V1.32.1**. Node24.x:

```bash
npm ci
npm test
```

Giữ nguyên APP_SESSION_SECRET và cấu hình Vercel đang dùng. Không thêm package runtime, database server, biến môi trường hay migration. Hướng dẫn GitHub/Vercel/biến môi trường chi tiết được kế thừa ở bên dưới. Chưa push/deploy.

PWA shell/cache và version tăng 1.32.1, thêm stats-scroll-lock.js/soft-refresh.js. Không yêu cầu xóa dữ liệu website khi cập nhật; checkpoint 1.32.0 được đọc tiếp/đọc bù. Nếu rollback về 1.32.0, hãy chạy **Xem thống kê mới**, vì bản cũ chưa xử lý worklog nằm trong trang search; không dùng lại checkpoint tạo bằng 1.32.1.

Xem RELEASE_V1.32.1.md và TESTING.md. Cần thử Safari/iPhone thật và đối chiếu số liệu Jira công ty sau deploy.

**Kế tiếp đề xuất: V1.33.0 — Phân tích Sub-task Type theo thành viên:** phân bổ giờ theo custom field thật, drilldown công việc trong từng loại. Chưa xây dựng/chưa chốt.

---

## Tài liệu nền V1.32.0 (các thay đổi V1.32.1 ở trên được ưu tiên)

# Quick Jira Log V1.32.0 — Loading animation & khôi phục thống kê

## Cách sử dụng bản mới

- Dữ liệu đọc tải nền, không khóa toàn app. Dashboard giờ làm lúc mới vào dùng skeleton shimmer trên các ô số; lịch, Subtask, tra cứu và các vùng đọc dùng animation tại chỗ thay cho thông báo tải dạng chữ. Lỗi/quyền/dữ liệu thiếu vẫn hiển thị rõ. Khi cập nhật dashboard đã có dữ liệu cùng ngày, giữ các số cũ và chỉ animate trạng thái đối chiếu.
- Thống kê có một thẻ nổi gọn: spinner, tên giai đoạn, phạm vi, **X/Y · Z%** và thanh tiến độ. **Bấm toàn bộ thẻ** để mở thống kê; đã bỏ nút Mở và mũi tên. **Kéo thẻ** để đổi vị trí, thả không mở màn hình. Vị trí được nhớ trên thiết bị và giữ trong viewport khi đổi kích thước/xoay màn hình. Thông báo hoàn tất giữ khoảng 12 giây.
- Màn hình thống kê có tiến độ gọn, mô tả cách tính thu gọn. Có thể sang chức năng khác trong lúc đọc, tạm dừng, tiếp tục hoặc thử lại phần lỗi.
- Xác thực và thao tác **ghi Jira** vẫn có spinner/bảo vệ lúc gửi, xác nhận, chống gửi trùng và xử lý kết quả chưa xác định. Không tự phát lại POST/PUT/DELETE sau khi mở lại app.

## Bộ lọc và cách tính thống kê

Chọn tất cả/một dự án; toàn thời gian, năm, tháng, tuần hoặc khoảng ngày tùy chọn. Không tự quét toàn bộ khi vừa mở màn hình. Phạm vi lọc được chụp tại lúc bấm Xem thống kê; sửa bộ lọc chưa áp dụng không đổi tác vụ đang chạy. Bấm Xem với phạm vi mới hủy lượt đọc cũ.

Cộng giây theo **tác giả worklog**, không theo Assignee; đếm Subtask duy nhất từng người và toàn phạm vi. Giờ trên Story/Task/Bug được cộng nhưng không tăng số Subtask. Lọc worklog.started theo giờ Việt Nam, gồm hai ngày đầu/cuối; log qua nửa đêm tính theo ngày bắt đầu. Không dùng tổng timespent toàn lịch sử thay cho kỳ chọn.

OT chỉ xác định từ thuộc tính thật WorklogPRO. Tổng giờ có trước; phần OT đang/chưa đối chiếu được ghi **Chưa rõ OT**, không tự coi là giờ thường. Chỉ cộng dữ liệu tài khoản được quyền xem. Trang lỗi/lặp/không tiến lên hoặc tổng thay đổi được cảnh báo tạm tính; 100% lượt xử lý không có nghĩa mọi dữ liệu đều đầy đủ.

## Tốc độ đọc

- GET project-stats op=issues yêu cầu 100 issue/trang (trước 50); op=worklogs yêu cầu 500 worklog/trang (trước 100). Jira có thể trả trang nhỏ hơn; app tiếp tục theo số bản ghi thật.
- Tối đa 5 công việc đọc worklog đồng thời (trước 3); dùng hàng đợi, hạn chế cập nhật tiến độ UI khoảng 80ms/lần để giảm dựng lại giao diện.
- Đọc giờ làm với ot=0 không phải chờ WorklogPRO. Sau khi đọc giờ, hiển thị tổng và đối chiếu OT riêng qua op=overtime, tối đa 25 ID/request và 2 request đồng thời. Không bỏ qua native OT để đổi lấy tốc độ.
- Không giới hạn tổng số trang, số năm hay ngày tùy chọn bằng mức trần tự đặt. Vẫn quét đủ các issue thấy được thay vì dựa chỉ mục worklogDate/Author có thể bỏ sót. Thời gian thực tế phụ thuộc Jira/quyền/số lượng dữ liệu; chưa có benchmark trên Jira công ty.

## Giữ tiến độ khi quay lại app

Sau từng trang issue/worklog và từng nhóm OT, **trang dữ liệu và cursor được ghi cùng một transaction IndexedDB** trên thiết bị. Khi đăng nhập cùng tài khoản/mở lại trang, app dựng lại dữ liệu đã đọc, khôi phục bộ lọc, màn hình thống kê và tiếp tục từ trang chưa lưu; worklog ID được chống cộng trùng. Báo cáo đã hoàn tất cũng được khôi phục kèm thời điểm lưu; bấm Xem thống kê để chạy một lượt mới.

Lưu thêm ảnh chụp chỉ đọc của dashboard, danh sách Subtask đã tải, lịch của chính mình, tổng hợp và màn hình đang xem; hiển thị lại khi phù hợp rồi đối chiếu Jira. Không lưu bản nháp ghi Jira/lịch kéo thả để tự gửi lại. Không tự reload trang khi service worker nhận shell mới; chỉ cập nhật khi Boss bấm nút cập nhật, sau khi yêu cầu lưu checkpoint.

**Giới hạn:** đây là tiếp tục trên thiết bị, không phải job server. iOS có thể treo JavaScript khi app ra nền; tác vụ chỉ chạy tiếp khi app được hoạt động lại. Checkpoint thống kê được giữ đến khi chạy lượt mới hoặc đăng xuất; ảnh chụp các màn hình khác chỉ dùng trong 24 giờ kể từ lần lưu; trình duyệt có thể thu hồi kho dữ liệu hoặc người dùng xóa dữ liệu website. Trang đang đọc dở chưa commit sẽ đọc lại. Không thể đảm bảo khôi phục khi thiết bị đã xóa kho lưu. Lỗi ghi checkpoint được báo để biết cần giữ app mở.

Dữ liệu worklog, tên nhân sự/mô tả và kết quả đã đọc được lưu cục bộ theo username để phục hồi; **không lưu thêm mật khẩu/token hay request ghi**. Đăng xuất chủ động xóa checkpoint/view tài khoản; hết phiên giữ checkpoint để tiếp tục sau khi đăng nhập lại cùng tài khoản. Hai cửa sổ dùng runID ngăn tác vụ cũ ghi đè tác vụ mới. Không dùng dữ liệu đã lưu của người khác cho tài khoản hiện tại. Lượt quét mới/đăng xuất sẽ dọn checkpoint tương ứng; không tự xóa một thống kê đang làm dở vì quá một ngày.

Một lượt quét nhiều request, đặc biệt sau khi khôi phục, không phải snapshot giao dịch của Jira. Worklog có thể đã đổi trong khi app đóng; dữ liệu khôi phục được ghi rõ thời điểm, cảnh báo khi phát hiện tổng thay đổi. Muốn số liệu mới hoàn toàn cần chạy thống kê mới.

## Cài đặt, kiểm thử và nâng cấp

Giải nén Quick-Jira-Log_v1.32.0.zip, dùng thư mục Quick-Jira-Log-V1.32.0. Node **24.x**, npm ci, npm test. Giữ APP_SESSION_SECRET và cấu hình Vercel hiện có; không thêm package runtime, dịch vụ database, biến môi trường hay migration phía server. Thêm kho IndexedDB phía trình duyệt; không cần reset dữ liệu khi nâng cấp. Source chưa push/deploy.

PWA shell/cache/version 1.32.0 gồm report-storage.js và resume-state.js. Cập nhật có chủ đích thay vì tự reload giữa tác vụ. Rollback deploy về 1.31.0 không sửa/xóa worklog Jira; bản cũ không biết tiếp tục checkpoint mới.

Xem TESTING.md và RELEASE_V1.32.0.md cho kết quả thực tế. Cần đối chiếu Jira công ty và thử Safari/iPhone thật sau deploy.

**Tiếp theo đề xuất: V1.33.0 — Phân tích Sub-task Type theo thành viên:** phân bổ giờ theo trường custom Sub-task Type thật trên Jira, mở chi tiết nhóm. Chưa xây dựng/chưa chốt; V1.32 được dùng cho yêu cầu trải nghiệm/khôi phục hiện tại.

---

## Tài liệu kế thừa V1.30.0 — Thống kê dự án

Các giới hạn 93 ngày/5.000 issue/10.000 worklog và cơ chế khóa tải dữ liệu được mô tả trong phần lịch sử dưới đây đã được thay thế bởi V1.31 ở trên.

## Sử dụng chức năng mới

1. Đăng nhập Jira như hiện tại. Trên PC bấm **Thống kê dự án** ở thanh công cụ; trên mobile bấm **Dự án** ở taskbar (4 mục trên cùng một hàng).
2. Nhập/chọn mã dự án từ danh sách gợi ý. Nếu không tải được danh sách, vẫn có thể nhập mã trực tiếp.
3. Chọn **Tháng**, **Tuần** hiện tại hoặc nhập khoảng ngày **Tùy chọn** (tối đa 93 ngày). Bấm **Xem thống kê**; đây cũng là nút tải lại dữ liệu mới nhất.
4. Xem tổng giờ, số thành viên có log, số Subtask duy nhất và các thanh so sánh giờ theo thành viên. Lọc thành viên hoặc sắp xếp theo giờ, số Subtask, tên mà không gọi lại Jira. % tổng giờ luôn lấy mẫu số là tổng giờ dự án trong kỳ, không đổi theo bộ lọc thành viên. Chiều dài thanh so với người có giờ cao nhất; % được ghi rõ dưới thanh.
5. Bấm thành viên để mở các công việc đã log; bấm công việc để xem từng worklog, ngày/giờ, mô tả, thời lượng và trạng thái OT. Màn hình thống kê chỉ đọc, không có sửa/xóa.

### Quy tắc thống kê

- Cộng chính xác `timeSpentSeconds` theo tác giả worklog (key/accountId/name), không theo Assignee hay người sửa sau cùng. Hiển thị giờ/phút sau khi cộng; không làm tròn từng worklog. Kỳ dựa trên ngày `started` quy đổi Asia/Ho_Chi_Minh, gồm cả hai ngày đầu/cuối; worklog qua nửa đêm tính toàn bộ theo ngày bắt đầu, không tự chia giờ qua ngày khác.
- **Subtask đã log**: số issue có `issuetype.subtask=true` khác nhau theo người trong kỳ. Nhiều log hoặc nhiều block tách của cùng Subtask chỉ đếm một lần. A và B cùng log trên một Subtask thì mỗi người tính một; KPI dự án chỉ đếm một Subtask duy nhất. Không cộng số Subtask của các thành viên để tính KPI này. Không phải số Subtask được giao, đã hoàn thành hoặc custom Sub-task Type.
- Tổng giờ gồm cả log trực tiếp trên Story/Task/Bug/các loại khác; chúng được ghi là **Công việc khác**, không cộng số Subtask. Không dùng aggregate timespent của cha để tránh cộng trùng giờ con.
- Chỉ hiện người có worklog trong kỳ mà tài khoản đang đăng nhập được phép xem; không suy ra danh sách toàn bộ nhân sự/những người 0h từ vai trò dự án. Worklog hạn chế hiển thị hoặc issue ẩn có thể bị Jira bỏ khỏi kết quả: app luôn ghi phạm vi quyền xem, không tuyên bố là toàn bộ dữ liệu công ty.
- OT đọc thuộc tính thật từ WorklogPRO qua luồng hiện có; không suy từ giờ trong/ngoài ca hoặc marker mô tả. Không đọc được thì ghi **Chưa rõ OT**; giờ đó vẫn nằm trong tổng giờ, không tự gán là giờ thường.

### Độ đầy đủ và tốc độ

- Quét mọi issue được phép xem của dự án theo `id ASC`, không lọc ứng viên bằng worklogDate/worklogAuthor hoặc Assignee. Đọc 10 issue mỗi lượt, tối đa 5 luồng đọc worklog; tiếp tục đọc các trang worklog đến đủ total. Tìm kiếm POST là truy vấn đọc; chỉ fallback GET khi Jira trả 403/404/405. Không có API ghi Jira trong chức năng này.
- Tiến trình tải ở giữa màn hình, nền tối và khóa thao tác trong toàn bộ lượt quét; báo số công việc đã đọc. Nút xem không gửi trùng khi đang tải. Đổi tài khoản/đăng xuất xóa dữ liệu và vô hiệu kết quả cũ. Không lưu báo cáo/PII xuống localStorage/database; kết quả giữ trong bộ nhớ phiên mở, có thời điểm cập nhật. Mỗi lần bấm Xem thống kê truy vấn mới, không có cache báo cáo dùng chung giữa tài khoản.
- Giới hạn 5.000 issue mỗi lần thống kê, 10.000 worklog/issue, thời gian đọc giới hạn theo lượt; OT xác minh tối đa 120 bản ghi mỗi lượt và có deadline. Nếu vượt giới hạn, thiếu/sai/lặp trang, lỗi quyền hay kết nối: ghi **Tạm tính — dữ liệu chưa đầy đủ**, giữ phần đã đọc và nêu issue/lỗi cần xử lý. Có thể bấm Xem thống kê để quét lại. OT chưa biết hiển thị riêng, không làm mất tổng giờ.
- Đây là lượt đọc nhiều request, không phải snapshot giao dịch. App cảnh báo khi tổng số issue thay đổi hoặc lặp issue giữa các lượt; thay đổi đồng thời khác vẫn có thể xảy ra, cần tải lại/đối chiếu Jira khi chốt báo cáo. Không dùng giới hạn ngày để hứa thời gian tải cố định: dự án có nhiều issue/worklog sẽ tải lâu hơn.
- Không thêm dependency runtime, database, biến môi trường hay migration. Giữ nguyên API ghi logwork, lịch, giờ làm việc, Overtime, editor ảnh và luồng Jira hiện có. API mới `GET /api?action=project-stats&project=CAL&from=2026-10-01&to=2026-10-31&startAt=0`; mỗi trang trả dữ liệu đã lọc ngày và trạng thái đọc, bắt buộc session.

### Triển khai và kiểm tra

Tiếp tục hướng dẫn cài đặt, APP_SESSION_SECRET, GitHub và Vercel ở các mục bên dưới. Runtime Node 24; `npm run test`, `npm run test:project-stats`; kiểm tra browser dùng `QJL_CHROMIUM_PATH=/path/to/chromium npm run test:project-stats-ui` với Playwright trong môi trường QA. Không đóng gói Chromium/Playwright hay node_modules vào source. Deploy bản mới theo kết nối GitHub hiện có hoặc import Vercel với cấu hình sẵn; chưa push/deploy trong lần bàn giao này. Không có migration/reset dữ liệu. Muốn quay lại: deploy lại source V1.29.0; dữ liệu Jira không bị chuyển đổi bởi báo cáo.

Đã kiểm tra API qua router/session và Chromium với Jira giả lập trên PC/mobile/ngang, giao diện light/dark. Chưa xác minh với Jira công ty và Safari/iPhone thật; cần đối chiếu một dự án/kỳ có số liệu đã biết và quyền thực tế sau deploy.

**Phiên bản kế tiếp đề xuất:** V1.31.0 — Phân tích Sub-task Type theo thành viên: từ một người mở phân bổ giờ theo trường custom Sub-task Type trên Jira, rồi xem các Subtask thuộc nhóm. Chưa xây dựng/chưa chốt.

---

## Tính năng kế thừa V1.29.0 — Ảnh trong trình soạn thảo

## Soạn mô tả có ảnh

- Khi tạo công việc/Subtask hoặc sửa thông tin Story/Task/Bug/Subtask, mở **Ảnh**, chọn ảnh PNG/JPEG/GIF/WebP/AVIF. Có thể dán ảnh từ clipboard vào vùng Soạn thảo hoặc kéo tệp ảnh vào vị trí con trỏ trên PC. Trên mobile dùng Chọn ảnh từ bộ chọn tệp/Photos. HEIC/SVG chưa hỗ trợ; chọn bản JPEG khi cần.
- Đặt con trỏ trước khi chọn hoặc bấm Chèn. Ảnh xuất hiện đúng vị trí trong mô tả; chữ trước/sau giữ nguyên. Chạm ảnh trong Soạn thảo để chọn cỡ 240/480/960px hoặc nguyên cỡ, hoặc Xóa vị trí ảnh. Muốn đổi vị trí: xóa vị trí cũ, đặt con trỏ mới rồi Chèn lại từ danh sách ảnh. Nhiều vị trí có thể dùng chung một ảnh, chỉ đính kèm một tệp.
- Có thể chèn ảnh đính kèm hiện có của issue từ danh sách trong panel Ảnh. Cú pháp ảnh đơn giản `!filename!`, `!filename|width=480!` được giữ qua Soạn thảo/Wiki/Xem trước. Cú pháp nâng cao chưa hỗ trợ vẫn ở Wiki, không tự làm mất nội dung. Ảnh chưa tải/không hỗ trợ xem trực tiếp có placeholder hoặc đường mở Jira.
- Chọn ảnh chỉ giữ File/blob trong bộ nhớ trình duyệt. Không tải Jira khi chọn, chèn, xem trước hoặc quay lại từ xác nhận. Chỉ tải các ảnh mới còn được tham chiếu trong mô tả khi bấm xác nhận lưu/tạo. Xóa vị trí trước xác nhận thì ảnh không dùng không được tải lên. Tối đa 10 ảnh trong bản nháp, 3 MiB/ảnh hoặc giới hạn Jira thấp hơn. Tệp chưa dùng vẫn chiếm một vị trí trong danh sách cho tới khi reset bản nháp.
- Giữ nguyên byte ảnh, không nén hoặc chuyển định dạng. Tên đính kèm được tạo riêng `qjl-<mã ngẫu nhiên>.<đuôi>` để tránh trùng tên trong Jira wiki; tên tệp gốc vẫn hiện trong danh sách đang soạn. Bản nháp ảnh không lưu lâu dài trên thiết bị, không được khôi phục sau tải lại app/đăng xuất.

## Xác nhận, tải ảnh và phục hồi lỗi

**Sửa công việc đang có:** xem lại nội dung trước/sau cùng ảnh rồi xác nhận. App đọc lại metadata/updated trước tải, đính kèm tuần tự, đối chiếu lại các trường gốc và revision, rồi lưu thay đổi với updated mới. Nếu ngoài app sửa dữ liệu trong quá trình này, app dừng thay vì ghi đè; ảnh đã đính kèm vẫn ở Jira. Không tự xóa tệp đã tải khi hủy/xóa vị trí hoặc khi một bước sau lỗi.

**Tạo công việc mới:** xác nhận tạo → tạo issue với phần mô tả chữ → tải ảnh → hoàn thiện Description chứa ảnh. Nếu mô tả chỉ có ảnh, phần mô tả ban đầu là “Ảnh đính kèm đang được bổ sung.”. Không ghi tham chiếu ảnh chưa tồn tại vào mô tả ban đầu. Cần quyền Create Issues, Create Attachments và Edit Issues/Description sau khi tạo; workflow hoặc edit screen có thể hạn chế bước cuối.

Nếu bước ảnh/mô tả lỗi sau khi tạo, biên nhận ghi rõ issue đã tạo, có **Kiểm tra & tiếp tục ảnh** để hoàn thiện trên chính mã đó. Không gọi tạo issue lần nữa. Tệp đã xác nhận không tải lại. Khi mất phản hồi tải ảnh, đối chiếu tên ngẫu nhiên và size duy nhất trên danh sách Jira; nếu chưa chứng minh được thì yêu cầu Boss kiểm tra Jira trước khi thử phần còn thiếu. Nếu mất phản hồi ghi mô tả, đọc lại thấy đúng mô tả cuối thì xác nhận hoàn tất; nếu chưa rõ, không tự gửi lại.

Giữ trang đang mở để tiếp tục ảnh. Đóng/mở form giữ bộ nhớ trong phiên; reset bản nháp, đổi context khiến form bị dọn, tải lại app hoặc đăng xuất sẽ mất File đang chờ. Khi đó đối chiếu issue/tệp trên Jira rồi chọn lại tệp thiếu; không tạo lại issue đã có. Nếu kết quả tạo issue chưa rõ và chưa có mã đáng tin cậy, app không tự tải ảnh vào một issue đoán được.

## Xem ảnh lớn trong chi tiết

- Bấm ảnh trong Description hoặc Xem ảnh ở tab tệp để mở popup.
- Nút **+ / −**, thanh kéo **100–500%**, **Vừa khung**; PC dùng bánh xe và double click, kéo chuột để xem phần ảnh đang phóng. Mobile dùng pinch hai ngón, chạm hai lần và kéo ảnh. Khung ảnh chặn pan ra ngoài; đổi kích thước/xoay màn hình thì fit lại.
- Đóng popup/mở ảnh khác đưa về vừa khung; không làm zoom hoặc kéo giao diện phía sau.
- Ảnh lớn hơn giới hạn proxy hiện có dùng thumbnail nếu Jira có. Popup ghi rõ đang xem thumbnail; phóng to không tạo thêm độ nét, mở Jira để lấy ảnh gốc. Giới hạn proxy/bảo vệ phiên của các bản trước giữ nguyên.

## Cài đặt, kiểm thử và triển khai

Giải nén `Quick-Jira-Log_v1.29.0.zip`, dùng `Quick-Jira-Log-V1.29.0`. Node **24.x**: `npm ci`, `npm run test`. Không thêm dependency runtime, database, migration hoặc biến môi trường bắt buộc; giữ APP_SESSION_SECRET và cấu hình Vercel hiện tại. Cấu hình CSP thêm `blob:` chỉ ở img-src để preview ảnh cục bộ; script/connect vẫn cùng origin. Version/cache shell/manifest đổi 1.29.0. Hướng dẫn GitHub/Vercel đầy đủ nằm tiếp trong README. Source chưa push/deploy.

Backend thêm GET/POST `jira-description-edit-options` / `jira-description-edit` để hoàn thiện Description sau tạo. Chỉ nhận trường Description, vẫn Edit Issues/editmeta, revision/updated, origin/session, idempotency và đọc lại sau ghi; không nhận sửa Summary/parent/type qua endpoint này. Tải tệp tiếp tục qua endpoint Jira attachment đã có; không thêm host hoặc kho lưu trữ ngoài.

- `npm run test`: logic/API kế thừa, renderer/codec ảnh, chữ ký định dạng/giới hạn file, CSP và scope Description riêng.
- `npm run test:images-ui`: Chromium bốn viewport 1440×900,390×844,320×683,844×390 với CSP Vercel. Frontend → session/router thật → mock Jira multipart/upload/PUT → readback; vị trí ảnh, cỡ, preview không ghi, Subtask/Story, mất phản hồi ảnh không trùng, tạo xong thiếu quyền ảnh/tiếp tục không tạo lại, mất phản hồi mô tả/đọc lại, paste ảnh, zoom/pan/pinch.
- Hồi quy editor/tạo công việc, sửa công việc cha, đính kèm và chi tiết ảnh: `test:editor-ui`, `test:parent-edit-ui`, `test:attachments-ui`, `test:detail-fixes`.
- Chưa kiểm chứng Jira công ty, Safari/iPhone vật lý, clipboard hệ điều hành thật, Redis thật hoặc deploy. Pinch/paste được mô phỏng trong Chromium. Sau deploy cần thử Photos iPhone, quyền Attach/Edit sau Create, Jira wiki/renderedFields và workflow công ty; kiểm tra lịch/logwork/OT tiếp tục như cũ.

Rollback deployment không xóa issue, ảnh hay các cập nhật đã ghi Jira. Không có migration. Ảnh/nội dung bản nháp chỉ tồn tại trong bộ nhớ; không dựa vào rollback để phục hồi bản nháp.

## Phiên bản kế tiếp — đề xuất chưa xây dựng

**V1.30.0 — Logwork từ mọi công việc:** mở rộng logwork từ chi tiết/tra cứu Jira tới các Subtask được phép log, không phụ thuộc danh sách filter logwork đang mở; chọn thời điểm, xem lại và ghi theo ràng buộc giờ hiện hành. Chờ Boss chọn.

---

Lịch sử các bản trước; hướng dẫn/roadmap V1.29.0 ở trên được ưu tiên:

# Quick Jira Log V1.28.0 — Sửa thông tin Story/Task/Bug

## Cách sử dụng

1. Mở Story, Task hoặc Bug từ kết quả tra cứu/filter Jira.
2. Bấm **Cập nhật → Sửa thông tin Story/Task/Bug** (tên nút theo loại đang xem).
3. Sửa **Summary**, **Estimate**, **Description** theo quyền và edit screen Jira của chính công việc đó. Những trường không được phép sửa bị khóa, có lý do và đường Mở Jira.
4. Bấm **Xem lại thay đổi** để xem giá trị trước/sau; mô tả mới có xem trước định dạng. Quay lại giữ nội dung; chỉ **Lưu thay đổi** mới gửi Jira.
5. Sau khi Jira ghi và app đọc lại xác nhận, có toast; chi tiết và thẻ trong danh sách đang mở cập nhật giá trị mới.

Description dùng editor trực quan hiện có: đậm/nghiêng, màu, tiêu đề, danh sách, bảng, Soạn thảo/Wiki/Xem trước. Mô tả không sửa giữ nguyên chuỗi gốc khi chỉ thay trường khác. Macro nâng cao tiếp tục sửa trong Wiki; mô tả không phải chuỗi wiki hoặc dài quá 20.000 ký tự chỉ xem/mở Jira để sửa.

Estimate là **Original Estimate**, dùng giờ/phút (`2h 30m`, `90m`, `0m`), giữ Remaining Estimate khi Jira trả về số hợp lệ. Không nhận đơn vị ngày/tuần hoặc số thập phân trong form sửa để tránh đoán cấu hình Jira. Không xóa Estimate về null; dùng 0m đặt bằng 0. Quyền/legacy time tracking/validator Jira vẫn quyết định có được ghi hay không.

Đóng/mở lại form trong cùng chi tiết giữ phần đang sửa; Tải lại có bước xác nhận thay bằng dữ liệu mới. Đổi issue, tải lại chi tiết, tải lại app hoặc đăng xuất xóa bản sửa trong bộ nhớ. Không lưu draft vào thiết bị.

## Phạm vi và tính chính xác

- Hỗ trợ loại Jira có tên Story, Task, Bug (không phân biệt hoa/thường), có `subtask: false`; không hardcode issue type ID. Epic và các loại custom/đổi tên chưa được mở trong bản này. Subtask tiếp tục dùng luồng bốn trường của V1.27.0.
- Công việc cha chỉ có ba trường trên; không hiện hoặc phụ thuộc trường Sub-task Type. Backend có endpoint riêng, không nhận ghi custom Sub-task Type, parent hay issuetype qua chức năng sửa công việc cha.
- Dùng chung bộ xử lý quyền/metadata/validation với Subtask nhưng phân biệt scope phía server. Mỗi lần lưu đọc lại Edit Issues, editmeta, updated và revision; chỉ gửi trường thực sự đổi. Metadata/quyền/loại/updated thay đổi thì yêu cầu tải lại và xem lại trước khi gửi.
- Sau PUT kiểm tra lại giá trị các trường đổi, issue type ID và quan hệ parent (kể cả công việc không có parent). Không đổi issue type, cha, Subtask con, luồng logwork/lịch/OT trong source này. Thông báo và automation Jira vẫn áp dụng bình thường.
- Kiểm tra updated trước PUT không phải khóa giao dịch tuyệt đối; vẫn có cửa sổ thay đổi đồng thời giữa kiểm tra và ghi. Chỉ gửi trường thay đổi giúp giảm ghi đè dữ liệu khác.
- Không tự retry PUT. Mất phản hồi hoặc chưa đối chiếu được không báo thành công và khóa lưu trong phiên theo tài khoản/mã issue. Mở Jira đối chiếu, rồi bấm Tôi đã kiểm tra trên Jira để tải dữ liệu mới. Khóa trong bộ nhớ mất khi tải lại app; sau lỗi chưa rõ luôn kiểm tra Jira trước khi gửi yêu cầu mới.
- Dùng idempotency hiện có; production nhiều serverless instance nên giữ cấu hình Redis tùy chọn đã có. Không thêm lưu trữ hoặc biến môi trường bắt buộc.

## Source và triển khai

Giải nén `Quick-Jira-Log_v1.28.0.zip`, mở thư mục `Quick-Jira-Log-V1.28.0`. Node **24.x**; `npm ci`, `npm test`. Giữ cấu hình Vercel và APP_SESSION_SECRET hiện tại. Không thêm dependency runtime, database hoặc migration. Hướng dẫn GitHub/Vercel/cấu hình đầy đủ tiếp tục nằm trong README bên dưới. Bản này chỉ bàn giao source, chưa push/deploy.

API mới: GET `/api?action=jira-parent-edit-options&key=CAL-2`; POST `/api?action=jira-parent-edit` nhận key, revision, expectedUpdated, requestId và values (`summary`, `estimate`, `description`). Session HttpOnly, kiểm tra origin, no-store, giới hạn body 96 KiB. API Subtask cũ giữ nguyên URL và phạm vi.

Version, manifest và cache shell cập nhật 1.28.0. Sau deploy tải lại PWA và kiểm tra nhãn phiên bản. Có thể rollback deployment; rollback app không hoàn tác các giá trị đã sửa trên Jira. Dùng lịch sử Jira để đối chiếu khi cần khôi phục dữ liệu.

## Kiểm thử và giới hạn

- `npm test`: bộ logic/API kế thừa, Subtask và `tests/jira-parent-edit-tests.js` mới: cả Story/Task/Bug với ID khác nhau, whitelist, quyền, readonly, stale/schema/type conflict, parent, Estimate/remaining, replay/lost response/readback, CSRF/hết phiên và nội dung quá giới hạn.
- `npm run test:parent-edit-ui`: Chromium PC 1440×900, mobile 390×844/320×683, ngang 844×390. Frontend chạy qua router/session thật, mock Jira tại fetch; đọc/sửa/xem lại/giữ draft/xác nhận/đối chiếu, danh sách cập nhật, xung đột, mất phản hồi, khóa quyền và dark/light. Các viewport lần lượt thử Story, Task, Bug, Story.
- `npm run test:subtask-edit-ui` và `npm run test:update-ui`: hồi quy sửa Subtask và các thao tác cập nhật nhanh cũ.
- Chưa truy cập Jira công ty, Safari/iPhone vật lý, Redis thật hoặc deploy. Sau triển khai cần thử một Story/Task/Bug có quyền, kiểm tra dữ liệu thật, validator/edit screen/time tracking của công ty và hồi quy lịch/logwork/OT.

## Phiên bản kế tiếp — đề xuất, chưa xây dựng

**V1.29.0 — Lịch sử thay đổi Jira:** xem ai đã sửa, thời điểm và giá trị trước/sau trong chi tiết công việc; hỗ trợ tải thêm và lọc theo trường để đối chiếu các lần cập nhật. Chờ Boss chọn.

---

Lịch sử các bản trước; hướng dẫn/roadmap V1.28.0 ở trên được ưu tiên:

# Quick Jira Log V1.27.0 — Sửa thông tin Subtask

## Chức năng và cách sử dụng

1. Vào Công việc Jira, tìm hoặc chọn filter, mở một Subtask (có thể mở từ tab Subtask của công việc cha).
2. Bấm **Cập nhật → Sửa thông tin Subtask**. App tải giá trị hiện tại, Edit Issues và edit metadata của đúng Subtask.
3. Sửa **Summary**, **Sub-task Type**, **Estimate**, **Description**. Trường Jira không cho sửa sẽ bị khóa và có lý do. Sub-task Type là custom field thực tế, không phải Issue Type; app không đổi loại issue hoặc công việc cha.
4. Description dùng editor trực quan của V1.26.0: định dạng, màu, tiêu đề, bảng, danh sách, Wiki và xem trước. Mô tả không đụng tới được giữ nguyên chuỗi gốc, không bị chuyển lại định dạng khi chỉ sửa trường khác. Macro nâng cao giữ ở Wiki. Mô tả không phải chuỗi wiki hoặc quá 20.000 ký tự không được sửa trong app.
5. Estimate là **Original Estimate**, nhập giờ/phút như `2h 30m`, `90m`, `0m`. App dùng phút để không đoán độ dài ngày/tuần của Jira; không nhận `d`, `w` hay số thập phân trong form sửa này. Giữ Remaining Estimate nếu Jira trả về giá trị số hợp lệ. Không sửa thời gian đã log. Chưa có chức năng xóa Original Estimate về null; dùng 0m để đặt bằng 0.
6. Bấm **Xem lại thay đổi**: chỉ liệt kê trường thay đổi với giá trị hiện tại và sau khi lưu. Description mới có bản xem trước. Bấm Quay lại giữ phần đang sửa; chỉ **Lưu thay đổi** mới gửi Jira.
7. App đọc lại quyền, metadata, thời điểm cập nhật và lựa chọn trước khi PUT, chỉ gửi trường thực sự đổi. Sau PUT đọc lại để xác nhận đúng dữ liệu và cha/Issue Type; thành công sẽ có toast và cập nhật chi tiết cùng thẻ kết quả đang mở.

Đóng form rồi mở lại trong cùng chi tiết giữ phần đang sửa. Đổi công việc, tải lại chi tiết hoặc đăng xuất sẽ xóa phần sửa trong bộ nhớ. Nút Tải lại có bước xác nhận bỏ nội dung đang sửa. Không lưu bản sửa vào local storage.

## Quyền, lỗi và đối chiếu

- Quyền và edit screen/workflow Jira quyết định trường có thể sửa. Không dùng create metadata để suy đoán quyền sửa; không bypass field screen/security/validator. Nếu thiếu quyền hoặc trường không có trên edit screen, hiển thị lý do và có đường Mở Jira.
- Tìm custom field theo tên Sub-task Type bằng cơ chế hiện có; nếu trùng tên có thể dùng biến tùy chọn sẵn có `JIRA_SUBTASK_TYPE_FIELD_ID` với ID thật. Lựa chọn theo `allowedValues` của đúng issue, không hardcode Developing/Testing hoặc ID riêng của công ty.
- Nếu Subtask hoặc metadata đã thay đổi sau lúc mở form, chặn trước gửi và yêu cầu tải lại/xem lại. Đây là kiểm tra trước ghi, không phải khóa giao dịch tuyệt đối: thay đổi đồng thời trong khoảng giữa kiểm tra và PUT vẫn phụ thuộc Jira. Không gửi trường không đổi để giảm nguy cơ ghi đè.
- Jira từ chối sẽ hiện lỗi và giữ phần đang sửa. Mất phản hồi hoặc chưa đối chiếu được sẽ không báo thành công, không tự gửi lại. Khóa nút lưu trong phiên theo tài khoản/mã issue; mở Jira kiểm tra, sau đó bấm Tôi đã kiểm tra trên Jira để tải dữ liệu mới. Nếu tải lại cả app thì khóa trong bộ nhớ không còn; luôn đối chiếu Jira trước khi gửi yêu cầu mới sau một lỗi chưa rõ kết quả.
- Dùng cơ chế idempotency hiện có, không tự retry PUT. Với nhiều serverless instance nên dùng Redis tùy chọn đã có của app để chia sẻ trạng thái idempotency. Chưa kiểm thử Redis thật trong bản này.

## Source, chạy và triển khai

Giải nén `Quick-Jira-Log_v1.27.0.zip`, mở `Quick-Jira-Log-V1.27.0`. Node **24.x**; chạy `npm ci`, `npm test`. Không thêm dependency runtime, biến môi trường bắt buộc, database hoặc migration. Giữ cấu hình Vercel và `APP_SESSION_SECRET` đang dùng. Hướng dẫn GitHub/Vercel và cấu hình gốc tiếp tục nằm trong README phía dưới. Bản này bàn giao source; chưa push/deploy.

API mới: GET `/api?action=jira-subtask-edit-options&key=CAL-2`, POST `/api?action=jira-subtask-edit` nhận key, revision, expectedUpdated, requestId, values. Backend whitelist bốn alias trường, dùng ID custom field của server; session HttpOnly, kiểm tra origin, no-store và giới hạn body 96 KiB.

Version, manifest và cache shell PWA đã đổi 1.27.0. Sau triển khai tải lại app và kiểm tra nhãn bản mới. Rollback deployment không hoàn tác các giá trị đã sửa trên Jira; dùng lịch sử Jira để đối chiếu nếu cần khôi phục. Không thay đổi luồng logwork, lịch hoặc Overtime.

## Kiểm thử và giới hạn xác minh

- `npm test`: toàn bộ logic/API kế thừa và bộ mới `tests/jira-subtask-edit-tests.js`.
- `npm run test:subtask-edit-ui`: Chromium PC 1440×900, mobile 390×844/320×683, ngang 844×390; chạy frontend → router/session thật → mock Jira editmeta/PUT → đọc lại, không mock kết quả thành công ngay ở frontend.
- Hồi quy `npm run test:editor-ui`, `npm run test:update-ui`: editor/tạo công việc/Subtask và cập nhật trạng thái/người nhận/ưu tiên/bình luận theo luồng cũ.
- Chưa thao tác Jira công ty, Safari/iPhone vật lý hoặc triển khai thật. Sau deploy cần thử một Subtask có quyền sửa, kiểm tra bốn trường trên Jira; trường bị khóa, validator công ty, legacy time tracking, custom type và chỉnh sửa đồng thời.

## Phiên bản kế tiếp — đề xuất chưa xây dựng

**V1.28.0 — Sửa thông tin Story/Task/Bug:** mở rộng luồng sửa Summary, Estimate và Description cho công việc cha; xem lại trước/sau, kiểm tra edit metadata và đối chiếu sau lưu theo từng loại. Chờ Boss chọn.

---

Lịch sử các bản trước; hướng dẫn và roadmap V1.27.0 ở trên được ưu tiên:

# V1.26.0 — Soạn mô tả trực quan

## Sử dụng

- Khi tạo công việc hoặc Subtask, mô tả có ba chế độ **Soạn thảo / Wiki / Xem trước**. Chọn chữ rồi dùng đậm, nghiêng, tiêu đề, danh sách hoặc màu chữ. Có thể chèn bảng, thêm hàng/cột hoặc xóa bảng. Bảng mới có 2–10 hàng nội dung, 1–8 cột; nội dung giới hạn 20.000 ký tự Jira wiki.
- Nội dung được chuyển thành Jira wiki trước khi xem lại và xác nhận tạo, không gửi HTML vào Description. Xem trước không ghi Jira. Các macro nâng cao chưa hỗ trợ vẫn giữ nguyên trong chế độ Wiki; không tự chuyển làm mất nội dung. Paste/drop nhận chữ thuần để tránh mang HTML không an toàn vào form.
- Chọn filter là tải danh sách ngay. Đã bỏ kính lúp xanh; kính lúp còn lại mở phần tìm/đổi filter. Trong phần mở rộng có nút tải lại kết quả và áp dụng ID thủ công.
- Nhập mã hoặc tên dự án vào ô phía trên combobox; chọn gợi ý để đồng bộ combobox và tự tải loại công việc. Hỗ trợ phím lên/xuống, Enter, Escape. Gợi ý dùng danh sách dự án đã tải theo quyền (tối đa 1.000 dự án), không gọi API mỗi ký tự. Nếu dự án không có trong danh sách, dùng mục nhập mã trực tiếp. Subtask mở từ cha tiếp tục khóa đúng cha/dự án.

## Cài đặt / nâng cấp

Giải nén `Quick-Jira-Log_v1.26.0.zip`, dùng thư mục `Quick-Jira-Log-V1.26.0`. Node 24.x; chạy `npm ci` và `npm test`. Không thêm dependency runtime, biến môi trường, database hoặc migration. Giữ nguyên cấu hình triển khai và APP_SESSION_SECRET hiện tại. Bản này bàn giao source, chưa push/deploy.

Cache PWA và nhãn phiên bản đã đổi 1.26.0. Sau triển khai tải lại app để nhận bản mới. Rollback deployment không xóa công việc đã tạo trên Jira. Không đổi các luồng logwork, Overtime hay lịch.

## Kiểm chứng và giới hạn

Chạy kiểm thử logic/API kế thừa cùng codec/renderer; Chromium 1440×900, 390×844, 320×683 và 844×390 với Jira giả lập. Luồng Subtask còn kiểm tra xuyên frontend → session/router thật → mock Jira → đọc lại đúng cha. Chưa thử trên Jira công ty, Safari/iPhone vật lý hoặc triển khai thực tế.

Thanh định dạng dùng khả năng chỉnh sửa sẵn của trình duyệt (`execCommand`, API cũ còn được trình duyệt hỗ trợ); có chế độ Wiki khi lệnh định dạng không được hỗ trợ. Chưa cung cấp editor đầy đủ cho macro/plugin Jira, dán ảnh hay mọi kiểu nội dung phong phú. Ảnh trong mô tả đã lưu tiếp tục dùng cơ chế xem ảnh của phiên bản trước.

## Phiên bản tiếp theo — đề xuất

**V1.27.0 — Mẫu Subtask:** lưu mẫu Summary, Sub-task Type, Estimate và Description; chọn mẫu, chỉnh lại rồi xác nhận tạo dưới công việc cha đang xem. Kiểm tra lại loại và lựa chọn hợp lệ theo dự án trước khi áp dụng. Chưa xây dựng.

---

Lịch sử các phiên bản (hướng dẫn V1.26.0 ở trên được ưu tiên):

# Quick Jira Log V1.25.1 — Sửa tạo Subtask & đọc mô tả

## Thay đổi bản sửa

1. **Subtask từ công việc cha:** bấm + Subtask trong chi tiết Story/Task/Bug sẽ tải một context đã kiểm tra trên server gồm cha, dự án, các loại Subtask hợp lệ và form ban đầu. Không cần tải danh sách dự án rồi tự chọn lại cha. Khóa dự án/cha; mở ngay form loại Subtask đầu tiên được Jira cho phép, vẫn đổi được sang loại Subtask khác. Sau xác nhận, backend kiểm tra metadata, parent và các trường trước khi ghi; đọc lại để xác nhận parent của issue vừa tạo.
2. **Tương thích metadata:** V1.25.0 chỉ nhận cờ phân trang `last` và chỉ coi loại là Subtask khi bản ghi create metadata có `subtask: true`. V1.25.1 nhận `last`/`isLast`; nếu metadata thiếu cờ subtask thì đối chiếu ID với danh mục `/issuetype` của Jira. Chỉ giữ loại vốn được phép tạo trong dự án, không đoán theo tên, không tự thêm quyền. Đây là các ca lỗi tương thích đã tái hiện bằng Jira giả lập; chưa có response lỗi Jira công ty để kết luận đó là nguyên nhân duy nhất của lỗi Boss gặp. Nếu Jira thực sự từ chối quyền/validator, form nêu lỗi và có nút tải lại, không báo đã tạo khi chưa ghi.
3. **Filter:** thay icon xoay vòng dùng để chạy filter bằng kính lúp. Giữ hàng filter gọn và phần tìm/đổi filter có thể mở khi cần.
4. **Ảnh ngay trong mô tả:** dữ liệu issue đọc thêm attachment metadata; resolve ảnh HTML (`img`) và wiki `!filename!`, `!filename|...!`, đường dẫn attachment/thumbnail theo ID hoặc filename duy nhất của chính issue. Ảnh raster tải qua endpoint xác thực của app, click mở popup. Không dùng URL ảnh ngoài làm đích proxy, không chuyển cookie/password cho client/host khác. Ảnh không thuộc issue hoặc không hỗ trợ có link mở Jira thay vì tự tải URL lạ. HTML vẫn lọc script, event handler, iframe, SVG và các thuộc tính không an toàn.
5. Ảnh gốc <=3 MiB xem trực tiếp; ảnh lớn hơn dùng thumbnail của Jira nếu có, ghi rõ ảnh xem trước; bản gốc mở Jira. Nếu ảnh không tải được, hiển thị đường mở Jira. Giới hạn upload/download app và quyền attachment của V1.25.0 vẫn giữ nguyên; không thêm dịch vụ lưu trữ hoặc nén ảnh gốc. Macro/plugin đặc thù, media ADF và ảnh bên ngoài không được tái tạo toàn bộ.
6. **Cuộn mô tả dài:** hai icon lên đầu/xuống cuối nằm trong khung chi tiết, trên footer. Khi cuộn sẽ fade in; ngừng khoảng 1 giây bắt đầu fade out 300ms. Nút điều khiển đúng vùng nội dung, không cuộn cả trang; nút ở đầu/cuối tương ứng bị vô hiệu hóa. Đổi tab hoặc đóng chi tiết dọn timer/trạng thái. Điều hướng bằng bàn phím giữ nút khi đang focus để không mất vị trí; reduced motion bỏ hiệu ứng và cuộn tức thời.
7. **Màu trạng thái:** chip trong chi tiết dùng `statusCategory.colorName` Jira trả về; nếu thiếu thì dùng category key. Done/green xanh lá, nền xanh nhạt; blue, amber và xám tương ứng các category khác. Có bảng màu dark/light, giữ nguyên tên trạng thái, không suy luận theo chữ Done hoặc dịch tên.

Không đổi luồng logwork/Overtime/lịch hoặc các API ghi worklog.

## Nâng cấp, chạy và triển khai

- Giải nén `Quick-Jira-Log_v1.25.1.zip`, mở `Quick-Jira-Log-V1.25.1`. Giữ biến môi trường đang dùng, đặc biệt `APP_SESSION_SECRET`. Không thêm dependency runtime, database, migration hay biến môi trường mới.
- Node **24.x**: `npm ci`, `npm test`. QA browser: `npm run test:detail-fixes`, `npm run test:workspace-ui`, `npm run test:attachments-ui`. Cần Playwright/Chromium ở môi trường QA, có thể chỉ định `QJL_CHROMIUM_PATH`; không đóng browser vào ZIP.
- Vercel giữ cấu hình cũ: Framework Other, Node24, không build command, root có index.html/api/package.json, dùng vercel.json. Với GitHub, clone/fetch và tích hợp trước commit/push, không force push ghi đè. Bản này chỉ bàn giao source, chưa push/deploy.
- Sau deploy tải lại PWA, kiểm tra nhãn V1.25.1. Thử + Subtask từ Story/Task/Bug, điền các trường rồi xác nhận; mở Jira kiểm tra đúng cha. Thử mô tả có ảnh, click ảnh, màu status, cuộn/dừng 1 giây, filter kính lúp; kiểm tra quyền bị thu và nút tải lại. Hồi quy logwork/OT/lịch/nháp.
- Có thể rollback deployment trước, không cần chuyển đổi dữ liệu. Rollback app không xóa issue/tệp đã tạo trên Jira. Quyền và validator Jira vẫn là quyết định cuối cùng.

API mới: GET `/api?action=jira-create-subtask-context&key=CAL-1` (option `type` để đổi loại con); session/no-store. `jira-attachment-content` thêm `thumbnail=1` nhưng vẫn đối chiếu file thuộc issue và chỉ đọc URL thumbnail cùng Jira. Không nhận URL tùy ý từ client.

## Kiểm thử và giới hạn

Đã kiểm thử logic/API và Chromium PC 1440×900, mobile 390×844/320×683, ngang 844×390 với Jira giả lập. Test mới chạy xuyên trình duyệt → router/session thật của app → metadata/POST Jira giả lập → readback, không chỉ giả lập kết quả thành công ở frontend. Có các ca thiếu subtask, isLast, tạo con của Story/Task/Bug, từ chối quyền/tải lại không ghi, ảnh HTML/wiki/thumbnail, không tải tracker ngoài, cuộn/fade và màu. Chưa thao tác Jira công ty, Safari/iPhone thật, Redis thật hoặc deploy; cần đối chiếu sau cập nhật. Chi tiết trong TESTING.md.

## Tiếp theo — đề xuất chưa xây dựng

**V1.26.0 — Soạn mô tả Jira trực quan:** thanh định dạng chữ/màu, tiêu đề, danh sách, bảng và xem trước trước khi tạo, giữ tương thích Jira wiki. Chờ Boss chọn. Gửi ZIP mới nhất để phát triển tiếp.

Phần dưới là lịch sử; hướng dẫn V1.25.1 ở trên được ưu tiên.

---

# Quick Jira Log V1.25.0 — Ảnh & tệp, Filter gọn & Subtask

## Nội dung phiên bản

- **Ảnh & tệp** trong chi tiết Story/Task/Bug/Subtask: liệt kê tên, kích thước, người tải; xem ảnh trong popup, tải xuống hoặc mở tệp trên Jira. Tải nhiều tệp (tối đa 10/lần) tuần tự; đọc lại danh sách để xác nhận từng tệp, thông báo kết quả. Không có chức năng xóa tệp trong bản này.
- Chỉ hiển thị tải lên khi Jira bật attachment và tài khoản có **Create Attachments** tại issue. Backend đọc lại quyền/issue trước khi ghi. Theo quyền Jira hiện tại, không dùng tài khoản đặc quyền. Mất phản hồi không tự gửi lại; dừng các tệp còn lại, nêu số đã xác nhận và yêu cầu đối chiếu trước khi tải tiếp.
- **Giới hạn 3 MiB/tệp** (hoặc thấp hơn nếu Jira giới hạn), kể cả ảnh; dùng JSON base64 dưới ngưỡng request của backend hiện tại. Không nén/thay đổi ảnh gốc. Tệp lớn hơn mở trên Jira để xem/tải và tải lên trực tiếp. Nội dung <=3 MiB được lấy qua endpoint xác thực của app, kiểm tra tệp thuộc đúng issue, không gửi cookie/password ra client hoặc sang host khác. Ảnh PNG/JPEG/GIF/WebP/AVIF có xem trước; SVG/HTML và loại khác chỉ tải hoặc mở Jira. Chuyển hướng ra ngoài Jira bị chặn trong proxy. Mở Jira dùng phiên trình duyệt Jira riêng nếu cần đăng nhập.
- **Filter:** sau khi tải kết quả chỉ giữ một hàng chọn filter + tải lại + tìm filter. Bấm icon tìm để mở phần tên/ID khi cần. Bỏ đoạn giải thích dài và các thông báo thành công dư; ẩn mục Vừa xem trong danh sách filter đã có kết quả để ưu tiên không gian.
- **Mô tả:** ưu tiên `renderedFields.description` do Jira render; bảo toàn màu chữ/nền, tiêu đề, đậm/nghiêng, danh sách, bảng, code và link an toàn. Lọc bỏ script/event/form/iframe/CSS không hỗ trợ. Không chèn HTML Jira thô. Nếu không có HTML, render wiki markup, gồm `{color:#de350b}...{color}`. Macro/plugin đặc thù và ảnh nhúng trong mô tả chưa tái tạo đầy đủ; xem ảnh qua tab Ảnh & tệp hoặc mở Jira.
- **Tạo Subtask từ chi tiết:** giữ đúng issue cha đang xem, khóa dự án/cha, chỉ đưa ra loại Subtask hợp lệ. Đổi loại vẫn giữ cha. Tải metadata mới và kiểm tra cha cùng dự án trước ghi; không tạo con của một Subtask.
- Thứ tự form ưu tiên **Summary → Sub-task Type → Reporter → Assignee → Estimate → Description**, rồi các trường Jira khác nếu có. Sub-task Type lấy đúng custom field/allowedValues từ create screen, không dùng Issue Type hay số lượng subtask để thay thế. Reporter mặc định current user; chỉ cho đổi khi có Modify Reporter và nhân sự hợp lệ. Assignee tìm/chọn hoặc **Assign to me** (mobile là icon người + check, có nhãn truy cập). Backend kiểm tra lại assignable trước tạo.
- Estimate dùng `timetracking.originalEstimate`, hỗ trợ `w/d/h/m`, ví dụ `2h 30m`; không phải giờ đã log. Quy đổi kiểm chứng theo lịch 8h/ngày, 5 ngày/tuần của app hiện tại. Nếu cấu hình Jira khác, đối chiếu có thể trả đã tạo/chưa xác nhận thay vì báo thành công sai.
- Chỉ gửi trường được create metadata cho phép. Nếu create screen không có một trong các trường mong muốn, cần quản trị Jira thêm vào screen; app không tự dựng field ID hoặc vượt cấu hình. Trường plugin bắt buộc chưa hỗ trợ vẫn chặn và nêu rõ.

## Nâng cấp và kiểm tra

1. Giải nén `Quick-Jira-Log_v1.25.0.zip`, mở `Quick-Jira-Log-V1.25.0`. Giữ biến môi trường cũ, đặc biệt `APP_SESSION_SECRET`. Không có dependency runtime, database hoặc migration mới.
2. Node **24.x**: `npm ci`, `npm test`. Riêng API tệp: `npm run test:attachments`; browser: `npm run test:attachments-ui` và `npm run test:workspace-ui` (Playwright/Chromium chỉ dùng QA, có thể đặt `QJL_CHROMIUM_PATH`).
3. Triển khai Vercel như bản trước: root chứa `api/`, Framework Other, Node24, không Build Command, giữ `vercel.json`. GitHub clone/fetch và tích hợp trước commit/push, không force push. Bản bàn giao chưa push/deploy.
4. Sau deploy tải lại PWA, kiểm tra V1.25.0. Thử filter; mô tả có màu/bảng; tạo Subtask ở Story/Task/Bug rồi đối chiếu parent và sáu trường. Thử upload tệp thử, preview/download/thu quyền/quá giới hạn, logout và hồi quy lịch/logwork/OT. Xem TESTING.md cho bằng chứng và giới hạn.
5. Có thể quay lại deployment trước; rollback app không xóa issue hay tệp đã tạo trên Jira. Không có dữ liệu app cần chuyển đổi. Store idempotency dùng cơ chế memory/Redis hiện có; memory không đảm bảo qua cold-start/nhiều instance. Tắt tự retry và bước đối chiếu vẫn cần thiết.

API thêm: GET `jira-attachments`, GET `jira-attachment-content` (key/id/download), POST `jira-attachment-upload`; GET `jira-create-reporters`. Mọi API dùng session/no-store, POST kiểm tra same-origin. Không nhận URL tùy ý từ client. Không thay đổi luồng logwork, lịch hoặc WorklogPRO Overtime.

## Phiên bản tiếp theo — đề xuất

**V1.26.0 — Soạn mô tả Jira trực quan:** thanh định dạng đậm/nghiêng, tiêu đề, danh sách, bảng, màu chữ và xem trước khi tạo; giữ nội dung tương thích Jira wiki markup. Chưa triển khai, chờ Boss chọn.

Gửi ZIP mới nhất để xây dựng bản tiếp theo. Phần dưới là lịch sử; hướng dẫn V1.25.0 ở trên được ưu tiên.

---

# Lịch sử V1.24.0

# Quick Jira Log V1.24.0 — Filter Jira & giao diện tạo mới

## Nội dung phiên bản này

Theo yêu cầu mới của Boss, V1.24.0 thay mục “Công việc của tôi” bằng **lấy công việc từ filter đã lưu trên Jira**. Không xây dựng danh sách được giao/reporter/watching riêng.

- Mở Công việc Jira từ nút tra cứu đang có. Tiêu đề/đóng ở trên, thanh thao tác ngay dưới gồm **Tìm kiếm**, **Filter Jira**, **Tạo công việc**. Nút tạo không còn nằm riêng ở tiêu đề.
- **Filter Jira:** tải filter sở hữu và yêu thích; tìm thêm filter theo tên nếu Jira hỗ trợ endpoint tìm kiếm. Hiển thị tên/chủ sở hữu, đánh dấu ★ cho yêu thích. Nếu chưa có trong danh sách có thể dùng ID từ đường dẫn Jira. Với Jira cũ không liệt kê được filter sở hữu, hãy Favourite filter trên Jira hoặc dùng ID.
- Bấm **Xem công việc** để chạy đúng JQL và ORDER BY đã lưu. App không thay đổi điều kiện filter bằng các bộ lọc thủ công của chế độ Tìm kiếm. Mỗi trang 25 công việc, có Tải thêm; đọc lại quyền/filter trước mỗi trang. Nếu điều kiện filter đổi giữa các trang, dừng và yêu cầu tải lại từ đầu. Dữ liệu issue thay đổi đồng thời vẫn có thể làm phân trang dịch chuyển; tải lại để có kết quả mới nhất.
- Chọn công việc để xem chi tiết/cập nhật nhanh theo quyền hiện tại. Đóng chi tiết giữ vị trí trong vùng cuộn danh sách. Chuyển nguồn Tìm kiếm/Filter xóa kết quả nguồn cũ để tránh trộn dữ liệu. Đăng nhập tài khoản khác dọn lựa chọn/kết quả; không lưu JQL hoặc danh sách filter vào local storage.
- Danh sách filter được giới hạn theo endpoint (tối đa 100 mỗi lần tìm, tổng hiển thị tối đa 200); có cảnh báo rút gọn và tìm tên/ID để truy cập thêm. Chỉ trả tên, ID, chủ sở hữu và favourite ra client; JQL chỉ dùng trên server. Không chỉnh sửa hoặc tạo filter trên Jira.

## Giao diện tạo và lỗi đã xử lý

- Form tạo chia thành **Dự án & loại công việc**, **Công việc cha** nếu là Subtask, **Nội dung công việc**. PC đặt phần dự án và cha cạnh nhau để giảm chiều cao; mobile theo một cột.
- Chọn dự án bằng danh sách sẽ tự tải loại công việc; chọn loại sẽ tải form. Có phần thu gọn nhập mã dự án trực tiếp khi cần. Luôn giữ nút **Xem lại & tạo** dưới cùng, gắn đúng form bằng thuộc tính `form`, bật khi metadata hợp lệ; tiêu đề/đóng và footer cố định, chỉ cuộn nội dung.
- Khi Jira bỏ qua thuộc tính `operations` trong metadata tạo, app vẫn xử lý trường dựa vào create screen. Nếu Jira trả rõ danh sách operations không có `set`, trường vẫn bị chặn. Quyền Create Issues, required/default, allowedValues và kiểm tra lại trước POST được giữ nguyên; không vượt quyền Jira.
- Sửa animation mở gây lệch khung mobile; chuyển sang fade không dịch khung ra ngoài viewport. Chuẩn hóa ô chọn/ô nhập, mũi tên native, tương phản dark/light và khoảng cách các nhóm.
- Luồng vẫn là **nhập → xem lại → xác nhận → ghi Jira → đối chiếu → mở chi tiết**. Mất phản hồi không tự POST lại; giữ receipt và bước kiểm tra Jira trước yêu cầu mới. Giữ nháp trong phiên khi đóng/mở, dọn khi logout.

Giới hạn trường plugin/required chưa hỗ trợ của V1.23.0 vẫn áp dụng: app nêu tên và dẫn sang Jira. Không có quyền/validator từ chối cũng cần xử lý theo thông báo thực tế; chưa xác minh trên Jira công ty trong phiên phát triển. Các handler logwork, lịch và OT giữ nguyên.

## Nâng cấp, kiểm tra và triển khai

1. Giải nén `Quick-Jira-Log_v1.24.0.zip`, dùng root `Quick-Jira-Log-V1.24.0`. Giữ chỉnh sửa riêng và biến môi trường, đặc biệt `APP_SESSION_SECRET`. Không thêm database, migration hay dependency runtime.
2. Node.js **24.x**: `npm ci`, `npm test`. Test filter: `npm run test:filters`. Giao diện: `npm run test:workspace-ui` (Playwright và Chromium chỉ cần cho QA; có thể đặt `QJL_CHROMIUM_PATH`). Xem `TESTING.md` cho bằng chứng và giới hạn.
3. GitHub/Vercel giữ cấu hình hiện có: clone/fetch, tích hợp trước commit/push, không force-push; Vercel Framework **Other**, Node **24.x**, không Build Command, root chứa `api/`, `index.html`, `package.json`, giữ `vercel.json`. Không tự push/deploy trong bản bàn giao này.
4. Sau deploy cập nhật PWA/tải lại, kiểm tra **V1.24.0**. Thử filter sở hữu/yêu thích/ID, Tải thêm, quay lại danh sách; thử một issue trong dự án thử nghiệm và đối chiếu Jira. Không có migration. Có thể quay lại deployment trước; việc rollback app không xóa issue đã tạo.

API mới (GET, session/no-store): `/api?action=jira-saved-filters&q=...`, `/api?action=jira-filter-issues&filterId=ID&startAt=0`. Trang tiếp theo nhận `revision` từ phản hồi đầu để phát hiện filter đổi. Không nhận JQL tùy ý từ client, không dùng `searchUrl` của filter làm đích request. Các giới hạn/luồng tạo của V1.23.0 được mô tả trong phần lịch sử bên dưới.

## Phiên bản tiếp theo

**V1.25.0 — Ảnh & tệp:** xem đính kèm trong chi tiết, mở/tải tệp và tải lên theo quyền Jira; kiểm tra giới hạn kích thước và hiển thị tiến trình/kết quả. Đây là mục roadmap dự kiến, chưa triển khai trong V1.24.0.

Gửi ZIP mới nhất để phát triển tiếp. Phần dưới là tài liệu lịch sử; hướng dẫn V1.24.0 ở trên được ưu tiên.

# Lịch sử V1.23.0 — Tạo công việc Jira

## Chức năng mới và cách dùng

1. Mở **Tra cứu Jira → ＋ Tạo**. Chọn hoặc nhập mã dự án, bấm **Tải loại công việc**, chọn loại mà Jira cho phép (Story, Task, Bug, Subtask hoặc loại cấu hình riêng). Danh sách dự án là các dự án nhìn thấy được; quyền Create Issues kiểm tra khi chọn. Danh sách giới hạn 1.000 dự án, vẫn cho nhập mã trực tiếp.
2. App lấy trường tạo theo đúng dự án/loại, gồm ID thực tế của trường tùy chỉnh như **Sub-task Type**. Nhập tiêu đề, mô tả, ưu tiên và các trường xuất hiện; dấu * chỉ trường bắt buộc. Không dùng Issue Type thay cho Sub-task Type.
3. Với Subtask: tìm cha theo mã/nội dung, chọn từ kết quả cùng dự án; server đọc lại và không nhận một Subtask làm cha. Có thể bấm **＋ Subtask** ở chi tiết một công việc cha để mở form, chọn sẵn cha sau khi kiểm tra. Nếu dự án có nhiều loại Subtask thì cần chọn loại phù hợp.
4. Người phụ trách tìm theo dự án, chọn trong tối đa 50 người có thể nhận việc. Server kiểm tra lại ngay trước khi tạo; để trống dùng mặc định Jira nếu có. Người báo cáo, nếu có trên form, luôn là tài khoản đang đăng nhập; chưa hỗ trợ đổi reporter.
5. Bấm **Xem lại trước khi tạo → Xác nhận tạo**. Hủy bước xác nhận không ghi Jira. App đọc lại quyền và cấu hình; nếu metadata đổi, cần tải lại form và kiểm tra lựa chọn. Sau khi Jira tạo, app đọc lại các trường đã gửi để đối chiếu, rồi mở chi tiết công việc khi xác nhận được.

### Trường hỗ trợ và giới hạn

- Hỗ trợ văn bản ngắn, mô tả nhiều dòng (Jira wiki dạng văn bản), số, ngày, ngày giờ, Có/Không, chọn một/chọn nhiều theo ID, nhãn, assignee và reporter hiện tại. Trường chọn cần có allowedValues từ Jira. Tiêu đề tối đa 255 ký tự, textarea 20.000, nhãn tối đa 100; các trường chọn dùng danh sách Jira trả về.
- Trường plugin phức tạp, cascading select, rich editor riêng, user picker tùy chỉnh hoặc kiểu chưa có bộ xử lý sẽ được ghi rõ là chưa hỗ trợ. Nếu trường đó bắt buộc và không có mặc định, app chặn tạo và nêu tên trường để mở form Jira gốc. Trường có mặc định để trống được bỏ khỏi payload để Jira tự áp dụng; app không tự đoán giá trị mặc định.
- Đọc metadata bằng API phân trang Jira Server/Data Center; chỉ fallback API createmeta cũ khi endpoint mới trả 404/405/501, giữ nguyên tài khoản và quyền. Tải đủ trang trước khi cho tạo; tối đa 500 trường/loại metadata cho mỗi danh sách, không âm thầm bỏ trường bắt buộc. Validator/plugin Jira vẫn có thể từ chối ngoài thông tin metadata; app hiển thị lỗi rút gọn.
- Chưa tạo đính kèm, sửa description của issue đã có, bulk create, ép trạng thái ban đầu hoặc thay đổi workflow. Không tự log giờ hoặc chuyển Done sau khi tạo. Subtask mới muốn log vẫn cần đáp ứng bộ lọc/ràng buộc logwork của app; tải lại danh sách Subtask để cập nhật ứng viên.

### Bản nháp và kết quả gửi

- Đóng form giữ bản nháp trong bộ nhớ của trang cho cùng tài khoản; mở **＋ Tạo** để tiếp tục. Đăng xuất/tải lại trang mất nháp. Đổi dự án/loại hoặc tải lại form sẽ xóa dữ liệu nhập theo schema cũ; Xóa bản nháp hỏi xác nhận. Mở shortcut Subtask khi đang có nháp cũng hỏi trước khi thay nháp. Không lưu mô tả/nhân sự vào local storage.
- Khi đã tạo và đối chiếu thành công, hiển thị mã/link, mở chi tiết; mở lại form thấy kết quả, cần bấm **Tạo công việc khác** để bắt đầu yêu cầu mới.
- Jira đã nhận nhưng đọc lại không khớp/không đọc được: hiển thị **đã nhận, chưa xác minh**, giữ mã/link nếu có. Mất phản hồi/HTTP 5xx sau POST: hiển thị **chưa rõ kết quả**, không tự gửi lại. Tạm ẩn form tạo; kiểm tra Jira rồi bấm **Tôi đã kiểm tra trên Jira** trước khi tạo yêu cầu mới. Đây là xác nhận của người dùng, không phải bằng chứng server đã lưu. Trạng thái này chỉ giữ trong phiên trang; sau reload vẫn cần kiểm tra Jira thủ công nếu lần trước chưa rõ.
- Chống lặp dùng request ID và store có sẵn (memory trên cùng instance hoặc Redis nếu đã cấu hình). Nhánh memory không bảo đảm qua nhiều instance/restart/TTL; không thêm database, không tự retry POST tạo. Đổi nội dung/yêu cầu mới có ID mới, vì vậy không dùng tạo mới để thay cho kiểm tra kết quả cũ.

## Nâng cấp, chạy và triển khai

1. Giải nén `Quick-Jira-Log_v1.23.0.zip`, root là `Quick-Jira-Log-V1.23.0`. Giữ chỉnh sửa riêng khi tích hợp; giữ các biến môi trường hiện tại, đặc biệt `APP_SESSION_SECRET`. Không có migration hoặc dependency runtime mới.
2. Trong root, với Node.js **24.x**, chạy `npm ci` và `npm test`. Test riêng: `npm run test:create`; fixture trình duyệt: `npm run test:create-ui` (cần Playwright/Chromium, có thể đặt `QJL_CHROMIUM_PATH`). Test dùng Jira giả lập, xem `TESTING.md` để biết phần chưa kiểm chứng.
3. Local có API: cấu hình `.env.example`, dùng `vercel dev` trong root với Vercel CLI; không mở file HTML bằng `file://` hoặc static server để dùng thật. Không commit `.env` chứa secret.
4. GitHub: repo có source cần clone/fetch, tích hợp và giữ chỉnh sửa riêng trước khi commit/push; không force-push để xử lý `fetch first`. Repo mới: `git init`, `git add .`, `git commit -m "Release v1.23.0"`, thêm remote của Boss rồi `git push -u origin main` (đặt nhánh main trước nếu cần). Không có push/deploy tự động từ ZIP.
5. Vercel kết nối repo/nhánh: Framework **Other**, Node.js **24.x**, không Build Command; root chứa `index.html`, `package.json`, `api/`, giữ `vercel.json` và biến môi trường. Deploy rồi tải lại/cập nhật PWA, kiểm tra **V1.23.0**; thử một issue trong dự án thử nghiệm và đối chiếu Jira. Các lần sau deploy từ push lên nhánh đã kết nối.
6. Không đổi schema dữ liệu app. Có thể quay lại deployment V1.22.0; việc rollback app không xóa các issue đã tạo trên Jira. Không cần reset database hay đổi secret.

API mới (cần session, no-store): GET `jira-create-projects`, `jira-create-types&project=KEY`, `jira-create-meta&project=KEY&type=ID`, `jira-create-users&project=KEY&q=...`, `jira-create-parents&project=KEY&q=...` (hoặc `key=ISSUE-1`); POST `/api?action=jira-create` nhận `project`, `type`, `parent`, `revision`, `fields`, `requestId`. Chỉ nhận field có trong metadata hỗ trợ; kiểm tra origin theo cơ chế app và không cho client chọn endpoint/field tùy ý. API metadata chỉ đọc, POST duy nhất tạo issue. Luồng logwork, OT, lịch, sửa nhanh cũ giữ nguyên.

| Hiện tượng | Cách xử lý |
| --- | --- |
| Không thấy dự án | Nhập mã trực tiếp; kiểm tra quyền Browse/Create Issues. |
| Không có loại công việc | Kiểm tra quyền Create Issues và issue type scheme của dự án. |
| Cần trường app chưa hỗ trợ | Dùng link Mở form tạo trên Jira, gửi tên/kiểu trường để xem xét bổ sung. |
| HTTP 409 cấu hình đổi | Tải lại form theo loại, nhập và chọn lại rồi xem trước; dữ liệu schema cũ bị xóa. |
| Không tìm thấy cha/người nhận | Chọn đúng dự án, nhập mã/tên cụ thể hơn; cần quyền xem/giao phù hợp. |
| Chưa rõ kết quả tạo | Kiểm tra Jira theo tiêu đề, reporter và thời điểm tạo, không gửi lặp. |

Tài liệu REST chính thức: https://docs.atlassian.com/software/jira/docs/api/REST/9.12.7/ và https://developer.atlassian.com/server/jira/platform/jira-rest-api-examples/ . Chưa xác minh cấu hình Jira công ty trong phiên phát triển.

## Phiên bản tiếp theo

**V1.24.0 — Công việc của tôi:** truy cập nhanh công việc được giao, do mình tạo và đang theo dõi; lọc dự án/trạng thái/loại, mở chi tiết, cập nhật nhanh và vào logwork theo quy tắc hiện có. Dữ liệu theo quyền Jira, có phân trang và giữ vị trí khi quay lại. Đây là roadmap dự kiến, chưa xây dựng trong V1.23.0.

Gửi ZIP V1.23.0 mới nhất nếu muốn xây dựng phiên bản tiếp theo. Phần dưới là tài liệu lịch sử; hướng dẫn V1.23.0 ở trên được ưu tiên.

# Lịch sử V1.22.0 — Cập nhật nhanh công việc Jira

## Chức năng phiên bản này

- Trong Chi tiết công việc, bấm **Cập nhật** để đổi một thông tin mỗi lần: trạng thái, người phụ trách hoặc độ ưu tiên. Không tự ghi khi đổi lựa chọn; bấm **Xem lại thay đổi → Xác nhận gửi** mới gửi Jira.
- **Trạng thái:** đọc các transition thực tế, không giả định To Do/In Progress/Done. Transition có trường bắt buộc hiển thị tên trường và yêu cầu mở Jira để hoàn tất; bản này chưa nhập form transition tùy chỉnh. Không tự chọn giá trị mặc định hoặc bỏ qua validator.
- **Người phụ trách:** tìm theo họ tên/username, chỉ trả người có thể được giao chính issue đó (tối đa 50 kết quả; nhập cụ thể hơn nếu chưa thấy). Server kiểm tra lại người được chọn trước khi ghi. Chỉ có Chưa được giao khi đọc được cấu hình cho phép và có quyền Assign Issues.
- **Độ ưu tiên:** chỉ hiển thị giá trị từ `editmeta` cho phép sửa trên issue, có quyền Edit Issues và thao tác `set`. Không dùng danh sách ưu tiên toàn hệ thống để giả định quyền.
- Tab **Bình luận**: đọc từng trang 25 bản ghi mới nhất trước, Tải thêm và Thử lại; hiển thị người gửi, ngày giờ Việt Nam, nội dung an toàn. Gửi tối đa 10.000 ký tự theo quyền hiển thị mặc định của Jira; chưa chọn nhóm/role hạn chế, sửa/xóa bình luận hoặc đính kèm.
- App kiểm tra quyền và thời điểm cập nhật lại trước khi ghi; nếu issue đã thay đổi kể từ lúc tải lựa chọn, yêu cầu tải lại. Đây là kiểm tra phía app, không phải khóa giao dịch Jira: thay đổi đồng thời ngay sau kiểm tra vẫn do Jira/workflow quyết định.
- Sau khi Jira nhận lệnh, app đọc lại dữ liệu để đối chiếu. Phân biệt **đã xác nhận**, **Jira đã nhận nhưng chưa đối chiếu**, **chưa rõ kết quả** và **bị từ chối**. Mất phản hồi không tự gửi lại lệnh/bình luận.
- Khi kết quả chưa rõ, tạm khóa gửi tiếp trên issue trong phiên xem; mở Jira kiểm tra, rồi bấm **Tôi đã kiểm tra trên Jira** để tạo yêu cầu mới nếu cần. Nút này là xác nhận người dùng, không phải chứng minh backend đã lưu. Giữ nội dung bình luận nếu lỗi/chưa rõ.
- Chống gửi lặp cùng request ID dùng store hiện có: memory của instance khi không có Redis, Redis nếu đã cấu hình. Không bảo đảm chống trùng toàn hệ thống sau restart/chuyển instance/TTL khi chỉ dùng memory. Không tự retry mutation; không thêm database hoặc biến môi trường bắt buộc.
- Xem trước xác nhận và form cập nhật dùng dialog phù hợp PC/mobile, không tự mở bàn phím. Giữ nguyên luồng logwork/lịch/Overtime hiện có. Thao tác Jira có thể kích hoạt email, automation và workflow của công ty.

## Nâng cấp và kiểm tra

1. Giải nén `Quick-Jira-Log_v1.22.0.zip`, dùng `Quick-Jira-Log-V1.22.0` làm root. Giữ các chỉnh sửa riêng khi tích hợp source và giữ nguyên biến môi trường, đặc biệt `APP_SESSION_SECRET`.
2. Vercel: Framework **Other**, Node.js **24.x**, không Build Command; root chứa `index.html`, `package.json`, `api/`, giữ `vercel.json`. Không migration database, không thêm dependency runtime.
3. Sau deploy, tải lại/cập nhật PWA và kiểm tra **V1.22.0**. Dùng issue thử nghiệm có quyền: đọc bình luận; thử mỗi thay đổi riêng; hủy ở bước xác nhận; đối chiếu Jira gốc. Không dùng issue sản xuất quan trọng để thử workflow.
4. Trong thư mục source chạy `npm ci`, `npm test`. Bộ API mới: `npm run test:update`; fixture UI: `npm run test:update-ui` (cần Playwright/Chromium, có thể chỉ định `QJL_CHROMIUM_PATH`). Hướng dẫn local/GitHub/Vercel kế thừa ở dưới; tình trạng kiểm chứng hiện tại nằm trong `TESTING.md`.

API mới: GET `/api?action=jira-update-options&key=KEY`, `jira-update-users&key=KEY&q=...`, `jira-comments&key=KEY&startAt=0`; POST `/api?action=jira-update` nhận `key`, `kind` (`comment/transition/assignee/priority`), `value`, `expectedUpdated`, `requestId`. Không nhận tùy ý endpoint hoặc trường Jira khác. Các API cần phiên, no-store; POST kiểm tra origin theo cơ chế app hiện có. Bình luận/nhân sự không lưu vào local storage. Không đổi backend ghi worklog.

Nếu lựa chọn hết hiệu lực hoặc HTTP 409: bấm **Tải lại lựa chọn**, chọn và xác nhận lại. Nếu HTTP 403: kiểm tra quyền trên Jira, không bypass quyền. Nếu trường bắt buộc/validator: thông báo lỗi được rút gọn, mở Jira để xử lý. Nếu kết quả chưa rõ: kiểm tra Jira trước; không bấm gửi nhiều lần.

## Phiên bản tiếp theo

**V1.23.0 — Tạo công việc Jira:** tạo Story, Task, Bug hoặc Subtask từ app; chọn dự án và loại, lấy trường bắt buộc/giá trị hợp lệ theo metadata Jira, chọn công việc cha cho Subtask, xem lại trước khi tạo và mở chi tiết sau thành công. Trường tùy chỉnh như Sub-task Type phải lấy ID thực tế, không mặc định hard-code. Đây là roadmap dự kiến, chưa triển khai trong V1.22.0.

Phần dưới là tài liệu kế thừa; hướng dẫn V1.22.0 ở trên được ưu tiên cho bản hiện hành.

# Lịch sử V1.21.0 — Chi tiết công việc

## Mới trong V1.21.0

- Từ kết quả Tra cứu Jira hoặc mục vừa xem, bấm thẻ để mở chi tiết ngay trong app. PC dùng popup rộng; mobile dùng toàn màn hình, giữ tiêu đề, tab và nút thao tác, cuộn riêng nội dung.
- **Mô tả:** thông tin dự án, loại, trạng thái, người phụ trách, ưu tiên, thời điểm cập nhật và mô tả. Hỗ trợ một phần Jira wiki: tiêu đề, danh sách, chữ đậm, bảng, code và liên kết HTTP/HTTPS. Không chạy HTML/script từ Jira. ADF được chuyển thành văn bản; ảnh, tệp và các macro không hỗ trợ cần mở Jira gốc. Nội dung trên 200.000 ký tự được rút gọn và có thông báo.
- **Subtask:** hiển thị mã, tiêu đề, trạng thái và người phụ trách; 25 bản ghi mỗi lần, có Tải thêm. Bấm để xem chi tiết subtask; có nút công việc cha và Quay lại. Điều hướng và tải lại đều đọc lại quyền từ Jira.
- **Worklog:** người log, ngày/giờ Việt Nam, thời lượng chính xác đến giây và mô tả; 25 bản ghi mỗi lần. “Giờ đã tải” chỉ cộng các bản ghi đã tải, không phải toàn bộ giờ của công việc, không phải thống kê Overtime. Jira cũ trả toàn bộ worklog sẽ được phân trang trên server app.
- Subtask/worklog chỉ tải khi mở tab. Lỗi một phần có Thử lại và không chặn xem mô tả. Nội dung hiển thị theo quyền Jira hiện tại; danh sách rỗng không đồng nghĩa tài khoản có quyền xem mọi bản ghi.
- Đóng chi tiết giữ kết quả, vị trí cuộn và mục đang chọn trong tra cứu. Tải lại chi tiết đưa về tab Mô tả và làm mới các trang liên quan.
- Nút **Logwork** xuất hiện khi công việc nằm trong danh sách subtask logwork hiện có của app; bấm sẽ kiểm tra lại danh sách, rồi mở đúng form logwork đang dùng. Vẫn cần nhập/xác nhận theo luồng hiện có; thao tác xem chi tiết không ghi dữ liệu Jira. Không có nút này không có nghĩa Jira từ chối quyền, vì danh sách ứng viên của app có bộ lọc/giới hạn riêng.

## Nâng cấp từ V1.20.0

1. Giải nén `Quick-Jira-Log_v1.21.0.zip`, dùng thư mục `Quick-Jira-Log-V1.21.0` làm root source. Giữ các chỉnh sửa riêng khi tích hợp.
2. Giữ nguyên biến môi trường, đặc biệt `APP_SESSION_SECRET`. Không có database, migration hoặc dependency runtime mới.
3. Vercel: Framework **Other**, Node.js **24.x**, không Build Command; root chứa `index.html`, `package.json`, `api/`. Giữ cấu hình `vercel.json`.
4. Sau triển khai, cập nhật/tải lại app và kiểm tra phiên bản **V1.21.0**. Thử mở mô tả, subtask, worklog, Tải thêm, công việc cha, Quay lại và logwork từ một subtask hợp lệ.

Chạy `npm ci` và `npm test` với Node.js 24.x. Test mới: `npm run test:detail`; test giao diện: `npm run test:detail-ui` (cần Playwright/Chromium, có thể đặt `QJL_CHROMIUM_PATH`). Các test dùng Jira giả lập. Xem `TESTING.md` về phạm vi đã kiểm chứng và kiểm tra sau deploy.

API mới (GET, yêu cầu phiên Jira): `/api?action=jira-issue&key=KEY`, `jira-issue-subtasks`, `jira-issue-worklogs`; hai API danh sách nhận `startAt`. Chỉ đọc bằng quyền người đăng nhập, no-store, không thêm custom-field ID, không sửa luồng lịch/logwork/Overtime.

**Phiên bản tiếp theo: V1.22.0 — Cập nhật nhanh:** bình luận, chuyển trạng thái, người phụ trách và ưu tiên theo lựa chọn/quyền thực tế từ Jira. Chưa triển khai trong bản này.

Phần dưới là tài liệu V1.20.0 kế thừa; hướng dẫn phiên bản hiện hành ở trên được ưu tiên.

# Lịch sử V1.20.0 — Tra cứu Jira

## Chức năng mới

- Mở **Tra cứu Jira** từ thanh công cụ PC hoặc thanh điều hướng mobile.
- Tìm bằng mã đầy đủ (ví dụ `EPU01-2840`) hoặc nội dung từ 2 đến 160 ký tự. Mã đầy đủ được tìm chính xác; nội dung được tìm qua chỉ mục text của Jira dưới dạng cụm từ, không thực thi JQL người dùng nhập.
- Có thể để trống từ khóa và dùng bộ lọc; nếu để trống cả bộ lọc, Jira trả công việc cập nhật gần đây mà tài khoản có quyền thấy.
- Bộ lọc: dự án (chọn gợi ý hoặc nhập mã), trạng thái, loại công việc theo Jira (Story/Task/Bug/Sub-task và loại tùy chỉnh), người phụ trách (Tất cả/Tôi/Chưa được giao/Chọn người khác).
- Khi chọn người khác: nhập tên hoặc username, bấm **Tìm**, chọn đúng nhân sự rồi bấm **Tìm kiếm**. Cần quyền tìm nhân sự trên Jira. Bộ lọc không tự gửi truy vấn sau từng ký tự.
- Kết quả dạng thẻ hiển thị mã, tiêu đề, dự án/loại, trạng thái, người phụ trách, ưu tiên hoặc công việc cha và thời điểm cập nhật theo giờ Việt Nam. Mỗi trang tối đa 25 công việc; bấm **Tải thêm** để xem tiếp.
- Bấm thẻ để xem thông tin cơ bản và mở Jira gốc. Mỗi lần mở thẻ/mục vừa xem đều đọc lại Jira để kiểm tra quyền hiện tại.
- Lưu tối đa 10 **mã công việc vừa xem** theo tài khoản trên trình duyệt/thiết bị hiện tại. Không lưu mô tả, email hay dữ liệu chi tiết trong mục vừa xem; không đồng bộ sang thiết bị khác. Đăng xuất xóa nội dung đang xem khỏi giao diện, còn danh sách mã được giữ để dùng khi đăng nhập lại cùng tài khoản. Có nút Xóa danh sách.
- Màn hình mobile không tự focus ô nhập khi mở; hỗ trợ light/dark, bố cục lọc thu gọn và khóa tương tác khi đang tải.

V1.20.0 là phiên bản tra cứu, không tạo/sửa issue. Luồng logwork, lịch và Overtime hiện có được giữ nguyên. Màn hình chi tiết đầy đủ (mô tả, subtask, worklog) nằm trong roadmap V1.21.0.

## Nâng cấp từ V1.19.4

1. Giải nén `Quick-Jira-Log_v1.20.0.zip`. Dùng nội dung thư mục `Quick-Jira-Log-V1.20.0` làm root source.
2. Giữ nguyên các biến môi trường đang sử dụng, đặc biệt `APP_SESSION_SECRET`. Không thêm database, token, biến môi trường hoặc dependency runtime mới.
3. Với repository hiện có, clone/fetch và giữ các chỉnh sửa riêng trước khi tích hợp source này. Push lên nhánh đang triển khai.
4. Trong Vercel dùng Framework **Other**, Node.js **24.x**, không Build Command; giữ `vercel.json`, API `/api` và root thư mục chứa `index.html`, `package.json`, `api/`.
5. Sau deploy, dùng nút cập nhật app hoặc tải lại. Tiêu đề, phiên bản app và footer phải hiện **V1.20.0**. Đăng nhập bằng tài khoản Jira đang dùng.
6. Mở Tra cứu Jira, thử một mã có quyền xem, một từ khóa, các bộ lọc và Tải thêm. Kiểm tra lịch/logwork cũ vẫn dùng được.

Không có migration database. Có thể quay lại source V1.19.4 bằng deployment trước nếu cần; không cần xóa dữ liệu Jira hoặc đổi secret.

## Kiểm tra và chạy thử

Chạy trong thư mục source với Node.js 24.x:

```bash
npm ci
npm test
node tests/jira-search-tests.js
```

Các test API dùng Jira giả lập. Test giao diện cần Playwright và Chromium ở môi trường kiểm thử; không cài thêm chúng vào dependencies production. Chạy `npm run test:search-ui` khi đã có trình duyệt; có thể đặt `QJL_CHROMIUM_PATH` trỏ tới Chromium đã cài.

Test Playwright tự khởi chạy server fixture `tests/browser/serve.cjs` với dữ liệu giả lập; không chạy file fixture trực tiếp để dùng app thật. Để chạy app local với API Vercel, cài Vercel CLI và dùng `vercel dev` trong root source, cấu hình các biến của `.env.example` (đặc biệt secret tối thiểu 32 ký tự), mở URL local do CLI hiển thị. Không mở `index.html` bằng `file://` hoặc chỉ dùng static server vì sẽ thiếu API. Có thể triển khai trực tiếp lên Vercel theo phần trên để sử dụng.

Các API mới là GET `/api?action=jira-search` và `/api?action=jira-search-options`, yêu cầu phiên Jira. Server dùng REST API v2 của Jira, chỉ đọc dữ liệu; POST `/rest/api/2/search` là truy vấn đọc. Không cấp thêm quyền so với Jira gốc.

## Lỗi thường gặp

| Hiện tượng | Xử lý |
| --- | --- |
| Không có kết quả | Thử mã đầy đủ; đặt lại bộ lọc; dùng cụm từ ngắn hơn. Kết quả phụ thuộc chỉ mục text và quyền Browse Projects trên Jira. |
| Không tải được bộ lọc | Bấm Tải lại bộ lọc. Có thể nhập mã dự án trực tiếp và tiếp tục tìm bằng các bộ lọc còn có dữ liệu. |
| Không tìm được nhân sự | Kiểm tra quyền Browse Users; bộ lọc Tôi/Chưa được giao vẫn dùng được. |
| Phiên hết hạn | Đăng nhập lại; màn hình tra cứu được đóng và dữ liệu hiển thị cũ được dọn. |
| Không nhớ mục vừa xem | Trình duyệt có thể chặn lưu dữ liệu, dùng chế độ riêng tư hoặc đã xóa dữ liệu website. Danh sách này chỉ lưu cục bộ. |
| PWA chưa có nút Tra cứu | Kiểm tra deployment và phiên bản V1.20.0; chọn cập nhật ứng dụng hoặc tải lại. |

## Phiên bản tiếp theo

**V1.21.0 — Chi tiết công việc:** mô tả, task cha/subtask, worklog và lối vào logwork phù hợp quyền/quy tắc hiện có. Gửi lại ZIP mới nhất và yêu cầu xây dựng V1.21.0 khi muốn tiếp tục.

Các mục dưới đây là tài liệu lịch sử của các phiên bản trước; hướng dẫn V1.20.0 ở trên là phần áp dụng cho bản hiện tại.

# Lịch sử V1.19.2 — Draft Split Regroup

Ứng dụng PWA dùng Jira/WorklogPRO hiện có. Source sẵn sàng push GitHub và deploy Vercel; không thêm database hoặc dependency runtime.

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

## V1.18.0 — Củng cố trải nghiệm & tốc độ

### Cuộn, zoom và thao tác lịch

- Cuộn ngang/dọc bằng cơ chế cuộn tự nhiên của trình duyệt có hỗ trợ containment. Không chặn một lần kéo ngang chỉ vì ngón tay lệch nhẹ ra mép trên/dưới. Khung vẫn giới hạn nội dung trong lịch; toolbar và nền modal vẫn khóa đúng phạm vi.
- Chỉ đăng ký bộ chặn touch cho chỉnh sửa khi đang chỉnh sửa; bộ chặn của bottom sheet chi tiết chỉ tồn tại lúc sheet mở. Giữ fallback JavaScript cho engine thiếu CSS containment. Không tự mô phỏng quán tính hoặc thay đổi tốc độ cuộn của thiết bị.
- Zoom vẫn có −/+, hai thanh kéo, 75–200% và reset. Các input dồn trong một khung hình được gộp, tùy chọn lưu sau 150ms ngừng thay đổi và được ghi ngay khi đóng/ẩn trang nếu còn thay đổi. Không ghi localStorage lại khi không có thay đổi.
- Lưới vẫn dùng kích thước thật để snap, highlight, swap và resize khớp dữ liệu. Giữ vùng nhìn khi zoom/xoay máy; không dùng transform phóng toàn bộ lịch để thay tọa độ phút.
- Kéo đứng yên ở trong lịch không giữ vòng JavaScript chạy liên tục. Đường bay swap tiếp tục bằng animation hiện có. Auto-scroll theo thời gian thực, chỉ bắt đầu khi giữ sát mép khoảng 110ms để tránh giật khi tay nắm đi ngang qua mép; dừng ở giới hạn.
- Thu hẹp các vùng mà loading observer theo dõi, tránh kiểm tra layout vì một highlight/ghost đổi mỗi frame. Giảm cập nhật DOM lặp, dùng lookup cho block và chỉ tạo layer cho các phần sticky; không tạo layer riêng cho mọi worklog.
- Hiệu ứng mở/đóng bottom sheet và popup giữ fade/slide, reduced motion vẫn được tôn trọng; không thay đổi giá trị blur nền trong từng frame của popup chi tiết.

### Tải lại giữ vùng xem

- Bấm tải lại cùng kỳ: giữ lưới hiện tại phía sau loading nền tối, khóa thao tác trên dữ liệu đang tải, sau đó hiển thị dữ liệu mới. Nếu dữ liệu hiển thị không đổi, tái sử dụng lưới hiện có.
- Vùng nhìn lưu theo **ngày và phút thực**, thay vì chỉ theo pixel. Nếu có thêm worklog OT lúc 06:00 khiến lịch bắt đầu sớm hơn, vùng đang xem vẫn giữ gần cùng ngày/giờ; giới hạn tại mép đầu/cuối nếu khung không đủ không gian.
- Lỗi tải lại giữ snapshot vùng nhìn cuối để nút Thử lại phục hồi đúng vị trí sau khi đọc thành công. Không dùng phản hồi cũ thay dữ liệu của request/tài khoản mới.
- Áp dụng khi tải lại lịch trong app và tải lại sau lưu cùng kỳ. Không thêm cơ chế tự mở lại modal hoặc khôi phục bản nháp khi reload toàn bộ trang trình duyệt.

### Kết quả lưu theo từng worklog

- Bảng xác nhận hiển thị trước/sau cùng trạng thái riêng: **Chưa lưu**, **Đang kiểm tra**, **Đang lưu**, **Đã xác nhận trên Jira**, **Chưa lưu được**, **Cần xử lý xung đột**, **Chưa thực hiện**, **Chưa rõ kết quả · Cần đối chiếu**, **Đã phục hồi · Chưa lưu**.
- Khi một dòng lỗi, nhóm dừng như trước để giữ thứ tự/dependency. Các dòng đã xác nhận giữ trạng thái thành công; dòng chưa tới lượt được ghi rõ chưa gửi. Tổng kết cho biết đã xác nhận bao nhiêu, còn bao nhiêu cần xử lý/đối chiếu.
- Đóng rồi mở lại bảng vẫn thấy các dòng đã xác nhận và phần còn lại trong phiên hiện tại. **Kiểm tra và lưu (n)** chỉ xử lý nháp còn lại; **Bỏ phần chưa lưu** không hoàn tác worklog đã lưu trên Jira.
- Mất phản hồi ghi không được xem là thất bại chắc chắn. Nếu đọc đối chiếu tiếp tục lỗi, trạng thái vẫn là chưa rõ. Khi đọc lại thấy đúng đích, xác nhận đã lưu mà không gửi ghi lặp.
- Swap lỗi có rollback đã được xác nhận hiển thị đã phục hồi, không gắn nhãn đã lưu. Lịch người khác vẫn chỉ xem. Report chỉ giữ trong bộ nhớ phiên, không lưu nội dung worklog vào storage mới.

### Kiểm chứng và triển khai

Fixture Chromium touch với **400 worklog**, so cùng source V1.17.0:

| Chỉ số kiểm tra | V1.17.0 | V1.18.0 |
| --- | ---: | ---: |
| Listener touch/wheel có thể chặn trên đường cuộn khi xem lịch bình thường | 7 | 0 |
| Lượt đọc kích thước khung do 60 sự kiện scroll | 240 | 0 |
| Lượt áp dụng geometry trong một đợt 100 input zoom | 100 | 1 |
| Lượt ghi tùy chọn trong cùng đợt input | 100 | 1 |

Đây là phép đo số thao tác trong fixture, không phải cam kết FPS hoặc phần trăm tăng tốc trên iPhone/Jira thực tế. Không đổi API/backend, quy tắc logtime, native Overtime, xác nhận, chống trùng, rollback hoặc thứ tự ghi. Không thêm database/dependency runtime.

Deploy nội dung `Quick-Jira-Log-V1.18.0` lên project Vercel hiện có, giữ biến môi trường. Trong PWA chấp nhận **Cập nhật** nếu được hỏi, kiểm tra nhãn **V1.18.0**. Chạy `npm test`, `npm run test:experience`; phần browser cần Playwright/Chromium và hỗ trợ `QJL_CHROMIUM_PATH`. Chi tiết trong `TESTING.md`.

## V1.17.0 — Thu phóng lịch

### Cách dùng

1. Mở **Worklog đã log → Tuần**. Bấm icon **kính lúp có dấu cộng** cạnh nút màu dự án để mở bảng thu phóng. Có ở lịch thường, fullscreen và lịch chỉ xem của người khác; không hiện trong lịch tháng hoặc danh sách.
2. **Khung giờ** thay đổi chiều cao trục thời gian và block. **Cột ngày** thay đổi độ rộng các ngày. Mỗi trục có nút **− / +** (25 điểm phần trăm/lần) và thanh kéo từ **75% đến 200%** (bước 5%). Thay đổi hiển thị trực tiếp; không cần zoom bằng hai ngón tay.
3. Bấm tỷ lệ của từng trục để đặt lại trục đó về **100%**; nút **Đặt lại cả hai** trả cả hai về mặc định. Nút tăng/giảm bị vô hiệu tại giới hạn. Phím mũi tên, Home/End dùng được với thanh kéo.
4. Bấm **×**, chạm ngoài bảng hoặc Escape để đóng. Mở bảng đặt focus vào nút đóng, không mở bàn phím nhập liệu. Escape chỉ đóng bảng đang mở, giữ lịch/fullscreen. Bảng tự nằm trong viewport khi xoay máy, hỗ trợ light/dark và giảm chuyển động.

### Tỷ lệ, vùng xem và lưu tùy chọn

- **100%** theo tỷ lệ lịch V1.16.0: độ cao phút thường là 1px; fullscreen có thể giãn để tận dụng chiều cao. Tỷ lệ chọn nhân với nền này nên fullscreen và xoay máy có thể đổi kích thước pixel nhưng giữ đúng phần trăm của người dùng.
- Cột ngày vẫn lấp đầy khung nếu toàn bộ tuần đã vừa màn hình. Do đó giảm chiều ngang trên PC rộng có thể không thu nhỏ thêm khi tất cả ngày đã hiển thị vừa; mobile/cuộn ngang sẽ thấy thêm ngày khi giảm tỷ lệ.
- Khi thay đổi tỷ lệ/kích thước viewport, giữ ngày và thời điểm gần tâm phần lịch đang nhìn. Ở mép đầu/cuối, vị trí được giới hạn theo biên cuộn thực. Thoát fullscreen giữ cơ chế trở lại vị trí trước fullscreen hiện có.
- Tùy chọn được lưu tại thiết bị/trình duyệt, riêng cho PC và thiết bị cảm ứng chính. Profile được chọn khi mở trang và không đổi giữa lúc xoay máy. Không yêu cầu đăng nhập lại hoặc gọi Jira khi thu phóng. Nếu trình duyệt không cho lưu, vẫn sử dụng được trong phiên hiện tại.
- Chỉ thay đổi kích thước lưới; toolbar, form logwork và cỡ chữ giao diện không bị phóng cả trang. Không gọi khóa hướng màn hình. Dữ liệu giờ, native Overtime, mô tả và bản nháp giữ nguyên.
- Tọa độ tạo từ ô trống, kéo/swap, vùng highlight, tay nắm đổi thời lượng dùng kích thước lưới thật. Vẫn bám mốc 30 phút, giữ các kiểm tra giờ trống/quyền và chỉ cập nhật sau icon Lưu lịch + xác nhận. Mở bảng thu phóng kết thúc chế độ kéo hiện tại và giữ bản nháp.
- Backend Jira/WorklogPRO và luồng log đơn/Bulk không thay đổi. Không thêm dependency runtime hoặc database.

### Triển khai V1.17.0

Deploy nội dung thư mục `Quick-Jira-Log-V1.17.0` lên project Vercel hiện có, giữ nguyên biến môi trường. Mở PWA, chấp nhận **Cập nhật** nếu được hỏi và kiểm tra nhãn **V1.17.0**. Bộ cache mới chứa đủ ba tài nguyên thu phóng.

Chạy `npm test`, `npm run test:zoom`; browser tests cần Playwright/Chromium, có thể đặt `QJL_CHROMIUM_PATH`. Chi tiết và giới hạn kiểm chứng trong `TESTING.md`.

## V1.16.0 — Chỉnh thời lượng trên lịch

### Cách dùng

1. Mở **Worklog đã log → Lịch tuần**. PC: kéo tay nắm ở cạnh dưới block lên/xuống. Mobile: nhấn giữ block để vào chế độ chỉnh sửa, sau đó kéo tay nắm ở giữa cạnh dưới; kéo phần thân block vẫn là di chuyển/swap như trước.
2. Giờ kết thúc bám mốc **30 phút**, thời lượng kéo tối thiểu **30 phút**. Ngày và giờ bắt đầu được giữ nguyên khi kéo cạnh. Tooltip và highlight hiển thị giờ bắt đầu–kết thúc cùng thời lượng; màu đỏ báo vùng trùng hoặc không hợp lệ.
3. Thả tay tại vùng hợp lệ để lưu **bản nháp**. Jira chưa thay đổi. Kéo trả về thời lượng/vị trí gốc sẽ xóa bản nháp đó. Kéo không hợp lệ hoặc hủy thao tác giữ bản nháp trước đó.
4. Bấm icon **Lưu lịch** → xem ngày/giờ/thời lượng **trước và sau** → **Lưu lịch** để cập nhật Jira. Hủy xác nhận giữ nháp; **Bỏ thay đổi** tải lại dữ liệu server. Lưu thành công có toast và ẩn icon lưu khi hết nháp.

### Quy tắc và đồng bộ

- Resize chỉ chỉnh block đang kéo, **không tự swap** hoặc đẩy block khác. Di chuyển phần thân block vẫn hỗ trợ swap/live animation. Có thể resize rồi di chuyển/swap, hoặc di chuyển rồi resize trong cùng lần xác nhận.
- Giữ ràng buộc khung giờ hiện có: không đi qua giờ nghỉ, không trùng worklog và không tự tách block. Không tự đổi cờ Overtime; mô tả và thuộc tính OT được giữ theo dữ liệu Jira mới nhất. Lịch người khác không có tay nắm và vẫn chỉ xem.
- Block bắt đầu từ 17:30 được mở rộng lưới tạm khi resize để có thể cuộn tiếp tới buổi tối. Tỷ lệ phút được giữ ổn định trong thao tác; lưới tạm thu lại sau khi hủy/thả. Fullscreen dọc/ngang và safe area V1.15.6 giữ nguyên.
- Trước ghi, đọc lại worklog và lịch thật để kiểm tra tác giả, vị trí/thời lượng gốc và trùng giờ. Sau ghi, kiểm chứng lại thời điểm, thời lượng và mô tả. Core Jira bị từ chối rõ ràng mới thử adapter form WorklogPRO hiện có; không tự gửi lại một ghi có kết quả chưa rõ.
- Nếu mất phản hồi sau ghi: giữ nháp ở trạng thái cần đối chiếu. **Kiểm tra và lưu lại** đọc Jira trước; nếu server đã đúng đích thì xác nhận hoàn tất mà không ghi lặp. Thay đổi từ bên ngoài hoặc thiếu dữ liệu sẽ ngăn ghi.
- Nhóm swap có resize dùng thứ tự/điểm đỗ an toàn; khi cần phục hồi sẽ phục hồi cả **thời lượng và vị trí**. Thay đổi xác nhận thành công được bỏ khỏi nháp, phần lỗi vẫn giữ để xử lý.
- Worklog có giây lẻ ở giờ bắt đầu không resize bằng lưới phút; app báo mở chi tiết để chỉnh, không âm thầm làm tròn. Nhập thời lượng ở form chi tiết vẫn theo quy tắc hiện có.
- Giữ loading nền tối, truy vấn đọc mới, quyền, log đơn/Bulk, native OT và thống kê hiện có. Không thêm database hoặc dependency runtime.

### Triển khai V1.16.0

Deploy nội dung thư mục `Quick-Jira-Log-V1.16.0` lên project Vercel đang dùng, giữ biến môi trường. Mở PWA và chấp nhận **Cập nhật** nếu được hỏi; kiểm tra nhãn **V1.16.0**. Stylesheet resize đã được precache.

Chạy `npm test`, `npm run test:resize` (cần Playwright/Chromium cho phần browser; có thể đặt `QJL_CHROMIUM_PATH`). Chi tiết trong `TESTING.md`. Chưa kiểm chứng Jira công ty hoặc iPhone/Safari vật lý.

## V1.15.6 — Fullscreen theo hướng cầm máy

- Bật fullscreen **giữ hướng màn hình hiện tại**, không gọi khóa ngang hoặc mở khóa hướng màn hình. Người dùng chủ động xoay máy; lịch tự bố trí lại theo kích thước viewport. Manifest tiếp tục cho phép mọi hướng (`any`).
- Màn hình dọc: hai hàng gọn cho điều hướng ngày và chế độ xem. Chọn người dùng của mình hiển thị bằng icon, tên đầy đủ có trong tooltip/nhãn truy cập; lịch người khác vẫn hiện tên rút gọn và nhãn **Chỉ xem**.
- Màn hình ngang đủ rộng: một hàng cho ngày, tuần/tháng, màu dự án, T7/CN, chọn người dùng và các icon tùy chọn/fullscreen/lưu nháp. Cửa sổ ngang hẹp ẩn tổng giờ tóm tắt để giữ chỗ cho thao tác; khi xem người khác ở màn hình hẹp có thể dùng hai hàng để giữ tên và trạng thái chỉ xem.
- Giảm lề, khoảng cách và chiều cao header ngày. Thanh progress theo ngày vẫn giữ, cột giờ gọn hơn. Khung lịch dùng toàn bộ phần còn lại của viewport, chừa safe area cho tai thỏ và thanh Home. Không thu nhỏ tỷ lệ phút xuống dưới mức cũ để nhồi chữ; các ngày/giờ vượt khung vẫn cuộn trong lịch.
- Hướng dẫn nhấn giữ vẫn hiện khi xem bình thường; trong fullscreen chuyển vào **Tùy chọn cách xem** để giải phóng diện tích. Chọn ngày hiện tại vẫn thực hiện được qua ô ngày; tiêu đề màn hình và dòng tổng kết phụ không chiếm thêm hàng.
- Bản nháp kéo thả và ngày đang xem được giữ khi xoay máy. Icon **Lưu lịch** xuất hiện đúng khi có thay đổi, nằm cạnh icon tùy chọn và thoát fullscreen. Chế độ chọn user chỉ có ở fullscreen như trước; thoát fullscreen trở về lịch cá nhân.
- Không đổi API Jira/WorklogPRO, giờ log, OT, lưu nháp/xác nhận, swap hoặc luồng log đơn/Bulk. Giữ nền loading tối và các tối ưu đọc dữ liệu V1.15.5.

### Triển khai V1.15.6

Deploy nội dung thư mục `Quick-Jira-Log-V1.16.0` lên project Vercel đang dùng, giữ biến môi trường hiện có. Mở PWA, chấp nhận **Cập nhật** nếu được hỏi và kiểm tra nhãn **V1.15.6**. Stylesheet fullscreen mới đã được precache.

Chạy `npm test`, `npm run test:fullscreen`; các bộ UI liên quan có trong `TESTING.md`. Kiểm thử Chromium desktop/touch không thay thế kiểm chứng Safari/iPhone vật lý. Khả năng ẩn thanh trình duyệt phụ thuộc trình duyệt; fullscreen trong trang vẫn tận dụng visual viewport khi native fullscreen không có hoặc bị từ chối.

## V1.15.5 — Loading rõ hơn, giảm truy vấn lặp

- Nền phía sau loading được làm tối: light mode phủ navy 36%, dark mode phủ tối 48%. Thẻ loading, chữ và spinner giữ nguyên độ sáng; không dùng blur. Áp dụng PC/mobile/fullscreen, có hỗ trợ giảm chuyển động.
- Chỉ gộp các truy vấn đọc giống hệt nhau **đang chạy đồng thời trong cùng một API request**, cùng phiên xác thực và tham số. Mỗi nơi nhận bản dữ liệu riêng khi dùng chung truy vấn. Kết quả hoàn tất không được lưu thêm, request sau vẫn đọc mới; không chia sẻ giữa các tài khoản/API request.
- Mọi thao tác ghi, kể cả gửi form WorklogPRO native, tách các lượt đọc đang chờ trước đó. Bước đọc kiểm chứng sau ghi luôn tạo truy vấn mới; không gộp, tự thử lại hoặc tăng mức song song ghi worklog.
- Jira chặn POST search nhưng cho GET: sau khi GET thành công, các trang tiếp theo trong cùng lần xử lý dùng GET trực tiếp. Nếu phương thức đó lỗi, vẫn thử phương thức thay thế theo cơ chế hiện có; không giữ lựa chọn qua API request khác.
- Sau log/sửa/xóa, revision của truy vấn lịch/kiểm tra ngày thay đổi. Phản hồi cũ về muộn không được ghi đè cache mới hoặc dữ liệu tài khoản vừa chuyển. TTL cache hiện có không tăng; kiểm tra chống trùng trước ghi, quyền, phân trang, OT readback, idempotency và rollback giữ nguyên.

Trong fixture 500 task/5 trang, Jira từ chối POST search: số lần gọi giảm **10 → 6** (1 POST bị từ chối + 5 GET), đọc đủ và thấy dữ liệu thay đổi ở lần gọi sau. Đây là giảm số request trong tình huống cụ thể, không phải cam kết phần trăm tăng tốc tổng logwork trên Jira công ty.

Deploy nội dung thư mục `Quick-Jira-Log-V1.16.0` lên project Vercel hiện tại, giữ cấu hình/biến môi trường. Chấp nhận **Cập nhật** trong PWA nếu được hỏi và kiểm tra nhãn **V1.15.5**. Không cần database hay dependency runtime mới.

Kiểm thử: `npm test`, `npm run test:loading`, `npm run test:reads`. Dùng `QJL_CHROMIUM_PATH` nếu Chromium nằm ngoài đường dẫn mặc định. Chi tiết trong `TESTING.md`; chưa đối chiếu Jira công ty hay iPhone/Safari vật lý.

## V1.15.4 — Loading giữa màn hình & tối ưu truy vấn

- Khi đang tải danh sách Sub-task, lịch worklog, tổng hợp giờ hoặc kiểm tra giờ đã log: hiện thẻ loading ở giữa màn hình, chữ 18–22px, vòng xoay và lời nhắc dễ đọc. Màu phù hợp light/dark, PC/mobile và fullscreen.
- Loading chỉ theo màn hình đang mở; đóng/chuyển màn hình thì ẩn, phản hồi lỗi thay cho loading. Không tự focus textbox hay bật bàn phím; vẫn bấm được các điều hướng hiện có. Truy vấn nền không hiện thẻ đè lên công việc đang làm.
- Dữ liệu trả nhanh dưới khoảng 140ms không nháy loading. Không thêm thời gian chờ tối thiểu và không giả lập phần trăm tải dữ liệu. Khi logwork, giữ popup tiến trình hiện có, tăng cỡ chữ và thêm vòng xoay; không tạo popup hoặc thanh tiến trình thứ hai.
- Quét worklog dùng pool liên tục tối đa 12 tác vụ: một task chậm không giữ chờ toàn nhóm trước khi task kế tiếp được đọc. Các nguồn kiểm tra worklog, phân trang và xử lý từ chối quyền được giữ nguyên.
- Đọc thông tin task theo các nhóm tối đa 100, xử lý song song tối đa 3 nhóm; các trang của một nhóm vẫn đọc đủ và đúng thứ tự. Không tăng mức ghi worklog (đơn 2, Bulk 4 tác vụ như trước).
- Log đơn/Bulk khởi động discovery đọc Jira song song với metadata task. **Đọc worklog thật của các issue vẫn đợi task được xác thực**; không dùng cache số giờ để thay bước chống trùng trước ghi, không bỏ readback, OT, idempotency hay rollback.
- Tổng hợp: tra trường Sub-task Type/metadata chạy đồng thời với việc đọc worklog độc lập. Giữ cách nhóm, số giờ và nhãn Chưa xác định nếu Jira không trả đủ dữ liệu.

### Kết quả kiểm tra tốc độ

Benchmark so với V1.15.3, chạy 3 lần với cùng fixture và độ trễ mô phỏng: quét 24 issue từ khoảng **100ms → 56ms**; metadata 400 issue từ **84ms → 42ms**. Số request không đổi (72 và 12 qua 3 lần), chỉ giảm thời gian các bước độc lập chờ nhau. Đây là benchmark giả lập, **không phải tốc độ tổng logwork hay cam kết mức tăng trên Jira công ty**; mạng, quyền, WorklogPRO và tải Jira vẫn ảnh hưởng thời gian thực.

### Cập nhật

Deploy nội dung thư mục `Quick-Jira-Log-V1.16.0` lên cùng project Vercel, giữ nguyên biến môi trường hiện có; không cần database hoặc dịch vụ mới. Mở PWA, chọn **Cập nhật** nếu có thông báo, kiểm tra nhãn **V1.15.4**. Hai file loading mới đã được precache.

Chạy `npm test`, `npm run test:performance`; khi có Playwright/Chromium, chạy `npm run test:loading`. Có thể dùng `QJL_CHROMIUM_PATH` trỏ tới Chromium cài sẵn. Chưa kiểm chứng Jira/WorklogPRO công ty hoặc iPhone vật lý.

## V1.15.3 — Vùng ngoài giờ thường có nền xám nhẹ

- Lịch tuần phân biệt hai khoảng giờ thường **08:00–12:00** và **13:30–17:30**. Các phần trước 08:00, nghỉ trưa 12:00–13:30 và sau 17:30 được tô xám trung tính nhẹ, không dùng vân/gạch chéo hoặc nhãn lặp làm rối lịch.
- Light mode dùng xám nhạt; dark mode dùng xám sáng với độ phủ thấp để phân biệt mà không chói. Lưới 30 phút vẫn rõ và block worklog giữ nguyên màu dự án/Overtime.
- Vùng màu gắn theo tọa độ phút của lịch: đúng khi fullscreen kéo giãn, xem PC/mobile, T7/CN hoặc lịch mở rộng vì worklog có giờ sớm/muộn. Cột giờ và header ngày giữ nguyên.
- Chỉ thay giao diện nền: không tạo lớp chặn thao tác; không thay luật logwork, Overtime, kéo thả/swap hoặc quyền chỉ xem lịch người khác. Màu xám chỉ phân biệt **ngoài giờ thường**, không thể hiện rằng worklog Overtime đã tồn tại là không hợp lệ.
- Deploy như trước, dùng thư mục `Quick-Jira-Log-V1.16.0` làm root; chấp nhận Cập nhật PWA/tải lại sau deploy để nhận CSS mới. Không cần database, cấu hình Jira hoặc biến môi trường mới.

## V1.15.2 — Logo đồng hồ & dấu check xanh

- Dùng mẫu logo đã chốt: vòng đồng hồ trắng, cung cyan, dấu check xanh lá `#22C55E`, nền navy `#061E42`. Vẽ lại SVG sắc nét; PNG 64/180/192/512/1024px được đóng gói sẵn, không cần build hay cài thư viện đồ họa khi deploy.
- Đồng bộ logo màn hình khởi động, header PC/mobile, favicon, manifest/shortcut PWA và Apple touch icon. PNG nền kín để iOS tự tạo mask, không có viền trong suốt hoặc góc bo chồng nhau.
- Icon có URL phiên bản `-v1152.png` để tránh dùng ảnh cũ. Các đường dẫn icon cũ và `/apple-touch-icon.png`, `/apple-touch-icon-precomposed.png` cũng trả ảnh mới. Manifest giữ nguyên URL, start URL và scope, không tạo định danh app khác.
- Service worker tăng phiên bản cache, đăng ký với `updateViaCache: none`, precache cả icon mới/alias và hướng dẫn icon để dùng offline. Vercel yêu cầu kiểm tra lại manifest/icon; đây là cập nhật tài nguyên web, **không phải lệnh đổi icon trong iOS**.
- **Icon đã thêm trên iPhone không được bảo đảm tự đổi.** Web app không có API ép thay icon Home Screen. Sau deploy, mở app và chọn Cập nhật nếu có thông báo để tải giao diện mới. Không hứa nút này sẽ đổi icon ngoài màn hình chính.
- Nếu icon iPhone vẫn cũ: bấm **Icon ứng dụng** ở footer → Sao chép liên kết app → mở liên kết trong Safari → Chia sẻ → Thêm vào Màn hình chính. Kiểm tra logo mới trong màn hình thêm; mở icon mới và kiểm tra đăng nhập trước khi cân nhắc xóa icon cũ.
- Bản thêm mới có thể cần đăng nhập lại; dữ liệu cục bộ như tùy chọn, tài khoản tìm gần đây có thể không được chuyển. Không xóa dữ liệu Safari, không unregister worker, không đọc/gửi mật khẩu, không thử can thiệp icon native.
- Giữ nguyên API Jira/WorklogPRO, lịch, gợi ý nhân sự, Overtime, kéo thả/swap và luồng logwork cá nhân.

### Triển khai và kiểm tra icon

Push nội dung thư mục `Quick-Jira-Log-V1.16.0` lên repo và deploy Vercel với cấu hình/biến môi trường hiện có. Dùng cùng domain đang cài PWA; mở app, chấp nhận cập nhật nếu được hỏi, kiểm tra badge/footer V1.15.4. Thêm mới trên Safari sẽ dùng `/icons/apple-touch-icon-v1152.png` (180×180). Trình duyệt khác tự quyết định lịch cập nhật icon đã cài.

Nguồn tham khảo: [WebKit — icon trong manifest và apple-touch-icon](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/), [Apple — Thêm web app vào màn hình chính](https://support.apple.com/en-vn/guide/iphone/iphea86e5236/ios), [W3C — vòng đời manifest](https://www.w3.org/TR/appmanifest/#updating-the-manifest). Chưa xác minh trên iPhone thật; kiểm thử Chromium không chứng minh iOS đổi icon native.

## V1.15.1 — Giữ lịch trong khung & tự gợi ý nhân sự

- Chặn hiệu ứng kéo quá biên (elastic/rubber-band) ở khung lịch, cả ngang/dọc và kéo chéo góc. Chế độ `contain` trước đây vẫn cho phép local bounce; bản này dùng `none` và guard touch/wheel ở mép.
- Kéo ngoài vùng nội dung/ở thanh điều hướng không làm cả lịch lệch khỏi khung. Cuộn ngang/dọc hợp lệ bên trong vẫn hoạt động; không khóa toàn bộ gesture, không đổi cách nhấn giữ/kéo thả block.
- **Tìm trên Jira tự gợi ý sau ít nhất 2 ký tự**, chờ 250ms khi dừng gõ; không cần Enter. Hỗ trợ composition tiếng Việt, loại bỏ phản hồi của từ khóa cũ.
- Tìm bằng picker trước, tự thử API `user/search` nếu picker bị chặn/không trả được kết quả hợp lệ. Kết quả thiếu user key hoặc dùng username làm alias được đối chiếu qua API user để lấy định danh đúng; không tự tạo key hoặc bỏ im lặng toàn bộ gợi ý.
- Khi đang tìm, ưu tiên danh sách gợi ý ngay dưới ô nhập; tạm ẩn nhóm gần đây và nút Lịch của tôi để tránh đẩy kết quả xuống dưới bàn phím. Xóa từ khóa sẽ hiện lại các mục này.
- Popup chọn nhân sự co theo visual viewport/bàn phím. Có thể dùng ↓/↑ và Enter để chọn gợi ý; không tự bật bàn phím khi vừa mở popup.
- Giữ tối đa 3 người xem gần đây, chọn user chỉ trong fullscreen và lịch người khác chỉ xem như V1.15.0. Luồng logwork cá nhân, Overtime, Bulk và các API ghi Jira giữ nguyên.
- Không có quyền tìm/đọc người dùng thì hiển thị lỗi rõ ràng; không vượt quyền Jira. Chưa kiểm chứng Jira công ty hay Safari/iPhone vật lý.

## V1.15.0 — Xem lịch worklog người khác trong fullscreen

1. Mở **Worklog đã log → Lịch**: mặc định luôn là tài khoản đang đăng nhập (`currentUser()`).
2. Bấm icon **fullscreen**: xuất hiện ô chọn người dùng dưới thanh điều hướng lịch. Ngoài fullscreen không hiển thị ô chọn này.
3. Bấm ô chọn → nhập ít nhất 2 ký tự tên hoặc username → chọn người dùng. Không tự bật bàn phím khi vừa mở hộp chọn; chỉ khi bấm ô tìm kiếm.
4. Xem lịch tuần/tháng, đổi kỳ, màu dự án và fullscreen như lịch cá nhân. Tên người đang xem và nhãn **Chỉ xem** luôn hiện ở trên lịch.
5. Bấm block để xem ngày, giờ, thời lượng, dự án, Overtime và mô tả trong cửa sổ riêng. Không có ô nhập, nút sửa/xóa hoặc thao tác kéo thả; bấm khoảng trống không mở form log thay người đó.
6. Chọn **Lịch của tôi** để trở về lịch cá nhân. Khi thoát fullscreen hoặc mở lại chức năng lịch, lựa chọn cũng được reset về tài khoản đang đăng nhập.

### Ba người xem gần đây

- Giữ tối đa **3 người khác được chọn và tải lịch thành công**, mới nhất ở trên; chọn lại sẽ đưa người đó lên đầu, không trùng lặp.
- Lưu trên trình duyệt/thiết bị theo từng tài khoản đăng nhập; còn sau khi đóng app, không tự mở lại lịch của người gần đây.
- Không lưu mật khẩu hoặc thông tin đăng nhập của người được xem. Người không đọc được lịch không được thêm vào danh sách gần đây.

### Quyền và dữ liệu

- Hai API mới `GET /api?action=calendar-users` và `GET /api?action=calendar-history` dùng **phiên Jira của người đang đăng nhập**. User được chọn chỉ là điều kiện lọc; không thay phiên đăng nhập và không giả danh user.
- Tìm người cần quyền Browse Users. Lịch chỉ chứa những issue/worklog Jira cho phép tài khoản đang đăng nhập đọc; không mở rộng quyền trên Jira.
- Dùng user key/tên tài khoản ổn định để lọc đúng tác giả từng worklog; không nhận diện bằng display name, không cộng `timespent` toàn task. Đọc phân trang và lọc timestamp về giờ Việt Nam.
- WorklogPRO không cho đọc Overtime thì hiển thị trạng thái chưa xác định/đọc thiếu. Không suy diễn là giờ thường. Dữ liệu bị giới hạn hoặc task không đọc được có thông báo chưa đầy đủ.
- Cache lịch người khác tách riêng theo tài khoản đăng nhập, user được xem và kỳ. Phản hồi đến chậm sau khi đổi user/thoát fullscreen bị bỏ qua.
- Nếu có bản nháp kéo thả cá nhân chưa lưu, cần lưu hoặc bỏ bản nháp trước khi chọn người khác. App không tự bỏ bản nháp.
- API logwork, Bulk, kiểm tra giờ trống, sửa/xóa, Overtime và Tổng hợp cá nhân giữ nguyên. Không thêm database, biến môi trường hay dependency runtime.
- Đã kiểm thử bằng Jira/WorklogPRO giả lập. Cần đối chiếu một tuần của một user trên Jira công ty sau deploy; chưa có phiên Jira thật trong môi trường kiểm thử.

## V1.14.5 — Icon điều hướng & hướng dẫn kéo thả

- Tổng hợp: icon biểu đồ cột thay ký tự hình vuông, đồng bộ PC/mobile.
- Worklog đã log: icon lịch thay icon xoay vòng, đồng bộ PC/mobile.
- Lịch tuần có chú thích nhỏ “Nhấn giữ block để kéo thả lịch.”, hiển thị cả fullscreen. Ẩn khi xem tháng hoặc danh sách.
- SVG theo màu giao diện sáng/tối; không thêm dependency, không đổi luồng logwork, swap hoặc lưu Jira.

## V1.14.4 — Swap preview ngay khi đang kéo

- Kéo **A 15:00–16:00** qua **B 08:00–09:00**: B **bay ngay về 15:00–16:00**, không cần thả A. Giữ A trên B thì B ở lại vị trí preview.
- Chưa thả A mà kéo sang chỗ khác: B **bay ngược về 08:00–09:00**. Đi tiếp qua C thì B quay về và C bay đến ô gốc của A đồng thời.
- Đổi hướng giữa chừng bắt đầu từ **frame đang hiển thị**, không nhảy về điểm đầu. Đường cong và độ uốn thay đổi nhẹ; điểm đến luôn đúng ô lịch. Nhãn giờ trên block preview theo vị trí đích.
- Khi thả trên B, chốt đúng cặp A/B ở bản nháp và tiếp tục hiệu ứng đang chạy; không phát lại từ ô cũ. Thả ở ô trống chỉ di chuyển A, các block preview khác quay về.
- Hover, rời ô hoặc hủy kéo **không tạo bản nháp và không gọi API ghi Jira**. Chỉ thả hợp lệ mới hiện icon lưu; **icon lưu → xác nhận Lưu lịch** mới cập nhật Jira.
- Giữ nguyên màu dự án/OT, thời lượng, mô tả và các kiểm tra trùng giờ. Logical slot giữ nguyên khi preview để tránh chọn nhầm/đổi qua lại liên tục; lớp chuyển động không bắt pointer.
- PC kéo trực tiếp; mobile nhấn giữ rồi kéo như trước. Escape/pointer cancel đưa preview về, không lưu. Chuyển màn hình, render lại, đóng lịch hoặc thay kích thước dọn lớp hiển thị.
- Thiết bị bật **Reduce Motion** vẫn preview vị trí nhưng chuyển tức thời, không chạy hiệu ứng bay. Chưa đo FPS trên iPhone/Safari vật lý.

## Highlight và đổi chỗ block (giữ từ V1.14.2)

- Khi kéo block trên lịch tuần, **vùng đích được tô nền và viền** đúng thời điểm/thời lượng; có nhãn giờ bắt đầu/kết thúc. Vị trí không hợp lệ chuyển viền đỏ.
- Kéo lên một worklog khác: app snap đến **giờ bắt đầu của block đó**, highlight cả hai vị trí kèm ký hiệu ⇄ và thông báo đổi chỗ.
- Thả tay để **swap hai block ở bản nháp**. Giữ thời lượng, mô tả và Overtime riêng của từng block; không ghi Jira trước xác nhận.
- Ví dụ A 15:00–16:00, B 08:00–09:00 → A 08:00–09:00, B 15:00–16:00. Hai thời lượng có thể khác nhau nếu cả hai vị trí mới đều đủ chỗ.
- Nếu đè nhiều worklog, trùng block thứ ba, đi qua giờ nghỉ hoặc ngoài khung cho phép, highlight đỏ và không tạo thay đổi đó.
- Kéo swap ngược lại trước khi lưu sẽ đưa cả hai về vị trí gốc và tự bỏ hai bản nháp. Hủy kéo bằng Escape/pointer cancel dọn highlight; không mở nhầm form log mới.
- **Icon lưu → xem giờ cũ/mới → Lưu lịch** vẫn là bước bắt buộc. Lưu xong có toast, nút lưu ẩn khi hết thay đổi.
- Hỗ trợ PC, mobile nhấn giữ, fullscreen và cuộn lịch; tooltip được đặt ngoài vùng đích để không che highlight.

### Lưu swap trên Jira

- Server đọc và xác minh tác giả, timestamp/thời lượng gốc, khung giờ và toàn bộ vị trí sau đổi. Dữ liệu đã thay đổi ở nơi khác bị từ chối.
- Nhóm hoán đổi vòng dùng một yêu cầu `POST /api?action=calendar-moves` (2–12 worklog). Server tìm khoảng trống trung gian trong **các ngày có liên quan**, di chuyển theo thứ tự không trùng, rồi đọc lại toàn bộ vị trí cuối.
- Mọi bước dùng cùng bộ kiểm tra và adapter sửa Jira/WorklogPRO hiện có; không tạo/xóa worklog mới, không đổi OT để lấy chỗ trống.
- Không có khoảng trung gian phù hợp thì dừng **trước khi ghi**, báo cần giải phóng một khoảng trống. Quyền Jira/kỳ khóa vẫn có hiệu lực, kể cả khoảng trung gian.
- Nếu một bước bị từ chối, server đọc lại rồi cố phục hồi các bước đã thực hiện. Jira không có transaction cho cả nhóm: nếu mất quyền, timeout hoặc phục hồi không xác nhận được, app báo **kết quả chưa rõ**, hiện vị trí đọc được và yêu cầu kiểm tra Jira. Không báo thành công giả hoặc tự replay một lần ghi chưa rõ kết quả.
- Mã yêu cầu chống gửi trùng và xác minh trạng thái cuối giúp xác nhận một swap đã hoàn tất sau khi mất phản hồi, không đổi chỗ lần hai.

## Lưu lịch sau khi kéo thả (giữ từ V1.14.1)

1. Mở **Worklog đã log → Lịch → Tuần**. Ban đầu **icon lưu không xuất hiện**.
2. PC: nắm block và kéo đến giờ/ngày mong muốn. Mobile: giữ block khoảng **550ms** để bật chế độ rung, rồi kéo thả.
3. Thả vào vị trí hợp lệ: block đổi vị trí **ở bản nháp**, có viền đứt và dấu chấm; **chưa ghi Jira**. Icon **Lưu lịch** xuất hiện trên cùng, cạnh tùy chọn/tải lại/fullscreen/đóng.
4. Có thể kéo nhiều block hoặc kéo lại một block nhiều lần. Chỉ vị trí cuối được giữ; đưa block về đúng giờ/ngày gốc sẽ bỏ bản nháp đó.
5. Bấm **icon lưu** → xem danh sách giờ cũ/giờ mới → bấm **Lưu lịch** để xác nhận. **Quay lại** giữ các thay đổi tạm; **Bỏ thay đổi** loại các thay đổi chưa xác nhận.
6. App kiểm tra dữ liệu mới nhất, quyền và trùng giờ; lưu từng worklog bằng API sửa hiện có, đọc lại Jira để xác nhận. Giữ nguyên thời lượng (kể cả giây), mô tả và Overtime.
7. Khi toàn bộ lịch được xác nhận đã lưu: tải lại lịch, hiện toast **Lưu lịch thành công**, **ẩn icon lưu**.
8. Nếu một lịch lỗi: giữ những lịch chưa xác nhận ở bản nháp, báo rõ số đã thành công. Những lịch đã lưu thành công không gửi lại. Không có giao dịch hoàn tác đồng loạt trên Jira.

### Lưu ý thao tác

- Chạm ngoài block trên mobile chỉ tắt chế độ rung, **không lưu hoặc bỏ bản nháp**.
- Bản nháp giữ trong phiên đang mở, kể cả tải lại lịch bằng nút ↻, chuyển kỳ và fullscreen. Đóng lịch khi chưa lưu sẽ mở lựa chọn lưu/quay lại/bỏ thay đổi. Trình duyệt được yêu cầu cảnh báo khi tải lại/đóng trang, nhưng một số mobile có thể bỏ cảnh báo. Bản nháp không được lưu bền qua reload hoặc đăng xuất.
- Khi có bản nháp, tạo worklog mới từ ô trống hoặc sửa/xóa chính block đó sẽ yêu cầu giải quyết bản nháp trước.
- Kiểm tra mới nhất trước khi lưu; nếu worklog đã thay đổi trên Jira, giữ bản nháp và yêu cầu bỏ thay đổi/tải lại. Không ghi đè bằng dữ liệu cũ.
- Nếu mất phản hồi sau khi ghi, bấm **Kiểm tra và lưu lại** sẽ đọc Jira trước: vị trí đã lưu đúng được xác nhận mà không PATCH lần nữa. Kết quả chưa rõ không tự gửi lại.
- Lưu nhiều block theo thứ tự giải phóng ô gốc trước khi chuyển block khác vào. Với hoán đổi vòng, server tự tìm khoảng trung gian và thực hiện theo quy trình swap bên trên.
- **Bỏ thay đổi** không hoàn tác worklog đã xác nhận hoặc đã được Jira ghi trước khi mất kết nối; app tải lại vị trí thật.
- Khung giờ hiện có và quyền/kỳ khóa trên Jira vẫn có hiệu lực. Tương tác giờ/kéo thả nằm trong **lịch tuần**.

## Logwork trực tiếp từ khoảng trống (giữ từ V1.14.0)

1. Bấm/chạm ô trống tại giờ bắt đầu, ví dụ **15:00**. Lịch chọn theo bước 30 phút; form cho chỉnh đến phút.
2. Chọn Sub-task chưa logwork, có tìm theo KEY/tên/dự án và tải lại.
3. App mở **form logwork hiện có**, điền ngày và giờ bắt đầu, không autofocus textbox/bàn phím.
4. Nhập thời lượng/mô tả/Overtime nếu cần, lưu và xác nhận theo luồng logwork hiện có. Ví dụ 15:00 + 1h → **15:00–16:00**.
5. Lưu đúng giờ đã chọn; không tự đổi sang giờ trống khác hoặc chia qua giờ nghỉ. App đọc lại Jira rồi quay về lịch.

Không cần database, biến môi trường hoặc token mới. Giữ cấu hình Vercel hiện có, dùng nội dung thư mục **Quick-Jira-Log-V1.15.4** làm root repository và cập nhật PWA sau deploy.

## Bản vá V1.13.2

- Dòng dưới thanh của từng dự án hiển thị **x% tổng giờ**, thay cho thời lượng giờ thường/OT bị lặp với tổng giờ bên phải.
- Công thức: **tổng giây dự án / tổng giây theo bộ lọc hiện tại × 100**. Gồm giờ thường, OT và giờ chưa xác nhận trong cùng kỳ tuần/tháng.
- Độ dài thanh và các đoạn giờ thường/OT/chưa rõ đều tính trên tổng giờ đang lọc, không so với riêng dự án lớn nhất.
- Ví dụ tổng 40h: EPU01 31h 30m → **78,75% tổng giờ**; INTRACOM01 8h 30m → **21,25% tổng giờ**. Tổng giờ vẫn hiển thị bên phải.
- Lọc một dự án thì tỷ trọng là 100% trong tập đang lọc. Hiển thị tối đa hai chữ số thập phân, bỏ phần 0 không cần thiết.
- Giữ phân loại theo custom field Sub-task Type từ V1.13.1. Chức năng xuất báo cáo chưa triển khai.

## Bản vá V1.13.1

V1.13.0 đã dùng nhầm Issue Type nên mọi sub-task bị gộp thành một nhóm “Sub-task”. V1.13.1 đọc đúng custom field **Sub-task Type** trong ảnh Jira và tổng hợp giờ theo giá trị đã chọn.

- Mặc định không cần cấu hình thêm: tự tìm field theo đúng tên, chấp nhận khác biệt khoảng trắng/dấu gạch ngang.
- Nếu có nhiều custom field cùng tên hoặc tài khoản bị chặn danh sách field, đặt **`JIRA_SUBTASK_TYPE_FIELD_ID`** bằng ID thật của trường do quản trị Jira xác nhận (`customfield_` + số). Không dùng Issue Type ID hoặc ID thuộc tính Overtime. Không có ID cứng trong source.
- Khi field thiếu/trùng/không đọc được, hiển thị thông báo ở biểu đồ và nhóm “Chưa xác định”, giữ đủ tổng giờ. Không fallback về Issue Type.
- Phân biệt trường trả null (chưa chọn) với response thiếu trường (chưa đọc được). Không chia giờ vào nhiều nhóm khi giá trị trả về sai cấu trúc.
- Giữ thống kê giờ thường/OT/dự án, drill-down, sửa/xóa và các guard hiện có. PWA và cache phiên bản được cập nhật để không dùng dữ liệu phân loại cũ.

Ví dụ mọi issue đều có Type = Sub-task, nhưng custom field khác nhau: hai worklog Testing mỗi worklog 1h → **Testing 2h**; một worklog Developing 6h → **Developing 6h**. Không hiển thị “Sub-task 8h” hay số lượng 2/1 task.

Tham khảo hợp đồng API: [Jira REST field](https://developer.atlassian.com/server/jira/platform/rest/v10000/api-group-field/), [Jira REST examples – custom fields](https://developer.atlassian.com/server/jira/platform/jira-rest-api-examples/).

## Nâng cấp V1.13.0

- Nút **Tổng hợp** thay **Kiểm tra & lập kế hoạch** trên PC và thanh công cụ mobile. Kiểm tra dung lượng, trùng lịch và quyền trước khi ghi vẫn hoạt động.
- Xem **tuần / tháng**, chọn ngày trong kỳ, chuyển kỳ, về kỳ hiện tại và lọc dự án.
- Ba chỉ số **Giờ thường / Overtime / Tổng giờ**; cập nhật lại sau tạo, sửa và xóa worklog trong app. Bấm ↻ để đọc lại thay đổi thực hiện trực tiếp trên Jira.
- Biểu đồ **Phân bổ theo dự án** tách giờ thường, OT và giờ chưa xác nhận; biểu đồ **Phân bổ theo Sub-task Type** hiển thị tổng giờ và tỷ trọng.
- Bấm một thanh biểu đồ để xem worklog trong nhóm, sau đó mở chi tiết để sửa ngày, giờ, thời lượng, mô tả, Overtime hoặc xóa bằng giao diện hiện có.
- Tiến độ giờ thường không cộng Overtime, cả trong màn hình Tổng hợp, dashboard và tiêu đề lịch tuần.
- Không thêm bảng Theo ngày, xếp hạng task hay báo cáo OT riêng.

## Quy tắc số liệu

1. Chỉ lấy worklog của tài khoản đăng nhập; ngày dựa trên thời điểm bắt đầu quy về **Asia/Ho_Chi_Minh**. Worklog qua đêm được tính vào ngày bắt đầu, cùng quy tắc lịch hiện có.
2. Cộng `timeSpentSeconds` của worklog trong kỳ, không lấy `timespent` tích lũy trên issue. Khử trùng theo issue key và worklog ID; giữ chính xác giây khi thống kê.
3. Overtime chỉ dựa vào checkbox WorklogPRO đã đọc được. Không suy đoán từ giờ làm, phần vượt 8h hoặc marker cũ trong mô tả. Khi chưa đọc được checkbox, hiển thị **giờ chưa xác nhận**, không tính vào giờ thường/OT. Tổng giờ và phân bổ theo loại vẫn gồm phần đó.
4. **Sub-task Type** là custom field riêng trên Jira, **khác** `fields.issuetype` (Type: Sub-task). App tự tìm trường có tên Sub-task Type bằng `GET /rest/api/2/field`, yêu cầu field ID đó trong metadata issue và đọc giá trị `{id, value}`. Ví dụ: Testing, Supporting, Developing, Review Document, Meeting… Gộp theo field ID + option ID và **cộng giây worklog**, không đếm số task. Một task có nhiều worklog thì cộng các worklog trong kỳ; tỷ trọng = giờ nhóm / tổng giờ lọc. Không suy đoán theo summary/mô tả. Trường trả null/None (chưa chọn option) vào **Chưa phân loại**; không đọc được trường/metadata vào **Chưa xác định**; issue không phải sub-task vào **Task khác**. Không sửa dữ liệu Jira.
5. Mục tiêu cá nhân: **8h/ngày T2–T6**, tuần 40h; tháng tính số ngày T2–T6 thực tế. Chưa trừ ngày lễ/nghỉ phép. Mỗi ngày tối đa 8h được ghi nhận vào tiến độ kỳ, không dùng giờ dư/ngày cuối tuần để bù ngày khác. Bộ lọc dự án chỉ đổi KPI, biểu đồ và chi tiết, không thay mục tiêu cá nhân toàn dự án. Thông báo thiếu giờ chỉ xét ngày đến hôm nay, không nhắc ngày tương lai; dữ liệu chưa đủ thì không kết luận thiếu.
6. Thống kê tuần/tháng chia khoảng 3 ngày, tối đa hai yêu cầu đồng thời để giảm ảnh hưởng giới hạn thời gian WorklogPRO. Jira trả ít bản ghi hơn yêu cầu vẫn được đọc tiếp đến đủ `total`. Giới hạn khám phá 2.000 issue/khoảng thống kê, lỗi metadata, issue bị chặn hoặc OT chưa xác nhận đều được báo **tạm tính**. Không âm thầm coi giới hạn là kết quả đầy đủ.
7. Cache trình duyệt ngắn hạn 20 giây, tách phạm vi thống kê/lịch; tạo/sửa/xóa làm mất hiệu lực cache. Yêu cầu cũ không ghi đè kỳ mới hoặc phiên đăng nhập mới. Không lưu báo cáo hay mật khẩu vào database mới.

## Cập nhật từ V1.12.1

1. Giải nén, dùng **nội dung bên trong thư mục `Quick-Jira-Log-V1.16.0`** làm root repository; không đẩy cả ZIP hoặc lồng thêm thư mục.
2. Push GitHub rồi deploy project Vercel hiện có. Framework **Other**, không Build Command; Node.js **24.x**, giữ `vercel.json`.
3. Giữ `APP_SESSION_SECRET` và các biến môi trường đang dùng. Không cần token hay dịch vụ mới. Chỉ cấu hình `JIRA_SUBTASK_TYPE_FIELD_ID` nếu tự nhận diện trường không xác định được đúng một kết quả.
4. Sau deploy, chọn **Cập nhật** trong PWA hoặc tải lại trang để badge/footer hiện **V1.15.4**.
5. Mở **Tổng hợp**, đối chiếu một tuần và một tháng với Jira, sau đó thử sửa một worklog và xác nhận tổng được tải lại.

## Kiểm thử và giới hạn xác minh

`npm test` chạy logic/API với Jira giả lập. `npm run test:ui` chạy Playwright/Chromium; hướng dẫn và phạm vi trong `TESTING.md`. Không dùng tài khoản hoặc ghi lên Jira thật trong phiên phát triển này; chưa xác minh trên Vercel thật hay Safari/iPhone vật lý.

## Nền tảng V1.12.1 được giữ lại

© 2026 HuyVo. All rights reserved.

## Bản vá lỗi GET mở form HTTP 403

V1.12.0 dùng GET `/secure/WPCreateWorklogOnIssueWithWorkLogAction.jspa` để mở form, trong khi đường này là action lưu POST. Đây là điểm tích hợp sai trong app. Nguồn tài nguyên chính thức của WorklogPRO 4.25.9-jira11 (`js/WorklogPRO_IssueTabPanelDynamic.js`, các template timesheet/calendar) dùng **GET `WPCreateWorklogOnIssueWithWorkLogAction!update.jspa?worklogId=...&atl_token=...`** khi mở sửa; form trả về vẫn dùng action POST `.jspa`.

V1.12.1 thực hiện ba bước riêng:

1. GET `/browse/{issueKey}` bằng cùng phiên Jira, giữ cookie trả về và đọc token đầy đủ từ `WP_atl_token`, meta `ajs-atl-token`/`atlassian-token`/`atl-token` hoặc edit link native.
2. GET action **`!update.jspa`**, kèm worklog ID, token mới, tham số dialog và header AJAX. Parse đúng form/worklog/issue; lấy token lưu từ chính form trả về.
3. POST `.jspa` một lần để lưu, rồi GET worklog để xác nhận dữ liệu như V1.12.0.

Không còn GET vào action lưu; không tự gửi POST mở form, không lặp write sau lỗi chưa rõ kết quả. Nếu bước đọc trang issue/token thất bại, app dừng trước khi lưu và hiển thị đúng bước. Lỗi còn có tín hiệu anonymous/XSRF khi Jira trả về; query token, cookie và HTML gốc không xuất hiện trong Chi tiết lỗi.

Đã kiểm tra nguồn tài nguyên plugin công khai và request/response Boss cung cấp. **Chưa đăng nhập Jira thực tế của Boss**, nên phiên bản plugin đang cài, cookie/session, proxy và khả năng lấy token từ trang issue cần đối soát sau deploy. Nếu vẫn bị chặn, cần request **mở** popup trên Jira gốc (khác request POST lưu đã cung cấp), không suy rằng thiếu quyền chỉ từ HTTP 403.

## Chức năng Overtime và tạo worklog

- **Sửa Overtime bằng form WorklogPRO gốc** `/secure/WPCreateWorklogOnIssueWithWorkLogAction.jspa`, thay cho REST PUT bị từ chối 403 trên hệ thống đã đối chiếu. Backend đọc form của đúng worklog, lấy token mới, giữ cookie Jira/XSRF và các trường/thuộc tính khác; không chép token từ ảnh hoặc bỏ qua quyền Jira.
- **Log mới có lựa chọn Overtime cho từng sub-task**, cả log đơn và Log tất cả. Ngày đủ 8h thường vẫn tạo được OT. Không tự chuyển giờ vượt 8h sang OT.
- Giờ thường: 08:00–12:00, 13:30–17:30; tối đa 8h. OT ngày thường: 17:30–23:59; OT Thứ 7/CN theo hai khung ban ngày. Tùy chọn **Xếp từ giờ** đặt giờ sớm nhất; để trống để tự xếp, nếu bị bận sẽ xếp tiếp sau đó. Mọi loại vẫn kiểm tra trùng lịch.
- Ví dụ đã có 8h thường, chọn sub-task 2h + Overtime: app xếp 17:30–19:30 nếu trống; tổng thực tế 10h gồm 8h thường và 2h OT. Batch có thể trộn dòng thường/OT; tự động phân bổ 8h chỉ tác động dòng thường.
- Luồng tạo OT gồm tạo worklog Jira, đồng bộ checkbox native rồi GET đọc lại. Chỉ hoàn tất khi đã xác nhận OT. Nếu đồng bộ lỗi, hoàn tác **chỉ những worklog vừa tạo trong yêu cầu**; nếu hoàn tác chưa hết, báo worklog ID và yêu cầu kiểm tra Jira trước khi log lại. Không âm thầm giữ worklog thiếu nhãn OT rồi báo thành công.
- **Sửa ngày, giờ, thời lượng, mô tả** vẫn qua Jira core khi không đổi OT. Nếu core trả 403 rõ ràng, app thử form native và giữ nguyên trạng thái OT đã đọc được. Không chuyển sang provider khác sau timeout/5xx có thể đã ghi.
- Đổi OT cùng thông tin khác được gửi trong một form. Bật/tắt OT trên worklog cũ không tự dời giờ. Có nút Giữ nguyên Overtime để bỏ thay đổi công tắc đang nháp.
- Đọc lại bằng `/rest/com.deniz.jira.worklog/latest/worklog?id=...`, tìm đúng worklog trong projects/issues/workLogs. So sánh OT, ngày giờ, thời lượng, mô tả, tác giả và các thuộc tính khác. HTTP 200 đơn lẻ không được coi là thành công. Không tự retry POST; mất phản hồi hoặc dữ liệu chưa khớp được báo chưa xác định kết quả.

### Cập nhật

Giữ cấu hình Vercel và `APP_SESSION_SECRET` hiện có. Deploy source, cập nhật PWA/tải lại để đầu trang và footer hiện **V1.15.4**. Không cần database hay token Jira mới. Đăng nhập lại nếu phiên Jira đã hết hạn.

### Cấu hình và giới hạn

Mặc định tìm thuộc tính BOOL tên Over Time / Over Time? / Overtime qua WorklogPRO. Trên hệ thống đã đối chiếu, ID là **1**; có thể đặt `WORKLOGPRO_OVERTIME_ATTRIBUTE_ID=1` trên Vercel khi cần cố định mapping hoặc `/attr` bị hạn chế. Cấu hình ID không cấp thêm quyền.

Form native lấy từ Jira trong mỗi lần sửa; action cùng origin và đường dẫn được kiểm tra, đúng issue/worklog, có token, checkbox OT đang cho sửa. Cookie và token chỉ dùng ở backend, không trả ra giao diện/log. Phiên Jira và Basic riêng WorklogPRO giữ trong cookie app mã hóa như bản trước.

Luồng form phụ thuộc phiên bản WorklogPRO. Nếu cấu trúc form thay đổi hoặc quyền/kỳ chấm công không cho sửa, app báo lỗi thay vì đoán và ghi. Form quan sát được chỉ hỗ trợ thời gian tới phút: app từ chối sửa OT bằng form với worklog có giây lẻ để không âm thầm làm tròn; sửa trực tiếp Jira cho trường hợp đặc biệt đó. Chỉnh mô tả qua core vẫn giữ giây.

Chưa đăng nhập hoặc ghi lên Jira thật trong quá trình phát triển; kiểm thử dùng phản hồi giả lập theo ảnh/payload Boss cung cấp. Cần đối soát một worklog thực tế sau deploy. Xem `TESTING.md`.

### Worklog từ bản cũ

Lịch đọc OT từ thuộc tính WorklogPRO thật, không suy từ `[Quick Jira Log: Overtime]`, giờ bắt đầu hay ngày cuối tuần. Nhãn cũ được ẩn khỏi mô tả và dọn khi lưu thành công; không tự chuyển hàng loạt dữ liệu.

## Các cải tiến V1.11.7 được giữ

- Màu dự án chọn ngẫu nhiên từ nhiều họ màu dịu, **không bắt buộc xanh lá** hoặc ưu tiên riêng một màu. Nền, KEY và viền có độ tương phản phù hợp cho Sáng/Tối; vàng nhạt vẫn dành riêng cho OT.
- Cấp lại bảng màu khi mở lịch, Làm mới hoặc tắt/bật icon màu; tránh hue vừa dùng, ưu tiên các họ màu cách nhau. Cùng dự án giữ cùng màu trong lần xem; đổi theme/sửa worklog không đổi màu giữa thao tác.
- Bỏ gạch ngang đánh dấu ngày đang chọn. Tiêu đề vẫn đổi nền; thanh tiến trình giờ log của từng ngày và màu xanh khi đủ mục tiêu vẫn giữ.
- Thêm **Lưu đăng nhập**: chỉ ghi username/password sau khi Jira xác nhận đăng nhập thành công. Sau đăng xuất/hết phiên, hoặc mở lại app khi chưa có phiên, điền lại hai trường để người dùng bấm Đăng nhập; không tự đăng nhập.
- Bản lưu chỉ trên trình duyệt/thiết bị hiện tại; mật khẩu vẫn được che. Bỏ chọn ô để xóa bản lưu của app. Không ghi đè thông tin đang nhập khi việc đọc bộ nhớ trả về chậm; đăng nhập lỗi không thay bản lưu thành công trước đó.
- Giữ tiến trình không ETA, chỉnh Overtime từ lịch, màu OT cố định, sheet cao hết vùng xem/kéo xuống để đóng và input gọn trong khung.

### Lưu đăng nhập trên thiết bị

Username và password được mã hóa AES-GCM với IV ngẫu nhiên, lưu trong IndexedDB cùng CryptoKey không cho export. Không ghi mật khẩu dạng rõ vào localStorage/sessionStorage. Cơ chế này mã hóa dữ liệu lưu trữ; JavaScript cùng nguồn của app vẫn có thể dùng khóa để giải mã và điền form. Bản lưu tách biệt với cookie phiên Jira và không được gửi cho đến khi người dùng bấm Đăng nhập.

Bỏ chọn **Lưu đăng nhập** xóa bản lưu của app; trình quản lý mật khẩu của trình duyệt là chức năng độc lập. Xóa dữ liệu website hoặc đổi trình duyệt/thiết bị sẽ không còn bản lưu. Nếu trình duyệt không hỗ trợ Web Crypto/IndexedDB, ô lưu bị vô hiệu hóa và vẫn đăng nhập thủ công được. Nếu bộ nhớ không ghi được, app báo rõ nhưng không làm thất bại phiên Jira đã đăng nhập thành công. Không thay đổi cookie phiên, xác thực server hay cơ chế CAPTCHA.

## Logwork và giao diện hiện tại

- **Có công tắc Overtime khi tạo**, ở cả log đơn và từng dòng Log tất cả; cũng có thể chỉnh lại từ block lịch.
- Sửa lỗi nhầm Overtime thành custom field của issue Jira. App không tìm field Overtime, không gọi editmeta và không cập nhật trạng thái của toàn issue nữa.
- **OT đọc/ghi vào checkbox Over Time? của WorklogPRO trên Jira**, riêng cho từng worklog. Tạo worklog đơn/Bulk có thể chọn thường/OT và đồng bộ checkbox native.
- Popup tiến trình log đơn/Bulk nằm giữa màn hình, nền phía sau tối/mờ, giữ phần trăm/bước xử lý theo phản hồi thật và thời gian đã chạy. Đang xử lý thì không đóng bằng Escape/nền; hoàn tất/lỗi có nút đóng. Thành công tự đóng sau 4,5 giây; lỗi giữ lại để đọc.
- Sheet log đơn và Log tất cả dùng hết chiều cao viewport có thể sử dụng, thích ứng bàn phím/vùng an toàn. Kéo xuống ở thanh kéo hoặc vùng tiêu đề để đóng; vuốt ngắn thì trở về vị trí cũ. Giữ cuộn nội dung và thao tác ngày/nút bấm.
- Sheet sửa worklog cũng có thể kéo tiêu đề xuống để đóng trên mobile.
- Các input, textarea, date/time picker được giới hạn trong khung, grid không bị kéo giãn bởi kích thước nội tại của picker.
- Bảng màu dự án dùng tông dịu, cấp lại ngẫu nhiên theo mỗi lần mở/làm mới; giữ lựa chọn bật/tắt. Vàng nhạt chỉ dành cho OT.

### Cách đánh dấu Overtime sau khi log

1. Mở lịch để chỉnh một worklog đã log; khi tạo mới có thể chọn OT ngay trong form log.
2. Mở **Worklog đã log**, bấm block cần đánh dấu.
3. Chọn **Overtime**, bấm **Lưu chỉnh sửa**. Chỉ checkbox của worklog đang sửa được cập nhật; các worklog khác cùng issue không đổi.
4. Bỏ chọn rồi lưu để bỏ phân loại OT. Đóng/kéo sheet xuống khi chưa lưu sẽ bỏ các chỉnh sửa nháp.

Sau khi app báo thành công, mở lại worklog trên Jira/WorklogPRO để đối soát checkbox **Over Time?**. Worklog cũ chỉ có nhãn mô tả sẽ không tự được chuyển thành OT: bấm block, chọn Overtime và lưu một lần. Khi thành công, nhãn cũ được dọn khỏi mô tả của worklog đang sửa.

Bật/tắt OT chỉ là phân loại, **không tự đổi ngày, giờ bắt đầu, thời lượng hay tổng giờ đã log**. Nếu cần dời block, sửa Giờ bắt đầu; vẫn kiểm tra trùng giờ và khung giờ hợp lệ. Log mới giữ giới hạn giờ thường 8h/ngày và cơ chế phân bổ cũ, không tự chuyển phần vượt 8h sang OT. Chọn OT rõ ràng để app xếp riêng ngoài khung giờ thường.

Màu vàng chỉ phản ánh OT đã đọc được từ WorklogPRO. Không suy OT từ giờ 17:30, custom field issue hoặc nhãn mô tả cũ. Nếu không đọc được thuộc tính, app hiển thị cảnh báo và công tắc ở trạng thái chưa xác định; lưu khi chưa chọn công tắc sẽ giữ giá trị vừa đọc lại trên Jira.

## Triển khai nhanh

Giải nén ZIP, dùng **nội dung bên trong `Quick-Jira-Log-V1.16.0`** làm root repository. Push GitHub rồi import repository vào Vercel. Chọn Framework **Other**, không cần Build Command, giữ root và output mặc định. Thiết lập biến môi trường theo `.env.example` và phần hướng dẫn bên dưới; không commit `.env` hoặc mật khẩu.

App dùng Node.js 24.x và API Vercel hiện có. Bản nâng cấp này không cần đổi database hoặc thêm dịch vụ. Nếu đang dùng bản cũ, sau deploy hãy chọn **Cập nhật** trong PWA hoặc tải lại trang. Phiên bản trên đầu trang và footer phải là **V1.15.4**.

Đã kiểm tra bằng dữ liệu Jira giả lập; **chưa đăng nhập/ghi giờ lên Jira thật và chưa kiểm tra trên iPhone Safari vật lý**. Xem `TESTING.md` để biết phạm vi, cách chạy và giới hạn.

Bảng màu có 52 swatch dịu thuộc 13 họ màu; không dùng dải vàng OT. Ưu tiên hue chưa dùng và cách ít nhất 40° với màu đang có khi còn lựa chọn, không ép dùng xanh lá. Khi có nhiều dự án, độ tách biệt giảm; vượt 52 dự án có thể lặp màu. KEY/tên dự án vẫn là thông tin nhận diện chính. Các thiết bị có thể cấp màu khác nhau; phân loại OT vẫn đọc từ worklog trên Jira.

## 1. Lịch Tuần / Tháng

Mở **Worklog đã log** để vào thẳng tuần hiện tại; chọn **Tuần** hoặc **Tháng** để đổi cách xem. Trên mobile, bấm icon tùy chọn cạnh tiêu đề để chuyển sang Danh sách.

### Lịch tuần

- Hiển thị T2–T6, trục giờ ở bên trái. Phần đầu mỗi ngày có **[giờ đã log] / 8h** và thanh mức hoàn thành.
- Tổng tuần nằm phía trên lưới, cùng hàng nút Tuần/Tháng trên desktop; mobile đặt tổng bên phải Tuần/Tháng để tiết kiệm diện tích: **[giờ đã log] / 40h**, kèm số giờ còn thiếu.
- Bấm **Hiện T7/CN** để xem thêm cuối tuần. Giờ cuối tuần hiển thị riêng và không cộng vào mục tiêu T2–T6.
- Mỗi worklog Jira là một block riêng, bám đúng giờ bắt đầu và thời lượng. Ở chế độ thường, 1 phút tương ứng 1 CSS pixel: block 30 phút cao 30px, 1 giờ cao 60px và 2 giờ cao 120px. Fullscreen có thể giãn đồng đều theo chiều cao màn hình; tỷ lệ 1h/2h vẫn là 1:2.
- Khoảng nghỉ trưa vẫn chiếm đúng khoảng trống trên trục giờ; không rút ngắn trục thời gian.
- Nếu có worklog trùng thời gian từ Jira, các block được chia cột trong ngày để có thể bấm từng worklog.
- Bấm block để mở popup PC hoặc bottom sheet mobile, chỉnh sửa/xóa tại đó. Lịch tuần không có danh sách chi tiết bên dưới; bấm tiêu đề ngày chỉ đổi ngày đang chọn.
- Có nút tuần trước/tuần sau và Hôm nay. Tuần giao tháng hoặc năm được tính theo ngày Thứ 2, không giới hạn trong một tháng.
- Trên điện thoại, cuộn ngang trong lưới để xem đủ ngày. Tiêu đề ngày được giữ ở đầu vùng cuộn lịch.

### Lịch tháng

- Giữ lịch tháng từ T2 đến CN, tổng thời lượng và số worklog trong từng ô ngày.
- Bấm ngày để xem danh sách worklog bên dưới, bấm worklog mở popup PC/bottom sheet mobile để sửa/xóa.
- Bộ lọc KEY chỉ áp dụng ở Danh sách; Lịch tải tất cả worklog trong kỳ đang xem.
- Trên lịch tuần, lưới mặc định chỉ có T2–T6. Số worklog trong dòng tóm tắt chỉ đếm những ngày đang hiển thị; tổng mục tiêu 40h vẫn chỉ tính T2–T6.

## 2. Dashboard hôm nay và tuần này

Hai thẻ hiển thị ngay dưới trạng thái đăng nhập:

| Thẻ | Nội dung |
|---|---|
| Hôm nay | Tổng worklog hôm nay / 8h, số giờ cần log thêm |
| Tuần này | Tổng worklog T2–T6 / 40h, số giờ cần log thêm trong tuần |

Thời lượng hiển thị gọn, ví dụ **3h 30m**, **30m**, **33h**; tổng bằng 0 hiện **—**. Giờ còn thiếu không âm; khi vượt mục tiêu, hiển thị đã đủ và số giờ vượt.

Quy tắc tính:

- Ngày hiện tại và tuần được xác định theo **Asia/Ho_Chi_Minh**.
- Tuần bắt đầu T2. Mục tiêu cố định 8h/ngày làm việc, 40h/T2–T6, chưa trừ lễ/phép.
- Tổng là số phút của các worklog thực tế của tài khoản đang đăng nhập. Worklog ngoài giờ nhưng bắt đầu trong T2–T6 vẫn nằm trong tổng ngày/tuần; đây là tổng worklog, không phải số giờ chấm công hoặc tổng giờ thường riêng.
- T7/CN theo dõi riêng; dashboard ngày cuối tuần không đặt mục tiêu 8h.
- Nếu dữ liệu tải thiếu, số tổng được ghi tạm tính và không kết luận chính xác số giờ còn thiếu. Nếu tải lỗi, hiển thị dấu — thay vì số 0.
- Dashboard tải khi đăng nhập, có nút cập nhật, tải lại sau log/sửa/xóa và khi quay lại app sau thời gian chờ. Trong lúc app đang mở, có kiểm tra đổi ngày theo múi giờ Việt Nam.

Ví dụ: Hôm nay 3h 30m → cần log thêm 4h 30m. Tuần đã log 33h → cần thêm 7h. Nếu cuối tuần đã log 2h, dòng T7/CN hiển thị 2h riêng.

## 3. Tiến trình log

Áp dụng cho **Logwork**, **Log & Next** và **Log tất cả**. Sau khi xác nhận, app hiển thị:

- Thanh tiến trình và phần trăm.
- Bước xử lý hiện tại: đọc task → kiểm tra giờ trống/OT → ghi worklog → cập nhật trạng thái → hoàn tất.
- Thời gian đã chạy.

Cách hoạt động:

- Server truyền tiến độ qua NDJSON trong chính POST đang ghi. Không cần function polling hoặc Redis riêng cho tiến trình.
- % là mức hoàn thành theo các giai đoạn có trọng số, không phải % thời gian cam kết. Giai đoạn ghi worklog cập nhật theo số worklog đã nhận kết quả tạo thành công.
- Client chỉ cho 100% sau khi đọc được kết quả cuối cùng thành công. Không dùng timer tự tăng % khi server chưa xác nhận.
- Chỉ hiển thị thời gian đã chạy, không đoán số giây còn lại hoặc giờ hoàn thành.
- Khi lỗi, thanh dừng trước 100% và hiển thị lý do. Khi mất phản hồi cuối, thông báo **chưa xác định kết quả** và yêu cầu kiểm tra lịch sử trước khi gửi lại; không tự retry POST.
- Đóng form hoặc mất kết nối không đồng nghĩa thao tác server đã hủy. Hãy đối soát Jira/lịch sử nếu kết quả chưa xác định.
- Nếu lớp proxy/hosting đệm dữ liệu, cập nhật có thể về theo đợt. Kết quả JSON cũ vẫn được hỗ trợ, và app không tạo % giả để bù việc thiếu stream.

Đối chiếu nền tảng: https://vercel.com/docs/functions/streaming-functions và https://vercel.com/kb/guide/ship-a-express-app-on-vercel . Vercel Function Node dùng res.write/res.end để stream; source vẫn giữ API index duy nhất và maxDuration 60 giây hiện tại.

## 4. Các tiện ích V1.9.0 được giữ lại

- Mũi tên tăng/giảm 30 phút ở Log đơn, Bulk và sửa worklog; ArrowUp/ArrowDown khi đang ở ô giờ.
- Preset 1h → tăng → 1h 30m → tăng → 2h. Nút bấm giới hạn 30m–16h; nhập tay định dạng hợp lệ vẫn được hỗ trợ.
- Icon hiện/ẩn mật khẩu.
- Cửa sổ Worklog đã log cao hơn, hỗ trợ sáng/tối và mobile.
- Guard giờ thường/OT/overlap, xác nhận trước log, log muộn, cache và idempotency theo cấu hình đã có.

## 5. Yêu cầu chạy

- Node.js 24.x (đã khai báo trong package.json).
- Server/Vercel có thể truy cập Jira được cấu hình trong `lib/config.js`.
- Tài khoản Jira có quyền đọc issue/worklog; quyền ghi/sửa/xóa và chuyển trạng thái theo cấu hình Jira.
- Không cần cài thêm thư viện runtime hoặc database cho các chức năng V1.10.0.

## 6. Triển khai Vercel

1. Giải nén ZIP, mở thư mục `Quick-Jira-Log-V1.16.0` (thư mục này chứa package.json, index.html và vercel.json).
2. Đưa source trong thư mục đó lên repository GitHub của app.
3. Trong Vercel, import repository hoặc cập nhật project đang liên kết repository.
4. Nếu repository chứa thêm thư mục cha, đặt **Root Directory** trỏ tới thư mục chứa package.json của app.
5. Framework Preset: **Other**. Build Command để trống. Output Directory dùng mặc định/root của project, không chọn `dist` vì source không có bước build.
6. Node.js Version: **24.x**.
7. Cấu hình biến môi trường bên dưới rồi redeploy.
8. Mở app, kiểm tra footer V1.12.1. Nếu đã cài PWA, bấm **CẬP NHẬT** khi xuất hiện banner bản mới; có thể đóng/mở lại app sau khi cập nhật.

### Biến môi trường

Sao chép tên biến từ `.env.example`; không đưa giá trị thật vào Git.

```env
APP_SESSION_SECRET=<chuoi-bi-mat-it-nhat-32-ky-tu>
SESSION_MAX_AGE_SECONDS=43200
```

`APP_SESSION_SECRET` là bắt buộc. Giữ nguyên secret khi nâng cấp nếu muốn các phiên hiện tại tiếp tục đọc được. Đổi secret làm các phiên cũ không còn hợp lệ.

Redis/KV tùy chọn, được kế thừa từ V1.8.0:

```env
UPSTASH_REDIS_REST_URL=<url>
UPSTASH_REDIS_REST_TOKEN=<token>
```

Hoặc dùng `KV_REST_API_URL` / `KV_REST_API_TOKEN`. Khi đã cấu hình nhưng store lỗi, thao tác ghi dùng cơ chế fail closed hiện có. Khi không cấu hình, bảo vệ in-memory chỉ có phạm vi instance.

API vẫn gom trong `api/index.js`. File `vercel.json` đã cấu hình thời gian tối đa 60 giây cho function này.

## 7. Kiểm tra

```bash
node --version
npm test
```

Bộ test có các kiểm tra V1.8/V1.9 và V1.10.0:

- Biên tuần qua tháng/năm, định dạng Xh Ym, mục tiêu ngày/tuần và giờ cuối tuần.
- Vị trí, thời lượng và cột của các block trùng giờ.
- HTTP stream thực qua Node server cục bộ: log đơn/Bulk, lỗi không có 100%, replay idempotent và tương thích JSON.
- API lịch sử lọc tác giả/ngày theo giờ Việt Nam.

Các test dùng Jira giả lập, không ghi vào hệ thống Jira thật. Kết quả kiểm tra giao diện mô phỏng được ghi tại TESTING.md.

## 8. Giới hạn và kiểm tra sau triển khai

- Lịch và dashboard phụ thuộc quyền đọc và chỉ mục Jira; giữ giới hạn 500 issue ứng viên/lần tải. Nếu thiếu dữ liệu sẽ có cảnh báo.
- Cache kết quả ngày kế thừa cơ chế server cũ. Khoảng tuần/tháng dùng cache client ngắn 20 giây; cache xóa sau ghi/sửa/xóa trong app.
- Lưới thời gian giới hạn trong 00:00–24:00 của ngày bắt đầu. Worklog nhập tay trực tiếp trong Jira mà kéo qua nửa đêm có thể bị cắt tại mép lưới; tổng thời lượng và form chi tiết vẫn giữ dữ liệu thật. Luồng log hiện có trong app xếp trong các khung giờ cùng ngày.
- Block rất ngắn có thể không đủ chỗ hiển thị mô tả; title, nhãn trợ năng và danh sách ngày vẫn cho đọc/mở chi tiết.
- Thời gian đã chạy là thời lượng thực tế của yêu cầu; tốc độ xử lý phụ thuộc Jira và hosting.
- Chưa deploy production hoặc xác minh Safari trên iPhone vật lý trong lần phát triển này.
- Sau deploy, kiểm tra footer V1.12.1, cập nhật PWA, đối chiếu tổng hôm nay/tuần với Jira; thử tăng giờ, log đơn/Bulk, sửa/xóa từ block và theo dõi tiến trình trên mạng thực tế.

Xem thêm CHANGELOG.md và ROADMAP.md.
# V1.19.4 — Không gian lịch PC gọn hơn

Ở chế độ thường trên màn hình từ 900px, phần tiêu đề và toolbar gọn hơn, điều hướng nằm sát kỳ xem, thông tin và hướng dẫn cùng hàng. Tiêu đề ngày đặt tổng giờ cạnh ngày để lịch bắt đầu cao hơn. Màn hình 900–1199px tự chia toolbar thành hai hàng.

Đóng gói sẵn cho Vercel; sử dụng cấu hình triển khai đang có. Stylesheet mới được lưu offline cùng phiên bản service worker 1.19.4.

# V1.19.3 — Thẻ thông tin kéo lịch thông minh

Thẻ thông tin né toàn bộ vùng xem trước, ưu tiên phía đối diện hướng kéo và không ra ngoài khung lịch. Nếu thiếu chỗ, thẻ thu gọn hoặc tạm ẩn; nhãn giờ tại điểm đến vẫn hiển thị. Không thay đổi luồng lưu Jira.

