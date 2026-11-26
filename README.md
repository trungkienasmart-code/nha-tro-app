# Quản lý nhà trọ — giao diện (frontend)

Giao diện web tĩnh (HTML + JavaScript, **không cần cài đặt, không cần build**) chạy trên GitHub Pages.
Dữ liệu và xử lý nằm ở backend Google Apps Script (không nằm trong repo này).

## Cấu trúc

| Đường dẫn | Việc |
|---|---|
| `index.html` | Trang duy nhất, nạp các file bên dưới (có chính sách bảo mật nội dung CSP) |
| `config.js` | **File duy nhất cần sửa**: địa chỉ `API_URL` của Apps Script |
| `css/app.css` | Toàn bộ giao diện. Đổi màu chủ đạo ở các biến `--teal-*` đầu file |
| `js/util.js`, `api.js`, `store.js`, `ui.js` | Hàm tiện ích, gọi máy chủ, trạng thái chung, thành phần dùng chung |
| `js/pages/*.js` | Mỗi màn hình một file (đăng nhập, tổng quan, sơ đồ phòng, cơ sở & phòng...) |
| `js/app.js` | Khung ứng dụng (menu, tìm kiếm, chuông thông báo), điều hướng |
| `vendor/`, `fonts/` | Thư viện đóng gói sẵn (Vue 3.5.46, Chart.js 4.6.1, biểu tượng Lucide, font Inter) — không phụ thuộc CDN |

## 1. Cấu hình

Mở `config.js`, dán địa chỉ Web App (kết thúc bằng `/exec`) vào `API_URL`.

## 2. Chạy thử trên máy

Cần chạy qua một máy chủ nhỏ (không mở trực tiếp bằng cách bấm đúp `index.html`, vì trình duyệt chặn).
Mở PowerShell trong thư mục này và chạy một trong hai lệnh:

```
python -m http.server 8080
```
hoặc, nếu đã cài Node.js:
```
npx serve -l 8080
```
Rồi mở http://localhost:8080 .

## 3. Đưa lên GitHub Pages (lần đầu)

1. Cài Git: https://git-scm.com/download/win (bấm Next đến hết).
2. Trên github.com bấm **New repository**, đặt tên **nha-tro-app**, chọn **Public**, KHÔNG tick "Add a README". Bấm Create.
3. Mở PowerShell trong thư mục này, chạy lần lượt (thay `TEN_GITHUB` bằng tên tài khoản của bạn):
```
git init
git add .
git commit -m "Ban dau"
git branch -M main
git remote add origin https://github.com/TEN_GITHUB/nha-tro-app.git
git push -u origin main
```
4. Trên GitHub: **Settings ▸ Pages ▸ Build and deployment ▸ Source: Deploy from a branch ▸ Branch: `main`, thư mục `/ (root)` ▸ Save**.
5. Đợi khoảng 1 phút, địa chỉ ứng dụng là `https://TEN_GITHUB.github.io/nha-tro-app/` — đây là địa chỉ gửi cho khách.

## 4. Cập nhật về sau

Sửa file trên máy → mở PowerShell trong thư mục → chạy:
```
git add .
git commit -m "Mo ta thay doi"
git push
```
Đợi khoảng 1 phút rồi bấm **Ctrl + F5** để tải lại bản mới.

Muốn **bắt mọi khách đang mở bản cũ phải tải lại**: tăng `VERSION` trong `config.js` (ví dụ `1.2.1`) và đặt `phien_ban_toi_thieu` bằng đúng số đó ở sheet `Config` của file master.

## 5. Bảo mật (đã làm sẵn)

- Repo public là bình thường: **không có bí mật nào** trong code. Mật khẩu, khoá ký, ID Google Sheet nằm ở máy chủ Apps Script.
- Mọi quyền hạn được **backend** kiểm tra ở từng lần gọi; ẩn nút ở giao diện chỉ để tiện dùng.
- `index.html` có CSP: chặn script lạ, chỉ cho gọi dữ liệu tới `script.google.com`.
- Dữ liệu người dùng nhập luôn được hiển thị dạng chữ (không chạy như mã). Hợp đồng/phiếu in sẽ hiển thị trong khung `iframe sandbox`.
- Phiên đăng nhập lưu ở `sessionStorage` (đóng tab là mất), trừ khi người dùng tick "Ghi nhớ đăng nhập trên máy này".

## Giấy phép thư viện

Vue (MIT), Chart.js (MIT), Lucide (ISC — `vendor/LUCIDE-LICENSE.txt`), Inter (SIL OFL — `fonts/INTER-LICENSE.txt`).
