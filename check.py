"""Checks the content files before publishing: python3 check.py"""
import json
import os
import re
import sys

KEYS = {"tfng": ["TRUE", "FALSE", "NOT GIVEN"], "ynng": ["YES", "NO", "NOT GIVEN"]}
VIETNAMESE = re.compile("[ăâđêôơưĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]")
EXPLAIN = {"why", "what", "rule", "order", "steps", "errors", "cases", "signals", "tactics", "basics", "hard", "tips", "notes", "analysis",
           "know", "think", "end", "ask", "choices", "note",
           "blocks", "frame", "how", "table", "kinds", "trap", "wrong", "out", "plan", "stuck", "train", "checklist"}
err = []


def words(s):
    return len(s.split())


def load(path):
    return json.load(open(path, encoding="utf-8"))


def check(where, part, types):
    """One passage or recording with its question groups. Returns question numbers and length."""
    texts = [p["t"] for p in part.get("paras") or part["script"]]
    letters = [p.get("k") for p in part.get("paras", [])]
    whole, nums = " ".join(texts), []
    for g in part["groups"]:
        t = g["type"]
        if t not in types:
            err.append(f"{where}: no lesson for type '{t}'")
        for f in [g.get("img"), part.get("audio")]:
            if f and not os.path.exists(f):
                err.append(f"{where}: missing file {f}")
        for q in g["questions"]:
            at = f"{where}, question {q['n']}"
            nums.append(q["n"])
            if t == "two":
                pair = g["pairs"][g["questions"].index(q) // 2]
                if len(set(q["a"])) != 2 or not set(q["a"]) <= {o["k"] for o in pair["options"]}:
                    err.append(f"{at}: needs two of the letters on offer")
            if not any(q["ev"] in x for x in texts):
                err.append(f"{at}: the evidence is not in the text")
            if not q.get("why"):
                err.append(f"{at}: no explanation")
            if g.get("layout") and json.dumps(g["layout"]).count("{%d}" % q["n"]) != 1:
                err.append(f"{at}: the layout needs exactly one gap for it")
            if t != "two" and isinstance(q["a"], list):
                for a in q["a"]:
                    if words(a) > g["limit"]:
                        err.append(f"{at}: '{a}' is longer than {g['limit']} word(s)")
                if (part.get("paras") or not re.search(r"\d", q["a"][0])) and not re.search(rf"\b{re.escape(q['a'][0])}\b", whole, re.I):
                    err.append(f"{at}: '{q['a'][0]}' is not in the text")
            elif t != "two":
                keys = KEYS.get(t) or (letters if t == "info" else [o["k"] for o in q.get("opts") or g["options"]])
                if q["a"] not in keys:
                    err.append(f"{at}: answer '{q['a']}' is not one of the choices")
                if t == "info" and q["ev"] not in texts[letters.index(q["a"])]:
                    err.append(f"{at}: the evidence is not in paragraph {q['a']}")
    if nums and nums != list(range(nums[0], nums[0] + len(nums))):
        err.append(f"{where}: question numbers are not in sequence")
    return nums, words(whole)


def english(where, x):
    """Everything except the explanations must be in English."""
    if isinstance(x, dict):
        for k, v in x.items():
            if k not in EXPLAIN:
                english(where, v)
    elif isinstance(x, list):
        for v in x:
            english(where, v)
    elif isinstance(x, str) and VIETNAMESE.search(x):
        err.append(f"{where}: Vietnamese outside the explanations: {x[:60]}")


for skill in ["reading", "listening"]:
    if not os.path.isdir(f"data/{skill}"):
        continue
    lessons = load(f"data/{skill}/lessons.json")
    types = {l.get("type", l["id"]) for l in lessons["lessons"]}
    english(f"{skill} lessons", lessons)
    for l in lessons["lessons"]:
        check(f"{skill} lesson {l['id']}", l["drill"], types)
    sets, total, ids = {}, 0, set()
    practice = load(f"data/{skill}/practice.json")
    english(f"{skill} practice", practice)
    for p in practice:
        nums, w = check(f"{skill} set {p['id']}", p, types)
        total += len(nums)
        kinds = [g["type"] for g in p["groups"]]
        if nums[0] != 1 or p["id"] in ids or "-" in p["id"] or len(set(kinds)) != len(kinds):
            err.append(f"{skill} set {p['id']}: needs a unique id without '-', numbers from 1 and one group per type")
        ids.add(p["id"])
        for t in kinds:
            sets[t] = sets.get(t, 0) + 1
    print(f"{skill}: {len(types)} types, {len(practice)} practice sets, {total} questions, sets per type {sets}")
    for t in load(f"data/{skill}/tests.json"):
        test = load(t["file"])
        english(f"{skill} {t['title']}", test)
        nums, sizes, kinds = [], [], set()
        for i, p in enumerate(test["passages"], 1):
            n, w = check(f"{skill} {t['title']} part {i}", p, types)
            nums += n
            sizes.append(w)
            kinds |= {g["type"] for g in p["groups"]}
        if nums != list(range(1, 41)):
            err.append(f"{skill} {t['title']}: needs questions 1 to 40")
        print(f"  {t['title']}: {sum(sizes)} words {sizes}, {len(nums)} questions, {len(kinds)} types")

if os.path.isdir("data/writing"):
    w = {f: load(f"data/writing/{f}.json") for f in ["lessons", "practice", "tests"]}
    tasks = {t["id"]: t for t in w["practice"]}
    types = {l["id"] for l in w["lessons"]["lessons"]}
    for l in w["lessons"]["lessons"]:
        if l["sample"] not in tasks:
            err.append(f"writing lesson {l['id']}: unknown sample {l['sample']}")
    for i, t in tasks.items():
        n = words(" ".join(p["t"] for p in t["model"]))
        if t["type"] not in types or n < {1: 150, 2: 250}[t["task"]]:
            err.append(f"writing task {i}: unknown type or model answer too short ({n} words)")
        if t.get("visual", {}).get("src") and not os.path.exists(t["visual"]["src"]):
            err.append(f"writing task {i}: missing file {t['visual']['src']}")
        english(f"writing task {i}", {**t, "plan": "", "model": [p["t"] for p in t["model"]]})
    for t in w["tests"]:
        for i in t["tasks"]:
            if i not in tasks:
                err.append(f"writing {t['title']}: unknown task {i}")
    print(f"writing: {len(types)} lessons, {len(tasks)} tasks with model answers, {len(w['tests'])} tests")

s = {f: load(f"data/speaking/{f}.json") for f in ["lessons", "practice", "tests"]}
kinds, topics = {l["id"] for l in s["lessons"]["lessons"]}, {p["id"]: p for p in s["practice"]}
for l in s["lessons"]["lessons"]:
    if topics.get(l["sample"], {}).get("type") != l["id"]:
        err.append(f"speaking lesson {l['id']}: the sample is not of this type")
    english(f"speaking lesson {l['id']}", {**l, "structure": "", "phrases": [p[1] for p in l["phrases"]], "fixes": [f[:2] for f in l["fixes"]]})
for p in s["practice"]:
    english(f"speaking topic {p['id']}", p)
    if p["type"] not in kinds or len(topics) != len(s["practice"]):
        err.append(f"speaking topic {p['id']}: unknown type or repeated id")
sounds = load("data/speaking/sounds.json")
for d in sounds:
    english(f"pronunciation {d['id']}", {**d, "how": ""})
    for x in d["items"]:
        if not os.path.exists(x["audio"]):
            err.append(f"pronunciation {d['id']}: missing file {x['audio']}")
for q in [q for p in s["practice"] for q in p["questions"]] + [q for t in s["tests"] for x in t["parts"] for q in x["questions"]]:
    for f in [q["audio"], q.get("modelAudio", q["audio"])]:
        if not os.path.exists(f):
            err.append(f"speaking: missing file {f}")
print(f"speaking: {len(kinds)} lessons, {len(topics)} topics, {len(s['tests'])} tests, {len(sounds)} pronunciation drills")

for skill in ["reading", "listening", "writing", "speaking"]:
    guides = load(f"data/{skill}/guides.json")
    english(f"{skill} guides", guides)
    for l in load(f"data/{skill}/lessons.json")["lessons"]:
        g = guides.get(l["id"])
        if not g or len(g["know"]) < 3 or not g["walk"]["items"] or len(g["try"]["steps"]) < 4:
            err.append(f"{skill} guide {l['id']}: missing or too thin")
            continue
        for s in g["try"]["steps"]:
            if not 0 <= s["a"] < len(s["choices"]) or not s["why"]:
                err.append(f"{skill} guide {l['id']}: a step has no valid answer or reason")
        for f in [g[k].get(x) for k in ["walk", "try"] for x in ["audio", "img"]]:
            if f and not os.path.exists(f):
                err.append(f"{skill} guide {l['id']}: missing file {f}")
    print(f"{skill}: {len(guides)} guides, {sum(len(g['try']['steps']) for g in guides.values())} guided steps")

for skill in ["reading", "listening", "writing", "speaking"]:
    plan, ids = load(f"data/{skill}/strategy.json"), [l["id"] for l in load(f"data/{skill}/lessons.json")["lessons"]]
    english(f"{skill} strategy", plan)
    if list(plan["lessons"]) != ids:
        err.append(f"{skill} strategy: the lessons do not match")
    for k, x in plan["lessons"].items():
        if any(len(x[f]) < 3 for f in ["kinds", "traps", "plan", "stuck", "tips", "train", "checklist"]):
            err.append(f"{skill} strategy {k}: missing or too thin")

grammar, ideas, vocabulary = load("data/reading/grammar.json"), load("data/writing/ideas.json"), load("data/speaking/vocabulary.json")
for name, x in [("grammar", grammar), ("ideas", ideas), ("vocabulary", vocabulary)]:
    english(name, x)
for u in grammar["units"]:
    for x in u["ex"]:
        if not (x["s"] != x["v"] and max(x["s"], x["v"]) < len(x["parts"]) if "parts" in x else 0 <= x["a"] < len(x["pick"])):
            err.append(f"grammar {u['id']}: an exercise has no valid answer")
if [u["level"] for u in grammar["units"]] != sorted(u["level"] for u in grammar["units"]) or {u["level"] for u in grammar["units"]} != set(range(1, len(grammar["levels"]) + 1)):
    err.append("grammar: the lessons are not in order of level")
for t in ideas["topics"]:
    if len(t["rows"]) != len(ideas["axes"]) or any(set(r) != {"pro", "con", "fix"} for r in t["rows"]) or not set(t["tasks"]) <= set(tasks):
        err.append(f"ideas {t['id']}: a row is incomplete or a task is unknown")
    for p in t["prompts"]:
        if any(n >= len(t["rows"][i][k]) for i, k, n in p["use"]):
            err.append(f"ideas {t['id']}: a question points to an idea that does not exist")
    if not all(f["url"].startswith("https://") and f["src"] and f["note"] for f in t["evidence"]):
        err.append(f"ideas {t['id']}: evidence without a source or a note")
for t in vocabulary["topics"]:
    if not set(t["sets"]) <= set(topics):
        err.append(f"vocabulary {t['id']}: unknown speaking topic")
    for x in t["items"]:
        if x["gap"] not in x["eg"] or x["gap"] in x["other"] or not os.path.exists(x["audio"]):
            err.append(f"vocabulary {t['id']}, {x['c']}: gap, choices or audio is wrong")
print(f"extras: {len(grammar['units'])} grammar lessons, {sum(len(c) for t in ideas['topics'] for r in t['rows'] for c in r.values())} ideas in {len(ideas['topics'])} topics, {sum(len(t['items']) for t in vocabulary['topics'])} collocations in {len(vocabulary['topics'])} vocabulary topics")

for folder, _, files in os.walk("."):
    for f in files:
        if f.endswith((".html", ".js", ".css", ".py")) and ".git" not in folder:
            path = os.path.join(folder, f)
            for i, line in enumerate(open(path, encoding="utf-8"), 1):
                if VIETNAMESE.search(line) and "VIETNAMESE = " not in line:
                    err.append(f"{path}:{i}: Vietnamese in code")

print("\n".join(err) or "All content is valid.")
sys.exit(bool(err))
