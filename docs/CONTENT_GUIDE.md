# Hướng dẫn quản lý & mở rộng học liệu (V2)

Tài liệu này mô tả cấu trúc dữ liệu `data/` để phụ huynh hoặc developer bổ sung câu hỏi, từ vựng, bài học hoặc bài nghe mới một cách an toàn mà không phải sửa code UI.

## Cấu trúc thư mục `data/`

| Đường dẫn | Nội dung |
|---|---|
| `data/manifest.json` | Phiên bản schema (`2`), phiên bản học liệu (`2.0.0`), danh sách file JSON và 8 asset nhị phân kèm SHA-256. |
| `data/curricula/english6-term1.json` | Cấu trúc Unit 1–6 (tiêu đề, trọng tâm ngữ pháp, cặp âm, chủ đề nói). |
| `data/topics.json` | Ánh xạ tag số V1 (`1..10 -> g1..g10`, `11 -> vocab-dialogue`), subtopics và themes liên kỹ năng. |
| `data/groups.json` | 22 nhóm ngữ cảnh nguyên vẹn (`passage`, `notice`, `cloze`, `sequence`, `listening`). |
| `data/questions/school.json` | 123 câu đề cương trường (Ex.1–20, bỏ Ex.15-3 và Ex.17–18). |
| `data/questions/mock01.json`, `mock02.json` | 40 câu/đề cố định (8 nghe + 6 âm + 12 ngữ pháp + 8 đọc + 6 viết). |
| `data/questions/vocabulary.json` | 63 câu trắc nghiệm từ vựng V1 (Unit 1–6). |
| `data/questions/extra.json` | 9 câu ngữ pháp bổ sung V1 (`g1`–`g9`). |
| `data/questions/supplemental-v2.json` | 29 bài luyện V2 (`reorder`, `fill`, `dictation`, `self_assess`), `examEligible: false`. |
| `data/questions/pending.json` | 10 mục chưa đủ nguồn (Ex.15-3, Ex.17–18), `status: "needs_source"`, không vào chấm điểm. |
| `data/words.json` | 63 từ vựng ổn định (`w-u1-1` … `w-u6-11`) kèm `pos`, `ipa`, `exampleEn`, `exampleVi`. |
| `data/lessons.json` | Lộ trình 5 buổi, 10 bài ngữ pháp có cấu trúc, phát âm/minimal pairs, 3 bài nói mẫu & checklist. |
| `data/blueprints.json` | Blueprint đề chuẩn `term1-40q-v1` (40 câu, 3600s, 10 điểm). |
| `data/exams.json` | Định nghĩa 2 đề cố định `fixed-test-1` và `fixed-test-2`. |

## Quy tắc bắt buộc khi thêm học liệu

1. **Không sửa/xóa ID V1 cũ** (`e1-1`..`e20-6`, `t1-1`..`t2-40`, `v1-1`..`v6-11`, `g1`..`g9`, `w-u1-1`..`w-u6-11`) để bảo toàn lịch sử người dùng.
2. **Option ID ổn định:** Mỗi option của câu trắc nghiệm có `id` duy nhất dạng `<questionId>:opt<idx>` (0-based). Câu có nhiều đáp án đúng (như `e10-6`) liệt kê tất cả vào `answerSpec.acceptedOptionIds`.
3. **Giữ thẻ gạch chân phát âm:** Dùng `<u>...</u>` cho phần gạch chân ở câu phát âm; UI sẽ giữ nguyên qua Allowlist Sanitizer ngay cả khi trộn thứ tự đáp án.
4. **Minh bạch nguồn (`provenance`):** Mọi câu hỏi phải có `provenance.origin`, `locator` và `status: "reviewed"` mới được đưa vào file câu hỏi chính. Câu chưa xác minh / thiếu audio để trong `data/questions/pending.json`.
5. **Nhóm bài đọc / bài nghe (`groups.json`):** Các câu dùng chung passage hoặc file MP3 phải khai báo cùng `groupId` và nằm trong `group.questionIds` đúng thứ tự để engine sinh đề không bao giờ tách rời ngữ cảnh.
6. **Asset tương đối:** File ảnh/MP3 mới đặt trong `assets/signs/` hoặc `assets/audio/`, khai báo đường dẫn tương đối `./assets/...` trong `data/manifest.json` (tuyệt đối không dùng `/assets/...`).

## Kiểm tra sau khi sửa dữ liệu

Chạy bộ kiểm tra tự động trước khi commit hoặc build:

```bash
node scripts/validate-content.mjs
node --test tests/unit/*.test.mjs
```

Validator sẽ chặn mọi lỗi ID trùng, dangling ref (`groupId`, `audioRef`, `imageRef`, `unitId`, `grammarId`), option trùng nội dung, câu pending lọt vào pool chấm điểm, sai blueprint đề cố định, hoặc lệch checksum SHA-256 của tài nguyên gốc.

## Tái sinh dữ liệu gốc từ V1

```bash
node scripts/migrate-v1.mjs
```

Script đọc trực tiếp `baseline/v1-index.html` (đã đối chiếu SHA-256), tách 8 tài nguyên nhị phân và xuất toàn bộ JSON V2 một cách tái lập (idempotent).
