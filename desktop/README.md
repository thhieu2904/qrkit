# QR Kit cho Windows (`desktop/`)

App hiển thị mã QR lên màn hình cho người dân quét, dùng ở bộ phận một cửa. Chạy trên Windows 10/11, không cần mạng, dữ liệu lưu ngay trên máy.

App có 2 màn hình:

- **Màn hình mã**: mở app là vào thẳng đây, toàn màn hình. Đầu trang có biểu tượng và tên đơn vị, bên dưới là tất cả mã đang bật. App tự chia lưới sao cho mã to nhất có thể theo số mã và cỡ màn hình (ví dụ trên màn hình ngang: 7 mã thành 4x2, 18 mã thành 6x3). Không chuyển trang, không phải chọn cỡ. Dưới mỗi mã là tiêu đề. Mặc định hiện dạng **bảng niêm yết** (thẻ viền đỏ, có tiêu đề bảng), tắt được trong Cài đặt.
- **Cài đặt** (có mật khẩu, vào bằng nút bánh răng ở góc trên bên phải, nút chỉ hiện khi di chuột): đổi tên đơn vị và biểu tượng, thêm mã, bật/tắt mã nào hiện, sửa tiêu đề, đổi thứ tự, xoá, đổi mật khẩu.

## Cài đặt app

