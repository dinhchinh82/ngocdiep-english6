# Chíp English 6 — Antigravity DevKit

Gói tổng hợp để phát triển V2 từ source V1 có sẵn. Chưa thực hiện nâng cấp V2; mã nguồn website V1 được giữ nguyên từng byte.

## Bắt đầu

1. Giải nén ZIP và mở thư mục `Chip_English6_Antigravity_DevKit` trong Antigravity.
2. Đọc `CHIP_ENGLISH6_PRODUCT_TECH_SPEC_V2.md` (đặc tả chức năng, dữ liệu, kiến trúc, migration, kiểm thử).
3. Đọc `CHIP_ENGLISH6_ANTIGRAVITY_GOAL.md` và đưa nội dung GOAL vào agent.
4. Agent nhận diện `index.html` là source chính hiện tại; đọc thêm `README.md` và thư mục `references/`.
5. Phát triển trên nhánh riêng, bảo toàn 275 ID câu hỏi, dữ liệu localStorage và các đề thi cố định; kiểm thử trước khi triển khai.

## Chạy thử V1

Mở `index.html` trực tiếp hoặc trong Terminal tại thư mục này:

```bash
python3 -m http.server 8000
```

Truy cập http://localhost:8000/ . HTML chứa toàn bộ 275 câu, 4 ảnh và 4 MP3, không cần cài thư viện.

## File tham chiếu

- `references/De_cuong_on_tap_Tieng_Anh_6_Chip.pdf` và `.docx`: đề cương nhà trường đã nhận dạng và chuẩn hóa.
- `references/01_So_tay_on_tap_Anh_6_Chip.pdf`: kiến thức và từ vựng.
- `references/02_Dap_an_giai_thich_de_cuong_Chip.pdf`: đáp án, giải thích tham khảo.
- `references/03_Hai_de_thi_thu_Anh_6_Chip.pdf`: đề thử 1 và 2.
- `references/04_Dap_an_va_bai_nghe_de_thu_Chip.pdf`: đáp án thử và transcript.
- `BASELINE_MANIFEST.json`: số câu, tài nguyên nhúng và checksum các tệp nguồn.

Không bao gồm scan giấy tờ gốc chưa chuẩn hóa. Câu gốc bị mờ/thiếu audio đã được ghi chú trong tài liệu đặc tả, không tự tạo đáp án thay thế.

## Lưu ý khi đưa lên GitHub

Đây là **gói phát triển riêng**, không phải gói publish toàn bộ. `references/` được đưa vào .gitignore; không công khai học liệu riêng hoặc tiến độ của học sinh. Nếu dùng Pages, nên chỉ xuất bản các file website cần chạy (V1: index.html và .nojekyll; V2: static build/output đã kiểm tra) thay vì upload toàn bộ DevKit. File .gitignore không tự bảo vệ dữ liệu đã commit hoặc upload thủ công.
