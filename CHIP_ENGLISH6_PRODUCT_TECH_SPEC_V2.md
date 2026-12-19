# CHÍP ENGLISH 6 — PRODUCT & TECHNICAL SPECIFICATION

**Version:** 2.0 — Development specification  
**Date:** 2026-12-19  
**Product:** Chíp English 6 — học và ôn thi Tiếng Anh lớp 6, học kỳ I, năm học 2026–2027  
**Target developer:** Antigravity / Codex / software engineer  
**Language:** Giao diện hướng dẫn và giải thích tiếng Việt; câu hỏi, bài đọc, bài nghe và bài mẫu bằng tiếng Anh.  
**Baseline:** Gói `Chip_English6_GitHub_Pages.zip` đã được kiểm tra trực tiếp.  
**Status convention:** **AS-IS** = chức năng xác nhận tồn tại trong mã nguồn V1; **TARGET** = yêu cầu nâng cấp, chưa triển khai; **OPTIONAL** = đề xuất mở rộng ngoài phạm vi V2 cốt lõi.

---

## 0. Hướng dẫn đọc và nguyên tắc bàn giao

Đây là tài liệu nguồn sự thật về chức năng, dữ liệu, kiến trúc và nghiệm thu khi phát triển tiếp web đã có. Không tạo lại từ đầu hoặc thay đổi câu hỏi/đáp án tùy tiện. Khi khác nhau giữa mô tả V1 và repository thực tế mới nhất của người dùng, phải kiểm tra repository, ghi lại khác biệt và bảo toàn nội dung đã được sửa.

### Tệp đầu vào

- `Chip_English6_GitHub_Pages.zip`: bản nền, gồm `index.html`, `README.md`, `.nojekyll`.
- `De_cuong_on_tap_Tieng_Anh_6_Chip.docx` hoặc PDF cùng tên: bản đánh máy đề cương trường, trang gốc 9–18.
- `01_So_tay_on_tap_Anh_6_Chip.pdf`: kiến thức Unit 1–6, ngữ pháp, phát âm, luyện nói.
- `02_Dap_an_giai_thich_de_cuong_Chip.pdf`: đáp án tham khảo và giải thích.
- `03_Hai_de_thi_thu_Anh_6_Chip.pdf`: hai đề thử, mỗi đề 40 câu.
- `04_Dap_an_va_bai_nghe_de_thu_Chip.pdf`: đáp án, transcript và cách tính điểm.
- Tài liệu này và `CHIP_ENGLISH6_ANTIGRAVITY_GOAL.md`.

Nếu thiếu tài liệu PDF gốc, vẫn có thể tiếp tục kỹ thuật bằng dữ liệu nhúng trong bản V1. Không tự bổ sung đáp án cho câu chưa đủ bằng chứng.

### Các ràng buộc bắt buộc

1. Bảo toàn 275 ID câu V1, câu hỏi, lựa chọn, chỉ số đáp án, thứ tự đề và ngữ cảnh; sửa học liệu chỉ khi có ghi chú nguồn, lý do và test.
2. Không làm mất dữ liệu tiến độ V1 nằm trong localStorage trên cùng origin.
3. V2 cốt lõi phải chạy dưới dạng static site trên GitHub Pages, đường dẫn con của repository, không cần API key, VPS, database hoặc dịch vụ tốn phí.
4. Có giao diện mobile-first, dùng tốt trên iPhone/iPad, Android, desktop; thân thiện với học sinh lớp 6.
5. Không đưa dữ liệu cá nhân, khóa API, token, ghi âm của trẻ hoặc thông tin đăng nhập vào repository công khai.
6. Phân biệt đề cương nhà trường với bài bổ trợ, đề mô phỏng và nội dung chưa xác nhận; không gọi đề tự biên soạn là đề thi chính thức.
7. Kiểm thử thực sự trước khi báo hoàn thành. Không tự push/publish vào repo production nếu chưa có quyền/chỉ định.

---

## 1. Mục tiêu sản phẩm

Một web học tiếng Anh cá nhân hóa cho Chíp, hỗ trợ chu trình **học kiến thức → luyện theo mục → xem giải thích → luyện lại lỗi → thi thử → đánh giá tiến bộ**.

### 1.1. Người dùng

- **Học sinh:** tự chọn Unit, chủ điểm, kỹ năng, số câu; học và làm bài; nghe audio; nhận phản hồi bằng tiếng Việt.
- **Phụ huynh:** theo dõi kết quả, điểm, nội dung yếu; xem lịch sử và xuất tiến độ; có thể nhập lại dữ liệu khi đổi thiết bị.
- **Người duy trì học liệu (developer/phụ huynh):** cập nhật ngân hàng, audio, đề thi, cấu trúc bài học bằng file dữ liệu có schema và công cụ kiểm tra.
- Không cần tài khoản, đăng nhập hoặc phân quyền server trong V2 cốt lõi.

### 1.2. Mục tiêu V2

- Phát triển một hệ thống học theo chương trình thay vì chỉ là bộ câu hỏi trắc nghiệm.
- Bổ sung các phương thức luyện từ vựng, luyện nghe, luyện ngữ pháp, luyện chủ đề và luyện tổng hợp.
- Thi thử linh hoạt hơn nhưng vẫn đúng blueprint, không gây đứt đoạn nghe/đọc.
- Có học liệu song ngữ rõ ràng, chỉ báo tiến độ đáng tin cậy, khả năng ôn lại lỗi có hệ thống.
- Tách engine và dữ liệu để có thể mở rộng sang học kỳ II, lớp khác và nhiều bộ đề mà không viết lại UI.

### 1.3. Phạm vi

**P0 (bắt buộc):** hồi quy V1, refactor an toàn, migration, engine luyện/thi, schema, validate, responsive, GitHub Pages.  
**P1 (mục tiêu chính V2):** các mode luyện chuyên sâu, flashcard, ngân hàng từ vựng mở rộng, nghe theo đoạn, ngữ pháp theo chuyên đề, chủ đề liên kỹ năng, ôn lỗi, test blueprint/generator, báo cáo, backup/restore.  
**P2 (tùy chọn sau P0/P1):** PWA/offline nâng cao, nhập học liệu trên UI, nhiều học kỳ/lớp, recording tự nghe, đồng bộ qua backend riêng, AI feedback có opt-in. Không yêu cầu mua dịch vụ AI hay thay đổi hosting hiện tại.

---

## 2. Audit baseline V1 (AS-IS)

### 2.1. Kiến trúc hiện hành

- Một `index.html` khoảng 973 KB, HTML/CSS/Vanilla JS, không cần build.
- Dữ liệu JSON nhúng trong `<script id="data" type="application/json">`.
- Dữ liệu asset nhúng dưới dạng data URI: 4 ảnh (`sign1.png`, `sign2.png`, `sign4.png`, `hours.png`), 4 MP3 (`t1-1.mp3`, `t1-2.mp3`, `t2-1.mp3`, `t2-2.mp3`).
- Giao diện SPA đơn giản, các trạng thái `home`, `study`, `practice`, `session`, `result`, `history`.
- Lưu cục bộ bằng localStorage key `chip-english6-v1`. Không có đồng bộ, backend, xác thực hoặc chấm bài phát âm tự động.
- Mã đã có kiểm thử Chromium bằng HTML nạp trực tiếp và localStorage mô phỏng; chưa xác minh thực tế GitHub Pages/iOS tại thời điểm giao V1. V2 cần kiểm thử origin thật.

