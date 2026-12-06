# Thế Giới Linh Kiện & PCB

Website React + TypeScript + Vite, danh mục linh kiện và yêu cầu PCB/PCBA. Website công khai: https://thegioilinhkienpcb.vercel.app/

## Chạy tại máy

```powershell
npm ci
npm run dev
```

Mở http://localhost:3000. Khi chưa cấu hình Supabase, trang công khai chỉ có dữ liệu mẫu để xem trước; thao tác ghi và quản trị bị khóa. Không còn lưu sản phẩm/đơn hàng vào localStorage để giả lập đồng bộ.

## Kết nối dữ liệu thật

1. Sử dụng dự án Supabase đang hoạt động. Website đã chuyển sang dự án mới; không dùng URL dự án cũ đã ngừng phân giải DNS.
2. Sao lưu cơ sở dữ liệu đang dùng trước khi nâng cấp. Với dự án mới, chạy lần lượt:
   - `supabase/migrations/20261120_init_schema.sql`
   - `supabase/migrations/20261206_secure_shared_store.sql`
   - `supabase/migrations/20261206_verified_owner_admin.sql`
   - `supabase/migrations/20261207_pcb_file_mime.sql`
     Nếu đã chạy migration cũ, chỉ chạy migration mới. Chạy hai migration liên tiếp trong giai đoạn thiết lập, trước khi mở cho khách. Migration mới thay toàn bộ policy cũ của năm bảng cửa hàng.
3. Chỉ chạy `supabase/seed.sql` nếu cần danh mục mẫu. File này không sửa các sản phẩm có SKU đã tồn tại. Có thể tạo lại bằng `npx tsx scripts/generate-seed.ts`.
4. Trong Supabase Authentication, bật Anonymous Sign-ins để khách vãng lai tạo phiên đặt hàng. Cấu hình CAPTCHA, giới hạn tần suất xác thực và bảo vệ ở cổng mạng theo lưu lượng thực tế. RPC giới hạn số đơn và số lần tra cứu theo phiên; cơ chế này không thay thế giới hạn theo IP.
5. Trong SQL Editor tin cậy, đăng ký riêng email chủ cửa hàng. Không đưa email cá nhân này vào mã nguồn công khai:
   ```sql
   insert into private.store_owners(email) values ('EMAIL_CHU_CUA_HANG_VIET_THUONG')
   on conflict do nothing;
   ```
   Bật xác minh email. Đặt Site URL và Redirect URL `/admin270906` đúng tên miền Production trong Authentication > URL Configuration. Chủ cửa hàng mở trang quản trị, nhập email đã đăng ký và chọn “Nhận liên kết đăng nhập qua email”. Chỉ email được phê duyệt riêng và đã xác minh mới được trigger cấp quyền `admin`. Không dùng `user_metadata` để cấp quyền. Nếu tài khoản đã xác minh trước khi đăng ký email, người vận hành cần cấp role cho đúng UUID qua SQL Editor tin cậy rồi đăng xuất/đăng nhập lại. Không có màn hình tự cấp quyền cho người truy cập đầu tiên.
6. Sao chép `.env.example` thành `.env`, điền URL và public anon/publishable key. Không đặt service-role key hoặc Telegram token trong bất kỳ biến `VITE_*` nào.
7. Vào `/admin270906` bằng tài khoản đã cấp quyền, cập nhật chủ sở hữu website, mã số thuế, địa chỉ, liên hệ, tài khoản ngân hàng và phí giao hàng. Đường dẫn quản trị không phải biện pháp bảo mật; Supabase Auth và RLS thực thi quyền.
8. File PCB lưu tại bucket riêng `pcb-files`: tối đa 20 MB/file, namespace theo phiên, quản trị tải được từ thiết bị khác. File không được phát qua URL công khai. Người gửi chỉ có thể xóa file chưa gắn với yêu cầu.

## Đồng bộ giữa thiết bị

Danh mục, giá, tồn kho và cài đặt đọc từ cùng cơ sở dữ liệu. Realtime theo dõi ba bảng công khai; dữ liệu cũng được làm mới khi mở lại tab, khôi phục mạng và mỗi 30 giây khi tab hiển thị. Giỏ hàng là dữ liệu cá nhân từng trình duyệt; thay đổi tồn kho/giá được đối chiếu lại. Các máy phải dùng cùng bản triển khai và cùng dự án Supabase.

Lỗi đọc/ghi được hiển thị, không chuyển sang dữ liệu giả. Máy chủ chốt giá/phí, khóa tồn kho trong giao dịch và chống tạo đơn trùng theo request key. Tra cứu cần đúng mã đơn + số điện thoại và chỉ trả tiến độ tối thiểu. Đơn cũ dùng mã 6–7 chữ số vẫn có thể tra cứu sau khi nhập vào máy chủ.

## Dữ liệu từ phiên bản cũ

Sản phẩm, tài khoản quản trị, đơn và file cũ từng nằm riêng trong mỗi trình duyệt. Không thể lấy các dữ liệu đó từ Vercel/GitHub. Cần xuất và đối soát từ từng thiết bị trước khi chuyển:

- Sản phẩm/danh mục: các khóa `tglk_products_v1`, `tglk_categories_v1`.
- Đơn: `tglk_commerce_orders_v1`, `tglk_pcb_requests_v1`.
- File: IndexedDB `TGLK_FILE_STORAGE_V1`.

