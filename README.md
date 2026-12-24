# IELTS Practice

Web app tĩnh để tự học IELTS Academic, chạy tại https://peterhelpenglish-beep.github.io/ielts-learning/. Không cần tài khoản, không cần máy chủ, không cần build.

Mã nguồn và giao diện bằng tiếng Anh. Phần hướng dẫn và giải thích đáp án bằng tiếng Việt, nằm trong các tệp `data/`.

## Có gì

| Kỹ năng | Bài học | Luyện tập | Đề thi thử |
|---|---|---|---|
| Reading | 11 dạng câu hỏi | 12 bài đọc | 4 đề, 40 câu |
| Listening | 9 dạng câu hỏi | 18 bản ghi, chép chính tả | 2 đề, 40 câu |
| Writing | 11 dạng đề | 22 đề có bài mẫu | 2 đề đủ hai bài viết |
| Speaking | 9 loại câu hỏi | 39 chủ đề có câu trả lời mẫu, ghi âm, shadowing, 5 nhóm phát âm | 4 đề đủ ba phần |

Mỗi bài học có: kiến thức nền, một bài được giải trọn từng câu, một bài tập dẫn từng bước, dấu hiệu nhận biết, chiến thuật, lỗi hay gặp, rồi mới tới phần luyện.

Trang **Progress** cho biết mức thành thạo của từng dạng, nhắc làm lại câu sai sau 1, 3 và 7 ngày, gợi ý bước tiếp theo, có lịch học 8 tuần, và cho tải tiến độ về máy.

## Cấu trúc

| Thư mục | Chứa gì |
|---|---|
| `js/` | mã chạy trang: `main.js` điều hướng, `learn.js` bài học, `quiz.js` chấm câu hỏi, `exam.js` phòng luyện và phòng thi, `guide.js` phần giảng và bài tập dẫn từng bước, `progress.js` mức thành thạo và ôn câu sai, `listening.js` trình phát, `dictation.js` chép chính tả, `writing.js` và `visual.js` cho Writing, `speaking.js` ghi âm và phỏng vấn thử, `voice.js` phát âm, shadowing và soát câu trả lời |
| `data/notes.vi.json` | các đoạn ngắn bằng tiếng Việt trên giao diện |
| `data/<kỹ năng>/lessons.json` | trang nền tảng và các bài học |
| `data/<kỹ năng>/strategy.json` | trang chiến lược cả bài thi, và với mỗi bài học: các biến thể, bẫy, kế hoạch giờ, cách xử lý khi bí, mẹo, lịch luyện, danh sách soát |
| `data/<kỹ năng>/guides.json` | phần giảng sâu của từng bài học: `know`, `walk`, `try` |
| `data/<kỹ năng>/practice.json` | ngân hàng luyện tập |
| `data/reading/grammar.json` | ngữ pháp để đọc, chia 3 level: Foundation, Intermediate, Advanced |
| `data/writing/ideas.json` | ngân hàng ý tưởng Task 2: chủ đề, 5 trục, mỗi ô hai ý (lợi – hại – giải pháp), đề luyện, dẫn chứng có nguồn, cụm từ |
| `data/speaking/vocabulary.json` | collocation theo chủ đề, câu mẫu, bài kiểm tra |
| `data/<kỹ năng>/tests.json` | danh sách đề; mỗi đề Reading, Listening nằm trong một tệp riêng cạnh đó |
| `audio/`, `img/` | bản ghi Listening và Speaking, hình và bản đồ |

## Thêm nội dung (không phải sửa code)

- **Bài luyện:** thêm một mục vào `practice.json`. `id` không trùng với bài nào ở kỹ năng khác và không có dấu `-`. Mỗi dạng chỉ có một nhóm câu trong một bài.
- **Đề mới:** sao chép một tệp đề có sẵn, đổi `id`, rồi thêm một dòng vào `tests.json`.
- **Listening:** mỗi bản ghi cần `audio` (tệp mp3), `dur` (số giây) và `script`: từng lượt nói gồm `who`, `t` (lời) và `at` (giây bắt đầu).
- Chạy `python3 check.py`. Công cụ báo lỗi nếu câu bằng chứng không có trong bài, đáp án quá số từ, số câu bị nhảy, thiếu tệp, hoặc có tiếng Việt nằm ngoài phần giải thích.

Mỗi câu hỏi có `n` (số câu), `q` (câu hỏi, `{}` là chỗ trống), `a` (đáp án, hoặc danh sách từ được chấp nhận), `ev` (câu bằng chứng, chép y nguyên từ bài) và `why` (giải thích tiếng Việt).

Chạy thử trên máy: mở terminal trong thư mục này, gõ `python3 -m http.server`, rồi vào `http://localhost:8000`. Máy chủ đơn giản này có thể không tua được bản ghi; trên GitHub Pages thì tua bình thường.

## Nguồn

Bài đọc và các bài giảng Listening được viết lại từ các nghiên cứu truy cập mở trên PLOS và eLife (CC BY hoặc CC0). Nguồn ghi ở cuối từng bài; hãy giữ phần này khi chia sẻ lại. Các đoạn hội thoại, đề Writing, số liệu và bài mẫu tự soạn; người và địa điểm là hư cấu. Câu hỏi không lấy từ đề thi thật.

Giọng đọc do mô hình mã nguồn mở Kokoro-82M (giấy phép Apache 2.0) tạo ra. Khi thêm bài mới, chỉ dùng nguồn cho phép chỉnh sửa.