### 2.2. Ngân hàng câu hỏi đã xác minh

| Nguồn (source) | Số câu | ID hiện có |
|---|---:|---|
| school | 123 | e{Exercise}-{number} |
| test1 | 40 | t1-1 … t1-40 |
| test2 | 40 | t2-1 … t2-40 |
| vocab | 63 | v{Unit}-{number} |
| extra | 9 | g1 … g9 |
| **Tổng** | **275** | ID duy nhất |

| Kỹ năng/category | Số câu |
|---|---:|
| listening | 16 |
| phonetics | 42 |
| grammar | 58 |
| reading | 72 |
| writing | 24 |
| vocabulary | 63 |
| **Tổng** | **275** |

Speaking hiện là học liệu/bài nói mẫu và bộ đếm 60 giây, không có câu hỏi chấm điểm trong tổng 275.

### 2.3. Exercise trong đề cương

| Ex. | Nội dung | Số câu chấm được |
|---|---|---:|
| 1 | Phát âm phần gạch chân | 15 |
| 2 | Trọng âm | 15 |
| 3 | Vocabulary & Grammar | 25 |
| 4 | School announcement – điền từ | 4 |
| 5 | English club – điền từ | 4 |
| 6 | Phong Nha – Ke Bang – đọc hiểu | 6 |
| 7 | Linh’s school – đọc hiểu | 6 |
| 8 | Nick’s house – T/F | 5 |
| 9 | My best friend – cloze | 6 |
| 10 | Tet holiday – cloze | 6 |
| 11 | Sắp xếp đoạn (camping) | 2 |
| 12 | Sắp xếp đoạn (school morning) | 2 |
| 13 | My neighbourhood – chèn cụm/câu | 4 |
| 14 | Stilt house – chèn cụm/câu | 4 |
| 15 | Biển báo | 3 |
| 16 | Notices & messages | 4 |
| 17–18 | Nghe gốc | 0 |
| 19 | Viết lại câu cùng nghĩa | 6 |
| 20 | Tạo câu từ gợi ý | 6 |

**Ngoại lệ:** Ex.15 câu 3 bị mờ, Ex.17–18 thiếu audio/transcript gốc (không chấm). Ex.10 câu 6 `e10-6` nhận cả C (`is going`) và D (`are going`) vì cách dùng danh từ tập hợp. Bản đánh máy trước đó có chỗ phục dựng theo ngữ cảnh. Đây là đáp án tham khảo, chưa phải đáp án chính thức của nhà trường. Tạo bản ghi pending (không đưa vào scoring) nếu muốn quản lý câu chưa xác minh.

### 2.4. Chức năng và thuật toán hiện tại

| Mục | AS-IS |
|---|---|
| Home | Số ID đã trả lời, số câu cần ôn, điểm thi cao nhất, tiếp tục bài đang làm |
| Practice | Bộ lọc category + source + sub; Unit chỉ lọc nhóm từ vựng; 10/20/40/all; Fisher–Yates ngẫu nhiên không lặp khi giới hạn; all giữ thứ tự ngân hàng |
| Quick practice | Tối đa 20 câu ngẫu nhiên theo kỹ năng |
| Exercise | Đúng toàn bộ câu đã chấm được của Exercise, theo thứ tự |
| Test 1/2 | Lấy đúng 40 câu của source test1/test2, theo thứ tự |
| Mixed test | Chọn nguyên phần category từ một trong hai đề cho từng phần; nếu tất cả cùng một đề thì đổi phần cuối để đảm bảo trộn; không trộn độc lập từng câu trong passage |
| Practice scoring | Chọn xong khóa câu; hiện đúng/sai, giải thích, transcript nếu có; đánh dấu câu sai ngay |
| Exam scoring | Được đổi đáp án; không hiện đáp án/giải thích trước nộp; 60 phút, cảnh báo 5 phút, chấm một lần khi nộp hoặc hết giờ |
| Navigation | Trước/sau, bảng số câu, đánh dấu xem lại; có xác nhận khi bỏ bài đang làm để mở bài khác |
| Result | Điểm /10, đúng/tổng, bỏ trống, thời gian, breakdown theo kỹ năng, xem tất cả hoặc chỉ câu sai, tạo lượt luyện lỗi |
| Study | Bảng từ vựng 6 Unit; 10 chủ điểm ngữ pháp + there is/are và giới từ thời gian; phát âm/trọng âm; 3 bài nói mẫu, timer 60 giây |
| History | 100 lượt nộp gần nhất; mở bài cũ; xuất JSON, xóa tiến độ có xác nhận |
| Audio | Player MP3 4 đoạn; cho phát lại; cố gắng giữ vị trí phát khi đổi câu trong cùng đoạn |

Các hàm trọng tâm: `filtered`, `updateFilters`, `startPractice`, `startFiltered`, `startExam`, `startMixed`, `start`, `resume`, `session`, `choose`, `track`, `mark`, `jump`, `tick`, `submit`, `result`, `retryWrong`, `retryResult`, `history`, `exportProgress`, `study`, `speakingTimer`, `save`.

---

## 3. Chương trình và nội dung học

### 3.1. Unit 1–6

| Unit | Chủ đề | Từ vựng V1 | Ngữ pháp trọng tâm (gợi ý gắn tag V2) |
|---|---|---:|---|
| U1 | My New School | 10 | Present simple, frequency, school activities |
| U2 | My House | 10 | Possessive case, prepositions of place, there is/are |
| U3 | My Friends | 10 | Present continuous, appearance, personality, have/has |
| U4 | My Neighbourhood | 10 | Comparative adjectives, places, directions |
| U5 | Natural Wonders of Viet Nam | 12 | Countable/uncountable, quantity, must/mustn’t |
| U6 | Our Tet Holiday | 11 | Should/shouldn’t, some/any, Tet customs |

Gắn Unit cho các câu grammar/reading/listening/writing dựa trên nội dung thực tế; không gán máy móc từ số câu. Cho phép nhiều Unit/tag. Các nhóm từ V1 là mẫu trọng tâm, không khẳng định đầy đủ từ vựng SGK. Từ mới phải có nghĩa, từ loại, ví dụ, ngữ cảnh đúng cấp độ, nguồn và trạng thái duyệt.

### 3.2. Chủ điểm ngữ pháp

10 chủ điểm chính (giữ thứ tự tag số V1):

