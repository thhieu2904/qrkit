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

### Đưa lên GitHub Pages (miễn phí)

Địa chỉ trang: https://thhieu2904.github.io/qrkit/

Chỉ cần bật một lần: vào **Settings → Pages** của repo, ở **Source** chọn **GitHub Actions**. Sau đó vào **Actions → Web (GitHub Pages)**, bấm **Run workflow** để đưa trang lên lần đầu.

Từ đó mỗi lần merge vào `main` có sửa `web/`, GitHub Actions (`.github/workflows/pages.yml`) chạy kiểm thử rồi tự cập nhật trang.

Lịch sử mã lưu theo địa chỉ trang. Nếu đổi sang tên miền khác, lịch sử cũ không hiện ở địa chỉ mới, nên hãy **Xuất log** trước khi đổi.

### Kiểm thử

```
node --test tests/*.test.js
```
