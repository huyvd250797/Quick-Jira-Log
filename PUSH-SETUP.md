# V1.46.0 — Dashboard

Nâng từ V1.45.2: không cần migration mới. Giữ database, lịch công ty, VAPID và cron. Bản này không thay lịch thông báo. Chỉ deploy source và cập nhật app/PWA.

---

# V1.45.1 — giao diện modal

Nâng từ V1.45.0: không cần migration mới, giữ nguyên cấu hình Supabase/VAPID/cron và lịch công ty. Chỉ deploy source mới. Phần bên dưới là lịch sử cài đặt push/lịch công ty.

---

# Cập nhật V1.45.0

Với app đang chạy V1.44.2: chỉ chạy **008_company_work_calendar.sql** trước deploy source mới; nếu đã áp dụng Unicode repair 007 thì giữ nguyên, 008 tiếp nối và cũng dùng ASCII Unicode. Không chạy lại các migration cũ bên dưới. Giữ tất cả VAPID, subscriptions, vault và cron mỗi phút.

Thêm biến Vercel `APP_ADMIN_JIRA_USERS=HuyVD`, redeploy. Supabase calendar dùng cùng key server nhưng không phụ thuộc bật/tắt push. Lịch tuần/tháng nay theo ngày làm việc cuối tuần T2–CN/tháng, ngày nghỉ không nhắc; 21:00 cùng ngày chốt tháng cho mọi thiết bị bật. Xem README V1.45.0 để cấu hình lịch và kiểm tra đầy đủ.

Phần bên dưới là hướng dẫn cài lần đầu/lịch sử; app cài lần đầu cần 001 → 002 (cron) → 003 → 004 → 006 → 008. Bỏ 005 vì 006 đã gồm cấu trúc đó. 007 không bắt buộc khi cài mới vì 008 đã sửa các hàm/nội dung thông báo bằng Unicode an toàn.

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

# V1.43.2 — Reset cuộn Cài đặt

Không cần migration mới từ V1.43.1. Giữ cấu hình/cron/VAPID và deploy source mới. Từ modal bật thông báo, Cài đặt cuộn về đầu để thấy rõ hàng nhận thông báo. Lịch nhắc/ngày/tuần/tháng và nội dung ưu tiên không đổi.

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

# Nâng cấp giao diện V1.42.2

Không cần migration mới từ V1.42.1. Giữ VAPID, biến môi trường, Supabase, Vault và Cron. Deploy source rồi cập nhật PWA.

Cài đặt hiển thị một hàng Nhận thông báo trên thiết bị này → Gửi thử → công tắc. Bấm bật trượt ngay, mờ/khóa trong lúc xử lý; chỉ sau đăng ký thành công mới hiện toast Đã bật thông báo trên thiết bị này. Lỗi trả về tắt và toast lý do. Màu bật theo màu nút chủ đề app. Không cần đăng ký lại thiết bị đã bật.

---

# Nâng cấp giao diện V1.42.1

Không cần chạy migration mới nếu đã cài V1.42.0. Giữ nguyên môi trường, VAPID, Vault và Cron; deploy source mới và cập nhật PWA.

Trong Cài đặt dùng một công tắc **Nhận thông báo trên thiết bị này** để bật/tắt, nút **Gửi thử** giữ riêng. Thiết bị chưa bật thấy modal giới thiệu khi đăng nhập vào app; lịch gửi vẫn là 17:30 ngày cuối tháng. Bấm **Bật thông báo ngay** mở Cài đặt và bắt đầu xin quyền/đăng ký; **Hủy bỏ** hoặc Escape bỏ nhắc lại trong phiên tab. Nếu quyền bị chặn hoặc iPhone chưa cài Màn hình chính, vào Cài đặt để xem hướng dẫn; app không tự mở hộp xin quyền ngoài thao tác người dùng.

Hướng dẫn bên dưới dành cho lần cài đặt đầu V1.42.0; không chạy lại migration cũ khi chỉ nâng giao diện lên V1.42.1.

---

# Cấu hình nhắc logwork cuối tháng — V1.42.0

Lịch cố định: **17:30 ngày cuối cùng mỗi tháng, Asia/Ho_Chi_Minh (UTC+7)**. Đây là nhắc chung, kể cả đã log đủ. Không dời sang ngày làm việc; thứ Bảy/Chủ nhật/ngày lễ vẫn gửi. Tác vụ bắt đầu ở phút đến hạn; thời điểm thiết bị hiện thông báo còn phụ thuộc mạng và hệ điều hành.

## 1. Chuẩn bị Supabase

Tạo/dùng một project Supabase đang hoạt động. Không cần Supabase Auth: người dùng vẫn đăng nhập Jira. App chỉ lưu tên tài khoản Jira và đăng ký Web Push, không lưu mật khẩu hoặc cookie Jira vào Supabase.

Trong Supabase SQL Editor, chạy **migrations/001_month_end_push.sql** (file TXT số 01 đính kèm có nội dung giống hệt). Tạo bảng thiết bị/hàng đợi và RPC. RLS bật, role anon/authenticated không được truy cập bảng hoặc RPC này. Chỉ backend dùng secret key có quyền service_role. Đã kiểm tra migration bằng PostgreSQL WASM (PGlite); chưa chạy trên Supabase production.

