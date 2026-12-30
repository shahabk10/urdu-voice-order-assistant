"""Feature extraction. web/js/ml.js implements exactly the same features,
so the browser runs the same model that is trained here."""


def char_ngrams(word, lo, hi):
    padded = "^" + word + "$"
    out = []
    for n in range(lo, hi + 1):
        for i in range(len(padded) - n + 1):
            out.append(f"c{n}={padded[i:i+n]}")
    return out


def token_features(tokens, i):
    tok = tokens[i].lower()
    feats = [f"w={tok}", "bias"]
    feats += char_ngrams(tok, 3, 5)
    if tok[:1].isdigit():
        feats.append("starts_digit")
    if any(c.isdigit() for c in tok):
        feats.append("has_digit")
    feats.append("script=arabic" if any("\u0600" <= c <= "\u06ff" for c in tok) else "script=latin")
    feats.append(f"prev={tokens[i-1].lower() if i else '<s>'}")
    feats.append(f"next={tokens[i+1].lower() if i + 1 < len(tokens) else '</s>'}")
    return feats


def span_features(span_text):
    text = span_text.lower().strip()
    feats = ["bias", f"span={text}"]
    for w in text.split():
        feats.append(f"w={w}")
    feats += char_ngrams(text.replace(" ", "_"), 2, 5)
    return feats
