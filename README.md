# rbxvng-psfix — Roblox Quick Join

Trang tĩnh mở thẳng app Roblox (**VNG & Global**) vào Private Server hoặc Join bạn bè bằng deep link (`roblox://` / `intent://`), bỏ qua bước tải `roblox.com`.

**Live:** https://j7x69.github.io/rbxvng-psfix/

> **Note:** iOS is currently not supported — mình sẽ xem và xử lý sau. Trên PC và Android dùng bình thường.

## Tính năng chính
- **Vào nhanh 1 chạm:** Tự gọi `roblox://` (PC) hoặc chọn riêng **Roblox VNG** / **Roblox Global** qua `intent://` (Android, có fallback về Google Play).
- **Tự lấy tên game / bạn bè:** Tự tra tên qua `roproxy.com` khi có `placeId` hoặc `follow`. *(Link `/share?code=...` yêu cầu cookie phía server nên hãy nhập thêm ô **Tên phòng** nếu muốn hiển thị tên.)*
- **Tạo link share ngay trên web:** Dán link Roblox hoặc nhập tay `Place ID` / `Access Code` / `Link Code` / `Share Code` / `Follow User ID`.
- **Giao diện Liquid Glass:** Khúc xạ viền SVG chỉ chạy trên desktop (`assets/refraction.js`), tự tắt trên thiết bị cảm ứng để cuộn mượt.
- **Bảo mật:** Có CSP chặt, validate đầu vào, render DOM bằng `textContent` (không dùng `innerHTML`).

## Các tham số URL hỗ trợ
| Chế độ | Ví dụ query | Cần `placeId`? |
| :--- | :--- | :---: |
| **Access Code (từ ADB)** | `?placeId=2753915549&accessCode=<uuid>` | Có |
| **Link Code (link cũ)** | `?placeId=2753915549&linkCode=<linkCode>` | Có |
| **Share Link (link mới)** | `?code=<code>&type=Server` | Không |
| **Join bạn bè** | `?follow=<userId>` | Không |
| **Tên hiển thị tuỳ chọn** | Thêm `&name=Ten+Phong` | — |

## Lấy nhanh `placeId` + `accessCode` bằng ADB (Windows)
Khi đã kết nối điện thoại Android qua ADB và vào sẵn phòng Private Server:

```powershell
powershell -ExecutionPolicy Bypass -File ".\scripts\get-server.ps1" -BaseUrl "https://j7x69.github.io/rbxvng-psfix"
```

Script sẽ quét `logcat`, trích `placeId` + `accessCode` mới nhất và copy link share vào clipboard.

## Cấu trúc thư mục
```text
.
├── index.html
├── README.md
├── assets/
│   ├── app.js
│   ├── refraction.js
│   ├── tokens.css
│   ├── bg.jpg
│   ├── vietqr.png
│   ├── vietqr-code.png
│   ├── logo-mb.svg
│   ├── logo-napas247.svg
│   └── logo-vietqr.svg
└── scripts/
    └── get-server.ps1
```

## Lưu ý
- **Lỗi 524:** Nghĩa là tài khoản không có quyền vào Private Server (chưa kết bạn với chủ phòng, chưa có trong danh sách cho phép, hoặc cài đặt Privacy chặn lời mời).
- **Trình duyệt trong app (Zalo, Messenger, TikTok, Instagram, Line):** Nếu bấm không nhảy sang app Roblox, hãy mở bằng **Chrome** ngoài.
- **Cập nhật file trên GitHub Pages:** Khi sửa `tokens.css`, `app.js` hoặc `refraction.js`, nhớ tăng `?v=...` để tránh lệch cache trình duyệt (`max-age=600`).
