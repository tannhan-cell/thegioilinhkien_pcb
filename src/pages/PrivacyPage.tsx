import React from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
export const PrivacyPage: React.FC = () => {
  const { settings: s } = useStore();
  const sections = [
    [
      "Đơn vị tiếp nhận & mục đích xử lý",
      <>
        Đơn vị liên hệ: {s.businessName || s.shopName}. Địa chỉ:{" "}
        {s.businessAddress || s.address}. Email:{" "}
        <a href={"mailto:" + s.email}>{s.email}</a>. Thông tin được dùng để tư
        vấn, báo giá, thực hiện đơn, giao hàng, hỗ trợ và xử lý tranh chấp.
      </>,
    ],
    [
      "Dữ liệu được thu thập",
      <>
        Họ tên, số điện thoại, địa chỉ giao hàng, email tự nguyện cung cấp, nội
        dung yêu cầu, sản phẩm đặt và file thiết kế bạn tải lên. Website không
        yêu cầu mật khẩu ngân hàng hoặc thông tin thẻ. Đồng ý xử lý dữ liệu phục
        vụ đơn hàng được ghi nhận kèm thời điểm và phiên bản chính sách; không
        dùng làm đồng ý nhận quảng cáo.
      </>,
    ],
    [
      "Lưu trữ trên thiết bị",
      <>
        Giỏ hàng và phiên đăng nhập cần thiết được lưu trong trình duyệt. Biểu
        mẫu không tự lưu dài hạn thông tin liên hệ. Bạn có thể xóa dữ liệu trang
        trong cài đặt trình duyệt; việc này không tự xóa đơn đã gửi lên máy chủ.
      </>,
    ],
    [
      "Truy cập & bên nhận dữ liệu",
      <>
        Quản trị viên được cấp quyền xử lý đơn. Thông tin cần thiết có thể được
        chuyển cho đơn vị vận chuyển hoặc đối tác gia công để hoàn thành yêu
        cầu. Không công khai địa chỉ hay file thiết kế qua tra cứu đơn. Vercel
        cung cấp hạ tầng website; Supabase cung cấp xác thực, cơ sở dữ liệu và
        kho file khi được kết nối. Ảnh sản phẩm từ nhà cung cấp ngoài có thể
        nhận địa chỉ IP khi tải nội dung. VietQR nhận thông tin tài khoản thụ
        hưởng, số tiền và mã đơn khi tải mã thanh toán.
      </>,
    ],
    [
      "Thời gian lưu giữ & bảo vệ",
      <>
        Dữ liệu được giữ trong thời gian cần thiết để thực hiện đơn, hỗ trợ,
        giải quyết tranh chấp và đáp ứng nghĩa vụ lưu trữ theo quy định áp dụng.
        File kỹ thuật không được dùng để bán lại. Yêu cầu xóa sẽ được xem xét
        cùng các nghĩa vụ còn tồn tại và thời gian lưu bản sao lưu của nhà cung
        cấp. Hệ thống áp dụng giới hạn truy cập, kho file riêng và kết nối HTTPS
        khi triển khai; không có cam kết an toàn tuyệt đối.
      </>,
    ],
    [
      "Quyền của bạn & cách yêu cầu",
      <>
        Bạn có thể yêu cầu biết, truy cập, sửa, xóa, hạn chế xử lý, phản đối
        hoặc rút sự đồng ý theo quy định áp dụng. Gửi email tới{" "}
        <a
          href={
            "mailto:" +
            s.email +
            "?subject=Yeu%20cau%20ve%20du%20lieu%20ca%20nhan"
          }
        >
          {s.email}
        </a>
        , nêu mã đơn và yêu cầu; cửa hàng sẽ xác minh người yêu cầu trước khi
        cung cấp dữ liệu. Rút sự đồng ý có thể ảnh hưởng việc xử lý đơn đang
        thực hiện. Bạn có quyền khiếu nại tới cơ quan có thẩm quyền.
      </>,
    ],
    [
      "Căn cứ & cập nhật",
      <>
        Chính sách được cập nhật ngày 06/12/2026, tham chiếu{" "}
        <a
          href="https://chinhphu.vn/?classid=1&docid=214590&pageid=27160"
          target="_blank"
          rel="noreferrer"
        >
          Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15
        </a>{" "}
        và{" "}
        <a
          href="https://vanban.chinhphu.vn/?classid=1&docid=216499&pageid=27160&typegroupid=3"
          target="_blank"
          rel="noreferrer"
        >
          Luật An ninh mạng 116/2025/QH15
        </a>
        . Thay đổi đáng kể về mục đích xử lý cần được thông báo và lấy sự đồng ý
        khi pháp luật yêu cầu.
      </>,
    ],
  ];
  return (
    <main className="site-container max-w-4xl py-12">
      <span className="eyebrow text-blue-600">MINH BẠCH VỀ THÔNG TIN</span>
      <h1 className="mt-3 text-3xl font-bold tracking-tight">
        Chính sách bảo vệ dữ liệu cá nhân
      </h1>
      <p className="mt-4 text-sm text-slate-500">
        Phiên bản 2026-12-06 · Áp dụng cho mua linh kiện, yêu cầu PCB và PCBA.
      </p>
      <div className="mt-8 space-y-4">
        {sections.map(([title, body], i) => (
          <section
            key={i}
            className="rounded-2xl border border-slate-200 bg-white p-6"
          >
            <h2 className="font-bold">
              {i + 1}. {title}
            </h2>
            <p className="mt-3 text-sm leading-7 text-slate-600 [&_a]:text-blue-600 [&_a]:underline">
              {body}
            </p>
          </section>
        ))}
      </div>
      <Link to="/terms" className="mt-6 inline-block text-sm text-blue-600">
        Xem điều khoản sử dụng →
      </Link>
    </main>
  );
};
