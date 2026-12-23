# Luyện IELTS Reading

Web app tĩnh để tự học IELTS Academic Reading: 11 bài học theo dạng câu hỏi, bài luyện chấm ngay, và đề thi thử 40 câu. Không cần tài khoản, không cần máy chủ, không cần build.

## Bật trang web (làm một lần)

Vào **Settings → Pages**, mục **Source** chọn **Deploy from a branch**, nhánh `main`, thư mục `/ (root)`, rồi **Save**. Vài phút sau trang chạy tại:

https://peterhelpenglish-beep.github.io/ielts-learning/

Chạy thử trên máy: mở terminal trong thư mục này, gõ `python3 -m http.server`, rồi vào `http://localhost:8000`. Mở thẳng `index.html` sẽ không chạy vì trình duyệt chặn đọc tệp dữ liệu.

## Thêm đề mới (không phải sửa code)

1. Sao chép `data/test-01.json` thành `data/test-02.json`, đổi `id` thành `"02"`, thay nội dung.
2. Thêm một dòng vào `data/index.json`.
3. Chạy `python3 check.py`. Công cụ báo lỗi nếu dẫn chứng không có trong bài, đáp án quá số từ, hoặc số câu bị nhảy.

Mỗi câu hỏi có:

| Trường | Ý nghĩa |
|---|---|
| `n` | số câu |
| `q` | câu hỏi; `{}` là chỗ trống |
| `a` | đáp án: chữ (`"TRUE"`, `"iv"`, `"B"`) hoặc danh sách từ được chấp nhận (`["drag line", "safety line"]`) |
| `ev` | câu dẫn chứng, chép **y nguyên** từ bài đọc |
| `why` | giải thích tiếng Việt |

Giá trị `type`: `tfng`, `ynng`, `mcq`, `info`, `headings`, `features`, `endings`, `sentence`, `summary`, `diagram`, `short`.

Nội dung 11 bài học nằm trong `data/lessons.json`.

## Nguồn bài đọc

Bài đọc được viết lại từ các nghiên cứu truy cập mở trên PLOS (CC BY hoặc CC0). Nguồn và liên kết ghi ở cuối từng bài; hãy giữ phần này khi chia sẻ lại. Câu hỏi tự soạn, không lấy từ đề thi thật.

Khi thêm bài mới, chỉ dùng nguồn cho phép chỉnh sửa (CC BY, CC0). Giấy phép có chữ **ND** không cho sửa nội dung.
