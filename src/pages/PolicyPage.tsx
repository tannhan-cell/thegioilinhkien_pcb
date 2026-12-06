import React from "react";
import { Link } from "react-router-dom";
export const PolicyPage: React.FC = () => (
  <main className="site-container max-w-4xl py-12">
    <span className="eyebrow text-blue-600">THÔNG TIN MUA HÀNG</span>
    <h1 className="mt-3 text-3xl font-bold">Thanh toán, giao hàng & đổi trả</h1>
    <div className="mt-8 space-y-4">
      {[
        [
          "Giá & xác nhận đơn",
          "Giá sản phẩm được hiển thị bằng VND. Phí giao hàng được tính ở giỏ hàng và bước xác nhận. Máy chủ kiểm tra giá và tồn kho khi nhận đơn. Yêu cầu gia công PCB/PCBA là đề nghị báo giá; giá cuối cùng, thuế và các khoản phát sinh phải được xác nhận trước khi sản xuất.",
        ],
        [
          "Thanh toán",
          "Chọn COD hoặc chuyển khoản theo thông tin hiển thị. Với chuyển khoản, tạo đơn trước và sử dụng mã QR kèm mã đơn ở trang xác nhận. Thanh toán chỉ được ghi nhận sau khi cửa hàng đối soát; việc hiển thị mã QR không có nghĩa đã thanh toán.",
        ],
        [
          "Giao nhận",
          "Thời gian và đơn vị giao hàng được xác nhận theo địa chỉ, tồn kho và loại đơn. Thời gian gia công hiển thị là dự kiến. Vui lòng kiểm tra kiện hàng, lưu bằng chứng nếu hư hỏng hoặc thiếu hàng và liên hệ cửa hàng.",
        ],
        [
          "Hủy đơn & thay đổi",
          "Liên hệ cửa hàng bằng mã đơn để yêu cầu hủy hoặc sửa thông tin. Khả năng hủy, hoàn tiền và chi phí đã phát sinh phụ thuộc tình trạng xử lý, đặc biệt với bo mạch sản xuất theo thiết kế riêng; cửa hàng cần thông báo và thống nhất trước khi thực hiện.",
        ],
        [
          "Đổi trả, bảo hành & khiếu nại",
          "Nếu nhận sai hàng, thiếu hàng hoặc nghi có lỗi sản xuất, cung cấp mã đơn, mô tả và hình ảnh tới bộ phận hỗ trợ. Cửa hàng tiếp nhận, kiểm tra và thống nhất cách đổi, sửa, làm lại hoặc hoàn tiền theo tình huống, thỏa thuận mua hàng và quy định áp dụng. Các điều kiện này không loại trừ quyền của người tiêu dùng theo pháp luật.",
        ],
      ].map(([title, text]) => (
        <section
          key={title}
          className="rounded-2xl border border-slate-200 bg-white p-6"
        >
          <h2 className="font-bold">{title}</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">{text}</p>
        </section>
      ))}
    </div>
    <div className="mt-7 flex gap-6 text-sm text-blue-600">
      <Link to="/contact">Liên hệ & khiếu nại →</Link>
      <Link to="/privacy">Bảo vệ dữ liệu cá nhân →</Link>
    </div>
  </main>
);
