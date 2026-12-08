# Keyword Planner · Semrush

Công cụ nằm ở **Settings → Keyword Planner**, đường dẫn `/settings/keyword-planner`. Trang gốc mở trực tiếp công cụ. Dùng liên kết **Settings** để quay về danh sách công cụ.

## Chạy trên máy

Yêu cầu Node.js 22 hoặc 24.

```sh
npm ci
npm start
```

Mở `http://localhost:3000`. Có thể đặt biến môi trường `PORT` để đổi cổng.

## Đưa lên Render

1. Giải nén và đẩy **các file ở thư mục gốc của ZIP** lên repository GitHub. `package.json`, `server.mjs` và `render.yaml` nằm ở gốc repository.
2. Trong Render, chọn **New → Blueprint** và kết nối repo. File `render.yaml` khai báo Web Service Node.js gói Free và đường dẫn kiểm tra `/health`.
3. Khi deploy xong, mở URL dịch vụ rồi chọn **Nhập dữ liệu**. Nhập CSV xuất từ Semrush hoặc JSON đã lưu từ Keyword Planner.

Nếu tạo dịch vụ thủ công bằng **New → Web Service**, dùng các giá trị sau.

| Mục | Giá trị |
| --- | --- |
| Runtime | Node |
| Root Directory | Để trống nếu mã nguồn nằm ở gốc repo |
| Build Command | `npm ci && npm run check` |
| Start Command | `npm start` |
| Health Check Path | `/health` |
| Instance Type | Free |

## Sử dụng

- Nhập CSV có cột Keyword và Volume. Công cụ đọc KD, Intent và các cột Semrush còn lại khi có. Tệp JSON từ phiên bản trước nhập lại được.
- Lọc theo từ khóa, Pillar, Subpillar, nhóm, Volume, KD, Intent và trạng thái. Chọn tên nhóm để sửa tiêu đề, từ khóa chính hoặc dàn ý. Chọn **Tải Excel** để xuất toàn bộ hoặc theo bộ lọc.
- Nút **Phân tích với AI** tạo prompt để sao chép tới công cụ AI bạn chọn. Dán JSON trả về để áp dụng nhóm, dàn ý và gợi ý từ khóa. Chỉ số Semrush gốc được giữ nguyên.
- Mỗi trình duyệt giữ dự án của mình. Dùng **Lưu dự án JSON** để sao lưu hoặc chuyển dữ liệu giữa máy. Server chỉ phục vụ giao diện và tài nguyên tĩnh. Dữ liệu Semrush thật được nhập riêng qua trình duyệt. Giao diện triển khai theo cấu hình này có thể truy cập qua URL Render.
