"""Train the two models and export weights for in-browser inference.

1. Token classifier (logistic regression): labels each token QTY/UNIT/ITEM/O.
2. Item classifier (logistic regression): maps an ITEM span to a catalogue
   item; low-confidence spans are surfaced as unknown by the app.

Evaluation is on a held-out 20% split, reported overall and per language.
Weights are exported sparse (small weights pruned) to web/js/model.json.
"""
import json
import random
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from features import span_features, token_features
from languages import QTY_VALUES, UNIT_CANONICAL

from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, f1_score

ROOT = Path(__file__).resolve().parent.parent


def vectorize(feature_lists):
    return [{f: 1.0 for f in feats} for feats in feature_lists]


def export_model(clf, vec, prune=0.10):
    names = vec.get_feature_names_out()
    weights = {}
    for j, name in enumerate(names):
        col = [round(float(clf.coef_[c][j]), 3) for c in range(len(clf.classes_))]
        if max(abs(x) for x in col) >= prune:
            weights[name] = col
    return {
        "classes": list(clf.classes_),
        "intercept": [round(float(x), 4) for x in clf.intercept_],
        "weights": weights,
    }


def main():
    rows = [json.loads(l) for l in (ROOT / "data" / "dataset.jsonl").read_text().splitlines()]
    rng = random.Random(7)
    by_lang = defaultdict(list)
    for r in rows:
        by_lang[r["lang"]].append(r)
    train_rows, test_rows = [], []
    for lang, lang_rows in by_lang.items():
        rng.shuffle(lang_rows)
        cut = int(len(lang_rows) * 0.8)
        train_rows += lang_rows[:cut]
        test_rows += lang_rows[cut:]

    # ---- token classifier ----
    def token_xy(data):
        X, y = [], []
        for r in data:
            for i, lab in enumerate(r["labels"]):
                X.append(token_features(r["tokens"], i))
                y.append(lab)
        return X, y

    Xtr, ytr = token_xy(train_rows)
    vec = DictVectorizer(sparse=True)
    clf = LogisticRegression(max_iter=1000, C=4.0)
    clf.fit(vec.fit_transform(vectorize(Xtr)), ytr)

    metrics = {"dataset_orders": len(rows), "train_orders": len(train_rows),
               "test_orders": len(test_rows), "per_language": {}}
    Xte_all, yte_all = token_xy(test_rows)
    pred_all = clf.predict(vec.transform(vectorize(Xte_all)))
    metrics["token_accuracy"] = round(float(accuracy_score(yte_all, pred_all)), 4)
    metrics["token_macro_f1"] = round(float(f1_score(yte_all, pred_all, average="macro")), 4)
    print(classification_report(yte_all, pred_all, digits=4))
    for lang in sorted(by_lang):
        Xl, yl = token_xy([r for r in test_rows if r["lang"] == lang])
        pl = clf.predict(vec.transform(vectorize(Xl)))
        metrics["per_language"][lang] = {
            "token_accuracy": round(float(accuracy_score(yl, pl)), 4),
            "token_macro_f1": round(float(f1_score(yl, pl, average="macro")), 4),
            "test_tokens": len(yl),
        }
        print(lang, metrics["per_language"][lang])

    # ---- item classifier (span -> catalogue item) ----
    def span_xy(data):
        X, y = [], []
        for r in data:
            spans, cur = [], []
            for tok, lab in zip(r["tokens"], r["labels"]):
                if lab == "ITEM":
                    cur.append(tok)
                elif cur:
                    spans.append(" ".join(cur)); cur = []
            if cur:
                spans.append(" ".join(cur))
            for span, item in zip(spans, r["items"]):
                if item:
                    X.append(span_features(span)); y.append(item)
        return X, y

    Xtr2, ytr2 = span_xy(train_rows)
    vec2 = DictVectorizer(sparse=True)
    clf2 = LogisticRegression(max_iter=1000, C=4.0)
    clf2.fit(vec2.fit_transform(vectorize(Xtr2)), ytr2)
    Xte2, yte2 = span_xy(test_rows)
    pred2 = clf2.predict(vec2.transform(vectorize(Xte2)))
    metrics["item_accuracy"] = round(float(accuracy_score(yte2, pred2)), 4)
    print("item accuracy", metrics["item_accuracy"], "on", len(yte2), "spans")

    model = {
        "token_model": export_model(clf, vec),
        "item_model": export_model(clf2, vec2),
        "qty_values": QTY_VALUES,
        "unit_canonical": UNIT_CANONICAL,
        "metrics": metrics,
    }
    out = ROOT / "web" / "js" / "model.json"
    out.write_text(json.dumps(model, ensure_ascii=False, separators=(",", ":")))
    (ROOT / "ml" / "metrics.json").write_text(json.dumps(metrics, indent=1))
    print("model.json bytes:", out.stat().st_size)
    print(json.dumps(metrics, indent=1))


if __name__ == "__main__":
    main()