1. Present simple — S + V(s/es); do/does; be.
2. Adverbs of frequency — vị trí trước V thường, sau be; How often.
3. Possessive case — Mai’s, sisters’, children’s.
4. Prepositions of place — in/on/under/between/next to/behind/in front of/opposite.
5. Present continuous — be + V-ing; now/Look!; kế hoạch tương lai đã sắp xếp.
6. Comparative adjectives — -er/more ... than; bigger, noisier, better/worse.
7. Countable & uncountable nouns — How many/much, a few/a little, there is/are.
8. Must/mustn’t — bắt buộc/cấm + V nguyên mẫu.
9. Should/shouldn’t — lời khuyên + V nguyên mẫu.
10. Some/any — khẳng định, phủ định, câu hỏi, lời mời/yêu cầu.

Tag V1 số 11 = Vocabulary & dialogue (không phải chủ điểm ngữ pháp thứ 11). V2 có thể thêm subtopic riêng: prepositions of time, there is/are, have/has, verb collocations, adjective order, short responses. Phải duy trì mapping tag số → ID ổn định.

### 3.3. Phát âm và trọng âm

- /ɑː/ – /ʌ/; UK English là mặc định cho bài có khác biệt theo accent.
- /s/, /z/, /ɪz/ ở đuôi -s/-es.
- /b/ – /p/; âm câm climb, cupboard.
- /ɪ/ – /iː/; các từ ngoại lệ như quiet, breakfast.
- /t/ – /d/; listen có t câm.
- /s/ – /ʃ/; sugar khác sweep.
- Stress từ 2 âm tiết và một số từ dài trong đề cương; không coi quy tắc tổng quát là tuyệt đối.
- Luôn hiển thị đúng phần gạch chân bằng HTML được sanitize hoặc spans có cấu trúc; không làm mất khi shuffle phương án.

### 3.4. Kỹ năng đọc, viết, nghe, nói

Reading: thông báo, email, đoạn văn, cloze, True/False, từ đồng/trái nghĩa, NOT true, sắp xếp đoạn, điền cụm/câu, biển báo.  
Writing: trắc nghiệm câu cùng nghĩa và câu từ gợi ý; V2 thêm điền từ, sắp xếp từ và viết câu ngắn với tập đáp án chấp nhận được.  
Listening: bài nghe V1 Lan (Tet), Minh (school), Nam (house), Mai (neighbourhood); mỗi bài 4 câu. V2 bổ sung hội thoại/độc thoại theo Unit, bài nghe chi tiết và dictation.  
Speaking: My Best Friend, My Neighbourhood, My Tet Holiday; dàn ý, bài mẫu, câu hỏi phụ, timer 60 giây. V2 có thể thêm các Unit còn lại; không đưa Speaking vào điểm tự động nếu chưa có rubric và cơ chế đánh giá đáng tin cậy.

---

## 4. Information architecture & UX (TARGET)

### 4.1. Điều hướng

- **Trang chủ:** tiếp tục học, tiến độ, bài cần ôn, chọn Unit/Kỹ năng, thi thử.
- **Học kiến thức:** Unit → bài học → từ vựng/ngữ pháp/phát âm/đọc/nghe/nói; search theo từ hoặc chủ đề.
- **Luyện tập:** cấu hình linh hoạt hoặc học nhanh theo từng Exercise/Unit/chủ điểm.
- **Thi thử:** đề cố định, trộn phần như V1, tạo đề theo blueprint và tuyển chọn ngân hàng.
- **Ôn lỗi:** danh sách chưa thành thạo, lịch đến hạn ôn, luyện lại nhóm yếu.
- **Kết quả:** lịch sử, breakdown, xu hướng theo thời gian và Unit, xem chi tiết từng lượt.
- **Cài đặt:** tốc độ nghe mặc định, tùy chọn âm thanh, tên hiển thị/local profile, backup/restore/xóa.

Có thể dùng hash routes (`#/practice`, `#/exam`, …) hoặc SPA state, nhưng reload/back trên GitHub Pages không được trả 404. Module thi/luyện có thanh tiến độ, nút điều hướng consistent. Trên mobile, bảng câu thu gọn được; các nút đủ lớn khoảng 44px, không cuộn ngang. Giao diện rõ, ít văn bản thừa, feedback tích cực, không ép streak hoặc phạt trẻ.

### 4.2. Luồng học theo chủ đề (P1)

Unit 1–6 có trang riêng với các thông tin thật: tên Unit, số từ, bài học, số câu phù hợp, tỷ lệ chính xác và phần chưa luyện. Học sinh chọn một hoặc nhiều kỹ năng trong Unit. Mỗi trang gồm:

1. Learn: danh sách từ, công thức, ví dụ song ngữ, phát âm.
2. Practice: từ vựng, ngữ pháp, đọc, nghe, viết (chỉ hiện nếu có dữ liệu hợp lệ).
3. Review: câu sai/từ đến hạn liên quan Unit.
4. Mini test: đề ngắn 10–20 câu tùy đủ ngân hàng, chấm cuối lượt.
5. Speaking: topic và dàn ý nếu có.

Chủ đề linh hoạt khác Unit (school, house, friends, places, travel, Tet, signs, daily routines) dùng tag đa trị. Mỗi câu có thể thuộc nhiều Unit/chủ đề; thống kê global không đếm ID trùng.

### 4.3. Luồng luyện chung

1. Chọn category (hoặc all), Unit/tag, grammar topic, Exercise, nguồn, difficulty, số câu.
2. Hiện số câu đủ điều kiện, số câu thực tế sẽ tạo, nhóm bài nghe/đọc.
3. Bắt đầu nếu pool không rỗng; có thể random và ưu tiên lỗi/chưa làm.
4. Mark/skip/jump; tùy mode Practice (giải thích ngay) hay Mini test (chấm cuối).
5. Kết quả: đúng/sai/bỏ trống, điểm nếu là lượt test, thời gian, lời giải, nút ôn lại.
6. Trở lại cấu hình cuối cùng; chọn bài khác không xóa lượt dang dở một cách âm thầm.

**Lọc:** AND giữa các chiều khác nhau; OR trong tập nhiều giá trị cùng chiều; `all` bỏ chiều đó. Có lựa chọn `unseen`, `wrong`, `due`, `all`. Nếu ít câu hơn số yêu cầu, dùng đúng số có sẵn và thông báo, không lặp ID để đủ số. Random bằng thuật toán seedable để test có thể tái lập; lưu danh sách ID và thứ tự đáp án sau khi sinh.

---

## 5. Các module luyện chuyên sâu (TARGET P1)

### 5.1. Vocabulary / Flashcards

