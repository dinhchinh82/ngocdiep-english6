# Hướng dẫn sử dụng Skill `web-on-tap-mon-hoc`

Tài liệu này dành cho phụ huynh/người dùng muốn tạo một **web ôn tập tĩnh mới** (kiểu Chíp English 6 V2) từ file đề cương `.docx` hoặc `.pdf` bằng skill **`web-on-tap-mon-hoc`** đã cài sẵn trong Antigravity.

---

## 1. Tổng quan & phạm vi hỗ trợ

- **Vị trí skill toàn cục (đã cài sẵn, tự nhận diện ở mọi dự án):**
  `~/.gemini/config/skills/web-on-tap-mon-hoc/`
- **8 môn học được hỗ trợ (THCS – chương trình GDPT 2018):**
  1. **Khoa học Tự nhiên (KHTN)**
  2. **Địa lý**
  3. **Lịch sử** *(làm riêng hoặc ghép **Lịch sử & Địa lý**)*
  4. **Giáo dục Công dân (GDCD)**
  5. **Ngữ văn (Văn)**
  6. **Tin học**
  7. **Công nghệ**
  8. **Tiếng Nhật**
- **Chưa áp dụng cho môn Toán:** Môn Toán có yêu cầu công thức LaTeX, vẽ hình học/đồ thị và chấm biểu thức tương đương riêng nên sẽ cân nhắc thiết kế sau.

---

## 2. Bước 1 — Chuẩn bị trước khi chạy (~3 phút)

1. **Tạo thư mục dự án mới riêng cho môn học** (ví dụ đặt cùng cấp với thư mục Tiếng Anh):
   - `104_Chip_KHTN6/`
   - `105_Chip_Van6/`
   - `106_Chip_Su_Dia6/`
   - `107_Chip_TiengNhat6/`
2. **Đặt file đề cương vào thư mục con `references/`** trong dự án mới:
   - File `.docx` hoặc `.pdf` (kèm file đáp án riêng nếu nhà trường có phát).
   - *Lưu ý:* Nếu có ảnh câu hỏi nào bị mờ trong file gốc, bạn có thể chụp ảnh rõ đặt cùng vào `references/`.
3. **Mở thư mục môn mới trong Antigravity** và bắt đầu **một cuộc trò chuyện mới** (để ngữ cảnh gọn, tiết kiệm token và không lẫn dữ liệu môn Tiếng Anh).
4. **Chọn trước tên repo GitHub Pages (`/<repo-name>/`)** ngắn gọn, không dấu, viết thường:
   - Ví dụ: `chip-khtn6`, `chip-van6`, `chip-su-dia6`, `chip-gdcd6`, `chip-tinhoc6`, `chip-congnghe6`, `chip-tiengnhat6`.
   - **Lưu ý quyền riêng tư GitHub:**
     - **GitHub Free:** repo bắt buộc **Public** để bật GitHub Pages — nhưng skill luôn tách bản chạy sạch `dist-pages/` đẩy lên `gh-pages` nên **không** làm lộ thư mục `references/` (file đề cương gốc), `scripts/`, `tests/`, `docs/`.
     - **Muốn giữ repo Private hoàn toàn:** dùng **GitHub Pro** (Pages vẫn mở Public bình thường), hoặc kết nối repo Private miễn phí với **Cloudflare Pages / Vercel / Netlify** trỏ vào `dist-pages/` (hoặc nhánh `gh-pages`).

---

## 3. Bước 2 — Mẫu câu lệnh (Prompt) copy-paste dùng ngay

### 3.1. Mẫu tổng quát

```text
Hãy dùng skill `web-on-tap-mon-hoc` để tạo web ôn tập tĩnh cho Chíp từ file đề cương trong thư mục `references/`:
- Môn học: <Tên môn>
- Lớp & học kỳ: Lớp <6/7/8/9>, Học kỳ <1/2>
- Bộ sách giáo khoa: <KNTT / CTST / Cánh Diều> (lấy đề cương gốc làm chuẩn số 1)
- File đề cương: references/<ten_file_de_cuong.docx hoặc .pdf>
- File đáp án (nếu có): references/<ten_file_dap_an>
- Tên repo GitHub Pages: <repo-name> (ví dụ chip-khtn6)
- Số lượng đề thi thử: 6 đề (mặc định: Đề 1–2 Mức chuẩn, Đề 3–4 Khá +10%, Đề 5–6 Nâng cao +20%)

Yêu cầu: bám sát 100% phạm vi đề cương & SGK (không vượt cấp), tách câu mờ hình/thiếu dữ liệu vào pending.json, cô lập localStorage riêng cho môn này, chạy đủ 3 tầng kiểm thử (validate, unit, E2E subpath), build dist-pages sạch và cập nhật docs/HANDOFF.md.
```

