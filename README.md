# Chíp English 6 — Ôn thi cuối học kỳ I (2026–2027)

Ứng dụng web tĩnh dùng HTML, CSS, JavaScript thuần. Không cần backend, API key, npm, database, hay dịch vụ bên ngoài. Tất cả dữ liệu câu hỏi, hình và 4 bài nghe MP3 được nhúng trong `index.html` (~1 MB). Có thể mở trực tiếp trên trình duyệt máy tính hoặc triển khai GitHub Pages.

## Triển khai GitHub Pages

1. Tạo repository GitHub, ví dụ `chip-english-6` (Public để dùng Pages miễn phí với tài khoản cá nhân Free; kiểm tra quyền hiển thị trước khi đăng).
2. Giải nén gói ZIP. Đưa `index.html`, `README.md` và `.nojekyll` lên thư mục gốc của nhánh `main` bằng Add file → Upload files hoặc Git.
3. Vào **Settings → Pages**. Trong **Build and deployment**, chọn **Deploy from a branch**, chọn `main` và `/ (root)`, sau đó Save.
4. Khi GitHub báo triển khai thành công, chọn Visit site. Địa chỉ dự kiến `https://<username>.github.io/chip-english-6/` (thay username và tên repo thực tế).
5. Mở đường dẫn trên điện thoại/iPad. Trên Safari iOS, có thể dùng Share → Add to Home Screen để tạo lối tắt.

Nếu dùng Git CLI với repository mới đã tạo:

```bash
cd chip-english-web
git init -b main
git add .
git commit -m "Initial English 6 revision website"
git remote add origin https://github.com/<username>/chip-english-6.git
git push -u origin main
```

## Chức năng

- 275 câu: 123 câu chấm được từ bản đánh máy đề cương trường, 80 câu từ hai đề thử, 63 câu từ vựng thuộc 6 Unit, 9 câu ngữ pháp bổ sung.
- Luyện theo dạng bài, Exercise, chủ điểm ngữ pháp, Unit từ vựng, nguồn và số câu; có giải thích ngay. Có thể ôn tất cả câu hoặc chọn 10/20/40 câu ngẫu nhiên (tối đa số câu sẵn có).
- Thi thử 2 đề cố định và chế độ tổng hợp ngẫu nhiên theo từng phần từ 2 đề, 40 câu/60 phút, thang 10, mỗi câu 0,25 điểm. Không hiện đáp án trước khi nộp; đánh dấu câu cần xem lại, di chuyển giữa các câu, nộp tự động khi hết thời gian (nếu trang đang mở; nếu đã đóng thì xử lý khi mở lại).
- 4 đoạn nghe MP3 tạo bằng giọng đọc tổng hợp tiếng Anh, dựa trên transcript đề thử; có thể phát lại. Giải thích và transcript hiển thị khi chữa bài.
- Sổ tay kiến thức ngữ pháp, từ vựng, phát âm, 3 bài nói mẫu với đồng hồ luyện nói 60 giây.
- Lưu bài đang làm, kết quả 100 lần nộp gần nhất, số câu đã làm, danh sách câu sai bằng localStorage. Có xuất JSON lịch sử. Không có đồng bộ nhiều máy hoặc tài khoản.

## Nội dung và giới hạn

Nguồn: bản đánh máy đề cương English 6 (trang 9–18) và 4 PDF bổ trợ đã tạo cho Chíp. Câu 3 Ex.15 bị mờ, Ex.17–18 không có audio chính thức nên bỏ khỏi ngân hàng chấm điểm. Ex.10 câu 6 chấp nhận is going và are going theo cách hiểu danh từ tập hợp. Những câu bị cắt trong bản scan đã được phục dựng như bản đánh máy trước đó. Đáp án là tham khảo, không phải đáp án chính thức của trường. Các câu bổ trợ và đề thử không phải đề chính thức. Speaking chỉ tự luyện, không chấm phát âm bằng AI.

Nếu repo/site công khai, nội dung câu hỏi, đáp án và tên hiển thị Chíp có thể xem công khai. Đáp án nằm trong mã nguồn vì đây là ứng dụng tự luyện, không phải hệ thống thi bảo mật. Tiến độ chỉ nằm trên trình duyệt đang dùng, không gửi đến GitHub; xóa dữ liệu trình duyệt có thể mất tiến độ. Không đăng thông tin cá nhân khác vào repo.

## Cách sửa hoặc mở rộng

Trong `index.html`, tìm `<script id="data" type="application/json">`. Dữ liệu JSON gồm `questions`, `study`, `vocab`, `topics`, `assets`. Mỗi câu hỏi có ID duy nhất, `source`, `category`, `q`, `options`, `answer` (chỉ số 0-based), `why`, `context`; có thể có `exercise`, `unit`, `topics`, `image`, `audio`, `transcript`, `also`. Giữ ID cũ để lịch sử vẫn hợp lệ. Hai đề cố định dựa vào `source=test1/test2` và thứ tự trong mảng, mỗi đề 40 câu. Đề ngẫu nhiên trộn cả nhóm theo category để bảo toàn ngữ cảnh. Có thể sửa CSS/JS trực tiếp không cần build.

## Kiểm tra

Đã chạy kiểm tra giao diện desktop/mobile bằng Chromium headless với HTML nạp trực tiếp và mô phỏng localStorage do môi trường kiểm tra chặn điều hướng file/localhost. Đã kiểm tra chọn chuyên mục, trả lời, giải thích, tiếp tục bài, thi thử, ẩn đáp án, bài đọc, nộp bài, lịch sử, sổ tay và kích thước mobile. Chưa triển khai thử trên GitHub Pages hoặc thiết bị iOS thực tế.