- Học mới và ôn theo Unit hoặc chủ đề. Flashcard mặt trước English, mặt sau Vietnamese, từ loại, ví dụ, audio nếu có; đảo EN→VI hoặc VI→EN.
- Modes: nhận nghĩa trắc nghiệm (giữ 63 câu V1), chọn từ đúng nghĩa, điền chính tả, điền từ vào câu, nghe từ-chọn nghĩa, ghép từ–nghĩa. Mỗi mode có hướng dẫn rõ.
- Cho đánh dấu “Chưa nhớ / Đang nhớ / Đã nhớ”; ghi kết quả bằng wordId, không tạo thành nhiều từ riêng chỉ vì nhiều mode.
- Spaced repetition đơn giản, minh bạch: New → Review; với rating Again (10 phút), Hard (1 ngày), Good (1/3/7/14/30 ngày theo số lần Good liên tiếp), Easy (tối thiểu 3 ngày hoặc tăng một bậc); nếu sai giảm bậc và hẹn lại. Dùng timestamp UTC và hiển thị ngày giờ theo timezone trình duyệt. Không phụ thuộc một dịch vụ ngoài.
- Audio từ có thể dùng file local hoặc browser speechSynthesis tùy giọng có sẵn; nút nghe fail gracefully khi không hỗ trợ. Không dùng speech engine không ổn định cho bài thi bắt buộc.
- Với typed-answer, quy định chuẩn hóa lowercase nếu không kiểm chính tả hoa; trim/collapse khoảng trắng; Unicode NFC; không tự động bỏ dấu tiếng Việt hoặc chấp nhận từ sai chính tả.
- Acceptance: flashcard lật được, mode ngược chính xác, lọc Unit, lịch ôn đến hạn, phục hồi sau reload, không tính một flashcard chưa lật là đã thành thạo.

### 5.2. Grammar / Luyện ngữ pháp

- 10 chủ điểm chính, mỗi trang: công thức → ví dụ EN–VI → lỗi hay gặp → bài tập → mini test.
- Các dạng: MCQ, chọn lỗi, điền dạng động từ, so sánh hơn, ghép cụm, chọn câu đúng. Đáp án sai có giải thích tiếng Việt chỉ ra bẫy.
- Bài kiểm tra từng chủ điểm: chọn 5/10/20 câu nếu đủ dữ liệu, không trùng ID. Sau 1 lượt, thống kê theo topic/subtopic; ưu tiên các chủ điểm dưới 70% nếu đủ ít nhất 5 lượt trả lời.
- Được luyện riêng hiện tại đơn, trạng từ tần suất, sở hữu, giới từ, tiếp diễn, so sánh, lượng từ, must, should, some/any, và nhóm giao tiếp. Kiểm tra ngữ pháp từ vựng theo Unit vừa học.
- Tập đáp án hợp lệ cho câu có nhiều cách dùng; không chấm regex/AI tự do rồi kết luận sai khi chưa có căn cứ.

### 5.3. Listening / Luyện nghe

- Dữ liệu listening group có audioRef + transcript + danh sách câu; mỗi group 2–6 câu, có thể luyện riêng đoạn hoặc theo Unit.
- Mục tiêu nghe từ, nghe câu, nghe đoạn và hội thoại. Audio gốc V1 tổng hợp tiếng Anh, không phải audio của trường.
- Practice: phát/tạm dừng, kéo thanh thời gian, tốc độ 0.75x/1x/1.25x, nghe lại tự do, hiện transcript sau trả lời/submit hoặc khi chọn chế độ học, không tự động phát khi mở trang.
- Exam: mặc định 1x, phát lại theo chính sách cấu hình đề (V2 có thể giới hạn 2 lượt/group, V1 vẫn unrestricted). Ẩn transcript và lời giải; nếu giới hạn thì không để reload reset số lượt, không mô tả là chống gian lận. Cần định nghĩa một lượt là bấm Play bắt đầu từ đầu; pause/resume không tăng lượt. Khi rời group, stop hoặc lưu vị trí kèm playback count nhất quán.
- Chuyển câu trong cùng group: audio không reset/không phát chồng; đổi group dừng player cũ; giữ progress nếu quay lại. Khi audio lỗi, thông báo và cho thử lại; nếu thi có lỗi media, cho thoát/đánh dấu interrupted, không âm thầm chấm sai vì không có âm thanh.
- Dictation: nghe rồi gõ từ/câu ngắn, normalize theo rubric; hiển thị phần khác biệt, transcript sau khi nộp; chấp nhận biến thể được liệt kê.
- Bổ sung transcript theo chủ đề, QC khớp câu hỏi và đáp án; nếu dùng TTS thì nhãn “giọng tổng hợp”, kiểm tra phát âm tên riêng và tốc độ. Không dùng audio giả cho bài nghe gốc Ex.17–18.

### 5.4. Phonetics / Pronunciation

- Luyện xác định âm khác và stress khác, có ví dụ rule, IPA và phát âm mẫu khi có asset/voice.
- MCQ với phần gạch chân; không thay markup bằng plaintext. Cho lọc âm cụ thể hoặc stress.
- Có so sánh cặp từ/minimal pairs khi học liệu đủ; bài nghe chọn âm nếu có audio tương ứng.
- Không tuyên bố đánh giá phát âm chính xác chỉ bằng speech-to-text. Chấm nói bằng AI là P2 có consent, yêu cầu rubric, kiểm định và giới hạn rõ.

### 5.5. Reading / Writing

- Hiện passage ở panel dễ đọc, desktop có thể chia cột; mobile passage có mở/thu gọn nhưng nội dung luôn truy cập được.
- Đọc hiểu theo group; tìm từ khóa, giải thích bằng câu chứng cứ từ passage; NOT/OPPOSITE làm nổi bật.
- Cloze: đánh dấu vị trí blank, không tự điền đúng trước khi chấm; nếu shared options, giữ mapping theo thứ tự câu/ID. Cloze/exercise không được mất câu văn liên quan.
- Writing: câu cùng nghĩa, từ gợi ý, sắp xếp từ bằng nút chọn/kéo-thả có keyboard fallback, câu ngắn typed. Chấm tự động chỉ với đáp án có thể xác định; bài viết mở nên self-check bằng rubric và mẫu hoặc phụ huynh đánh giá, không cộng vào điểm thi tự động.
- Với sắp xếp câu: không phụ thuộc option index nếu shuffle; lưu sequence token ID, chấp nhận các sequence đã được reviewer duyệt.

### 5.6. Speaking

- Dàn ý, sample, guiding questions, nút nghe mẫu nếu có, timer 30/60/90 giây, self-assessment checklist: đủ ý, dùng đúng cấu trúc, từ vựng, nói liền mạch.
- Không thu giọng mặc định. P2: tự thu/nghe lại bằng MediaRecorder (explicit consent, lưu local, xóa được); không upload khi chưa được cho phép. Nếu môi trường không hỗ trợ, vẫn luyện nói bằng timer.
- Tách khỏi scoring 10 điểm thi thử V1.

---

## 6. Thi thử và engine sinh đề (AS-IS + TARGET)

### 6.1. Blueprint cố định học kỳ I

| Section order | Category | Câu | Điểm |
|---|---|---:|---:|
| A | listening | 8 | 2.0 |
| B | phonetics | 6 | 1.5 |
| C | grammar (Vocabulary & Grammar) | 12 | 3.0 |
| D | reading | 8 | 2.0 |
| E | writing | 6 | 1.5 |
| | Tổng | 40 | 10.0 |

60 phút, 4 lựa chọn hoặc T/F, mỗi câu đúng 0.25, bỏ trống/sai 0; không có điểm âm. Hai đề V1 theo đúng blueprint. Không tự đổi các đề cố định. Đây là cấu trúc luyện đề đã chọn, không khẳng định cấu trúc đề thi thật.

### 6.2. Chế độ thi

