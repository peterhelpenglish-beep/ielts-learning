"""Kiểm tra dữ liệu trước khi đăng: python3 check.py"""
import json, re, sys

TYPES = {"tfng", "ynng", "mcq", "info", "headings", "features", "endings", "sentence", "summary", "diagram", "short"}
KEYS = {"tfng": ["TRUE", "FALSE", "NOT GIVEN"], "ynng": ["YES", "NO", "NOT GIVEN"]}
err = []


def words(s):
    return len(s.split())


def check(where, passage):
    text = " ".join(p["t"] for p in passage["paras"])
    letters = [p.get("k") for p in passage["paras"]]
    nums = []
    for g in passage["groups"]:
        t = g["type"]
        if t not in TYPES:
            err.append(f"{where}: không có dạng '{t}'")
        for q in g["questions"]:
            at = f"{where} câu {q['n']}"
            nums.append(q["n"])
            if not any(q["ev"] in p["t"] for p in passage["paras"]):
                err.append(f"{at}: dẫn chứng không có trong bài")
            if not q.get("why"):
                err.append(f"{at}: thiếu giải thích")
            if t == "summary" and json.dumps(g["layout"]).count("{%d}" % q["n"]) != 1:
                err.append(f"{at}: thiếu hoặc thừa chỗ trống")
            if isinstance(q["a"], list):
                for a in q["a"]:
                    if words(a) > g["limit"]:
                        err.append(f"{at}: '{a}' quá {g['limit']} từ")
                if not re.search(rf"\b{re.escape(q['a'][0])}\b", text, re.I):
                    err.append(f"{at}: '{q['a'][0]}' không có trong bài")
                if t != "summary" and q["q"].count("{}") != (0 if t == "short" else 1):
                    err.append(f"{at}: thiếu hoặc thừa chỗ trống")
            else:
                keys = KEYS.get(t) or (letters if t == "info" else [o["k"] for o in q.get("opts") or g["options"]])
                if q["a"] not in keys:
                    err.append(f"{at}: đáp án '{q['a']}' không nằm trong lựa chọn")
                if t == "info" and q["ev"] not in passage["paras"][letters.index(q["a"])]["t"]:
                    err.append(f"{at}: dẫn chứng không nằm ở đoạn {q['a']}")
    return nums, words(text)


for l in json.load(open("data/lessons.json", encoding="utf-8"))["lessons"]:
    nums, _ = check(f"Bài học {l['id']}", l["drill"])
    if nums != list(range(1, len(nums) + 1)):
        err.append(f"Bài học {l['id']}: số câu không liên tục")

bank = json.load(open("data/bank.json", encoding="utf-8"))
sets = {}
for p in bank:
    nums, w = check(f"Bài luyện {p['id']}", p)
    if nums != list(range(1, len(nums) + 1)):
        err.append(f"Bài luyện {p['id']}: số câu không liên tục")
    types = [g["type"] for g in p["groups"]]
    if len(set(types)) != len(types):
        err.append(f"Bài luyện {p['id']}: mỗi dạng chỉ được có một nhóm câu hỏi")
    for t in types:
        sets[t] = sets.get(t, 0) + 1
    print(f"Bài luyện {p['id']}: {w} từ, {len(nums)} câu")
if len({p["id"] for p in bank}) != len(bank):
    err.append("Ngân hàng: trùng id")
print("Số bộ mỗi dạng:", sets)

for t in json.load(open("data/index.json", encoding="utf-8")):
    test = json.load(open(t["file"], encoding="utf-8"))
    nums, total, types = [], 0, set()
    for i, p in enumerate(test["passages"], 1):
        n, w = check(f"{t['title']} bài {i}", p)
        nums += n
        total += w
        types |= {g["type"] for g in p["groups"]}
        print(f"{t['title']} bài {i}: {w} từ, {len(n)} câu")
    if nums != list(range(1, len(nums) + 1)):
        err.append(f"{t['title']}: số câu không liên tục")
    print(f"{t['title']}: {total} từ, {len(nums)} câu, {len(types)}/11 dạng")

print("\n".join(err) or "Dữ liệu ổn.")
sys.exit(bool(err))