### 3.2. Mẫu sẵn cho từng môn (8 môn + bản ghép Lịch sử & Địa lý)

#### Khoa học Tự nhiên (KHTN)
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Khoa học Tự nhiên 6 HK1 từ `references/De_cuong_KHTN6_HK1.docx` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-khtn6`).
Giữ đủ module Sổ tay Đại lượng & Đơn vị, Quy trình thí nghiệm, hỗ trợ ký hiệu <sup>/<sub> và bảng số liệu cuộn ngang, chấm `number-unit` (chấp nhận cả dấu , và .), `tf_group` Đúng/Sai 4 ý lũy tiến, `reorder` bước thí nghiệm, và cô lập câu mờ hình vào `pending.json`. Không đưa kiến thức lớp 7–8 vào đề nâng cao. Tạo 6 đề phân 3 mức độ khó, test đủ 3 tầng và build `dist-pages/`.
```

#### Địa lý
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Địa lý 6 HK1 từ `references/De_cuong_DiaLy6_HK1.pdf` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-dialy6`).
Có Bảng tra ký hiệu/số liệu, câu `group` đọc bảng & lược đồ, `tf_group` phân tích biểu đồ/khí hậu, `fill` kèm đơn vị (°, km, °C, mm). Tuyệt đối không tự vẽ SVG bản đồ Việt Nam thiếu Hoàng Sa & Trường Sa (chỉ dùng ảnh gốc từ đề cương hoặc SVG trừu tượng cho kinh–vĩ tuyến/quỹ đạo). Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

#### Lịch sử (làm riêng)
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Lịch sử 6 HK1 từ `references/De_cuong_LichSu6_HK1.pdf` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-lichsu6`).
Bắt buộc có route `#/timeline` (Dòng thời gian tương tác), bảng so sánh văn minh/thời kỳ, `reorder` trình tự niên đại, `fill` tính TCN/CN và thế kỷ, `group` tư liệu gốc và `self_assess` phân tích nguyên nhân – ý nghĩa. Bám đúng mốc năm theo bộ SGK trong đề cương. Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

#### Lịch sử & Địa lý (1 web ghép)
```text
Dùng skill `web-on-tap-mon-hoc` tạo 1 web ôn tập ghép môn Lịch sử & Địa lý 6 HK1 từ `references/De_cuong_SuDia6_HK1.docx` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-su-dia6`).
Tách rõ 2 phân môn Sử và Địa trong `sections`, dữ liệu và bộ lọc: phần Sử có `#/timeline`, `reorder` niên đại, tính TCN/CN & thế kỷ; phần Địa có bảng số liệu, `tf_group` và tuân thủ quy tắc chủ quyền (Hoàng Sa, Trường Sa). Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

#### Giáo dục Công dân (GDCD)
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Giáo dục Công dân 6 HK1 từ `references/De_cuong_GDCD6_HK1.docx` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-gdcd6`).
Thiết kế theo phương pháp tình huống trước – khái niệm sau: Ngân hàng Tình huống ứng xử, Kho ca dao/tục ngữ, câu `tf_group` đánh giá hành vi, và tự luận `self_assess` theo rubric 4 tiêu chí (Nhận xét → Giải thích → Cách ứng xử → Liên hệ bản thân). Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

#### Ngữ văn (Văn)
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Ngữ văn 6 HK1 từ `references/De_cuong_NguVan6_HK1.pdf` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-van6`).
Không làm 100% trắc nghiệm. Bắt buộc có đủ 2 trụ cột: (1) Đọc hiểu chia 2 cột giữ nguyên ngắt dòng thơ (`pre-line`), `mcq`/`fill` tiếng Việt (NFC giữ dấu), `tf_group`, và `self_assess` tác dụng BPTT 3 bước; (2) Xưởng Luyện Viết (`#/writing`) với bộ dựng dàn ý 3 phần, kho từ gợi tả, đếm từ/câu realtime, đồng hồ viết, auto-save bản nháp và rubric 6–8 tiêu chí. Tách bạch điểm tự động và điểm tự đánh giá tham khảo. Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