- **Fixed Test 1/2 (P0):** nguyên câu, thứ tự và grouping hiện tại.
- **Mixed legacy (P0):** trộn 5 section từ 2 đề V1, bảo toàn thứ tự và context group.
- **Generated blueprint exam (P1):** lấy nhóm hợp lệ từ ngân hàng đã reviewed, đủ quota từng section; tùy chọn Unit, difficulty, nguồn, lịch sử. Không lấy câu pending, audio thiếu hoặc dạng tự luận chưa có rubric.
- **Custom mini test (P1):** người dùng chọn kỹ năng/chủ đề và số câu, thời lượng tùy chọn; tính /10 theo điểm tối đa của chính mini test, ghi rõ không phải full exam 40 câu.
- **Full exam** không dùng câu vocabulary-only để thay phần grammar một cách tùy tiện; muốn thay blueprint phải tạo blueprint mới có tên/version.

### 6.3. Sinh đề, group và fallback

Input: blueprintId, filters, randomSeed, source policy, difficulty distribution (nếu có đủ metadata).  
Output: ordered question IDs, section map, group IDs, option permutation (nếu shuffle), question revision snapshots, deadline và config.

1. Validate pool, loại câu không reviewed, thiếu resource, ID trùng.
2. Chọn passage/listening như một block, hoặc tập câu subset đã được khai báo có thể tách với đủ ngữ cảnh; không chọn câu phụ thuộc câu trước mà thiếu câu trước.
3. Lấy section quotas bằng lựa chọn group hợp lệ (bounded retry/backtracking hoặc precompute feasible combinations), random trong pool; ưu tiên unseen nếu chính sách bật.
4. Không shuffle thứ tự câu trong fixed/passage nếu ảnh hưởng ngữ cảnh; option thứ tự mới phải map lại đáp án theo stable option ID.
5. Validate output đúng số câu và total points; tất cả references tồn tại; không trùng ID; group hợp lệ.
6. Nếu không tạo được đề 40 câu đúng blueprint, báo thiếu section/asset cụ thể; đề xuất mixed/fixed có sẵn hoặc mini test. Không tự giảm quota, không lặp câu, không tạo câu đáp án thiếu.
7. Lưu cấu hình + seed + thứ tự đã chọn để reload không sinh lại; không tự thay đổi khi bank update.

### 6.4. State machine và thời gian

```mermaid
stateDiagram-v2
    [*] --> Configure
    Configure --> InProgress: start valid session
    InProgress --> InProgress: answer, mark, navigate, save
    InProgress --> PausedView: navigate home
    PausedView --> InProgress: resume
    InProgress --> SubmitPending: user requests submit
    SubmitPending --> InProgress: cancel
    SubmitPending --> Submitted: confirm
    InProgress --> Submitted: deadline reached
    PausedView --> Submitted: deadline reached / reopen
    Submitted --> Review
    Review --> Configure: retry wrong / new test
```

Exam sử dụng `deadlineAt = startedAt + durationMs`, không dùng biến giảm dần làm nguồn sự thật. Mỗi tick render remaining = max(0, ceil((deadlineAt - now)/1000)). Check expiry trước mọi action answer/submit, khi resume, visibilitychange và khởi động. Auto-submit ngay khi chạy lại sau khi đóng tab hoặc hết giờ. Submit idempotent bằng sessionId, không double history do manual-submit và timer race. Nếu trang bị đóng, trình duyệt không chạy JS; không hứa background submit lúc đang đóng. Không pause đồng hồ khi về home. Cảnh báo 5 phút và 1 phút không xâm lấn.

Practice không hạn giờ mặc định; được tạm nghỉ, giữ đáp án, cursor, marks, config. Lựa chọn đã chấm khóa trong lượt practice; retry tạo lượt mới. Exam không hiện correct/incorrect trước submit, cho thay đáp án và mark.

---

## 7. Logic chấm điểm, lỗi và tiến độ

### 7.1. V1 hiện tại

- `ok(q,a)`: answer index bằng q.answer hoặc nằm trong q.also.
- Đúng/tổng × 10, làm tròn hai chữ số: `Math.round(correct / total * 1000) / 100`.
- Bỏ trống vẫn nằm trong mẫu số; full 40 câu mỗi câu 0.25.
- Practice chọn câu → `track()` ngay; exam chỉ track lúc submit. Đúng xóa wrong ID, sai thêm wrong ID. Bỏ trống exam vào wrong, bỏ trống practice chưa track (nhưng retry từ kết quả vẫn bao gồm).
- seen là tập ID đã trả lời; không phải số lượt; history giữ tối đa 100 kết quả.

### 7.2. V2 engine chung

```text
grade(questionSnapshot, userResponse):
  if response is null: return {status: "unanswered", points: 0}
  if response is invalid: return {status: "invalid", points: 0}
  if accepted response matches by strategy: return {status: "correct", points: maxPoints}
  return {status: "incorrect", points: 0}

score = round(10 * sum(pointsEarned) / sum(maxPoints), 2)
accuracy = correct / (correct + incorrect)   // bỏ qua unanswered, nếu không có thì N/A
completion = answered / total
```

- MCQ/T-F chấm stable option ID với accepted options; typed chấm normalization được cấu hình; reorder so sánh sequence; không cho điểm một phần mặc định (nếu sau này có partial credit, lưu rubric/version).
- `grade()` là pure function; cùng input ra cùng output. Kết quả chấm phải có evidence/rule và answer explanation.
- Breakdown theo category, Unit/tag và topic; Unit/tag nhiều giá trị thì thống kê theo membership; tổng Unique questions không double-count.
- Result phân biệt **đúng**, **sai**, **bỏ trống**, **câu không đủ điều kiện chấm**; câu pending không vào mẫu số đề graded từ đầu. Không gọi accuracy là điểm nếu công thức khác nhau.
- Thi 34/40 đúng = 8.50; 0/40 = 0; 40/40 = 10. Không thể >10; blank không được tính đúng. Ex.10-6 chấp nhận cả is going/are going theo lựa chọn gốc.

### 7.3. Ôn tập và tiến bộ P1

V1 wrong set chỉ phản ánh lần làm gần nhất; V2 tách lịch sử với mastery. Đề xuất quy tắc mặc định có thể chỉnh:
- QuestionStats: attempts, correctCount, incorrectCount, unansweredCount, lastResult, lastAttemptAt, consecutiveCorrect, nextReviewAt.
- Sai → needsReview true, consecutiveCorrect=0, lên lịch ôn gần nhất (ví dụ ngày hôm sau).
- Đúng → tăng consecutiveCorrect; sau 2 lần đúng liên tiếp ở 2 lượt khác nhau và không chỉ trong cùng session thì hết needsReview; có thể tiếp tục spaced review theo lịch.
- Bỏ trống → trạng thái notAttempted/needsReview theo config, không tăng incorrectCount, không giả là đã trả lời.
- Practice/exam update đúng một lần cho mỗi câu mỗi session; preview/navigate/mark không tăng stats. Không tính lại như một lần mới khi xem history.
- Ôn lỗi nâng cao: chọn theo Unit, topic, category, wrong/unanswered/due; ưu tiên overdue rồi lỗi gần đây; cho chọn 10/20/all; hiển thị số thực tế.
- Dashboard: số unique seen, tổng lượt trả lời, completion/lỗi, best exam score, score trend, nhóm yếu có đủ mẫu, từ đến hạn.
- Phụ huynh xem bảng lịch sử và export CSV tổng hợp hoặc JSON backup. Không so sánh thành tích với người khác hoặc tạo leaderboard công khai.

