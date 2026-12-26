#!/usr/bin/env python3
"""Compare every Gumroad price and free/pay-what-you-want flag shown on this site
against Gumroad's live public product data. Read-only: it never edits a file.

    python3 scripts/check-gumroad.py            # human-readable report
    python3 scripts/check-gumroad.py --json     # machine-readable
Exit code: 0 = everything matches, 1 = something is out of date, 2 = could not reach Gumroad.

Needs no login. It reads https://<seller>.gumroad.com/l/<slug>.json, which Gumroad serves publicly.
"""
import html, json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SELLER = "vamsipenmetsa"
UA = {"User-Agent": "Mozilla/5.0 (site price check)"}


def fetch(slug):
    req = urllib.request.Request(f"https://{SELLER}.gumroad.com/l/{slug}.json", headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def money(cents):
    return "Free" if cents == 0 else (f"${cents/100:.2f}".rstrip("0").rstrip(".") if cents % 100 == 0 else f"${cents/100:.2f}")


def expected_text(d):
    """What the visible price should read, e.g. '$5+', '$12', 'Free'."""
    base = money(d["price_cents"])
    return base + ("+" if d["is_pay_what_you_want"] and d["price_cents"] > 0 else "")


def main():
    as_json = "--json" in sys.argv
    index = (ROOT / "index.html").read_text()
    llms = (ROOT / "llms.txt").read_text()
    llms_full = (ROOT / "llms-full.txt").read_text()

    slugs = []
    for m in re.finditer(r'<a class="book[^"]*glass" href="https://%s\.gumroad\.com/l/([A-Za-z0-9_-]+)' % SELLER, index):
        if m.group(1) not in slugs:
            slugs.append(m.group(1))

    # {slug: [prices]} from every Book/Product node's offers, read from the page's JSON-LD
    jsonld_prices = {}

    def walk(node):
        if isinstance(node, dict):
            offers = node.get("offers")
            if offers:
                for o in (offers if isinstance(offers, list) else [offers]):
                    if not (isinstance(o, dict) and "price" in o):
                        continue
                    # tie the price to a Gumroad product by the offer's own URL, falling back to the node's URL
                    m = re.search(r"/l/([A-Za-z0-9_-]+)", str(o.get("url", ""))) or re.search(r"/l/([A-Za-z0-9_-]+)", str(node.get("url", "")))
                    if m:
                        jsonld_prices.setdefault(m.group(1), []).append(o["price"])
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    for blk in re.findall(r'<script type="application/ld\+json">(.*?)</script>', index, re.S):
        walk(json.loads(blk))

    problems, rows = [], []
    catalog = json.loads((ROOT / 'assets' / 'catalog.json').read_text())
    for missing in sorted(set(catalog) - set(slugs)):
        problems.append(f'{missing}: missing homepage card')
    for extra in sorted(set(slugs) - set(catalog)):
        problems.append(f'{extra}: missing catalog entry')
    if len(slugs) != len(re.findall(r'<a class="book[^"]*glass" href="https://%s\.gumroad\.com/l/' % SELLER, index)):
        problems.append('Duplicate homepage card')
    links = (ROOT / 'links' / 'index.html').read_text()
    free = (ROOT / 'free' / 'index.html').read_text()
    for route, required in [('claude-code-shelf', {'claudecode','agents','claudesheets','ClaudeBundle'}),
                            ('ai-software-factory', {'aifactory-free','aifactory'})]:
        page = (ROOT / 'books' / route / 'index.html').read_text()
        destinations = set(re.findall(r'https://vamsipenmetsa\.gumroad\.com/l/([\w-]+)', page))
        if destinations != required or f'/books/{route}/' not in index:
            problems.append(f'{route}: check landing page destinations')
    for slug in slugs:
        try:
            d = fetch(slug)
        except Exception as e:  # network or 404: report, do not guess
            print(f"ERROR: could not read Gumroad data for '{slug}': {e}", file=sys.stderr)
            return 2
        want = expected_text(d)
        cents = d["price_cents"]
        if not d.get('is_published') or catalog.get(slug) != want:
            problems.append(f'{slug}: unpublished or catalog price differs from {want}')
        if slug in {'aifactory-free', 'claude'} and (cents != 0 or f'/l/{slug}?' not in free):
            problems.append(f'{slug}: missing free link or nonzero minimum')
        for link in re.findall(r'<a class="item" href="https://vamsipenmetsa\.gumroad\.com/l/' + re.escape(slug) + r'(?=[?"])[^>]*>(.*?)</a>', links, re.S):
            if f'<span class="price">{want}</span>' not in link:
                problems.append(f'{slug}: incorrect links page price')

        # 1) the visible card
        card = re.search(rf'<a class="book[^"]*glass" href="https://{SELLER}\.gumroad\.com/l/{re.escape(slug)}(?![\w-])[^"]*"[^>]*>(.*?)</a>', index, re.S)
        shown = None
        if card:
            pm = re.search(r'<span class="book-price[^"]*">(.*?)</span>', card.group(1), re.S)
            if pm:
                shown = html.unescape(re.sub(r"<[^>]+>", "", pm.group(1))).split("·")[0].strip().replace(" ", "")
        ok_card = shown is not None and (shown == want or (want == "Free" and shown.lower() == "free"))

        # 2) Google product data: parse the real JSON-LD and walk it (no pattern guessing)
        ld_prices = jsonld_prices.get(slug, [])
        if not ld_prices:
            ok_ld = False  # the book is on the page but no Offer price was found: never a silent pass
        else:
            ok_ld = all(abs(float(x) * 100 - cents) < 1 for x in ld_prices)

        # 3) llms files: the line that links this product
        def llms_price(text):
            ln = next((l for l in text.splitlines() if re.search(rf'/l/{re.escape(slug)}(?![\w-])', l) and re.search(r"\$\d|Free|free", l)), None)
            if not ln:
                return None, False
            # the price is the LAST "$N" on an llms.txt line ("... — $10") or the "($N)" after a bold title,
            # never a "$" inside a book title such as "The $847 Afternoon"
            ms = re.findall(r"\$\s?([0-9]+(?:\.[0-9]{2})?)(\+?)", ln)
            paren = re.search(r"\(\$\s?([0-9]+(?:\.[0-9]{2})?)(\+?)\)", ln)
            m = None
            if paren:
                class _M:  # (price, plus) from "($10)" / "($5+)"
                    def __init__(self, a, b): self._a, self._b = a, b
                    def group(self, i): return self._a if i == 1 else self._b
                m = _M(paren.group(1), paren.group(2))
            elif ms:
                class _M2:
                    def __init__(self, a, b): self._a, self._b = a, b
                    def group(self, i): return self._a if i == 1 else self._b
                m = _M2(*ms[-1])
            if not m:
                return ln, cents == 0 and bool(re.search(r'\bfree\b', ln, re.I))
            if cents == 0:
                return ln, float(m.group(1)) == 0
            val = float(m.group(1)) * 100
            return ln, abs(val - cents) < 1 and (bool(m.group(2)) == (d["is_pay_what_you_want"] and cents > 0))

        l1, ok_l1 = llms_price(llms)
        l2, ok_l2 = llms_price(llms_full)

        row = {"slug": slug, "gumroad": want, "card": shown, "card_ok": ok_card, "jsonld_ok": ok_ld, "llms_ok": ok_l1, "llms_full_ok": ok_l2}
        rows.append(row)
        if not ok_card:
            problems.append(f"{slug}: visible card shows '{shown}', Gumroad says '{want}'  (index.html)")
        if not ok_ld:
            problems.append(f"{slug}: Google product data price differs from Gumroad ${cents/100:.2f}  (index.html JSON-LD)")
        if not ok_l1:
            problems.append(f"{slug}: llms.txt line is out of date  -> {l1.strip() if l1 else ''}")
        if not ok_l2:
            problems.append(f"{slug}: llms-full.txt line is out of date  -> {l2.strip() if l2 else ''}")

    # ---- second page: the playbook landing page prints prices on its "More from" cards and in its own JSON-LD
    pb_path = ROOT / "agentic-ai-patterns" / "index.html"
    if pb_path.exists():
        pb = pb_path.read_text()
        pb_rows = []
        for m in re.finditer(r'<a class="book" href="https://%s\.gumroad\.com/l/([A-Za-z0-9_-]+)[^"]*"[^>]*>(.*?)</a>' % SELLER, pb, re.S):
            slug, inner = m.group(1), m.group(2)
            sp = re.findall(r"<span>(.*?)</span>", inner, re.S)
            # the price is the text after the last middle dot in the card's <span>, never a "$" inside a title
            shown = html.unescape(re.sub(r"<[^>]+>", "", sp[-1])).split("\u00b7")[-1].strip().replace(" ", "") if sp else None
            try:
                d = fetch(slug)
            except Exception as e:
                print(f"ERROR: could not read Gumroad data for '{slug}': {e}", file=sys.stderr)
                return 2
            want = expected_text(d)
            ok = shown == want or (want == "Free" and (shown or "").lower() == "free")
            pb_rows.append({"slug": slug, "gumroad": want, "playbook_card": shown, "ok": ok})
            if not ok:
                problems.append(f"{slug}: playbook page card shows '{shown}', Gumroad says '{want}'  (agentic-ai-patterns/index.html)")
        for blk in re.findall(r'<script type="application/ld\+json">(.*?)</script>', pb, re.S):
            node_prices = {}
            def walk2(node):
                if isinstance(node, dict):
                    offers = node.get("offers")
                    for o in (offers if isinstance(offers, list) else [offers] if offers else []):
                        if isinstance(o, dict) and "price" in o:
                            mm = re.search(r"/l/([A-Za-z0-9_-]+)", str(o.get("url", "")))
                            if mm:
                                node_prices.setdefault(mm.group(1), []).append(o["price"])
                    for v in node.values():
                        walk2(v)
                elif isinstance(node, list):
                    for v in node:
                        walk2(v)
            walk2(json.loads(blk))
            for slug, prices in node_prices.items():
                d = fetch(slug)
                if not all(abs(float(x) * 100 - d["price_cents"]) < 1 for x in prices):
                    problems.append(f"{slug}: playbook page Google product data price differs from Gumroad ${d['price_cents']/100:.2f}  (agentic-ai-patterns/index.html JSON-LD)")
        rows_pb = pb_rows
    else:
        rows_pb = []

    if as_json:
        print(json.dumps({"checked": len(slugs), "problems": problems, "rows": rows, "playbook_rows": rows_pb}, indent=2))
    else:
        print(f"Checked {len(slugs)} books against Gumroad ({SELLER}.gumroad.com)\n")
        print(f"{'book':14}{'Gumroad':10}{'card':10}{'JSON-LD':9}{'llms':6}{'llms-full'}")
        for r in rows:
            f = lambda b: "ok" if b else "DIFF"
            print(f"{r['slug']:14}{r['gumroad']:10}{str(r['card']):10}{f(r['jsonld_ok']):9}{f(r['llms_ok']):6}{f(r['llms_full_ok'])}")
        if rows_pb:
            print("\nPlaybook page (agentic-ai-patterns/)")
            for r in rows_pb:
                print(f"  {r['slug']:14}{r['gumroad']:10}{str(r['playbook_card']):10}{'ok' if r['ok'] else 'DIFF'}")
        print()
        if problems:
            print("OUT OF DATE:")
            for p in problems:
                print("  -", p)
        else:
            print("All prices match Gumroad.")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
