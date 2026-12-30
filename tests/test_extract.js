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
let fail = 0;
for (const [input, expected] of cases) {
  const { rows, unknown } = extractOrder(model, catalog, input);
  const total = Math.round(rows.reduce((s, r) =>
    s + r.qty * unitFactor(catalog[r.itemIndex].unit, r.unit) * catalog[r.itemIndex].price_pkr, 0));
  const ok = total === expected && unknown.length === 0;
  if (!ok) fail++;
  console.log(ok ? "PASS" : "FAIL", input, "-> Rs", total, "unknown:", unknown);
}
process.exit(fail ? 1 : 0);
