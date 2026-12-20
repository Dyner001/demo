# EconPlay — Học Kinh tế vi mô / vĩ mô qua đồ thị tương tác

EconPlay là website frontend mô phỏng nền tảng dạy và học Kinh tế: đồ thị cung – cầu tương tác, mô phỏng chính sách (thuế, trợ cấp, giá trần, giá sàn), làm bài tập có chấm tự động và phản hồi của giảng viên. Toàn bộ dữ liệu là mock, lưu trong LocalStorage — không cần backend.

## Công nghệ

- React 18 + Vite 6, JavaScript (JSX)
- React Router v6 (route bảo vệ theo vai trò, trang 403/404)
- CSS thuần với design token, giao diện responsive
- lucide-react cho icon
- SVG tự vẽ cho đồ thị cung – cầu và biểu đồ thống kê

## Cài đặt & chạy

```bash
npm install
npm run dev      # chạy dev server, mặc định http://localhost:5173
npm run build    # build bản production vào thư mục dist
npm run preview  # xem thử bản build
```

Yêu cầu Node.js 18+.

## Tài khoản demo

Mật khẩu chung cho tất cả tài khoản: **123456**

| Vai trò | Email | Ghi chú |
| --- | --- | --- |
| Quản trị viên | `admin@econplay.edu.vn` | Toàn quyền hệ thống |
| Giảng viên | `gv01@econplay.edu.vn` | Lớp Kinh tế vi mô |
| Giảng viên | `gv02@econplay.edu.vn` | Lớp Kinh tế vĩ mô |
| Sinh viên | `sv01@econplay.edu.vn` … `sv08@econplay.edu.vn` | Thuộc các lớp của gv01/gv02; `sv08` mặc định bị khóa để thử luồng tài khoản tạm khóa |

Trang đăng nhập có nút điền nhanh tài khoản demo.

## Chức năng chính

**Khách**
- Trang chủ giới thiệu, xem trước bài học công khai
- Trang `/video`: xem video 3D 20 giây "Cung – cầu và giá cân bằng" (thuyết minh tiếng Việt, phát tại chỗ bằng trình phát HTML5, kèm tóm tắt 4 cảnh và công thức đồ thị)
- Đăng ký (tự đăng nhập sau khi đăng ký), đăng nhập, quên mật khẩu (mã demo `ECON-2468`)
- Trang 403/404 hiển thị khi truy cập sai vai trò hoặc đường dẫn không tồn tại

**Sinh viên**
- Dashboard tiến độ học tập theo chủ đề
- Đồ thị cung – cầu tương tác: kéo thanh trượt, nhập tham số, cập nhật P*/Q* trực tiếp
- Mô phỏng thị trường: thuế, trợ cấp, giá trần, giá sàn — đồ thị trước/sau, chỉ số (thặng dư, tổn thất vô ích, tỉ lệ chịu thuế) và giải thích bằng ngôn ngữ thường
- Làm bài tập: trắc nghiệm và điền số, kiểm tra còn câu trống, giới hạn số lượt, nộp bài chấm tự động ngay, xem lời giải từng bước (theo cấu hình)
- Xem kết quả, nhận xét và điểm đã công bố của giảng viên

**Giảng viên**
- Dashboard lớp: số sinh viên, tỉ lệ hoàn thành, phổ điểm, bài nộp chờ chấm
- Quản lý chủ đề và khái niệm
- Trình dựng đồ thị và kịch bản mô phỏng, xem trước trực tiếp
- Tạo/sửa/lưu trữ bài tập và đề kiểm tra: câu hỏi, đáp án, lời giải, điểm, rubric; tìm kiếm, lọc, sắp xếp
- Chấm bài: nạp rubric, nhận xét, công bố điểm cho sinh viên

**Quản trị viên**
- Dashboard hệ thống: người dùng, lớp, bài nộp, mức độ hoạt động
- Quản lý tài khoản: tìm kiếm, lọc, tạo, sửa, khóa/mở khóa (có xác nhận), gán vai trò
- Quản lý lớp học
- Cấu hình hệ thống (số lượt làm bài, hiện lời giải sau khi nộp…) và reset dữ liệu demo

## Dữ liệu & cách reset

- CSDL mock: `localStorage["econplay.db.v1"]`
- Phiên đăng nhập: `localStorage["econplay.session.v1"]`
- Dữ liệu mẫu được seed tự động ở lần chạy đầu tiên, gồm người dùng, chủ đề, khái niệm, đồ thị, mô phỏng, bài tập, đề kiểm tra, bài nộp và nhật ký tiến độ.
- Reset: vào **Quản trị → Cấu hình hệ thống → Vùng nguy hiểm → Đặt lại dữ liệu demo**, hoặc xóa hai khóa LocalStorage trên rồi tải lại trang.

## Phần mô phỏng (không dùng dịch vụ thật)

- Đăng nhập/đăng ký chỉ mô phỏng phía client; mật khẩu lưu dạng thường trong LocalStorage, **không dùng cho dữ liệu thật**.
- Gợi ý bài tập bằng "AI" là mô phỏng: sinh nội dung từ mẫu, người dùng có thể xem, sửa hoặc bỏ qua.
- Email quên mật khẩu không được gửi thật; mã đặt lại hiển thị ngay trên trang.
- Không có backend, không gọi API AI thật.
- Độ trễ 60–760ms được thêm vào service để mô phỏng trạng thái tải.

## Cấu trúc thư mục

```
src/
  components/   # UI dùng chung, layout, đồ thị, modal, feedback
  context/      # Auth, Toast
  data/         # seed.js — dữ liệu mẫu
  hooks/        # useAsync, useClickOutside
  pages/        # public, student, teacher, admin
  services/     # api.js — toàn bộ thao tác dữ liệu
  styles/       # CSS, design token
  utils/        # kinh tế học, định dạng, đường dẫn
```

## Kiểm tra đã chạy

- `npm run build` — build thành công (Vite 6.4.6, 1639 module). Có cảnh báo bundle > 500 kB, không chặn build.
- Đã thao tác thử trên trình duyệt: đăng nhập/đăng xuất từng vai trò, chặn sai vai trò, đăng ký, quên mật khẩu, cập nhật hồ sơ, cài đặt; làm bài và nộp bài (chấm tự động 10/10, lời giải từng bước, lưu bền); giảng viên tạo/sửa bài tập, chấm và công bố điểm; quản trị tìm/tạo/khóa tài khoản (có xác nhận) và đăng nhập tài khoản bị khóa hiển thị đúng thông báo.
- Trang `/video`: build với `VITE_BASE=/demo/`, phục vụ dưới đường dẫn `/demo/` và mở bằng Chrome headless — video tải được (HTTP 200, `video/mp4`, 19.1 MB), metadata 1920×1080, dài 20 s, phát được (`currentTime` tăng, không lỗi); menu desktop và menu mobile đều điều hướng tới trang, không tràn ngang trên màn hình 390 px.
