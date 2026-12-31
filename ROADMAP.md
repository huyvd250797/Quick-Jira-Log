# Roadmap hiện tại

| Phiên bản | Trạng thái | Phạm vi |
| --- | --- | --- |
| V1.50.23 | Đã bàn giao | Tải đủ mới hiện, đọc trực tiếp, OT nhanh |
| V1.50.24 | Hoàn thành source và kiểm thử local | Chọn nguồn nhanh hợp lệ, hủy nguồn chậm, cache lịch sử task, tháng sang tuần không đọc lại |
| V1.50.25 | Đề xuất, chưa triển khai | Chẩn đoán thời gian từng bước theo tài khoản để đối chiếu production |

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

# Roadmap hiện tại

| Phiên bản | Trạng thái | Phạm vi |
| --- | --- | --- |
| V1.50.22 | Đã bàn giao | Lịch tháng, phân trang đầy đủ, OT, retry/stop |
| V1.50.23 | Hoàn thành source và kiểm thử local | Ưu tiên đường đọc cũ, bỏ chia nhỏ bắt buộc, tối ưu OT, tải xong mới hiện lịch |
| V1.50.24 | Đề xuất, chưa triển khai | Đo thời gian từng chặng đọc lịch để chẩn đoán theo tài khoản |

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

# Roadmap hiện tại

| Phiên bản | Mục tiêu | Chức năng/kỹ thuật | Điều kiện hoàn thành | Phụ thuộc/trạng thái |
| --- | --- | --- | --- | --- |
| V1.50.21 | Tự về mặc định, toggle chung | Lịch cá nhân và HuyVD | Ngoài lịch về mặc định | Đã bàn giao |
| V1.50.22 | Lịch nhanh và rõ dữ liệu | Timesheet nhanh, fallback chia khoảng, cache/retry/stop, lưới tháng/OT/check tròn, nhãn ngày nghỉ sáng/chiều | Chỉ hiện đủ dữ liệu; PC/mobile; không khóa sót; không đổi giờ/ghi Jira | Hoàn thành source và kiểm thử local trên V1.50.21 |
| V1.50.23 | Tra cứu worklog trong lịch | Đề xuất lọc từ khóa/dự án, giữ đúng tổng và kỳ | Chưa chốt | Đề xuất, chưa triển khai |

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
