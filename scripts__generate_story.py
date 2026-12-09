"""Generate a new story file for each run (unlimited variety).

Uses a free LLM (Pollinations) to write fresh narration, then wraps it in one
of the existing story skeletons so the 3D scenes stay valid. Falls back to the
story library if the network or parsing fails.
"""
from __future__ import annotations

import importlib.util
import json
import random
import re
import shutil
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STORIES = ROOT / "stories"
BASE_STORIES = ["hair_color.py", "one_hundred_words.py", "sinister_slycee.py", "word_limit.py"]


def load_module(path: Path):
    spec = importlib.util.spec_from_file_location("story_mod", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def replace_title(text: str, title: str) -> str:
    return re.sub(r'^TITLE = .*$', "TITLE = " + json.dumps(title), text, count=1, flags=re.M)


def replace_beats(text: str, new_list_py: str) -> str:
    marker = "BEATS = ["
    i = text.find(marker)
    if i == -1:
        raise ValueError("BEATS list not found")
    bracket_start = text.find("[", i)
    depth = 0
    j = bracket_start
    while j < len(text):
        c = text[j]
        if c == "[":
            depth += 1
        elif c == "]":
            depth -= 1
            if depth == 0:
                break
        j += 1
    if depth != 0:
        raise ValueError("unbalanced brackets in BEATS")
    return text[:bracket_start] + new_list_py + text[j + 1:]


def call_llm(n_normal: int, n_shout: int, base_title: str = "", base_beats: list = None) -> dict:
    base_beats = base_beats or []
    variation = random.randint(1, 10**9)
    original = "\n".join(f"{i+1}. {t}" for i, t in enumerate(base_beats))
    prompt = (
        "Return ONLY valid JSON, no markdown, no extra text. "
        "Keys: title (string), beats (array of exactly %d strings), shouts (array of exactly %d strings). "
        "Rewrite the narration for ONE existing story. Keep the EXACT same topic, characters, scenes and plot. "
        "Variation token: %d. Make the wording fresh and clearly different from any prior version. "
        "Style: first person, past tense, short declarative sentences, plain words. "
        "Keep a rule-bound world (In this town/world...). End with a real cost or one tender ironic line. "
        "Do not copy any source wording; paraphrase every beat. "
        "Only change the wording of each beat. Do not change the story meaning. "
        "Original story title: %s. "
        "Original beats:\n%s\n"
        "Each new beat must describe the same scene beat as the matching original beat. "
        "Each beat is one short sentence, 6 to 12 words. Keep under 38 seconds total. "
        "The first beat MUST start with 'In this town,' or 'In this world,'. "
        "shouts are single dramatic words for the climax (uppercase, one word each)."
        % (n_normal, n_shout, variation, base_title, original)
    )
    url = "https://ai-gateway.kilo.ai/api/v1/chat/completions"
    last_err = None
    for attempt in range(3):
        try:
            body = json.dumps({
                "model": "particle-ai/particle-1:free",
                "messages": [
                    {"role": "system", "content": "You output only valid JSON, no markdown."},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 1.2,
                "max_tokens": 2000,
            }).encode("utf-8")
            req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=90) as r:
                raw = r.read().decode("utf-8")
            resp = json.loads(raw)
            msg = resp["choices"][0]["message"]
            content = msg.get("content")
            if not content:
                content = msg.get("reasoning") or ""

            m = re.search(r"\{.*\}", content, re.S)
            if not m:
                raise ValueError("no JSON object in response")
            data = json.loads(m.group(0))
            if not isinstance(data.get("beats"), list) or len(data["beats"]) != n_normal:
                raise ValueError("bad beats count: %r" % (len(data.get("beats", [])),))
            if not isinstance(data.get("shouts"), list) or len(data["shouts"]) != n_shout:
                raise ValueError("bad shouts count: %r" % (len(data.get("shouts", [])),))
            if not str(data["beats"][0]).lower().startswith(("in this town", "in this world")):
                data["beats"][0] = "In this town, " + str(data["beats"][0])
            # normalise shout words
            data["shouts"] = [str(w).strip().upper().rstrip("!.?") + "!" for w in data["shouts"]]
            data["title"] = str(data.get("title") or "UNTITLED SHORT")
            data["beats"] = [str(b).strip() for b in data["beats"]]
            total_words = sum(len(b.split()) for b in data["beats"])
            if total_words > 170:
                raise ValueError("story too long: %d words" % total_words)
            return data
        except Exception as e:
            last_err = e
            print(f"LLM attempt {attempt + 1} failed: {e}")
            time.sleep(2)
    raise RuntimeError(f"LLM failed: {last_err}")


def build_story(base_path: Path, data: dict) -> str:
    base_mod = load_module(base_path)
    base_text = base_path.read_text(encoding="utf-8")
    base_beats = base_mod.BEATS

    normal_texts = list(data["beats"])
    shout_words = list(data["shouts"])
    ni = si = 0
    new_beats = []
    for b in base_beats:
        nb = dict(b)
        if b.get("shout"):
            if si < len(shout_words):
                nb["text"] = shout_words[si]
                si += 1
        else:
            if ni < len(normal_texts):
                nb["text"] = normal_texts[ni]
                ni += 1
        new_beats.append(nb)

    new_list_py = repr(new_beats)
    text = replace_title(base_text, data["title"])
    text = replace_beats(text, new_list_py)
    return text


def fallback_copy() -> Path:
    pool = [p for p in STORIES.glob("*.py")
            if p.name not in ("_template.py",) and not p.name.startswith("auto")]
    if not pool:
        raise SystemExit("No story files found in stories/")
    chosen = random.choice(pool)
    out = STORIES / "auto.py"
    shutil.copyfile(chosen, out)
    # unique title suffix
    title_line = None
    for line in out.read_text(encoding="utf-8").splitlines():
        if line.startswith("TITLE ="):
            title_line = line
            break
    if title_line:
        suffix = time.strftime("%H%M%S")
        base_title = title_line.split("=", 1)[1].strip().strip("\"'")
        new_title = base_title + f" #{suffix}"
        text = out.read_text(encoding="utf-8")
        text = text.replace(title_line, f'TITLE = "{new_title}"', 1)
        out.write_text(text, encoding="utf-8")
    print(f"Generated {out} from {chosen.name} (fallback)")
    return out


def main():
    STORIES.mkdir(parents=True, exist_ok=True)
    out = STORIES / "auto.py"
    pool = [STORIES / n for n in BASE_STORIES if (STORIES / n).exists()]
    if not pool:
        pool = [p for p in STORIES.glob("*.py")
                if p.name not in ("_template.py",) and not p.name.startswith("auto")]
    if not pool:
        raise SystemExit("No base story files found in stories/")

    base_path = random.choice(pool)
    base_mod = load_module(base_path)
    n_normal = sum(1 for b in base_mod.BEATS if not b.get("shout"))
    n_shout = sum(1 for b in base_mod.BEATS if b.get("shout"))
    base_beats = [b.get("text", "") for b in base_mod.BEATS if not b.get("shout")]
    base_title = getattr(base_mod, "TITLE", "")

    try:
        data = call_llm(n_normal, n_shout, base_title, base_beats)
        text = build_story(base_path, data)
        out.write_text(text, encoding="utf-8")
        print(f"Generated {out} from {base_path.name} via LLM: {data['title']}")
    except Exception as e:
        print(f"LLM generation failed ({e}); falling back to library copy.")
        fallback_copy()


if __name__ == "__main__":
    main()
