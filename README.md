# qrkit

Bộ công cụ tạo mã QR không quảng cáo.

- `web/`: trang web tạo mã QR (một file `index.html`, chạy được cả khi không có mạng).
- `desktop/`: ứng dụng Windows hiển thị mã QR cho người dân quét, có phần cài đặt khoá bằng mật khẩu. Xem [desktop/README.md](desktop/README.md).

## Trang web (`web/`)

Dán một hoặc nhiều link (cách nhau bằng dấu phẩy hoặc xuống dòng), bấm **Tạo mã**.

- Mỗi mã có tên tự sinh từ link (ví dụ `https://dichvucong.gov.vn/khai-sinh` thành `dichvucong-khai-sinh`), sửa được. Tên này là tên file khi tải PNG.
- Lịch sử lưu ngay trong trình duyệt của máy đang dùng, có ô tìm kiếm và nút **Xuất log** ra file CSV mở bằng Excel.
- Thư viện tạo QR ([qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), giấy phép MIT) được nhúng thẳng vào `index.html`, không tải gì từ mạng.

Xem thử trên máy: mở file `web/index.html` bằng trình duyệt.

### Đưa lên Vercel (gói Hobby, miễn phí)

1. Vào https://vercel.com, đăng nhập bằng GitHub.
2. Bấm **Add New… → Project**, chọn repo `qrkit`, bấm **Import**.
3. Ở **Root Directory** bấm **Edit**, chọn thư mục `web`.
4. **Framework Preset** để **Other**. Không cần Build Command hay Output Directory.
5. Bấm **Deploy**. Xong sẽ có địa chỉ dạng `qrkit-xxx.vercel.app`.

Từ đó mỗi lần merge vào nhánh `main`, Vercel tự cập nhật trang. Muốn dùng tên miền riêng thì vào **Settings → Domains** của project.

### Kiểm thử

```
node --test tests/*.test.js
```
