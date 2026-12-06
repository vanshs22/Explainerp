#!/usr/bin/env python3
"""Source real facts + pictures for a GitHub-repo explainer. No API key needed (60 req/h); set GITHUB_TOKEN for more.

  research.py trending [--days 30] [--n 10]        viral repos by stars among those created in the last N days
  research.py repo owner/name <project_dir>        writes <project>/research.json and <project>/assets/*

research.json holds ONLY facts that came from the API or the README, each with its source, so scripts can cite them.
"""
import json, os, re, sys, time, urllib.request, urllib.parse, datetime as dt, pathlib

API = "https://api.github.com"


def get(url, raw=False):
    h = {"User-Agent": "explainer-director", "Accept": "application/vnd.github+json"}
    if os.environ.get("GITHUB_TOKEN"):
        h["Authorization"] = "Bearer " + os.environ["GITHUB_TOKEN"]
    with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=30) as r:
        b = r.read()
    return b if raw else json.loads(b)


def trending(days=30, n=10):
    since = (dt.date.today() - dt.timedelta(days=days)).isoformat()
    q = urllib.parse.quote(f"created:>{since}")
    for r in get(f"{API}/search/repositories?q={q}&sort=stars&order=desc&per_page={n}")["items"]:
        age = max(1, (dt.date.today() - dt.date.fromisoformat(r["created_at"][:10])).days)
        print(f'{r["full_name"]:40} {r["stargazers_count"]:>7} stars  {r["stargazers_count"]//age:>5}/day  {r["language"]}  {(r["description"] or "")[:70]}')


def commit_weeks(full):
    """52 weeks of commit counts (GitHub computes them on first request, so retry). Leading empty weeks are dropped."""
    for _ in range(5):
        try:
            d = get(f"{API}/repos/{full}/stats/commit_activity")
            if isinstance(d, list) and d:
                w = [{"week": dt.date.fromtimestamp(x["week"]).isoformat(), "n": x["total"]} for x in d]
                while w and w[0]["n"] == 0: w.pop(0)
                return w
        except Exception:
            pass
        time.sleep(3)
    return []


def star_history(full, stars, samples=12):
    """Needs a token that may read stargazers (GITHUB_TOKEN). Samples the first entry of evenly spaced pages: [(stars_so_far, date)]."""
    if not os.environ.get("GITHUB_TOKEN"): return []
    pages = (stars + 99) // 100; out = []
    for k in range(samples):
        p = 1 + round(k * (pages - 1) / max(1, samples - 1))
        try:
            h = {"User-Agent": "explainer-director", "Accept": "application/vnd.github.star+json", "Authorization": "Bearer " + os.environ["GITHUB_TOKEN"]}
            d = json.loads(urllib.request.urlopen(urllib.request.Request(f"{API}/repos/{full}/stargazers?per_page=100&page={p}", headers=h), timeout=30).read())
            out.append({"stars": (p - 1) * 100, "date": d[0]["starred_at"][:10]})
        except Exception as e:
            print("star history skipped:", e, file=sys.stderr); return []
    return out


def download(url, path):
    try:
        b = get(url, raw=True)
        if len(b) < 500:
            return None
        path.write_bytes(b)
        return str(path.relative_to(path.parent.parent))
    except Exception as e:
        print("skip", url, e, file=sys.stderr)
        return None


def repo(full, proj):
    proj = pathlib.Path(proj); a = proj / "assets"; a.mkdir(parents=True, exist_ok=True)
    r = get(f"{API}/repos/{full}")
    branch = r["default_branch"]
    try:
        import base64
        readme = base64.b64decode(get(f"{API}/repos/{full}/readme")["content"]).decode("utf8", "replace")
    except Exception:
        readme = ""
    langs = get(f"{API}/repos/{full}/languages")
    tot = sum(langs.values()) or 1
    contrib = []
    try:
        contrib = get(f"{API}/repos/{full}/contributors?per_page=12")
    except Exception:
        pass
    # README images: relative -> raw.githubusercontent, skip badges/shields
    imgs = []
    for m in re.finditer(r'!\[[^\]]*\]\(([^)\s]+)', readme):
        imgs.append(m.group(1))
    for m in re.finditer(r'<img[^>]+src="([^"]+)"', readme):
        imgs.append(m.group(1))
    keep = []
    for u in imgs:
        if re.search(r"shields\.io|badge|travis|codecov|github\.com/.+/workflows|star-history|buymeacoffee", u, re.I):
            continue
        if not u.startswith("http"):
            u = f"https://raw.githubusercontent.com/{full}/{branch}/{u.lstrip('./')}"
        if u not in keep:
            keep.append(u)
    files = {}
    files["avatar"] = download(r["owner"]["avatar_url"] + "&s=400", a / "avatar.png")
    files["card"] = download(f"https://opengraph.githubassets.com/1/{full}", a / "card.png")
    readme_imgs = []
    for i, u in enumerate(keep[:6]):
        ext = re.search(r"\.(png|jpe?g|gif|webp|svg)", u, re.I)
        if ext and ext.group(1).lower() == "svg":
            continue
        p = download(u, a / f"readme{i}.{ext.group(1).lower() if ext else 'png'}")
        if p:
            readme_imgs.append({"file": p, "url": u})
    cav = []
    for c in contrib[:8]:
        p = download(c["avatar_url"] + "&s=120", a / f'contrib_{c["login"]}.png')
        if p:
            cav.append({"login": c["login"], "file": p, "commits": c["contributions"]})
    created = dt.date.fromisoformat(r["created_at"][:10])
    out = {
        "repo": full, "url": r["html_url"], "source": "api.github.com",
        "fetched": dt.date.today().isoformat(),
        "description": r["description"], "owner": r["owner"]["login"], "owner_type": r["owner"]["type"],
        "stars": r["stargazers_count"], "forks": r["forks_count"], "open_issues": r["open_issues_count"],
        "watchers": r["subscribers_count"] if "subscribers_count" in r else None,
        "created": created.isoformat(), "age_days": (dt.date.today() - created).days,
        "stars_per_day": round(r["stargazers_count"] / max(1, (dt.date.today() - created).days)),
        "pushed": r["pushed_at"][:10], "license": (r["license"] or {}).get("spdx_id"),
        "language": r["language"], "languages": {k: round(100 * v / tot, 1) for k, v in langs.items()},
        "topics": r.get("topics", []), "homepage": r.get("homepage"),
        "commits_weekly": commit_weeks(full), "star_history": star_history(full, r["stargazers_count"]),
        "files": files, "readme_images": readme_imgs, "contributors": cav,
        "readme_headings": re.findall(r"^#{1,3}\s+(.+)$", readme, re.M)[:30],
        "readme_code": re.findall(r"```(?:bash|sh|shell|console)?\n(.+?)```", readme, re.S)[:4],
        "readme_excerpt": readme[:4000],
    }
    (proj / "readme.md").write_text(readme)
    (proj / "research.json").write_text(json.dumps(out, indent=1))
    print(json.dumps({k: v for k, v in out.items() if k not in ("readme_excerpt", "readme_code")}, indent=1)[:2500])


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "trending":
        days = int(a[a.index("--days") + 1]) if "--days" in a else 30
        n = int(a[a.index("--n") + 1]) if "--n" in a else 10
        trending(days, n)
    elif a and a[0] == "repo" and len(a) >= 3:
        repo(a[1], a[2])
    else:
        print(__doc__)
