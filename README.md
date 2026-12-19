# Chíp English 6 — V2 (Ôn thi học kỳ I · 2026–2027)

Ứng dụng web tĩnh học và ôn thi Tiếng Anh lớp 6 học kỳ I (Unit 1–6), chạy hoàn toàn bằng HTML, CSS và JavaScript ES Modules thuần. **Không cần backend, API key, database, npm hay chi phí vận hành.** Tương thích trực tiếp với GitHub Pages ở đường dẫn con `/ngocdiep-english6/`.

## Chạy trên máy cục bộ

Do V2 dùng ES modules và `fetch('./data/...')`, hãy mở qua máy chủ tĩnh thay vì double-click trực tiếp `index.html`:

```bash
python3 -m http.server 8000
```

Sau đó truy cập `http://localhost:8000/`.

> Bản V1 đơn tệp gốc vẫn được lưu nguyên vẹn tại `baseline/v1-index.html` và trên tag Git `v1-baseline`.

## Triển khai miễn phí lên GitHub Pages

Repository đích: `https://github.com/dinhchinh82/ngocdiep-english6`  
Địa chỉ dự kiến sau khi bật Pages: `https://dinhchinh82.github.io/ngocdiep-english6/`

1. Tạo bản artifact tĩnh sạch (chỉ chứa `index.html`, `.nojekyll`, `README.md`, `src/`, `data/`, `assets/` — **không** kèm `references/` hay dữ liệu cá nhân):
   ```bash
   node scripts/build-pages-artifact.mjs
   ```
2. Đưa nội dung thư mục `dist-pages/` lên nhánh xuất bản (hoặc cấu hình GitHub Pages deploy từ nhánh `main` nếu chỉ đẩy các file runtime lên `main` / nhánh `gh-pages`).
3. Trên GitHub: vào **Settings → Pages → Build and deployment**, chọn **Deploy from a branch**, chọn nhánh & thư mục `/ (root)`, bấm **Save**.
4. Mở `https://dinhchinh82.github.io/ngocdiep-english6/` trên máy tính hoặc Safari iOS (`Share → Add to Home Screen`).

## Tính năng chính (V2 · P0 + P1)

- **Bảo toàn 100% V1:** 275 câu hỏi gốc (`school: 123`, `test1: 40`, `test2: 40`, `vocab: 63`, `extra: 9`), 4 ảnh biển báo PNG, 4 bài nghe MP3, 2 đề cố định, chế độ trộn phần V1, và đáp án kép của `e10-6` (`is going` / `are going`).
- **Bổ sung V2 (29 bài luyện đã duyệt, `examEligible: false`):** 6 sắp xếp từ (`reorder`), 6 gõ câu ngắn (`fill`), 3 viết đoạn tự đánh giá theo rubric (`self_assess`, không chấm tự động), 10 điền từ ngữ pháp (1 câu/chủ điểm), 4 chép chính tả từ transcript đề thử (`dictation`).
- **Loại trừ minh bạch (`data/questions/pending.json`):** Ex.15 câu 3 (ảnh mờ) và Ex.17–18 (thiếu audio gốc) tách riêng, **không** đưa vào chấm điểm.
- **Học theo Unit 1–6:** trang riêng từng Unit gồm Học kiến thức, Luyện kỹ năng (chỉ hiện kỹ năng có học liệu), Ôn lỗi, Mini test và Luyện nói.
- **Từ vựng & Flashcard (`63 từ`):** lật thẻ EN↔VI, khoá nút đánh giá khi chưa lật, nghe TTS (fallback an toàn), lặp lại ngắt quãng (`Again 10p / Hard 1d / Good 1→30d / Easy ≥3d`), chế độ EN→VI, VI→EN, Chính tả, Điền vào câu, Nghe chọn nghĩa, Ghép cặp.
- **10 chủ điểm ngữ pháp:** công thức, ví dụ Anh–Việt, bẫy thường gặp, bài tập chuyên sâu, mini test 5/10/20 câu, gắn nhãn ưu tiên khi `< 70%` (≥ 5 lượt).
- **Luyện nghe & Chép chính tả:** 4 đoạn nghe giữ vị trí phát khi chuyển câu cùng đoạn (không chồng tiếng), chỉnh tốc độ 0.75x/1x/1.25x trong luyện tập, chính sách giới hạn 2 lượt bắt đầu (lưu qua reload) cho đề thi sinh tự động, đối chiếu từng từ cho dictation.
- **Thi thử & Sinh đề theo blueprint:** 2 đề cố định V1, đề trộn phần V1, **engine sinh đề V2** (8 nghe + 6 phát âm + 12 ngữ pháp + 8 đọc + 6 viết = 40 câu / 60 phút / 10 điểm) với seed tái lập, giữ nguyên nhóm bài đọc/nghe, báo thiếu ngân hàng rõ ràng thay vì tự giảm quota; đồng hồ deadline tuyệt đối & nộp bài idempotent (chống ghi trùng lịch sử).
- **Tiến độ, Ôn lỗi & Sao lưu:** tự động nâng cấp dữ liệu từ `localStorage["chip-english6-v1"]` sang `chip-english6-v2` (giữ nguyên key V1 để rollback), tự nộp đúng 1 lần nếu đề thi V1 đang dở đã hết hạn, biểu đồ xu hướng điểm, báo cáo CSV phụ huynh, xuất/nhập JSON hỗ trợ cả V1 và V2 có kiểm tra an toàn (chống XSS).

## Kiểm thử

```bash
node scripts/validate-content.mjs
node --test tests/unit/*.test.mjs
node tests/e2e/run-e2e.mjs
node scripts/build-pages-artifact.mjs
node tests/e2e/run-e2e.mjs --root dist-pages --smoke
```

Xem chi tiết kết quả và giới hạn tại [docs/TEST_REPORT.md](docs/TEST_REPORT.md) và hướng dẫn thêm học liệu tại [docs/CONTENT_GUIDE.md](docs/CONTENT_GUIDE.md).

## Quyền riêng tư & giới hạn

- Đáp án nằm trong mã nguồn tĩnh vì đây là ứng dụng tự luyện cá nhân, không phải hệ thống thi bảo mật.
- Đáp án các bài tập đề cương là đáp án tham khảo, không phải đáp án chính thức của nhà trường.
- 4 file MP3 sử dụng giọng đọc tổng hợp tiếng Anh theo transcript đề thử.
- Không thu âm giọng nói, không chấm phát âm bằng AI, không gửi analytics hay tiến độ học sinh lên bất kỳ máy chủ nào.
