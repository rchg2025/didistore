# DiDi Store

<div align="center">
  <img src="public/logo.svg" alt="DiDi Store" width="180">

  **Menu đặt hàng trực tuyến và hệ thống quản trị bán hàng tại quầy**

  [Trang chủ](https://didistore.rongcon.net) · [Theo dõi đơn hàng](https://didistore.rongcon.net/order-tracking)
</div>

## Giới thiệu

DiDi Store là ứng dụng thương mại điện tử phục vụ mô hình bán hàng tại quầy của cửa hàng. Khách hàng có thể xem menu, tìm kiếm và đặt sản phẩm không cần tài khoản; nhân viên, quản lý và quản trị viên sử dụng khu vực quản trị để xử lý đơn, bán hàng POS, quản lý kho và theo dõi doanh thu.

Danh mục chính: tượng tô màu, đất nặn tự khô, đồ uống, nước hoa và đồ ăn vặt.

## Tính năng

### Cửa hàng

- Xem danh mục và sản phẩm đang kinh doanh
- Tìm kiếm nhanh và lọc theo danh mục
- Xem chi tiết, giỏ hàng và tạo đơn không cần đăng nhập
- Thanh toán tại quầy hoặc chuyển khoản qua mã VietQR
- Tra cứu đơn hàng bằng mã đơn hoặc số điện thoại
- Giao diện responsive và hỗ trợ manifest PWA

### POS và quản trị

- Bán hàng tại quầy với phiếu thanh toán và hóa đơn
- Quản lý, lọc và cập nhật trạng thái đơn hàng
- Quản lý sản phẩm, giá bán, giá vốn và tồn kho
- Quản lý danh mục hàng hóa
- Nhập hàng, điều chỉnh tồn kho và xem nhật ký biến động
- Thống kê doanh thu theo ngày/tháng và tình trạng tồn kho
- Quản lý nhân viên, vai trò và trạng thái hoạt động
- Cấu hình thông tin cửa hàng, VietQR, Google Drive, SMTP và PostgreSQL

### Phân quyền

| Vai trò | Quyền chính |
| --- | --- |
| Admin | Toàn quyền hệ thống, nhân viên, cấu hình, tài chính và danh mục |
| Manager | Sản phẩm, tồn kho, đơn hàng, báo cáo doanh thu và lợi nhuận |
| Sales | POS, tạo và xử lý đơn hàng, xem tồn kho và in hóa đơn |

## Công nghệ

- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS
- PostgreSQL thông qua `pg`
- Google APIs và Google Drive
- Nodemailer/SMTP
- VietQR
- Vercel

## Cài đặt

### Yêu cầu

- Node.js 18.18 trở lên
- npm
- PostgreSQL nếu muốn dữ liệu bền vững trên môi trường serverless

### Chạy local

```bash
git clone https://github.com/rchg2025/didistore.git
cd didistore
npm install
npm run dev
```

Mở `http://localhost:3000`.

Khi chưa cấu hình PostgreSQL, ứng dụng sử dụng `data/store.example.json` làm dữ liệu khởi tạo và lưu dữ liệu local vào `data/store.json`.

## Cấu hình môi trường

Tạo file `.env.local` nếu cần:

```env
# URL công khai dùng cho sitemap và robots
NEXT_PUBLIC_BASE_URL=http://localhost:3000

# PostgreSQL (ưu tiên DATABASE_URL)
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE

# Hoặc các biến tương thích với nhà cung cấp Vercel/Postgres
POSTGRES_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
POSTGRES_PRISMA_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE
POSTGRES_URL_NON_POOLING=postgresql://USER:PASSWORD@HOST:5432/DATABASE
```

Ứng dụng tự khởi tạo bảng `didi_store` và tự nạp dữ liệu mẫu lần đầu nếu kết nối PostgreSQL thành công.

### Cấu hình từ khu vực quản trị

Truy cập `/admin/settings` để thiết lập:

- Thông tin cửa hàng
- Tên ngân hàng, mã ngân hàng và mã VietQR
- Google Drive Service Account để tải ảnh và sao lưu dữ liệu
- Máy chủ SMTP để gửi mã OTP đặt lại mật khẩu

Google Drive có thể nhận email tài khoản dịch vụ cùng private key hoặc toàn bộ JSON Service Account. Dữ liệu tải lên được tổ chức theo thư mục năm/tháng; nếu kết nối Drive thất bại, hệ thống chuyển sang lưu local.

Khi dùng SMTP Gmail, hãy cấu hình App Password thay cho mật khẩu đăng nhập thông thường.

## Tài khoản demo

Dữ liệu mẫu trong `src/lib/seed-data.ts` có ba tài khoản:

| Vai trò | Tên đăng nhập | Mật khẩu |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| Manager | `manager` | `manager123` |
| Sales | `sales` | `sales123` |

Đăng nhập tại `/admin/login`.

> Đây là tài khoản mẫu cho môi trường development/demo. Hãy đổi hoặc vô hiệu hóa các tài khoản mặc định trước khi triển khai thực tế.

## Các trang chính

| Đường dẫn | Mô tả |
| --- | --- |
| `/` | Menu cửa hàng |
| `/cart` | Giỏ hàng và tạo đơn |
| `/order-tracking` | Tra cứu trạng thái đơn hàng |
| `/admin/login` | Đăng nhập nhân viên |
| `/admin` | Bảng tổng quan |
| `/admin/pos` | Bán hàng tại quầy |
| `/admin/orders` | Quản lý đơn hàng |
| `/admin/products` | Quản lý sản phẩm |
| `/admin/categories` | Quản lý danh mục |
| `/admin/inventory` | Kho và phiếu nhập hàng |
| `/admin/reports` | Báo cáo doanh thu |
| `/admin/staff` | Quản lý nhân viên |
| `/admin/settings` | Cấu hình cửa hàng và tích hợp |

## NPM scripts

| Lệnh | Chức năng |
| --- | --- |
| `npm run dev` | Chạy development server trên cổng 3000 |
| `npm run build` | Build ứng dụng production |
| `npm run start` | Chạy production build trên cổng 3000 |
| `npm run lint` | Kiểm tra lint |

## Cấu trúc thư mục

```text
src/
  app/
    admin/       Giao diện khu vực quản trị
    api/         Route API cho auth, sản phẩm, đơn hàng, kho và cấu hình
    cart/        Giỏ hàng
    order-tracking/
  components/    Component giao diện dùng chung
  context/       Cart và settings context
  lib/           Database, PostgreSQL, auth, permissions, email và dữ liệu mẫu
data/            Dữ liệu JSON mẫu và dữ liệu local
public/          Logo, favicon, manifest, hình và file tải lên
```

## Triển khai Vercel

1. Import repository vào Vercel.
2. Chọn framework Next.js.
3. Thêm biến môi trường PostgreSQL được hỗ trợ.
4. Triển khai dự án.
5. Đăng nhập `/admin/login` và cấu hình thông tin cửa hàng, VietQR, Google Drive hoặc SMTP.
