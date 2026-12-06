# Rà soát trước khi mở cửa hàng thật

Cập nhật 06/12/2026. Tài liệu này phân biệt phần đã triển khai trong mã nguồn với việc chủ website cần thực hiện ngoài hệ thống.

## Nền tảng kỹ thuật đã có

- Xác thực qua Supabase, quyền quản trị lấy từ app_metadata do máy chủ cấp; RLS bảo vệ dữ liệu.
- Bỏ đọc công khai bảng đơn; tra cứu chính xác mã + số điện thoại chỉ trả tiến độ tối thiểu.
- Tính tiền và giữ tồn kho trong giao dịch, kiểm tra giá đã hiển thị, chống tạo đơn trùng và lưu vết chỉnh sửa quản trị.
- File PCB trong kho riêng theo phiên. Giới hạn kích thước, đuôi file, số file và dung lượng ZIP giải nén khi xem Gerber.
- Checkbox tự nguyện chưa chọn sẵn cho xử lý dữ liệu phục vụ đơn; lưu phiên bản/thời điểm xác nhận. Không thêm theo dõi quảng cáo.
- Trang chính sách nêu mục đích, dữ liệu, bên nhận, lưu trữ, quyền và kênh yêu cầu. Không quảng cáo chứng nhận hay bảo mật tuyệt đối.
- Header HTTPS, CSP, chống nhúng trang, chống đoán MIME và hạn chế tính năng trình duyệt; giảm mã tải ban đầu bằng lazy route.

## Việc chủ website cần xác minh

1. Điền đúng chủ sở hữu, địa chỉ đăng ký, mã số thuế và kênh tiếp nhận khiếu nại. Xác định thủ tục thông báo/đăng ký website thương mại điện tử áp dụng và thực hiện với cơ quan có thẩm quyền. Chỉ hiển thị liên kết xác nhận khi đã có.
2. Đối chiếu nội dung mua bán: giá/thuế, vận chuyển, kiểm hàng, đổi trả, bảo hành, hủy và hoàn tiền; bảo đảm không hạn chế trái quy định quyền người tiêu dùng. Xác nhận năng lực gia công và các cam kết trên trang dịch vụ.
3. Lập danh mục dữ liệu thực tế, người được tiếp cận, đơn vị giao hàng/xưởng, Supabase/Vercel và các bên cung cấp nội dung ngoài. Xác định vị trí xử lý/lưu trữ và nghĩa vụ liên quan chuyển dữ liệu ra nước ngoài; thực hiện hồ sơ/đánh giá cần thiết theo quy định áp dụng. Không suy ra việc dùng Supabase mặc nhiên đáp ứng các nghĩa vụ này.
4. Chốt thời hạn lưu cụ thể theo loại dữ liệu và nghĩa vụ kế toán/hợp đồng, quy trình xóa và vòng đời backup. Mã nguồn không có tác vụ tự động xóa file sau 90 ngày. Dọn file tải lên chưa gắn đơn và bản ghi giới hạn tần suất định kỳ bằng công việc vận hành được kiểm soát.
5. Xây dựng quy trình xác minh yêu cầu xem/sửa/xóa/rút sự đồng ý, cơ chế phản hồi và xử lý khiếu nại. Có người phụ trách email đã công khai.
6. Bật bảo vệ xác thực, mật khẩu mạnh, giới hạn theo IP/CAPTCHA và MFA phù hợp cho quản trị. Giới hạn RPC theo phiên không ngăn được người tạo nhiều phiên ẩn danh. Màn hình hiện tại hỗ trợ email/mật khẩu; MFA cần bổ sung luồng xác minh trước khi cưỡng chế.
7. Lập sao lưu/khôi phục, theo dõi truy cập, ứng phó và thông báo sự cố khi pháp luật yêu cầu. Không ghi thông tin cá nhân hoặc bí mật vào log/webhook.
8. Kiểm thử thực tế trên staging hai thiết bị, thử lỗi mạng và thử quyền bằng tài khoản khách. Không mở Production với policy cũ hoặc khi migration mới chưa hoàn tất.

## Văn bản chính đã đối chiếu

- [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://chinhphu.vn/?classid=1&docid=214590&pageid=27160), hiệu lực 01/01/2026.
- [Luật An ninh mạng 116/2025/QH15](https://vanban.chinhphu.vn/?classid=1&docid=216499&pageid=27160&typegroupid=3), hiệu lực 01/07/2026.
- [Luật Thương mại điện tử 122/2025/QH15](https://vanban.chinhphu.vn/?classid=1&docid=216503&pageid=27160), hiệu lực 01/07/2026.
- [Bộ Công an giải thích các quyền dữ liệu cá nhân](https://www.mps.gov.vn/bai-viet/luat-bao-ve-du-lieu-ca-nhan-chinh-thuc-co-hieu-luc-thi-hanh-tu-ngay-01-01-2026-1767186124).

Cần tiếp tục đối chiếu văn bản hướng dẫn, phạm vi và quy định chuyển tiếp phù hợp mô hình kinh doanh. Đây là hồ sơ triển khai kỹ thuật, không thay thế rà soát pháp lý cho doanh nghiệp cụ thể.
