# Voice Order Assistant — English, Urdu, Pashto, Sindhi, Saraiki

Speak or type a grocery order in **English, Urdu (Roman or Urdu script), Pashto,
Sindhi or Saraiki**, and a trained machine-learning model extracts the items,
quantities and units, prices the order, and prepares it to send on WhatsApp.

**Live demo:** https://nexoraai.team/demos/voice-order/

Built by Shahab Ullah Khattak, Founder of Nexora AI (2026).

## The problem

Small shops in Pakistan take orders as voice notes and free-text messages in
local languages. Turning "do kilo cheeni, ek darjan anday, aadha kilo chai
patti" into a priced list is manual work, repeated all day. This project does
that extraction automatically, in the browser, with no backend and no API key.

## How the ML works

Two logistic-regression models are trained offline in Python (scikit-learn)
and exported as sparse weights (`web/js/model.json`). The browser runs the
same feature extraction and inference in JavaScript (`web/js/ml.js`), so the
live demo genuinely runs the trained model client-side.

1. **Token classifier** — labels every token `QTY`, `UNIT`, `ITEM` or `O`.
   Features: the word, character 3–5-grams, digit/script flags, and the
   previous/next word.
2. **Item classifier** — maps an extracted `ITEM` span to one of 41 catalogue
   items. Spans the model is not confident about (below 0.35) are surfaced to
   the user as "rate confirm karein" instead of being silently dropped.

Prices are data, not model output: the rate list is editable by the
shopkeeper in the UI (`data/catalog.json`). Voice input uses the browser's
SpeechRecognition where available; typed input always works.

## Dataset

`ml/generate_dataset.py` generates **7,000 labelled orders** (1,400 per
language) with varied phrasing, quantities (digits and number words), units,
filler words, joiners, light spelling noise, and a small share of
out-of-catalogue items. Vocabulary for all five languages lives in
`ml/languages.py`; where a language commonly uses Urdu loanwords in shops,
those forms are included because that is how people actually speak.

**Honest limitation:** the dataset is synthetic and template-generated, so
held-out accuracy is near ceiling. Real customer voice notes will be messier
and accuracy lower. The numbers below are measured, not invented, but they
describe performance on this dataset's distribution.

## Measured results (held-out 20%, 1,400 orders)

| Language | Token accuracy | Token macro-F1 | Test tokens |
|---|---|---|---|
| English | 1.0000 | 1.0000 | 2,903 |
| Urdu | 1.0000 | 1.0000 | 2,758 |
| Pashto | 1.0000 | 1.0000 | 2,558 |
| Sindhi | 0.9996 | 0.9997 | 2,611 |
| Saraiki | 1.0000 | 1.0000 | 2,406 |
| **Overall** | **0.9999** | **0.9999** | 13,236 |

Item-span classification accuracy: **0.9991** on 3,398 held-out spans.

The generator oversamples hard, confusable bare forms people actually say
at the counter ("patti" = tea leaves vs "atta" = flour vs Sindhi "patato"
= potato; bare "daal", "mirch", "masala", "chana"), including item-only
phrases with no quantity. Regression cases live in `tests/test_extract.js`.
Full metrics: `ml/metrics.json`.

## Run it

```bash
# regenerate data and retrain
pip install scikit-learn
python ml/generate_dataset.py
python ml/train.py

# serve the web app
cd web && python -m http.server 8000
# open http://localhost:8000
```

## Layout

```
data/catalog.json        41 grocery items, aliases, editable PKR prices
data/dataset.jsonl       7,000 labelled orders in 5 languages
ml/languages.py          multilingual vocabulary (items, numbers, units)
ml/generate_dataset.py   dataset generation
ml/features.py           feature extraction (mirrored in web/js/ml.js)
ml/train.py              training, evaluation, weight export
ml/metrics.json          measured evaluation results
web/index.html           app page
web/css/app.css          styles
web/js/ml.js             in-browser model inference
web/js/app.js            UI, voice input, WhatsApp/print
web/js/catalog.js        catalogue for the browser
web/js/model.json        trained model weights
tests/test_extract.js    sample-order tests for the JS inference
```

## Voice support note

SpeechRecognition support varies by browser and language: Urdu and English
work best in Chrome/Android; Pashto may work in some browsers; Sindhi and
Saraiki voice is generally not supported yet, so the app falls back to typed
input with a clear message. The ML extraction itself handles all five
languages equally from text.

## License

MIT — see `LICENSE`.

## Shopkeeper features (2026-12-30)

- **124-item kiryana catalogue** (atta, rice, daals, spices, soap, shampoo,
  vegetables, fruit, household items…) with Urdu/English names. Items the ML
  model was not trained on are matched by name/alias with quantity and unit
  read from nearby words.
- **Custom prices:** the shopkeeper edits any rate; rates are saved in the
  browser (localStorage) and restored on the next visit, with a reset option.
- **Add your own item:** name + Urdu name + price + unit; saved on the device,
  works in spoken/typed orders, deletable.
- **Thermal receipt printing:** narrow 58mm / 80mm POS receipt format
  (`@page` sized to the roll) via any printer connected to the phone/laptop
  (Bluetooth/USB/WiFi system printer), plus a Web Bluetooth ESC/POS connect
  attempt for thermal printers where the browser supports it, with honest
  fallback to the system-printer route. A4 bill/PDF print remains available.
- **Udhaar khata (credit ledger):** save a bill to a customer by name, search
  customers, see total baqaya and history, record partial/full payment,
  delete entries. Stored only in this browser.
- **Date and day** are shown in the app header and printed on the bill,
  receipt and khata entries (e.g. Wednesday, 30 December 2026, with time).

Honest limits: prices, custom items and khata live in one browser on one
device (no cloud sync yet); direct Bluetooth printing depends on the
printer/browser — the system-printer route works with any connected printer.