---

## 8. Data model và API nội bộ

### 8.1. V1 schema thực tế (PHẢI đọc khi migrate)

```ts
type V1Question = {
  id: string;
  source: "school" | "test1" | "test2" | "vocab" | "extra";
  number: number;
  category: "listening" | "phonetics" | "grammar" | "reading" | "writing" | "vocabulary";
  q: string;           // HTML nhỏ: u, b, br...
  options: string[];    // A–D hoặc True/False
  answer: number;      // 0-based, không phải chữ A/B
  why: string;
  context: string;     // bài đọc hoặc thông báo
  exercise?: number;
  unit?: number;       // V1 chủ yếu vocab
  topics?: number[];   // V1 1..11
  image?: string; audio?: string; transcript?: string;
  also?: number[];     // lựa chọn hợp lệ bổ sung
};
type V1Data = {
  questions: V1Question[];
  study: {section:string; title:string; body:string}[];
  vocab: {unit:string; words:[string,string][]}[];
  topics: string[];
  assets: Record<string,string>; // data URI
};
```

Ví dụ thật: `e1-1` (source school, exercise 1, category phonetics) có options m<u>o</u>ther, br<u>o</u>ther, h<u>o</u>mework, M<u>o</u>nday; answer=2. `e10-6` answer=2, also=[3]. Không chuyển thành index 1-based hoặc làm mất gạch chân.

### 8.2. Schema V2 đề xuất (tách files, có version)

```ts
type Skill = "listening"|"phonetics"|"grammar"|"reading"|"writing"|"vocabulary"|"speaking";
type Option = {id:string; text:string};
type AnswerSpec =
 | {type:"choice"; acceptedOptionIds:string[]}
 | {type:"text"; accepted:string[]; normalization: "exact"|"casefold-trim"|"sentence-basic"}
 | {type:"sequence"; acceptedSequences:string[][]}
 | {type:"self-assessment"; checklist:string[]};
type QuestionV2 = {
  id:string; revision:number; curriculumId:string;
  sourceId:string; sourceNumber:number; exercise?:number;
  skill:Skill; kind:"mcq"|"tf"|"fill"|"reorder"|"dictation"|"self_assess";
  unitIds:string[]; topicIds:string[]; grammarIds:string[]; wordIds?:string[];
  difficulty:"basic"|"standard"|"advanced"|"unknown";
  prompt:string; options?:Option[]; answerSpec:AnswerSpec;
  explanationVi:string; explanationEn?:string;
  groupId?:string; inlineContext?:string; imageRef?:string; audioRef?:string;
  maxPoints:number; status:"reviewed"|"draft"|"needs_source"|"retired";
  examEligible:boolean;
  provenance:{origin:string; locator?:string; note?:string; reviewedAt?:string};
};
type ContentGroup = {
  id:string; kind:"passage"|"cloze"|"listening"|"notice"|"sequence";
  title:string; text?:string; audioRef?:string; transcript?:string;
  questionIds:string[]; atomic:boolean; ordered:boolean;
};
type Asset = {id:string; type:"audio"|"image"; path:string; mime:string; durationMs?:number; alt?:string; origin:string};
type Word = {id:string; unitIds:string[]; en:string; vi:string; pos?:string; ipa?:string; exampleEn?:string; exampleVi?:string; audioRef?:string; difficulty?:string; status:string};
type Lesson = {id:string; unitIds:string[]; topicIds:string[]; title:string; body:string; practiceFilter:object};
type ExamBlueprint = {id:string; version:number; title:string; durationSeconds:number; sections:{skill:Skill; count:number; pointsPerQuestion:number}[]; totalScore:number; audioPolicy:"unlimited"|"two-starts"};
type ExamDefinition = {id:string; blueprintId:string; orderedQuestionIds:string[]; version:number};
```

V2 có thể dùng JS + JSDoc thay TypeScript; schema JSON validation vẫn bắt buộc. Không thêm fake confidence/difficulty vào dữ liệu cũ: difficulty=unknown đến khi review. Source `school` phải có locator Ex/câu; nguồn bổ trợ rõ tên. Câu V1 reviewed ở mức đáp án tham khảo, không gán nhà trường đã xác nhận. Với `e10-6` giữ cả hai acceptedOptionIds; tạo option ID `A/B/C/D` theo vị trí gốc có namespace câu; shuffle UI chỉ đổi display order.

Group migration phải bao gồm 4 listening group (audioRef theo t1-1/t1-2/t2-1/t2-2, mỗi group bốn câu), passage/announcement/cloze/reorder V1, shared context theo text và source/Exercise. Không gộp hai đoạn khác nhau chỉ vì cùng title. Options và context giữ nguyên hiển thị. Đưa base64 asset thành file thực khi tách; xác minh bytes và MIME, giữ reference mapping.

### 8.3. Dữ liệu file mục tiêu

```text
chip-english-6/
  index.html
  .nojekyll
  README.md
  docs/
    PRODUCT_TECH_SPEC.md
    CONTENT_GUIDE.md
    TEST_REPORT.md
  src/
    app.js
    router.js
    ui/
      home.js study.js practice.js exam.js review.js progress.js settings.js
    domain/
      question-bank.js grading.js filters.js exam-generator.js session.js mastery.js
    storage/
      repository.js migration.js backup.js
    media/
      audio-controller.js
    styles/
      app.css
  data/
    manifest.json
    curricula/english6-term1.json
    questions/school.json
    questions/mock01.json
    questions/mock02.json
    questions/vocabulary.json
    questions/extra.json
    groups.json
    words.json
    lessons.json
    blueprints.json
    exams.json
    topics.json
  assets/
    audio/
    signs/
  scripts/
    migrate-v1.mjs
    validate-content.mjs
  tests/
    unit/
    fixtures/
    e2e/
```

Cấu trúc đề xuất, không ép framework. Ưu tiên ES modules + Vanilla JS (có thể dùng Vite/TS nếu có lý do và pipeline rõ); không nâng dependency nặng chỉ vì refactor. Không nhất thiết giữ khả năng double-click file HTML sau khi tách fetch/module; phải chạy bằng static HTTP và ghi hướng dẫn. Nếu cần bản single-file offline, export riêng tùy chọn.

---

## 9. Persistence, migration và backup

### 9.1. V1 localStorage (AS-IS)

```js
// localStorage["chip-english6-v1"]
{
  history: [/* Result snapshot */],
  wrong: { "e3-1": true },
  seen:  { "e3-1": true },
  session: { // hoặc null
    title: "Practice Test 1", mode: "exam",
    ids: ["t1-1", "t1-2"], answers: {"t1-1": 1},
    marks: {"t1-2": true}, index: 0,
    started: 1790000000000, deadline: 1790003600000
  }
}
```