## 2. Tạo khóa Web Push một lần

Cài Node.js 24.x. Giải nén ZIP, mở terminal trong Quick-Jira-Log:

```sh
npm ci
npm run push:keys
```

Lệnh in VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY và PUSH_CRON_SECRET. Chép các giá trị vào Environment Variables của project Vercel. Không thay cặp VAPID sau khi thiết bị đã đăng ký; nếu cần đổi, thiết bị phải bật/đăng ký lại.

| Biến | Giá trị cần điền | Phạm vi |
| --- | --- | --- |
| APP_PUBLIC_URL | Origin HTTPS thực tế, ví dụ https://your-app.vercel.app, không kèm đường dẫn | Server |
| SUPABASE_URL | Project URL lấy trong Supabase | Server |
| SUPABASE_SECRET_KEY | Secret key dạng sb_secret_… trong Settings → API Keys | Chỉ server |
| SUPABASE_SERVICE_ROLE_KEY | Khóa service_role JWT cũ, chỉ dùng thay thế khi không đặt SUPABASE_SECRET_KEY | Chỉ server |
| VAPID_PUBLIC_KEY | Giá trị lệnh push:keys vừa tạo | Server trả public key cho thiết bị |
| VAPID_PRIVATE_KEY | Giá trị riêng từ lệnh push:keys | Chỉ server |
| VAPID_SUBJECT | mailto:email-quan-tri-thuc-te@tenmien, hoặc HTTPS liên hệ hợp lệ | Server |
| PUSH_CRON_SECRET | Chuỗi ngẫu nhiên từ push:keys, tối thiểu 32 ký tự | Server + Supabase Vault |
| PUSH_REMINDERS_ENABLED | Ban đầu false; chuyển true sau khi cài xong | Server |

Giữ APP_SESSION_SECRET và mọi biến Jira/Redis đang có. Không đưa khóa server vào HTML/JS công khai. Bộ lưu trữ hỗ trợ secret key mới qua apikey header và service_role JWT cũ qua apikey + Bearer.

## 3. Deploy source

Cập nhật repo/project Vercel đang dùng bằng toàn bộ source V1.42.0, gồm API, package.json/lockfile, SW và các file push mới. Không chỉ upload HTML. Cấu hình hiện tại vẫn dùng API Node và frontend tĩnh; không có npm run build riêng. Vercel cài dependencies từ lockfile; giới hạn API hiện tại 60 giây được giữ nguyên.

Đặt PUSH_REMINDERS_ENABLED=false ở lần deploy đầu. Xác nhận footer V1.42.0. Vào Cài đặt sẽ thấy mục Nhắc logwork cuối tháng; thiếu DB/khóa thì hiển thị Chưa cấu hình, không báo đã bật giả.

## 4. Bật tác vụ định kỳ

Trong Supabase Dashboard, mở Vault (bật extension Vault nếu project chưa có). Tạo đúng hai secret, mỗi tên chỉ tạo một bản:

- `qjl_push_app_origin`: cùng origin HTTPS như APP_PUBLIC_URL.
- `qjl_push_cron_secret`: cùng giá trị PUSH_CRON_SECRET ở Vercel.

Sau đó chạy **migrations/002_month_end_push_cron.sql** (TXT số 02). File này bật pg_cron/pg_net và tạo job gọi API mỗi phút; thông tin bí mật được lấy từ Vault, không nhúng trong câu lệnh cron. Job dùng thời gian DB theo múi giờ Việt Nam, nên không cần tự đổi 17:30 sang UTC trong cron.

Vào Vercel đổi PUSH_REMINDERS_ENABLED=true rồi redeploy để áp dụng. Kiểm tra Supabase Cron có job `qjl-month-end-logwork-reminders` đang active. Project phải đang hoạt động, không bị pause; server/DB/cron ngừng hoạt động thì app không thể bảo đảm nhắc đúng lịch.

Tạm dừng toàn bộ nhắc: đặt PUSH_REMINDERS_ENABLED=false rồi redeploy. Hoặc dùng SQL `select cron.unschedule('qjl-month-end-logwork-reminders');` để dừng job. Không xóa bảng khi chỉ muốn tắt lịch. Không cần chạy lại migration 001 sau mỗi lần deploy.

## 5. Đăng ký từng thiết bị và gửi thử

1. Mở app, đăng nhập Jira, cập nhật PWA/SW lên V1.42.0 nếu có popup.
2. Mở Cài đặt → Nhắc logwork cuối tháng → Bật nhận thông báo.
3. Cho phép khi trình duyệt hỏi. iPhone/iPad cần iOS/iPadOS hỗ trợ Web Push, thêm app vào Màn hình chính rồi mở từ biểu tượng đó trước khi bật quyền.
4. Kiểm tra trạng thái Đã bật; bấm Gửi thử. Mỗi thiết bị chỉ thử một lần trong 60 giây.
5. Kiểm tra thông báo thật trong hệ điều hành, bấm vào để mở Lịch worklog tháng hiện tại. Nếu Jira hết phiên, đăng nhập rồi app mở tiếp tháng được nhắc.

