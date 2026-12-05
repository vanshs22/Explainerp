#!/usr/bin/env python3
"""Script critic: scores the words before a single pixel exists. Reads storyboard.json (+ research.json, timing.json when present)."""
import re, sys, statistics as st
sys.path.insert(0, __import__("os").path.dirname(__file__))
from lib import *
def syl(w):
    w = re.sub(r"e$", "", w.lower()); g = re.findall(r"[aeiouy]+", w); return max(1, len(g))
def fk_grade(text, sents):
    ws = re.findall(r"[A-Za-z']+", text); return 0.39 * len(ws) / max(1, len(sents)) + 11.8 * sum(syl(w) for w in ws) / max(1, len(ws)) - 15.59

GREET = re.compile(r"^(hi|hello|hey|welcome|what's up|today|in this video|so today|guys)\b", re.I)
HOOKPOW = re.compile(r"\b(free|nobody|never|stop|secret|why|how|every|any|everything|only|instead|without|replace|just|zero|10x|million|thousand|hundred|instantly|minutes?)\b", re.I)
CAVEAT = re.compile(r"\b(but|however|catch|alpha|beta|warning|fair|honest|limit|limits|only works|needs|requires|not for|careful|caveat|downside|experimental|unfinished|early)\b", re.I)
CTA = re.compile(r"\b(try|follow|star|comment|tell me|let me know|subscribe|share|save|download|install|check it out|link)\b", re.I)
FILLER = re.compile(r"\b(really|very|just|actually|basically|literally|simply|quite|kind of|sort of|a lot of|amazing|incredible|awesome|game.?changer)\b", re.I)
SUPER = re.compile(r"\b(best|fastest|greatest|only one|number one|never fails|always|perfect|unbeatable|revolutionary)\b", re.I)
TTS_RISK = re.compile(r"(https?://|www\.|[()\[\]{}<>@#%$&*_=+/\\|~^])|\b[A-Z]{4,}\b|\d")
LEXWORDS = set(re.findall(r"\b([a-z]+):\s*'", open(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', '..', 'engine', 'lexicon.mjs')).read().split('export const LEX = {')[1].split('};')[0]))  # words the director can draw
SENT = re.compile(r"(?<=[.!?])\s+")

def run(proj):
    d = load(proj); sb = d["sb"]; sc = sb["scenes"]; text = " ".join(s["say"] for s in sc); words = re.findall(r"[A-Za-z']+", text); nw = len(words); dims = []
    first = sc[0]["say"]; fw = len(re.findall(r"[A-Za-z']+", first)); sn = spoken_numbers(first)
    # 1 hook
    pts = 0; notes = []
    pts += 30 if 6 <= fw <= 18 else (15 if fw <= 22 else 0)
    pts += 25 if not GREET.search(first) else 0
    pts += 25 if sn else (10 if HOOKPOW.search(first) else 0)
    pts += 20 if (HOOKPOW.search(first) or (d['kind'] == 'explainer' and 6 <= fw <= 18 and not GREET.search(first))) else 0  # a teaching hook names its subject plainly; no pitch word needed
    dims.append(Dim("hook", pts, 14, f"{fw} words, number={'yes' if sn else 'no'}, greeting={'yes' if GREET.search(first) else 'no'}", "first sentence must promise something in 8-16 words with a number or a strong word and no greeting",
        f"scene {sc[0]['id']}: rewrite as [promise] + [hard number] in 8-16 words, no greeting, e.g. 'N things that ... for free'.", blocker=pts < 50))
    # 2 specificity
    nums = len(spoken_numbers(text)); things = len([w for w in words if w.lower() in LEXWORDS]) if d['kind'] == 'explainer' else 0; caps = len([w for s in sc for w in re.findall(r"(?<!^)(?<![.!?] )\b[A-Z][a-z]+[A-Za-z]*", s["say"])]); spec = (nums * 2 + caps + things * 0.5) / max(1, nw) * 100
    dims.append(Dim("specificity", atleast(spec, 6, 1.5), 10, f"{nums} numbers, {caps} proper names" + (f", {things} concrete things" if things else "") + f", {spec:.1f} per 100 words", "numbers and names make claims believable", "add a hard number or a named thing to the vaguest scenes (replace 'fast' with 'in 3 seconds', 'a tool' with its name)."))
    # 3 clarity
    sents = [x for x in SENT.split(text) if x.strip()]; sl = [len(re.findall(r"[A-Za-z']+", x)) for x in sents]; avg = st.mean(sl); mx = max(sl); fk = fk_grade(text, sents); long_w = len([w for w in words if syl(w) >= 4]) / nw * 100
    c = (band(avg, 8, 15, 4, 24) * 0.35 + atmost(mx, 20, 32) * 0.25 + atmost(fk, 7, 12) * 0.25 + atmost(long_w, 6, 14) * 0.15)
    longest = sents[sl.index(mx)][:70]
    dims.append(Dim("clarity", c, 12, f"avg {avg:.1f} words/sentence, longest {mx}, reading grade {fk:.1f}, long words {long_w:.0f}%", "short spoken sentences, plain words", f"split the longest sentence ('{longest}...') and swap words of 4+ syllables for plain ones."))
    # 4 structure
    secs = [s.get("sec") for s in sc]
    if d["kind"] == "explainer":  # a teaching film: a hook, a chain of cause and effect or steps, enough scenes to breathe, a last line that lands
        has = {"hook": True, "chain": bool(re.search(r"\b(because|so|then|which|first|second|next|step|steps|causes?|leads?|makes?)\b", text, re.I)), "scenes": len(sc) >= 6, "ending": len(re.findall(r"[A-Za-z']+", sc[-1]["say"])) >= 4}
        miss = [k for k, v in has.items() if not v]; dims.append(Dim("structure", 100 * (len(has) - len(miss)) / len(has), 14, "explainer: missing: " + (", ".join(miss) or "nothing"), "a hook, a chain of cause and effect, 6+ scenes, a closing line", "add: " + ", ".join(miss) + "."))
    else:
      has = {"hook": True, "proof": nums >= 3, "steps": bool(re.search(r"\b(one|two|first|second|step|steps|then)\b", text, re.I)), "catch": bool(CAVEAT.search(" ".join(s["say"] for s in sc[len(sc) // 2:]))), "cta": bool(CTA.search(sc[-1]["say"]) or CTA.search(sc[-2]["say"])), "sections": len(set(secs)) >= 3}
      miss = [k for k, v in has.items() if not v]; dims.append(Dim("structure", 100 * (len(has) - len(miss)) / len(has), 14, "missing: " + (", ".join(miss) or "nothing"), "hook, proof (numbers), steps, catch, call to action, 3+ sections", "add: " + ", ".join(miss) + "."))
    # 5 pacing
    dur = (d["tm"] or {}).get("scenes", [{}])[-1].get("speech_t1") or nw / 3.1; wps = nw / dur; per = [len(re.findall(r"[A-Za-z']+", s["say"])) for s in sc]; cv = st.pstdev(per) / st.mean(per)
    p = band(wps, 2.9, 3.5, 2.2, 4.2) * 0.4 + band(dur, 25 if d['kind'] == 'explainer' else 40, 62, 15 if d['kind'] == 'explainer' else 25, 80) * 0.3 + atmost(max(per), 20, 32) * 0.15 + atmost(cv, 0.45, 0.9) * 0.15
    dims.append(Dim("pacing", p, 10, f"{wps:.2f} words/s, {dur:.0f} s, scene words {min(per)}-{max(per)}", "3.0-3.5 words/s, 40-62 s, 6-20 words per scene", "trim scenes over 20 words or merge scenes under 5; aim for 45-60 s."))
    # 6 honesty
    r = d["research"] or {}; known = set()
    def walk(o):
        if isinstance(o, (int, float)) and not isinstance(o, bool): known.add(round(float(o), 1))
        elif isinstance(o, dict): [walk(v) for v in o.values()]
        elif isinstance(o, list): [walk(v) for v in o]
    walk(r); walk([b.get("props") for s in sc for b in s.get("blocks", [])]); walk(sb.get("claims", []))
    unsourced = []
    for v, ph in spoken_numbers(text):
        if v in (0, 1, 2, 3, 4, 5, 10) or any(abs(v - k) <= max(1, 0.08 * v) for k in known) or any(abs(v - k / 1000) < 0.6 for k in known if k > 999): continue
        unsourced.append(ph)
    sup = SUPER.findall(text); has_c = bool(CAVEAT.search(text))
    if d["kind"] == "explainer": h = 50 + atmost(len(sup), 0, 3) * 0.5 + 50 * (1 if len(unsourced) <= 4 else 0.6)  # no pitch, so no caveat is demanded; numbers the author wrote are theirs to confirm, so they are listed, not punished
    else: h = (50 if has_c else 0) + atmost(len(unsourced), 0, 4) * 0.3 + atmost(len(sup), 0, 3) * 0.2
    dims.append(Dim("honesty", h, 14, f"caveat={'yes' if has_c else 'NO'}, unsourced numbers: {', '.join(unsourced) or 'none'}, superlatives: {', '.join(sup) or 'none'}", "every number traceable to research.json or a card; an honest catch; no unprovable superlatives",
        ("check these numbers are right (they come from the script): " if d["kind"] == "explainer" else "add a caveat scene (limits, alpha, licence); source or remove: ") + (", ".join(unsourced + sup) or "-"), blocker=(d["kind"] == "promo" and not has_c)))
    # 7 repetition
    tri = [" ".join(words[i:i + 3]).lower() for i in range(nw - 2)]; rep = len([t for t in set(tri) if tri.count(t) > 1]); starts = [s["say"].split()[0].lower() for s in sc]; ms = max(starts.count(x) for x in set(starts)); fill = len(FILLER.findall(text))
    dims.append(Dim("repetition", atmost(rep, 1, 6) * 0.4 + atmost(ms, 3, 6) * 0.3 + atmost(fill, 2, 8) * 0.3, 6, f"{rep} repeated phrases, most common opener x{ms}, {fill} filler words", "no repeated phrasing, varied openers, no filler", "reword repeated phrases/openers; delete filler: " + ", ".join(sorted(set(m.lower() for m in FILLER.findall(text)))[:6]) + "."))
    # 8 cta + callback
    last2 = " ".join(s["say"] for s in sc[-2:]); hookw = set(w.lower() for w in re.findall(r"[A-Za-z']{5,}", first)); echo = bool(hookw & set(w.lower() for w in re.findall(r"[A-Za-z']{5,}", last2)))
    dims.append(Dim("cta + callback" if d["kind"] == "promo" else "callback", ((60 if CTA.search(last2) else 0) + (40 if echo else 15)) if d["kind"] == "promo" else (100 if echo else 70), 6, f"cta={'yes' if CTA.search(last2) else 'no'}, echoes the hook={'yes' if echo else 'no'}", "one clear ask, and the last line echoes the first", "end with one ask ('tell me what you'd build') and reuse a hook word in the last two scenes."))
    # 9 voice-ability
    risk = sorted(set(m.group(0) for s in sc for m in TTS_RISK.finditer(s["say"]))); dims.append(Dim("voice-ability", atmost(len(risk), 0, 5), 6, "risky tokens: " + (", ".join(risk) or "none"), "write numbers as spoken, no symbols, urls or ALLCAPS", "spell out or rephrase: " + ", ".join(risk) + "."))
    # 10 loops and bridges
    q = len(re.findall(r"\?", text)); bridges = len(re.findall(r"\b(so|but|here's|then|now|and|because|which means)\b", text, re.I)); loops = q + len(re.findall(r"\b(here's how|let me show|watch|wait)\b", text, re.I))
    dims.append(Dim("open loops", band(loops, 1, 4, 0, 8) * 0.6 + atleast(bridges, 6, 1) * 0.4, 8, f"{q} questions, {bridges} bridges", "a question or promise early that the next scenes pay off", "turn one statement in the first third into a question the next scene answers."))
    return stage("script", dims)

if __name__ == "__main__":
    import json; print(json.dumps(run(sys.argv[1]), indent=1))
