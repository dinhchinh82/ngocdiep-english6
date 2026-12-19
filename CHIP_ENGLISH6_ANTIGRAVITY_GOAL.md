# GOAL PROMPT — Chíp English 6 V2

Dùng nội dung dưới đây làm yêu cầu triển khai trong Antigravity (hoặc Codex). Đặt file này và `CHIP_ENGLISH6_PRODUCT_TECH_SPEC_V2.md` trong thư mục gốc repository hiện có. Nếu chưa có repository, giải nén `Chip_English6_GitHub_Pages.zip` trước. Có thể đặt các PDF/DOCX nguồn ở thư mục riêng ngoài thư mục publish; không commit scan gốc chứa thông tin cá nhân.

---

## GOAL

Bạn là kỹ sư full-stack kiêm chuyên gia phát triển web học tập, hãy nâng cấp ứng dụng **Chíp English 6** từ V1 thành hệ thống ôn luyện tiếng Anh lớp 6 học kỳ I có khả năng mở rộng, theo đúng tài liệu `CHIP_ENGLISH6_PRODUCT_TECH_SPEC_V2.md`.

Mục tiêu là **phát triển tiếp sản phẩm đang chạy**, không viết lại một bản demo hoặc chỉ tạo giao diện giả. Tự thực hiện kiểm tra, lập kế hoạch, sửa code, chạy test, kiểm tra kết quả và hoàn thiện tài liệu. Trong trường hợp thiếu quyền, nguồn học liệu hoặc gặp quyết định có ảnh hưởng đến dữ liệu, hosting, chi phí, quyền riêng tư, hãy dừng ở điểm an toàn, nêu blocker và yêu cầu xác nhận phù hợp.

### Input và tiêu chuẩn bắt buộc

1. Đọc kỹ spec, README, mã nguồn V1 và các file học liệu được cung cấp. Kiểm tra trạng thái Git và bảo toàn mọi chỉnh sửa đang có.
2. V1 có 275 câu chấm được: school 123, test1/2 mỗi đề 40, vocab 63, extra 9; 4 MP3, 4 ảnh; 2 đề cố định / 60 phút, 10 điểm; mixed exam; localStorage key `chip-english6-v1`. Hãy xác minh lại trực tiếp trước khi sửa.
3. Giữ nguyên ID, kiến thức, ngữ cảnh, option, accepted answers và nguồn V1; không thay nội dung chỉ để đạt số lượng. Không đưa Ex.15 câu 3 bị mờ hoặc Ex.17–18 thiếu audio vào chấm điểm gốc. Giữ hai đáp án hợp lệ cho e10-6.
4. Không xóa tiến độ người dùng; migration versioned, kiểm thử dữ liệu V1 thực tế, lưu raw V1 để rollback. Không bịa lịch sử còn thiếu.
5. Web V2 phải vẫn chạy được bằng static hosting GitHub Pages ở subpath repo, không bắt buộc server, API AI, database, tài khoản hoặc chi phí. Ưu tiên Vanilla JS + ES modules/JSON, hoặc giải thích lựa chọn framework nếu repo cần. Không commit secrets, dữ liệu cá nhân hoặc giọng nói của trẻ.
6. Các yêu cầu P0/P1 trong spec là ưu tiên. P2 chỉ làm sau khi P0/P1 đạt nghiệm thu hoặc có chỉ định khác.

### Phạm vi nâng cấp

- **Học theo Unit/chủ đề:** Unit 1–6, lesson, vocabulary, grammar, phonetics, listening, reading, writing, speaking. Filter nhiều chiều; gắn tags có căn cứ; chỉ hiển thị kỹ năng có học liệu.
- **Practice:** chọn dạng bài, grammar topic, Unit, Exercise, source, số câu; random không lặp; đánh dấu, bỏ qua, điều hướng; giải thích ngay; mini test chấm cuối. Giữ trạng thái và resume.
- **Vocabulary:** từ điển song ngữ, flashcards, EN→VI/VI→EN, spelling, matching, nghe từ, spaced review. Lưu word mastery bằng stable wordId.
- **Grammar:** 10 chủ điểm, công thức + ví dụ Anh–Việt, nhận biết lỗi và bài tập chuyên sâu; statistics theo topic.
- **Listening:** bài nghe theo đoạn, group audio, tốc độ, transcript theo mode, không reset/chồng audio; bài nghe từ/câu/đoạn và dictation với đáp án kiểm được; graceful error.
- **Phonetics, Reading, Writing, Speaking:** đúng context, gạch chân, hình biển báo; T/F, cloze, reorder, typed câu ngắn theo rubric; nói có timer/bài mẫu/checklist, không tuyên bố AI pronunciation scoring.
- **Exam:** giữ hai đề cố định, mixed V1; generator theo blueprint 8 nghe + 6 âm/trọng âm + 12 từ vựng/ngữ pháp + 8 đọc + 6 viết; 40 câu/60 phút/10 điểm. Sinh đề bảo toàn passage/audio group, seed, không duplicate; báo thiếu ngân hàng, không silently đổi quota.
- **Chấm điểm, review:** đúng/sai/bỏ trống, breakdown, điểm /10 chính xác, đáp án chỉ xuất hiện sau nộp ở exam mode, deadline tuyệt đối và submit idempotent; ôn câu sai, due review.
- **Tiến độ:** lịch sử, báo cáo Unit/topic/kỹ năng, questions seen, attempts, mastery, backup JSON export/import V1/V2, xóa có xác nhận. Không thu analytics ngoài.
- **Kỹ thuật:** versioned data, validate schema, distinct question IDs and option IDs, local storage adapter, sanitization, responsive/accessibility, relative paths, tests.

