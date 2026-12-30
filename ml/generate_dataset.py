"""Generate a labelled multilingual grocery-order dataset.

Languages: English (en), Urdu Roman+script (ur), Pashto (ps), Sindhi (sd),
Saraiki (skr). Each order is a token list with labels QTY / UNIT / ITEM / O
and, for ITEM spans, the canonical catalogue item (or null for items that
are deliberately outside the catalogue, so the app can surface them as
"rate confirm karein").

The data is synthetic, generated from templates with varied phrasing,
quantities, units, filler words and light spelling noise. That limitation
is stated honestly in the README; metrics are measured on a held-out split
of this dataset, not on real customer recordings.
"""
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from languages import ITEM_ALIASES, NUMBERS, UNITS

ROOT = Path(__file__).resolve().parent.parent
CATALOG = json.loads((ROOT / "data" / "catalog.json").read_text())["items"]

UNKNOWN_SPANS = {
    "en": ["honey", "almonds", "oats", "cornflakes", "mayonnaise"],
    "ur": ["shahad", "badam", "akhrot", "kishmish", "شہد", "بادام"],
    "ps": ["شات", "بادام"],
    "sd": ["مکڻي", "بادام"],
    "skr": ["شہد", "بادام"],
}
FILLERS = {
    "en": [[], ["please"], ["i", "need"], ["give", "me"]],
    "ur": [[], ["mujhe"], ["bhai"], ["مجھے"], ["بھائی"], ["mujhe", "chahiye"]],
    "ps": [[], ["ماته"], ["وروره"]],
    "sd": [[], ["مونکي"], ["ادا"]],
    "skr": [[], ["میکوں"], ["بھرا"]],
}
JOINERS = {
    "en": [[","], ["and"], [",", "and"]],
    "ur": [[","], ["aur"], ["اور"], [",", "aur"]],
    "ps": [[","], ["او"]],
    "sd": [[","], ["۽"]],
    "skr": [[","], ["تے"], ["اور"]],
}
LANGS = ["en", "ur", "ps", "sd", "skr"]

# Hard / confusable cases reported from real use (2026-12-30): bare short
# forms people actually say at a shop counter — "patti" alone means tea
# leaves, but its spelling sits close to "atta" (flour) and Sindhi "patato"
# (potato), so the span model guessed wrong. These item/alias pairs are
# oversampled so the model learns the distinctions from data, not rules.
HARD_ALIASES = {
    "Chai Patti (Tea)": ["patti", "pati", "پتی", "chay patti", "chae patti",
                         "chai patti", "چائے پتی", "چای پتي", "پتي",
                         "چانهه پتي", "چاہ پتی", "chai", "chay"],
    "Atta (Flour)": ["atta", "aata", "آٹا", "اٽو", "ato", "اوړه", "ora"],
    "Aloo (Potato)": ["aloo", "alu", "aalu", "آلو", "پٽاٽو", "patato"],
    "Daal Chana": ["daal", "dal", "دال", "chana", "چنا", "daal chana"],
    "Daal Masoor": ["masoor", "مسور", "daal masoor"],
    "Daal Moong": ["moong", "مونگ", "daal moong"],
    "Laal Mirch (Red Chilli)": ["mirch", "مرچ", "laal mirch", "لال مرچ"],
    "Hari Mirch (Green Chilli)": ["hari mirch", "ہری مرچ", "شنه مرچ"],
    "Garam Masala": ["masala", "مصالحہ", "garam masala", "گرم مصالحہ"],
    "Cheeni (Sugar)": ["cheeni", "chini", "shakkar", "چینی", "شکر"],
    "Chawal (Rice)": ["chawal", "chaval", "چاول"],
    "Doodh (Milk)": ["doodh", "دودھ"],
    "Anday (Eggs)": ["anday", "ande", "anda", "انڈے", "انڈا"],
    "Namak (Salt)": ["namak", "نمک"],
    "Haldi (Turmeric)": ["haldi", "haldee", "ہلدی"],
    "Sabun (Soap)": ["sabun", "saboon", "صابن"],
    "Tail (Cooking Oil)": ["tail", "tel", "تیل"],
    "Ghee": ["ghee", "ghi", "گھی"],
    "Pyaaz (Onion)": ["pyaaz", "pyaz", "piyaz", "پیاز"],
    "Tamatar (Tomato)": ["tamatar", "tamater", "ٹماٹر"],
    "Murghi (Chicken)": ["murghi", "murgi", "مرغی"],
    "Biscuit": ["biscuit", "biskit", "بسکٹ"],
    "Dhania Powder": ["dhania", "dhaniya", "دھنیا"],
    "Coffee": ["coffee", "kafi", "کافی"],
    "Lehsan (Garlic)": ["lehsan", "lahsan", "lasan", "لہسن"],
    "Seb (Apple)": ["seb", "saib", "سیب"],
    "Nimbu (Lemon)": ["nimbu", "nimboo", "لیموں"],
    "Bread": ["bread", "double roti", "ڈبل روٹی", "بریڈ"],
}
HARD_ITEMS = [it for it in CATALOG if it["name"] in HARD_ALIASES]


