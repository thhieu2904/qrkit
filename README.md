# qrkit

Bộ công cụ tạo mã QR không quảng cáo.

| Phần | Dùng để | Dùng ở đâu |
|---|---|---|
| [`web/`](web/) | Tạo mã QR từ link, tải ảnh PNG | https://qrkit.thhieu.ap.vn/ |
| [`desktop/`](desktop/) | Hiện bảng mã QR lên màn hình cho người dân quét | App Windows 10/11, tải ở [Releases](https://github.com/thhieu2904/qrkit/releases) |

Hai phần chạy độc lập, không dùng chung dữ liệu. Cả hai đều không cần mạng để tạo và hiện mã.

## Trang web (`web/`)

Dán một hoặc nhiều link (cách nhau bằng dấu phẩy hoặc xuống dòng), bấm **Tạo mã**.

- Mỗi mã có tên tự sinh từ link (ví dụ `https://dichvucong.gov.vn/khai-sinh` thành `dichvucong-khai-sinh`), sửa được. Tên này là tên file khi tải PNG.
- Lịch sử lưu ngay trong trình duyệt của máy đang dùng, có ô tìm kiếm và nút **Xuất log** ra file CSV mở bằng Excel.
- Thư viện tạo QR ([qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), giấy phép MIT) được nhúng thẳng vào `index.html`, không tải gì từ mạng.

Xem thử trên máy: mở file `web/index.html` bằng trình duyệt.

### Đưa lên GitHub Pages (miễn phí)

Địa chỉ trang: https://qrkit.thhieu.ap.vn/ (địa chỉ cũ https://thhieu2904.github.io/qrkit/ tự chuyển sang đây).

Chỉ cần bật một lần: vào **Settings → Pages** của repo, ở **Source** chọn **GitHub Actions**. Sau đó vào **Actions → Web (GitHub Pages)**, bấm **Run workflow** để đưa trang lên lần đầu.

Từ đó mỗi lần merge vào `main` có sửa `web/`, GitHub Actions (`.github/workflows/pages.yml`) chạy kiểm thử rồi tự cập nhật trang.

Lịch sử mã lưu theo địa chỉ trang. Nếu đổi sang tên miền khác, lịch sử cũ không hiện ở địa chỉ mới, nên hãy **Xuất log** trước khi đổi.

## App Windows (`desktop/`)

Dành cho màn hình đặt ở bộ phận một cửa: mở lên là thấy bảng niêm yết toàn màn hình, người dân đưa điện thoại lên quét.

- Có sẵn 18 thủ tục hành chính trên Cổng Dịch vụ công.
- Thêm, sửa, bật tắt từng mã trong phần **Cài đặt** có mật khẩu. Dán được nhiều link một lần hoặc chép từ Excel.
- App tự chia lưới để mã to nhất có thể, trên cả màn hình ngang và dọc.
- Cài bằng một file `QRKit-Setup-x.y.z.exe`, tự tạo biểu tượng ngoài Desktop.

Hướng dẫn cài, cách dùng và cách đóng gói: [desktop/README.md](desktop/README.md).

## Kiểm thử

Cần Node.js 22 trở lên.

```
node --test tests/*.test.js     # trang web
cd desktop && npm test          # app Windows
```

## Cấu trúc repo

| Đường dẫn | Nội dung |
|---|---|
| `web/index.html` | Toàn bộ trang web, thư viện tạo mã nhúng sẵn |
| `tests/` | Kiểm thử cho trang web |
| `desktop/` | App Windows và kiểm thử của app |
| `.github/workflows/pages.yml` | Kiểm thử rồi đưa trang web lên GitHub Pages |
| `.github/workflows/desktop.yml` | Kiểm thử rồi đóng gói app thành file `.exe` |
