# Xác minh V1.50.19

- npm test hoàn tất bộ hồi quy ứng dụng.
- shared-theme-tests.cjs kiểm tra API, quyền HuyVD, xác minh lại danh tính, revision xung đột, lịch và ranh giới ngày/giờ.
- Migration 010 chạy thực tế trong PGlite hai lần, kiểm tra lưu, xung đột, từ chối quyền anon.
- browser/shared-themes.cjs chạy Chromium 1440 và 390 px với HuyVD và tài khoản thường, kiểm tra quyền hiển thị, áp dụng lịch chung, lưu nhiều lần vẫn mở, giữ scroll và chặn ghi đè revision từ tab khác.
- Thay seasonal-ui-tests.js trong npm test bằng shared-theme-tests.cjs phù hợp lịch dùng chung mới. Giữ các bài hồi quy khác.
- Media giữ nguyên từ ZIP rollback. Chưa kiểm thử Jira/Supabase production, chưa push/deploy.

# Xác minh V1.50.15

- npm test cho hồi quy ứng dụng.
- Chromium 1440, 390 và 320 px. Giữ phản hồi tháng chậm, xác nhận không lộ số liệu trước khi tải hết. Thanh đo có aria-valuenow 1–99 trong lúc tải.
- Thành công đầy đủ mới hiện tổng, tiến độ 100% và tự ẩn.
- Partial và lỗi không hiển thị tổng, không báo 100%, tải lại khôi phục được.
- Tổng năm, bộ lọc dự án, chi tiết, năm trước/sau/hiện tại, biên năm và năm nhuận. Quay lại tháng vẫn đúng tổng.
- Giữ trình đọc nhanh, API/migrations/media byte giống V1.50.14.
Không đo với Jira production hoặc iPhone thật, chưa push/deploy.