### Quy trình thực hiện

1. **Audit:** chạy/git status, lập baseline report; đọc dữ liệu và kiểm số câu, answer mapping, groups, media; kiểm hiện trạng test. Tạo nhánh riêng nếu repo cho phép, không ghi đè user changes.
2. **Thiết kế:** lập kế hoạch theo milestones 0–4 trong spec, xác định file layout, schema/migration, edge cases và test trước khi thay đổi lớn. Ghi kế hoạch vào docs.
3. **P0:** tách engine/data an toàn nhưng giữ mọi hành vi V1; validate bank; migrate progress; chạy regression. Không chuyển tiếp nếu P0 bị lỗi nghiêm trọng.
4. **P1:** xây dựng module học/luyện/thi/progress thật; dùng một grading/session engine, một data model, tránh nhân bản logic. Nếu bổ sung câu hỏi mới thì gắn nguồn và chỉ publish khi đã qua QC.
5. **Kiểm thử:** chạy toàn bộ unit, integration, E2E và static HTTP; kiểm 100 seed generator với pool đủ, case pool thiếu, reload và expiry, data migration, wrong review, audio, keyboard, responsive 360/390/768/1280. Nếu chưa thử Safari/iOS thật, ghi rõ. Sửa lỗi và chạy lại.
6. **Bàn giao:** cập nhật README, docs/BASELINE_AUDIT.md, docs/CONTENT_GUIDE.md, docs/TEST_REPORT.md, CHANGELOG; tạo static artifact sẵn upload Pages. Dùng đúng dữ liệu đã kiểm; không tự push/publish production nếu người dùng chưa yêu cầu/ủy quyền.

### Điều kiện kết thúc

- P0 regression và P1 đã thực hiện có test đạt; tất cả tiêu chí DATA, FIL, PRA, VOC, GRM, LIST, READ, WRIT, EXAM, REV, MIG, STO, UI, SEC, DEP, REG liên quan trong spec có trạng thái rõ.
- Không lỗi JS ngoài dự kiến; điểm và deadline đúng; 275 ID gốc bảo toàn; không mất progress; câu chưa xác minh không bị đưa vào bài thi.
- Có source code, dữ liệu, migrations, tests và hướng dẫn chạy/triển khai. Các nút đều hoạt động, không sử dụng dữ liệu giả hoặc placeholder cho tính năng đã tuyên bố hoàn thành.
- Báo cáo cuối: tính năng đã làm; số câu/asset trước–sau; đường dẫn file; lệnh test và kết quả; giới hạn hoặc blocker còn tồn tại; bước triển khai tiếp theo. Phân biệt rõ test local với deployment thực và thiết bị thật với mô phỏng.

Hãy bắt đầu bằng audit repository và triển khai lần lượt theo tài liệu spec. Ưu tiên một bản V2 ổn định, có thể dùng cho học sinh ngay, hơn là thêm tính năng P2 chưa được kiểm chứng.

---

## Sử dụng

1. Mở thư mục repo dự án trong Antigravity.
2. Đặt spec và file prompt này tại root. Có thể copy nội dung khối GOAL vào chế độ Goal hoặc Agent.
3. Chỉ định nhánh làm việc nếu cần; cung cấp PDF/DOCX bổ trợ nếu muốn mở rộng ngân hàng.
4. Khi agent hoàn thành, kiểm nội dung `docs/TEST_REPORT.md`, chạy thử đề và migration trên staging trước khi push/host production.
