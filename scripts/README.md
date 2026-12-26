# scripts

## check-gumroad.py

`assets/catalog.json` lists the intentionally featured offers. Keep the exact case of Gumroad slugs. Update this manifest only after confirming the live price and deciding which products belong on the website. The checker flags missing cards, unpublished products, landing page mismatches and nonzero free offers. It does not verify delivery or discover unfeatured seller products.

Compares every book price on the site with Gumroad's live data. It never edits a file.

```
python3 scripts/check-gumroad.py          # report
python3 scripts/check-gumroad.py --json   # machine-readable
```

Run it after you change a price, title or pay-what-you-want setting on Gumroad. It checks the visible
book cards and the Google product data (JSON-LD) on the home page and on `agentic-ai-patterns/`, plus
`llms.txt` and `llms-full.txt`.
Exit code `0` = all match, `1` = something is out of date, `2` = Gumroad could not be reached.

It reads the public product data at `https://vamsipenmetsa.gumroad.com/l/<slug>.json`, so it needs no login
and no token. Do not put a Gumroad API token on the site.

The Gumroad CLI (`gumroad products list`, after `gumroad auth login`) shows the same prices from your
seller account and is the right tool for changing products, prices and offer codes. It is not used by the site.
