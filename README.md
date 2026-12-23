# IELTS Practice

Web app tĩnh để tự học IELTS Academic, chạy tại https://peterhelpenglish-beep.github.io/ielts-learning/. Không cần tài khoản, không cần máy chủ, không cần build.

Mã nguồn và giao diện bằng tiếng Anh. Phần hướng dẫn và giải thích đáp án bằng tiếng Việt, nằm trong các tệp `data/`.

## Có gì

| Kỹ năng | Bài học | Luyện tập | Đề thi thử |
|---|---|---|---|
| Reading | 11 dạng câu hỏi | 12 bài đọc | 4 đề, 40 câu |
| Listening | 9 dạng câu hỏi | 9 bản ghi | 2 đề, 40 câu |
| Writing | 11 dạng đề | 22 đề có bài mẫu | 2 đề đủ hai bài viết |

## Cấu trúc

| Thư mục | Chứa gì |
|---|---|
| `js/` | mã chạy trang: `main.js` điều hướng, `learn.js` bài học, `quiz.js` chấm câu hỏi, `exam.js` phòng luyện và phòng thi, `listening.js` trình phát, `writing.js` và `visual.js` cho Writing |
| `data/notes.vi.json` | các đoạn ngắn bằng tiếng Việt trên giao diện |
| `data/<kỹ năng>/lessons.json` | trang nền tảng và các bài học |
| `data/<kỹ năng>/practice.json` | ngân hàng luyện tập |
| `data/<kỹ năng>/tests.json` | danh sách đề; mỗi đề Reading, Listening nằm trong một tệp riêng cạnh đó |
| `audio/`, `img/` | bản ghi Listening, hình và bản đồ |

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