Giữ bản xuất riêng tư, chuyển ID sản phẩm/đơn sang UUID và giữ quan hệ dòng đơn khi nhập. Không ghi đè kho sản phẩm thật bằng dữ liệu mẫu. Bản mới không đọc dữ liệu cục bộ này để vận hành cửa hàng. Các khóa mật khẩu/quyền quản trị cũ và thông tin tự điền cũ được dọn khi mở bản mới; không xóa các bản đơn/sản phẩm cũ để tránh mất dữ liệu cần chuyển.

## Triển khai Vercel

Repository: https://github.com/tannhan-cell/thegioilinhkien_pcb

Sau khi cơ sở dữ liệu và tài khoản quản trị đã sẵn sàng:

1. Thiết lập `VITE_PUBLIC_SUPABASE_URL`, `VITE_PUBLIC_SUPABASE_KEY` trong Vercel dưới loại **Config**, cho Production và Preview. Chỉ dùng URL và publishable/anon key công khai. Hai biến này được ưu tiên hơn các biến cũ `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` nếu cả hai bộ cùng tồn tại. Để trống biến mới vẫn hỗ trợ cấu hình cũ.
2. Dựng Preview Deployment trước; chạy thử bằng hai trình duyệt/thiết bị độc lập.
3. Xác minh đăng nhập, tạo/sửa/lưu trữ sản phẩm, giá/phí, đặt đơn, tải file từ máy khác, tra cứu, hủy đơn hoàn tồn kho và quyền truy cập.
4. Đưa bản đã xác minh lên Production. Vercel tự đọc `vercel.json` để xử lý SPA, các header bảo mật và cache tài nguyên có hash. Khóa đồng thời việc nhận đơn khi rollback schema/code nếu hai phiên bản không tương thích.

Các thay đổi mã nguồn chưa tự sửa cấu hình Supabase hoặc môi trường Vercel.

## Thông báo Telegram

Tùy chọn, xử lý phía máy chủ:

- Deploy `supabase/functions/notify-order/index.ts` bằng Supabase CLI với `--no-verify-jwt`.
- Tạo Supabase Secrets: `WEBHOOK_SECRET` (ngẫu nhiên đủ mạnh), `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.
- Tạo Database Webhook cho INSERT trên `public.orders` và `public.pcb_requests`, POST tới hàm, header `Authorization: Bearer <WEBHOOK_SECRET>`.
- Hàm xác thực secret, chỉ gửi mã đơn/loại đơn; không gửi tên, điện thoại, địa chỉ hoặc bản thiết kế. Không phát thông báo thử đến người khác trong quá trình kiểm thử tự động.
- Kiểm tra lịch sử webhook và xử lý gửi lại nếu lỗi. Gửi lại webhook có thể tạo thông báo trùng, nhưng không tạo thêm đơn hàng.

## Kiểm tra

```powershell
npm run build
npm test
npm run test:e2e
npm audit
```

- `npm test`: PostgreSQL chạy bằng PGlite, mô phỏng schema Auth/Storage của Supabase; thực thi migration, RLS, RPC và các tình huống phân quyền/tồn kho.
- `npm run test:e2e`: Playwright trên Edge, màn hình máy tính và Pixel 7. Auth/REST được mô phỏng bằng fixtures, không gửi đơn thật. Cần cài Microsoft Edge hoặc đổi channel trong cấu hình.
- Các kiểm tra tại máy không xác nhận DNS, hạ tầng Supabase/Vercel, CAPTCHA, giao email hoặc thanh toán thật.

## Pháp lý & vận hành

Xem [docs/LAUNCH.md](docs/LAUNCH.md). Các sửa đổi kỹ thuật và chính sách không phải chứng nhận tuân thủ pháp luật. Chủ website cần xác minh thông tin pháp nhân, thủ tục thương mại điện tử, nhà cung cấp dữ liệu, thời hạn lưu giữ, đánh giá tác động và quy trình xử lý yêu cầu/sự cố theo trường hợp thực tế.

## Khi triển khai với cấu hình dữ liệu chưa hợp lệ

Vite kiểm tra URL và public key khi build. Nếu thiếu cấu hình, khóa công khai không hợp lệ hoặc DNS dự án không tồn tại, bản build hiển thị danh mục tham khảo cố định kèm thông báo bảo trì và tắt đặt hàng/quản trị trực tuyến. Không nhận đơn giả hoặc ghi dữ liệu dùng chung vào trình duyệt. Khi Supabase hoạt động và đã áp dụng migration, cấu hình lại biến môi trường rồi redeploy để bật cửa hàng đầy đủ. Lỗi mạng tạm thời không tự đổi sang danh mục mẫu.

## Khởi tạo dự án Supabase trống trong một giao dịch

Chạy `npm run db:prepare` để tạo `supabase/bootstrap.sql`. File này chỉ dùng cho dự án chưa có bảng cửa hàng: tạo schema, áp dụng ngay phân quyền an toàn, khởi tạo thông tin liên hệ hiện có và danh mục đang hiển thị trên website trong cùng một giao dịch. Nếu phát hiện bảng cửa hàng đã tồn tại, script dừng để tránh ghi đè dữ liệu. Với dự án đã vận hành, dùng migration nâng cấp sau khi sao lưu và đối chiếu schema. Chưa tự tạo tài khoản quản trị hoặc đặt mật khẩu cho người dùng.