#### Tin học
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Tin học 6 HK1 từ `references/De_cuong_TinHoc6_HK1.docx` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-tinhoc6`).
Có Sổ tay đơn vị dữ liệu (bit/Byte/KB/MB/GB/TB — đối chiếu đúng hệ 1024/1000 theo đề cương) và phím tắt/thẻ lệnh dùng `<code>`, `reorder` bước thao tác/thuật toán, `tf_group` an toàn thông tin số. Không đưa Python/C++ vào chương trình lớp 6. Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

#### Công nghệ
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Công nghệ 6 HK1 từ `references/De_cuong_CongNghe6_HK1.docx` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-congnghe6`).
Có Cẩm nang Quy trình & An toàn, bảng phân loại (chế biến nhiệt/không nhiệt, loại vải, thông số V/W), `reorder` quy trình kỹ thuật/chế biến, `tf_group` an toàn & tiết kiệm điện, và `self_assess` bài tập thực tiễn có rubric. Mọi hình thiết bị mờ tách vào `pending.json`. Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

#### Tiếng Nhật
```text
Dùng skill `web-on-tap-mon-hoc` tạo web ôn tập môn Tiếng Nhật 6 HK1 từ `references/De_cuong_TiengNhat6_HK1.docx` (SGK <KNTT/CTST/Cánh Diều>, repo `chip-tiengnhat6`).
Bắt buộc có bảng chữ cái `#/kana` (Hiragana/Katakana + âm đục/ghép/ngắt/trường âm), hỗ trợ Kanji có Furigana `<ruby>` + `lang="ja"`, nút gạt `Hiện Romaji`/`Hiện Furigana` (mặc định TẮT Romaji trong đề thi), Sổ tay Trợ từ & Mẫu câu (`は`/`へ`/`を`), `reorder` câu S–O–V, `fill` dùng `japanese-kana` (phân biệt chính xác `っ` vs `つ`, trường âm `ー`, Hiragana vs Katakana). Phần Nghe thiếu MP3/transcript trong đề cương gốc tách vào `pending.json` (chỉ được tạo TTS `say -v Kyoko` cho đề thi thử mở rộng kèm `synthetic: true`). Không đưa ngữ pháp/Kanji vượt cấp N4–N3 vào đề lớp 6. Tạo 6 đề phân tầng, test đủ 3 tầng và build `dist-pages/`.
```

---

## 4. Bước 3 — Skill sẽ tự làm gì & Bảng kiểm nghiệm thu nhanh cho phụ huynh

### Quy trình 6 pha tự động của skill
1. **Bóc tách & kiểm toán đề cương gốc:** Chạy `scripts/extract_outline.py` (không cần cài `pip`), trích chữ/bảng/định dạng/ảnh kèm SHA-256; soi trực tiếp các trang PDF scan hoặc bảng/hình.
2. **Tách câu chưa rõ nguồn:** Mọi câu mờ hình, thiếu số liệu hoặc thiếu đáp án đều tách riêng sang `data/questions/pending.json` (tuyệt đối không tự bịa đáp án).
3. **Dựng khung web V2 & cô lập dữ liệu:** Vanilla ES Modules không dependency, đường dẫn tương đối `./`, cô lập đủ 4 định danh (`storageKey`, `preimportBackupKey`, `BroadcastChannel`, `backup.payload.app`) để không ghi đè tiến độ giữa các môn trên cùng tên miền GitHub Pages.
4. **Biên soạn học liệu gốc + 6 đề thi thử phân tầng:** Bảo toàn 100% câu đề cương trong `outline.json`; tách riêng `mock01.json`–`mock06.json` theo 3 mức (`Mức chuẩn`, `Khá · +10%`, `Nâng cao · +20%`) nhưng khóa chặt trong đúng SGK lớp & học kỳ.
5. **Kiểm thử tự động 3 tầng:** `validate-content.mjs` (dữ liệu, SHA-256, subpath), `node --test` (unit 5 nhóm gồm 100 seeds), và E2E Chrome CDP chỉ chạy dưới `/<repo-name>/` ở 4 kích thước màn hình (`360/390/768/1280px`).
6. **Đóng gói sạch & xuất bản:** Build `dist-pages/` chỉ gồm 6 mục runtime (`index.html`, `.nojekyll`, `README.md`, `src`, `data`, `assets`), đẩy lên nhánh `gh-pages` qua `git worktree` tạm (không force-push) và tạo `docs/HANDOFF.md`.

### Checklist 6 điểm phụ huynh tự kiểm trước khi đưa Chíp học
1. **Kiểm tra mục câu chờ bản rõ (`pending.json`):** Xem thông báo số câu đang tạm tách trên trang chủ; nếu có câu bị mờ hình, chụp ảnh nét hơn gửi bổ sung.
2. **Mở thử trên điện thoại Chíp (iOS Safari / Android Chrome):** Kiểm tra bảng biểu, công thức (`H₂O`, `m³`), đoạn thơ, ảnh minh họa — riêng môn **Tiếng Nhật** kiểm thêm chữ Kana/Furigana (`<ruby>`), font chữ Nhật không lệch nét và phát âm MP3 nghe mượt — không bị tràn ngang hay cắt chữ.
3. **Thử các dạng câu đặc thù:** Làm thử 1 câu `reorder` (chọn từ đầu tiên không bị khóa sớm), 1 câu `tf_group` Đúng/Sai 4 ý, và 1 câu tự luận (nếu có) để chắc màn Kết quả tách bạch điểm tự động với điểm tự đánh giá tham khảo. Với **Tiếng Nhật**, kiểm tra nút gạt `Hiện Romaji` mặc định **TẮT** trong đề thi.
4. **Xác nhận không ghi đè tiến độ Chíp English 6:** Mở lại `https://dinhchinh82.github.io/ngocdiep-english6/` và kiểm tra lịch sử/điểm Tiếng Anh vẫn còn nguyên.
5. **Kiểm tra link live trên GitHub Pages:** Mở URL `https://dinhchinh82.github.io/<repo-name>/` tải bình thường (HTTP 200), không lỗi ảnh, không lộ thư mục `references/`.
6. **Sao lưu tiến độ định kỳ:** Nhắc Chíp vào **Cài đặt → Xuất sao lưu JSON** sau mỗi tuần ôn hoặc trước khi đổi điện thoại/trình duyệt.