def aliases_for(item, lang):
    out = []
    if lang in ("en", "ur"):
        out += item["aliases"]
    out += ITEM_ALIASES.get(item["name"], {}).get(lang, [])
    if lang not in ("en", "ur") and not out:
        out += item["aliases"]  # Urdu loanword fallback, realistic in shops
    return out


def noise(word, rng):
    """Light spelling noise for roman-script words."""
    if not word.isascii() or len(word) < 4 or rng.random() > 0.10:
        return word
    vowels = [i for i, c in enumerate(word) if c in "aeiou" and i > 0]
    if vowels and rng.random() < 0.6:
        i = rng.choice(vowels)
        return word[:i] + word[i + 1:]
    i = rng.randrange(len(word) - 1)
    return word[:i] + word[i + 1] + word[i] + word[i + 2:]


def make_phrase(rng, lang):
    """Return (tokens, labels, item_name_or_None)."""
    if rng.random() < 0.05:
        span = rng.choice(UNKNOWN_SPANS[lang]).split()
        item_name = None
        base_unit = rng.choice(["kg", "packet", "bottle"])
    elif rng.random() < 0.35:
        # Hard-example oversampling: confusable bare/short forms.
        item = rng.choice(HARD_ITEMS)
        span = rng.choice(HARD_ALIASES[item["name"]]).split()
        item_name = item["name"]
        base_unit = item["unit"]
    else:
        item = rng.choice(CATALOG)
        span = rng.choice(aliases_for(item, lang)).split()
        item_name = item["name"]
        base_unit = item["unit"]
    span = [noise(w, rng) for w in span]

    qty_val = rng.choice(list(NUMBERS[lang].keys()) + [1, 2, 2, 3, 5])
    if rng.random() < 0.45:
        qty_tok = str(int(qty_val)) if qty_val == int(qty_val) else str(qty_val)
    else:
        qty_tok = rng.choice(NUMBERS[lang][qty_val])
    unit_words = UNITS[lang].get(base_unit, [base_unit])
    unit_tok = rng.choice(unit_words)
    style = rng.random()
    if style < 0.55:
        toks = [qty_tok, unit_tok] + span
        labels = ["QTY", "UNIT"] + ["ITEM"] * len(span)
    elif style < 0.78:
        toks = [qty_tok] + span
        labels = ["QTY"] + ["ITEM"] * len(span)
    elif style < 0.92:
        toks = span + [qty_tok, unit_tok]
        labels = ["ITEM"] * len(span) + ["QTY", "UNIT"]
    else:
        # Bare item only, as spoken at the counter: just "patti".
        toks = span
        labels = ["ITEM"] * len(span)
    return toks, labels, item_name


def make_order(rng, lang):
    n = rng.choice([1, 2, 2, 3, 3, 4])
    filler = rng.choice(FILLERS[lang])
    tokens, labels, items = list(filler), ["O"] * len(filler), []
    for i in range(n):
        if i:
            joiner = rng.choice(JOINERS[lang])
            tokens += joiner
            labels += ["O"] * len(joiner)
        toks, labs, item_name = make_phrase(rng, lang)
        tokens += toks
        labels += labs
        items.append(item_name)
    return {"lang": lang, "tokens": tokens, "labels": labels, "items": items}


def main(per_lang=1400, seed=42):
    rng = random.Random(seed)
    rows = []
    for lang in LANGS:
        for _ in range(per_lang):
            rows.append(make_order(rng, lang))
    rng.shuffle(rows)
    out = ROOT / "data" / "dataset.jsonl"
    with out.open("w") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print(f"wrote {len(rows)} orders ({per_lang}/language) to {out}")


if __name__ == "__main__":
    main()
