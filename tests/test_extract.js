const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const model = JSON.parse(fs.readFileSync(path.join(root, "web/js/model.json")));
const catalog = JSON.parse(fs.readFileSync(path.join(root, "data/catalog.json"))).items;
const { extractOrder, unitFactor } = require(path.join(root, "web/js/ml.js"));
const cases = [
  ["do kilo cheeni, ek darjan anday, aadha kilo chai patti aur ek packet namak", 1010],
  ["5 kilo atta, 2 liter doodh, teen packet biscuit", 1285],
  ["دو کلو چینی، ایک درجن انڈے، آدھا کلو چائے پتی اور ایک پیکٹ نمک", 1010],
  ["two kg sugar, one dozen eggs and three packets of biscuits", 980],
  ["دوه کيلو بوره، يو درجن هګۍ او درې پاکټ بسکټ", 980],
  ["ٻه ڪلو کنڊ، هڪ درجن آنا ۽ ٽي پيڪٽ بسڪٽ", 980],
  ["ڈو کلو کھنڈ، ہک درجن آنڈے تے ترے پیکٹ بسکٹ", 980]
];
/* Regression cases: bare/short forms people actually say. "patti" alone
   means tea leaves; it used to be misread (spelling sits close to "atta"
   flour and Sindhi "patato" potato). Fixed via catalogue aliases +
   hard-example oversampling in ml/generate_dataset.py and retraining. */
const nameCases = [
  ["ek packet patti", ["Chai Patti (Tea)"]],
  ["aadha kilo patti", ["Chai Patti (Tea)"]],
  ["chai patti do packet", ["Chai Patti (Tea)"]],
  ["patti", ["Chai Patti (Tea)"]],
  ["ایک پیکٹ پتی", ["Chai Patti (Tea)"]],
  ["پتی", ["Chai Patti (Tea)"]],
  ["ek kilo atta", ["Atta (Flour)"]],
  ["do kilo aata", ["Atta (Flour)"]],
  ["ایک کلو آٹا", ["Atta (Flour)"]],
  ["ek kilo aloo", ["Aloo (Potato)"]],
  ["ek kilo daal", ["Daal Chana"]],
  ["ek kilo dal", ["Daal Chana"]],
  ["ek kilo chana", ["Daal Chana"]],
  ["ek packet mirch", ["Laal Mirch (Red Chilli)"]],
  ["ek packet masala", ["Garam Masala"]],
  ["ek kilo cheeni", ["Cheeni (Sugar)"]],
  ["ek kilo chini", ["Cheeni (Sugar)"]],
  ["ek liter doodh", ["Doodh (Milk)"]],
  ["ek darjan anday", ["Anday (Eggs)"]],
  ["ek packet namak", ["Namak (Salt)"]]
];
let fail = 0;
for (const [input, expectedNames] of nameCases) {
  const { rows, unknown } = extractOrder(model, catalog, input);
  const got = rows.map(r => catalog[r.itemIndex].name);
  const ok = JSON.stringify(got) === JSON.stringify(expectedNames) && unknown.length === 0;
  if (!ok) fail++;
  console.log(ok ? "PASS" : "FAIL", input, "->", got.join(", ") || "-", "unknown:", unknown);
}
for (const [input, expected] of cases) {
  const { rows, unknown } = extractOrder(model, catalog, input);
  const total = Math.round(rows.reduce((s, r) =>
    s + r.qty * unitFactor(catalog[r.itemIndex].unit, r.unit) * catalog[r.itemIndex].price_pkr, 0));
  const ok = total === expected && unknown.length === 0;
  if (!ok) fail++;
  console.log(ok ? "PASS" : "FAIL", input, "-> Rs", total, "unknown:", unknown);
}
process.exit(fail ? 1 : 0);
