"use strict";
/* In-browser inference for the trained logistic-regression models.
   Feature extraction mirrors ml/features.py exactly. The model weights
   (model.json) were trained offline by ml/train.py on data/dataset.jsonl. */

function charNgrams(word, lo, hi) {
  const padded = "^" + word + "$";
  const out = [];
  for (let n = lo; n <= hi; n++)
    for (let i = 0; i + n <= padded.length; i++)
      out.push("c" + n + "=" + padded.slice(i, i + n));
  return out;
}

function tokenFeatures(tokens, i) {
  const tok = tokens[i].toLowerCase();
  const feats = ["w=" + tok, "bias"].concat(charNgrams(tok, 3, 5));
  if (/^\d/.test(tok)) feats.push("starts_digit");
  if (/\d/.test(tok)) feats.push("has_digit");
  feats.push(/[\u0600-\u06FF]/.test(tok) ? "script=arabic" : "script=latin");
  feats.push("prev=" + (i ? tokens[i - 1].toLowerCase() : "<s>"));
  feats.push("next=" + (i + 1 < tokens.length ? tokens[i + 1].toLowerCase() : "</s>"));
  return feats;
}

function spanFeatures(spanText) {
  const text = spanText.toLowerCase().trim();
  const feats = ["bias", "span=" + text];
  text.split(/\s+/).forEach(w => feats.push("w=" + w));
  return feats.concat(charNgrams(text.replace(/ /g, "_"), 2, 5));
}

function predict(model, feats) {
  const scores = model.intercept.slice();
  for (const f of feats) {
    const w = model.weights[f];
    if (w) for (let c = 0; c < scores.length; c++) scores[c] += w[c];
  }
  const max = Math.max.apply(null, scores);
  const exps = scores.map(s => Math.exp(s - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  let best = 0;
  for (let c = 1; c < scores.length; c++) if (scores[c] > scores[best]) best = c;
  return { label: model.classes[best], confidence: exps[best] / sum };
}

function tokenize(text) {
  return text.toLowerCase()
    .replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[,،؛۔.!?؟]/g, " , ")
    .split(/\s+/).filter(Boolean);
}

/* Extract order rows with the trained models.
   Returns {rows:[{itemIndex,qty,unit,span,confidence}], unknown:[span]} */
function extractOrder(model, catalog, text) {
  const tokens = tokenize(text);
  const labels = tokens.map((_, i) => predict(model.token_model, tokenFeatures(tokens, i)).label);
  const rows = [], unknown = [];
  let pendingQty = null, pendingUnit = null, lastRow = null;
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i], lab = labels[i];
    if (lab === "QTY") {
      const v = /^\d+(\.\d+)?$/.test(tok) ? parseFloat(tok)
        : /^\d+\/\d+$/.test(tok) ? tok.split("/")[0] / tok.split("/")[1]
        : model.qty_values[tok];
      if (v !== undefined) {
        if (lastRow && lastRow.qty === null) lastRow.qty = v; else pendingQty = v;
      }
    } else if (lab === "UNIT") {
      const u = model.unit_canonical[tok];
      if (u) {
        if (lastRow && lastRow.unit === null) lastRow.unit = u; else pendingUnit = u;
      }
    } else if (lab === "ITEM") {
      let span = tok;
      while (i + 1 < tokens.length && labels[i + 1] === "ITEM") span += " " + tokens[++i];
      const p = predict(model.item_model, spanFeatures(span));
      const itemIndex = catalog.findIndex(c => c.name === p.label);
      if (itemIndex >= 0 && p.confidence >= 0.35) {
        lastRow = { itemIndex, qty: pendingQty, unit: pendingUnit, span, confidence: p.confidence };
        rows.push(lastRow);
      } else {
        unknown.push(span);
        lastRow = null;
      }
      pendingQty = null; pendingUnit = null;
    } else if (tok === ",") {
      lastRow = null; pendingQty = null; pendingUnit = null;
    }
  }
  // defaults + merge duplicates
  const merged = [];
  for (const r of rows) {
    const base = catalog[r.itemIndex].unit;
    if (r.qty === null) r.qty = 1;
    if (r.unit === null) r.unit = (base === "darjan" && r.qty > 1) ? "piece" : base;
    const ex = merged.find(x => x.itemIndex === r.itemIndex && x.unit === r.unit);
    if (ex) ex.qty += r.qty; else merged.push(r);
  }
  return { rows: merged, unknown, tokens, labels };
}

function unitFactor(baseUnit, unit) {
  if (unit === baseUnit) return 1;
  if (baseUnit === "kg" && unit === "gram") return 0.001;
  if (baseUnit === "liter" && unit === "ml") return 0.001;
  if (baseUnit === "darjan" && unit === "piece") return 1 / 12;
  if (baseUnit === "piece" && unit === "darjan") return 12;
  return 1;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { extractOrder, unitFactor, tokenize, predict, tokenFeatures, spanFeatures };
}
