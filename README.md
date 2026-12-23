# IELTS Practice

Web app tĩnh để tự học IELTS Academic, chạy tại https://peterhelpenglish-beep.github.io/ielts-learning/. Không cần tài khoản, không cần máy chủ, không cần build.

Mã nguồn và giao diện bằng tiếng Anh. Phần hướng dẫn và giải thích đáp án bằng tiếng Việt, nằm trong các tệp `data/`.

## Cấu trúc

| Thư mục | Chứa gì |
|---|---|
| `js/` | mã chạy trang: `main.js` điều hướng, `learn.js` bài học, `quiz.js` chấm câu hỏi, `exam.js` phòng luyện và phòng thi |
| `data/notes.vi.json` | các đoạn ngắn bằng tiếng Việt trên giao diện |
| `data/reading/lessons.json` | trang nền tảng và 11 bài học |
| `data/reading/practice.json` | ngân hàng luyện tập |
| `data/reading/tests.json`, `test-01.json`… | danh sách đề và từng đề |
| `img/` | hình cho dạng điền nhãn |

## Thêm nội dung (không phải sửa code)

- **Bài luyện:** thêm một mục vào `practice.json`, `id` mới không có dấu `-`. Mỗi dạng chỉ có một nhóm câu trong một bài.
- **Đề mới:** sao chép một tệp `test-0x.json`, đổi `id`, rồi thêm một dòng vào `tests.json`.
- Chạy `python3 check.py`. Công cụ báo lỗi nếu câu bằng chứng không có trong bài, đáp án quá số từ, số câu bị nhảy, hoặc có tiếng Việt nằm ngoài phần giải thích.

Mỗi câu hỏi có `n` (số câu), `q` (câu hỏi, `{}` là chỗ trống), `a` (đáp án, hoặc danh sách từ được chấp nhận), `ev` (câu bằng chứng, chép y nguyên từ bài) và `why` (giải thích tiếng Việt).

Chạy thử trên máy: mở terminal trong thư mục này, gõ `python3 -m http.server`, rồi vào `http://localhost:8000`.

## Nguồn

Bài đọc được viết lại từ các nghiên cứu truy cập mở trên PLOS và eLife (CC BY hoặc CC0). Nguồn ghi ở cuối từng bài; hãy giữ phần này khi chia sẻ lại. Câu hỏi tự soạn, không lấy từ đề thi thật. Khi thêm bài mới, chỉ dùng nguồn cho phép chỉnh sửa.
