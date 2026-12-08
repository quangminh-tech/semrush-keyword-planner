# Keyword Planner · Semrush

Công cụ nằm ở **Settings → Keyword Planner**, đường dẫn `/settings/keyword-planner`. Trang gốc mở trực tiếp công cụ. Dùng liên kết **Settings** để mở khu tải dữ liệu và cấu hình API tại `/settings`.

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
3. Khi deploy xong, mở URL dịch vụ, chọn **Settings**, rồi chọn CSV Semrush hoặc JSON dự án và bấm **Nhập và phân nhóm**.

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
- Trong **Settings → Phân tích bằng AI**, chọn nhà cung cấp, nhập key, bấm **Kiểm tra API key / tải model**, chọn model và bấm **Test model** nếu cần xác nhận khả năng tạo JSON (test chỉ gửi dữ liệu giả lập, có thể tính phí API). Sau đó chọn phạm vi và bấm **Chạy AI**. Không còn model cố định.
- Phạm vi lớn được chia tuần tự tối đa 100 từ khóa/lượt, ưu tiên giữ nhóm cũ gần nhau. Chỉ áp dụng sau khi tất cả lượt thành công và đủ ID; kiểm tra thủ công các cụm tương đồng giữa lượt vì AI không có toàn bộ ngữ cảnh trong mỗi lượt.
- Khi API lỗi, giao diện hiển thị HTTP, mã lỗi và thông báo gốc đã che key. `FAILED_PRECONDITION`: đối chiếu thông báo gốc với billing và khu vực IP outbound Render; thử cùng key/model trên máy local. Không tự đổi region của dịch vụ hiện có. `429`: kiểm tra quota, thử lại sau; `404`: tải lại model; `400`: thử model hỗ trợ JSON schema. Danh sách model không bảo đảm quyền gọi model hoặc hạn mức.
- Kiểm tra nội bộ: `npm test` chạy kiểm thử API giả lập, không cần key và không gửi dữ liệu ra ngoài.
- Lấy OpenAI API key tại https://platform.openai.com/api-keys hoặc Gemini API key tại https://aistudio.google.com/apikey. Dự án API cần có quyền truy cập model và hạn mức. Khi chạy, máy chủ chuyển các từ khóa trong phạm vi đã chọn đến nhà cung cấp tương ứng. Key chỉ nằm trong ô nhập của trang đang mở, được gửi trong header yêu cầu, không ghi ra log hoặc tệp và không được lưu vào dự án. Bấm **Xóa key** để xóa ô nhập.
- **Dùng prompt thủ công** vẫn có sẵn nếu bạn muốn sao chép prompt và dán JSON trả về từ công cụ AI khác. Các chỉ số Semrush gốc được giữ nguyên.
- Mỗi trình duyệt giữ dự án của mình. Dùng **Lưu dự án JSON** để sao lưu hoặc chuyển dữ liệu giữa máy. Tệp gốc được đọc trong trình duyệt. Khi bấm Chạy AI, chỉ dữ liệu dùng để tạo prompt trong phạm vi đã chọn được gửi qua máy chủ đến nhà cung cấp đã chọn. Giao diện triển khai theo cấu hình này có thể truy cập qua URL Render.