Tải file `.exe` ở mục [Releases](https://github.com/thhieu2904/qrkit/releases) của repo, hoặc mục **Artifacts** của lần chạy GitHub Actions gần nhất. Có 2 bản, chọn một:

| File | Khi nào dùng |
|---|---|
| `QRKit-Setup-x.y.z.exe` | **Nên dùng.** Bản cài đặt, có biểu tượng ngoài Desktop, mở nhanh |
| `QRKit-Portable-x.y.z.exe` | Chạy luôn, không cài. Mở chậm hơn vài giây vì phải giải nén mỗi lần chạy |

Các bước cài:

1. Mở `QRKit-Setup-x.y.z.exe`. App chưa có chữ ký số nên Windows có thể hiện **Windows đã bảo vệ PC của bạn**: bấm **Thông tin bổ sung** rồi **Vẫn chạy**. Phần mềm diệt virus cũng có thể hỏi.
2. Chọn thư mục cài (để nguyên cũng được), bấm **Tiến**.
3. Tích biểu tượng muốn tạo ngoài Desktop, bấm **Cài đặt**, xong bấm **Hoàn thành**.

| Biểu tượng | Mở ra |
|---|---|
| **QR Kit** | Bảng mã toàn màn hình cho người dân quét |
| **QR Kit - Cài đặt** | Thẳng phần Cài đặt (vẫn hỏi mật khẩu). App đang mở sẵn thì chuyển sang Cài đặt |

App cài cho tài khoản Windows đang dùng, không cần quyền quản trị. Muốn cài không cần bấm: `QRKit-Setup-x.y.z.exe /S`.

**Cập nhật:** tải bản mới rồi cài đè, dữ liệu vẫn còn. App không tự cập nhật.

**Gỡ app:** vào phần Ứng dụng trong Cài đặt của Windows. Danh sách mã vẫn được giữ trong `%APPDATA%\QRKit`, muốn xoá sạch thì xoá cả thư mục đó.

## Cách dùng

Mở app lần đầu là có sẵn 18 thủ tục trên Cổng Dịch vụ công. Muốn đổi danh mục có sẵn thì sửa `src/defaults.js` rồi đóng gói lại.

1. Mở app, di chuột rồi bấm nút bánh răng ở góc trên bên phải để vào **Cài đặt**. Lần đầu app hỏi tạo mật khẩu (ít nhất 4 ký tự). Ghi mật khẩu lại ở nơi an toàn.
2. Ở **Đơn vị**: sửa tên đơn vị (hiện to ở đầu màn hình), bấm **Đổi biểu tượng** nếu muốn dùng logo khác.
   Ở **Bảng niêm yết**: sửa tiêu đề bảng, dòng hướng dẫn, hoặc bỏ dấu chọn để về kiểu đơn giản.
3. Ở **Thêm mã**: chọn một trong hai cách, rồi nhập tiêu đề:
   - **Dán link**: app tự tạo mã. Link thiếu `https://` sẽ được thêm vào. Dán nhiều link một lần (mỗi link một dòng) thì app hiện ô tiêu đề cho từng link, bấm **Enter** để xuống ô tiếp theo. Có sẵn danh sách trong Excel thì chép 2 cột tiêu đề và link rồi dán vào, app tự điền tiêu đề.
   - **Tải ảnh mã QR**: chọn hoặc kéo thả ảnh mã có sẵn. Nếu đọc được nội dung, app vẽ lại mã cho nét; nếu không đọc được, app hiện đúng ảnh đó.
4. Ở **Danh sách mã**: đánh dấu ô bên trái để mã hiện trên màn hình, sửa tiêu đề ngay trong ô chữ, dùng ↑ ↓ để đổi thứ tự. Lỡ xoá thủ tục có sẵn thì bấm **Nạp danh mục có sẵn** để thêm lại. Mã nào quá dày so với cỡ hiện tại sẽ có dòng cảnh báo màu vàng hoặc đỏ: nên dùng link ngắn hơn hoặc hiện ít mã hơn.
5. Bấm **Về màn hình mã**. App tự khoá Cài đặt, lần sau vào phải nhập mật khẩu.

Quên bấm về cũng không sao: 5 phút không thao tác là app tự khoá và quay lại màn hình mã.

Muốn thu nhỏ hoặc phóng lại toàn màn hình thì di chuột rồi bấm nút mũi tên cạnh bánh răng, hoặc bấm **F11** (phím **Esc** không thoát toàn màn hình). Muốn tắt app thì vào Cài đặt bấm **Thoát app**.

Mật khẩu chỉ giữ cho người khác không sửa danh sách mã trong app. Ai dùng được bàn phím vẫn có thể tắt app (Alt+F4), nên nếu máy để người dân tự chạm vào thì nên bật thêm chế độ kiosk của Windows.

### Quên mật khẩu

Đóng app, mở thư mục `%APPDATA%\QRKit` (dán vào thanh địa chỉ của File Explorer), xoá file `mat-khau.json`. Mở lại app sẽ được tạo mật khẩu mới. Danh sách mã vẫn còn nguyên.

### Sao lưu, chuyển sang máy khác

Toàn bộ danh sách mã, tên và biểu tượng nằm trong `%APPDATA%\QRKit\du-lieu.json`. Chép file này sang cùng chỗ ở máy khác là xong. Bản cài đặt và bản portable dùng chung thư mục này.

## Dành cho người sửa code

Cần Node.js 22 trở lên.

```
cd desktop
npm ci          # cài thư viện (lần đầu)
npm start       # chạy thử app
npm test        # kiểm thử chia lưới, độ dày mã, mật khẩu, lưu file
npm run dist    # đóng gói .exe vào desktop/dist (chạy trên Windows)
```

Chỉ tạo bộ cài: `npx electron-builder --win nsis --publish never`.

Thử giao diện như máy mới: đóng app, đổi tên thư mục `%APPDATA%\QRKit` rồi mở lại.

### Bộ cài

electron-builder gói app cùng Electron rồi dùng NSIS tạo file cài đặt. Cấu hình nằm ở mục `build` trong `package.json`. Trang tích chọn biểu tượng và việc tạo, gỡ 2 biểu tượng nằm ở `build/installer.nsh` (electron-builder tự nạp file này). Biểu tượng Cài đặt mở cùng file `QR Kit.exe` kèm tham số `--cai-dat`.

### Danh mục có sẵn

18 thủ tục nằm trong `src/defaults.js`, dùng khi máy chưa có dữ liệu. Sửa file này không làm đổi dữ liệu trên máy đã dùng app; máy đó bấm **Nạp danh mục có sẵn** để thêm những mã còn thiếu.

### Phát hành

Đóng gói bằng GitHub Actions (`.github/workflows/desktop.yml`): mỗi PR có sửa `desktop/` sẽ tạo file `.exe` ở mục Artifacts. Muốn phát hành bản mới: tăng `version` trong `package.json`, merge vào `main`, rồi đẩy tag:

```
git tag desktop-v1.0.0
git push origin desktop-v1.0.0
```

Actions sẽ tạo một Release có sẵn 2 file `.exe`.

### Cấu trúc

| File | Việc |
|---|---|
| `main.js` | Mở cửa sổ toàn màn hình, phím F11, tham số `--cai-dat`, lưu dữ liệu và kiểm tra mật khẩu |
| `preload.js` | Cầu nối an toàn giữa giao diện và `main.js` |
| `lib/auth.js` | Băm mật khẩu bằng scrypt (không lưu mật khẩu gốc) |
| `lib/store.js` | Đọc/ghi file JSON, ghi qua file tạm để không hỏng khi mất điện |
| `src/logic.js` | Hàm thuần: chia lưới, độ dày mã, tách link, đọc bảng Excel, chuẩn hoá dữ liệu (có kiểm thử) |
| `src/defaults.js` | Danh mục 18 thủ tục có sẵn |
| `src/app.js`, `index.html`, `styles.css` | Giao diện màn hình mã và Cài đặt |
| `src/vendor/` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT, giống bản web) và [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0, đọc ảnh mã tải lên) |
| `build/installer.nsh` | Trang tích chọn biểu tượng của bộ cài, tạo và gỡ biểu tượng |
| `build/icon.ico` | Biểu tượng app, cắt từ logo của trung tâm |

### Vì sao dùng Electron

- Chạy được trên mọi máy Windows 10/11, không phụ thuộc WebView2 hay .NET có sẵn trên máy.
- Viết bằng HTML/JS như trang `web/`, dùng chung thư viện tạo mã. Không có bước biên dịch, chỉ cần Node.js.
- `electron-builder` tạo cả bản cài đặt lẫn bản một file, chạy được trên GitHub Actions.

Đổi lại file `.exe` nặng khoảng 110 đến 120 MB. Nếu sau này cần nhẹ hơn, có thể chuyển sang Tauri mà giữ nguyên toàn bộ thư mục `src/`.