---

## 5. Bước 4 — Mở rộng về sau

### Bổ sung ảnh rõ cho các câu trong `pending.json`
```text
Tôi đã bổ sung ảnh rõ tại `references/<anh_moi.png>` cho câu <ID trong pending.json>. Hãy đọc `docs/HANDOFF.md`, kiểm chứng lại hình, chuyển câu đó từ `data/questions/pending.json` sang `data/questions/outline.json`, cập nhật `assets/` + `manifest.json` (SHA-256), chạy đủ 3 tầng kiểm thử rồi build & deploy lại `gh-pages`.
```

### Thêm đề thi thử mới (ví dụ Đề 7–8) hoặc nâng cấp Học kỳ 2
```text
Đọc `docs/HANDOFF.md` của dự án này. Hãy giữ nguyên 100% ID câu hỏi trong `outline.json` và lịch sử làm bài hiện có, sau đó:
- Thêm Đề 7–8 (`mock07.json`, `mock08.json`) mức <chuẩn / +10% / +20%>, bám sát 100% SGK hiện tại.
- Chạy `validate-content.mjs`, `node --test`, E2E subpath, build `dist-pages/` và deploy `gh-pages`.
```
*(Nếu làm **Học kỳ 2**, nên tạo repo/thư mục mới riêng hoặc nâng cấp theo đúng chỉ định để không làm xáo trộn tiến độ ôn tập Học kỳ 1 của Chíp.)*

### Khi cuộc trò chuyện bị dừng giữa chừng (hết hạn mức, đóng máy…)
Mở lại đúng thư mục dự án môn đó trong một cuộc trò chuyện mới và nhắn:
```text
Hãy đọc `docs/HANDOFF.md` (hoặc kiểm tra tiến độ hiện tại trong repo), chạy `git status -s && git log -n 3 --oneline` rồi dùng skill `web-on-tap-mon-hoc` làm tiếp từ bước còn dở.
```