ID list ví dụ rút gọn, thực tế đề đủ 40. V1 result = session fields + correct + missing + score + date + seconds + breakdown (category: {correct,total}). History mới nhất ở đầu, tối đa 100.

### 9.2. V2 state

```ts
type SessionV2 = {
  sessionId:string; mode:"practice"|"mini_test"|"exam";
  title:string; curriculumId:string; config:object;
  items:{questionId:string; revision:number; snapshotRef?:string; optionOrder?:string[]}[];
  responses:Record<string,unknown>; marks:string[]; cursor:number;
  startedAt:number; deadlineAt:number|null; status:"in_progress"|"submitted"|"interrupted";
  mediaState:Record<string,{positionSeconds:number; starts:number}>;
  seed?:string;
};
type StateV2 = {
  schemaVersion:2; contentVersion:string; migratedFrom?:string;
  settings:object; activeSession:SessionV2|null;
  history:object[]; questionStats:Record<string,object>;
  wordStats:Record<string,object>; legacySeenIds?:string[]; legacyWrongIds?:string[];
};
```

Có thể dùng localStorage cho state nhỏ hoặc IndexedDB cho history/snapshot lớn; cung cấp storage adapter. Không lưu base64 audio/ảnh vào tiến độ. Giới hạn lịch sử/snapshot theo quota có cảnh báo và export trước khi purge; giữ aggregate stats và không xóa silently.

### 9.3. Migration checklist