Bật trên laptop không tự bật trên điện thoại. Trạng thái Đã chuyển tới dịch vụ push nghĩa là provider đã chấp nhận, không khẳng định hệ điều hành đã hiện thông báo hay người dùng đã đọc. Gửi thử không đánh dấu đợt nhắc cuối tháng là đã gửi, nên đến lịch vẫn nhận nhắc tháng.

Nếu service worker cũ đang hoạt động, app sẽ yêu cầu cập nhật trước khi đăng ký push (có handshake kiểm tra capability). Nếu bị chặn quyền, bật lại trong cài đặt trình duyệt/hệ điều hành. Không có cơ chế ép gửi tới thiết bị chưa cấp quyền.

## 6. Lịch gửi và tính ổn định

- Ngày đến hạn, DB tạo campaign monthly:YYYY-MM một lần cho các thiết bị đã bật trước 17:30. Thiết bị bật sau mốc này bắt đầu nhận đợt tháng sau; có thể dùng Gửi thử ngay.
- Khóa unique thiết bị/campaign chống enqueue trùng; dispatcher lấy lease bằng FOR UPDATE SKIP LOCKED. Chạy nhiều instance/cron cùng lúc không lấy cùng lease.
- Lỗi mạng, HTTP 429/5xx được thử lại tối đa 5 lần, backoff tăng dần; 404/410 làm đăng ký hết hiệu lực và ngừng gửi tới thiết bị đó. Không thử vô hạn.
- Worker kiểm tra thuê bao vẫn active/đúng tài khoản trước khi gửi. Tắt nhận hủy các job đang chờ; thông báo đã chuyển tới nhà cung cấp có thể vẫn đến.
- Nếu gửi đã được provider chấp nhận nhưng phản hồi bị mất, retry vẫn có khả năng trùng. Tag/topic cố định theo tháng hạn chế lặp/coalesce, không cam kết exactly-once hiển thị.
- Hàng đợi tháng hết hạn lúc 00:00 ngày đầu tháng sau; TTL push tối đa 6 giờ và không vượt thời gian còn lại. Không dồn gửi lịch tháng cũ vào tháng sau.
- Nếu cron bị trễ nhưng còn trong ngày cuối tháng sau 17:30, sẽ bắt kịp các thiết bị đã bật trước mốc đến hạn.
- Đăng xuất chủ động tắt đăng ký trên thiết bị đó; chuyển sang tài khoản khác không tự bật cho người mới. Hết hạn phiên Jira tự nhiên không làm mất nhắc đã đăng ký; server không cần đăng nhập Jira để gửi nhắc chung.
- Bấm thông báo khi app đang mở sẽ gửi intent tới tab hiện có và focus, không ép reload. Đang ghi log/bulk/move thì không đổi lịch; có lịch nháp sẽ hỏi trước khi bỏ.

## 7. Chẩn đoán

Trong SQL Editor có thể xem thống kê không chứa endpoint/khóa:

```sql
select campaign,status,count(*) from public.qjl_push_deliveries
group by campaign,status order by campaign desc,status;
```

Trạng thái: pending (chờ/thử lại), leased (đang xử lý), accepted (provider nhận), failed (lỗi hết lượt/không phục hồi), expired (hết hạn), cancelled (đã tắt/đổi tài khoản). UI thiết bị hiển thị trạng thái gần nhất và cho bật lại nếu cần.

Nếu không có job: kiểm tra migration 002/Vault. Nếu API 401: kiểm tra PUSH_CRON_SECRET khớp. Nếu Chưa cấu hình: kiểm tra biến server, service key, migration 001 và redeploy. Nếu accepted nhưng chưa thấy: kiểm tra đúng thiết bị đã cấp quyền, thông báo hệ điều hành, Focus/Không làm phiền, mạng và PWA trên iPhone. Không kiểm tra qua trạng thái accepted đơn thuần.

## 8. Kiểm thử và giới hạn xác minh

`npm test` chạy hồi quy cũ và test push mới. `npm run test:push` chạy riêng phần push. Dev dependency @electric-sql/pglite dùng để kiểm thử PostgreSQL cục bộ; production chỉ cần web-push. Không đóng gói node_modules.

Đã kiểm thử SQL thực trong PostgreSQL WASM, API với session/rate-limit fixture, mã hóa payload thật và giải mã ở phía nhận thử, state machine retry/lease, SW/deep link và UI đăng ký bằng DOM fixture. Chưa cấu hình Supabase/cron production, chưa có VAPID production, chưa deploy và chưa gửi Web Push tới điện thoại/trình duyệt thật. Bàn giao source sẵn cấu hình, không khẳng định lịch nhắc đã hoạt động trên bản đang dùng.

Tham chiếu kỹ thuật:
- https://supabase.com/docs/guides/cron/quickstart
- https://supabase.com/docs/guides/functions/schedule-functions
- https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys
- https://github.com/web-push-libs/web-push
- https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
