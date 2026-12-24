# Xác minh V1.50.16

- npm test hồi quy ứng dụng.
- summary-quality-tests.cjs phân biệt thiếu giờ, giới hạn Jira, metadata và OT chưa biết, giữ tổng và giờ chưa xác định.
- Browser summary-year.cjs ở 1440, 390, 320 px. OT-only vẫn hiện tổng 46h30m, giờ thường không tự cộng, cảnh báo rõ.
- Chỉ một tháng lỗi bị chặn tổng. Retry chỉ tạo đúng 1 request cho tháng đó, giữ 11 tháng thành công. Sau retry, tổng không nhân đôi.
- Khi mọi request lỗi, báo từng khoảng và không hiện tổng. Thành công/partial, năm nhuận, đổi năm, tháng, dự án và chi tiết giữ hành vi.
- Kiểm tra screenshot bố cục PC/mobile. Không đo bằng Jira production hoặc iPhone thật.
- Không có migration, media không đổi, ZIP CRC kiểm tra.