1. Trích nguyên bản index.html và hash; chạy script migrate reproducible, giữ bản baseline riêng không sửa.
2. Validate source counts, unique ID, options, accepted answer, visibility, group membership, audio.
3. Khi V2 mở lần đầu trên cùng origin, nếu chưa có marker migrate: đọc V1 key, parse/validate an toàn; chuyển ID giữ nguyên, answer index → option ID, marks, active session, timestamps, history.
4. Chuyển seen/wrong vào stats legacy; không bịa attempts, correctCount hoặc mastery khi V1 không lưu số liệu đó. Có thể tái dựng từ history còn lại nhưng phải ghi là partial, tránh double-count session active đã track.
5. Tạo key riêng `chip-english6-v2` (hoặc IndexedDB), write transaction, read-back validate, chỉ set migration marker khi thành công. Giữ V1 key nguyên, cho rollback.
6. Active exam đã hết hạn: migrate rồi submit một lần bằng snapshot V1, giữ deadline; không reset 60 phút. Nếu nội dung thiếu/corrupt, hiện recovery và export raw backup, không chấm nhầm.
7. Nếu origin thay đổi (file:// sang Pages, tên miền khác, thiết bị khác) không thể đọc localStorage cũ trực tiếp; dùng export V1 JSON → import V2.
8. Backup export JSON có schemaVersion/contentVersion và timestamp; import preview, kiểm tra schema, size, ID, timestamp và option mapping; cho chọn replace/merge kèm xác nhận. Merge bằng sessionId + stats event IDs; nếu không đảm bảo dedupe, V2 ưu tiên replace an toàn sau backup.
9. Test corrupt JSON, quota exceeded, old state, import từ thiết bị khác, multiple tabs. Multiple tabs đồng bộ bằng storage/BroadcastChannel hoặc lock mềm; tránh hai tab ghi đè hoặc double-submit.

---

## 10. Kiểm soát học liệu và bảo mật

- Công cụ nội dung `validate-content` kiểm lỗi ID trùng, schema, dangling refs, category, source, answer hợp lệ, duplicate options sau normalize, Unicode/gạch chân, group integrity, audio/ảnh tồn tại, blueprint đủ quota và unit tag hợp lệ.
- Với dữ liệu mới: provenance, reviewer, status; không phát hành draft/needs_source trong thi. Câu hỏi AI tạo phải qua kiểm tra đáp án, giải thích, độ khó, ngữ cảnh và trùng lặp; tránh option nhiều đáp án ngoài accepted set.
- Không dùng AI API trực tiếp từ browser với secret. Nếu P2 cần online AI, phải có backend bảo vệ secret, giới hạn chi phí, opt-in rõ, chính sách lưu dữ liệu và xóa. V2 không phụ thuộc AI.
- Xử lý HTML trong data/backup là untrusted; sanitize allowlist đơn giản (u, b, strong, em, i, br, p, danh sách và span an toàn) hoặc render structured text; không nội suy dữ liệu user/import vào innerHTML, không eval, không inline event chứa nội dung động. Validate file type, size, URLs/paths; block javascript: và HTML script/event handlers.
- Repo Pages công khai có thể xem mã nguồn và đáp án. Đây là web tự học, không phải hệ thống thi bảo mật. Không làm giả lockdown/proctoring, không lưu credentials/real personal info. Có thể dùng biệt danh khác trước khi công khai.
- Không gửi analytics hoặc progress lên server mặc định. Xóa/export phải rõ phạm vi, có xác nhận. Không publish scan giấy tờ gốc có dữ liệu cá nhân/chữ ký.
- Dữ liệu nhóm nghe và đoạn đọc được lưu có nguồn; không đổi nội dung nguyên bản chỉ để tăng số câu.

---

## 11. Non-functional requirements và triển khai

- Static HTTP compatible; asset paths relative/import base path; tránh `/assets/…` nếu site ở `/repo-name/`. GitHub Pages dùng branch root hoặc static artifact workflow nếu có build.
- Không API bên thứ ba bắt buộc. Mọi MP3/ảnh quan trọng local; fallback khi media/voice không khả dụng. Có loading/error/retry, không blank screen khi một asset lỗi.
- Mobile: 360px trở lên không tràn ngang; tablet landscape/portrait; desktop; font hệ thống dễ đọc, contrast rõ, trạng thái không chỉ dựa vào màu; keyboard tab/enter/space và aria-label cho nút, focus sau chuyển câu; giảm animation theo prefers-reduced-motion.
- Performance: không tải toàn bộ audio trước khi cần; lazy load/media preload metadata hoặc none; cache data version; không render hàng trăm card câu hỏi đồng thời. Bootstrap nhẹ, mục tiêu mở trang nhanh trên thiết bị phổ thông, đo thực tế thay vì khẳng định số chưa benchmark.
- Offline P2: service worker cache version, manifest icons, update prompt; không cache stale question bank giữa một lượt thi; app fallback không mất active session. Không bắt buộc install app.
- Test native Safari/iOS và Chrome/Android nếu có thiết bị; nếu chỉ mô phỏng thì ghi rõ. Kiểm thử subpath GitHub Pages và refresh/back thực tế.
- Git branching: branch v2, commit theo milestone, khóa format/lint nếu áp dụng; không commit generated user progress. Nếu user chỉ định GitHub repo và quyền, triển khai staging trước production.

---

## 12. Test plan & acceptance criteria

| ID | Tiêu chí | Kỳ vọng |
|---|---|---|
| DATA-01 | Import V1 | 275 ID đúng, 123 school + 80 mocks + 63 vocab + 9 extra; không mất media |
| DATA-02 | Kiểm câu/đáp án | Không duplicate ID/index lỗi; e10-6 nhận cả C/D; gạch chân giữ nguyên |
| DATA-03 | Fixed exam | Test1/Test2 mỗi đề đúng thứ tự 40 câu và blueprint 8/6/12/8/6 |
| DATA-04 | Ex.15/17/18 | Câu mờ/thiếu audio không lọt graded pool |
| FIL-01 | AND/OR filters | Unit/topic/source/exercise/category chính xác; all bỏ chiều filter |
| FIL-02 | Pool nhỏ/empty | Giảm số thực tế có thông báo; empty không tạo session; không lặp ID |
| PRA-01 | Practice | Chọn đáp án → hiện giải thích ngay, khóa đáp án; prev/next/mark và retry làm việc |
| PRA-02 | Mini test | Chưa hiện đáp án trước submit; chọn lại được; có kết quả |
| VOC-01 | Flashcard | Lật mặt, EN/VI, mode nghe/viết, lưu wordStats và due |
| GRM-01 | Topic drill | Đủ 10 chủ điểm, filter tag đúng, lời giải và thống kê |
| LIST-01 | Audio group | Cùng group giữ vị trí, không audio chồng; đổi group stop; lỗi audio có thông báo |
| LIST-02 | Exam listening | Transcript ẩn, audio policy theo config, đếm lượt không reset khi reload nếu giới hạn |
| READ-01 | Group context | Mọi câu đọc có passage/notice, đúng blank, image; shuffle không làm mất context |
| WRIT-01 | Multi types | Typed/reorder chấm đúng rule; bài mở không chấm tự động |
| EXAM-01 | Timer | Deadline không reset khi reload/đổi tab; hết giờ tự submit một lần |
| EXAM-02 | Exam privacy | Không có feedback/đáp án/transcript trong UI trước nộp (mã nguồn vẫn xem được) |
| EXAM-03 | Score | 34/40=8.5, 40/40=10, 0/40=0; blank=0; không double-submit |
| EXAM-04 | Generator | Seed tái lập; 100 seeds đủ quota, không trùng câu, group hợp lệ; thiếu nguồn báo lỗi |
| EXAM-05 | Navigation | Double click submit không ghi hai history; confirm cancel giữ state |
| REV-01 | Review | Xem đúng/sai/bỏ trống, giải thích, transcript; retry câu chưa đúng |
| REV-02 | Mastery | Sai lên lịch ôn, đúng theo quy tắc cập nhật; xem lại lịch sử không tăng stats |
| MIG-01 | Migration | V1 seen/wrong/history/active session và option indices được giữ, raw V1 không bị thay đổi |
| MIG-02 | Expired session | Migrate exam đã quá deadline chỉ chấm một lần; không reset timer |
| STO-01 | Reload | Lịch sử, cursor, marks, responses, audio count giữ lại trên origin thật |
| STO-02 | Backup | Export/import JSON tương thích V1; preview dữ liệu xấu; không mất dữ liệu nếu import thất bại |
| UI-01 | Responsive | 360/390/768/1280px không tràn ngang, nút bấm đủ lớn, text không bị cắt |
| UI-02 | Accessibility | Keyboard điều hướng, focus, trạng thái có text, audio có điều khiển |
| SEC-01 | Data safety | HTML/script injection từ backup không chạy; secrets vắng mặt; progress không gửi server |
| DEP-01 | Hosting | Chạy local bằng HTTP và đường dẫn con như /chip-english-6/; refresh route không 404 |
| REG-01 | Regression | Tất cả luồng V1 vẫn hoạt động; test report có pass/fail và giới hạn |

### Chiến lược test

- Unit test pure functions: normalization, grading, filter, seed generator, quota, mastery, migration.
- Fixture V1 thu nhỏ và bản dữ liệu V1 đầy đủ; time injectable, không chờ 60 phút thực.
- E2E Playwright hoặc công cụ tương đương: học/luyện/thi/submit/reload/import/mobile. Không thay localStorage thật bằng mock trong mọi test; có ít nhất suite local HTTP dùng storage thật.
- Smoke test tài liệu và assets: kiểm dữ liệu, mở audio, ký tự IPA, ảnh biển báo, tiếng Việt.
- Test report ghi ngày, môi trường, lệnh, số case pass/fail, lỗi còn tồn tại, thiết bị chưa thử. Không khẳng định đã deploy nếu chỉ chạy local.

---

## 13. Roadmap thực hiện cho Antigravity

### Milestone 0 — Audit & snapshot
- Đọc repo/zip, README và spec, kiểm tra user changes. Tạo branch, snapshot baseline, thống kê/hash, test baseline.
- Output: `docs/BASELINE_AUDIT.md`, list rủi ro và kế hoạch.

### Milestone 1 — P0 data/engine refactor
- Tách JSON/asset, tạo schema+validator+migration script, giữ các ID, map tags, groups, accepted options.
- Tách grading/filter/session/time/storage; implement migration V1→V2 và tests.
- UI phải giữ đủ mode V1. Không thêm tính năng mới khi regression còn fail.

### Milestone 2 — P1 learning modules
- Unit hub, grammar drill, vocab flashcard + quiz, phonetics, listening groups, reading/writing modes, speaking checklist.
- Bổ sung học liệu reviewed có nguồn, không bắt buộc số lượng câu mới khi chưa QC; ưu tiên phủ chỗ thiếu.

### Milestone 3 — P1 exams & progress
- Blueprint generator, mini test; exam lifecycle chặt, idempotent submit.
- Question/word mastery, due queue, dashboard, backup/restore.
- Kiểm 100 seeds với ngân hàng đủ dữ liệu và fallback khi bank thiếu.

### Milestone 4 — UI/QA/release
- Mobile-first polish; keyboard; audio; lỗi storage.
- Chạy test đầy đủ, smoke subpath GitHub Pages; cập nhật README, CONTENT_GUIDE, TEST_REPORT, CHANGELOG.
- Đóng gói static artifact, hướng dẫn deploy; nếu đã có quyền và user yêu cầu thì staging, xác nhận trước production.

### Milestone 5 — P2 (tùy chọn)
- PWA, offline pack, more curriculums, content editor, recording, sync/AI. Tách feature flag để không ảnh hưởng bản static cốt lõi.

---

## 14. Definition of Done

V2 chỉ coi là bàn giao khi:
- Baseline đầy đủ và migration không phá dữ liệu người dùng;
- Đã hoàn thành P0 và các P1 trong milestone đã cam kết, ghi rõ phần chưa có;
- Các bài có nội dung hợp lệ, test tự động và manual verification đủ theo bảng nghiệm thu;
- Chạy bằng static hosting, không secret/backend bắt buộc; có README, schema, hướng dẫn thêm dữ liệu;
- Có báo cáo số câu theo nguồn/kỹ năng/Unit, số group, trạng thái reviewed/pending và test evidence;
- Có đường lui (tag/commit baseline + V1 storage còn nguyên) và backup dữ liệu;
- Không claim đã publish/đồng bộ/chấm nói nếu chưa làm.

