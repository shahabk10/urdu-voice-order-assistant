"use strict";
const LANGS = {
  ur:  { label: "اردو Urdu", speech: "ur-PK", dir: "rtl", htmlLang: "ur", sample: "do kilo cheeni, ek darjan anday, aadha kilo chai patti aur ek packet namak" },
  en:  { label: "English", speech: "en-PK", dir: "ltr", htmlLang: "en", sample: "two kg sugar, one dozen eggs, half kg tea and one packet salt" },
  ps:  { label: "پښتو Pashto", speech: "ps-AF", dir: "rtl", htmlLang: "ps", sample: "دوه کيلو بوره، يو درجن هګۍ او درې پاکټ بسکټ" },
  sd:  { label: "سنڌي Sindhi", speech: "sd-PK", dir: "rtl", htmlLang: "sd", sample: "ٻه ڪلو کنڊ، هڪ درجن آنا ۽ ٽي پيڪٽ بسڪٽ" },
  skr: { label: "سرائیکی Saraiki", speech: "skr-PK", dir: "rtl", htmlLang: "skr", sample: "ڈو کلو کھنڈ، ہک درجن آنڈے تے ترے پیکٹ بسکٹ" }
};
const prices = CATALOG.map(c => c.price_pkr);
let MODEL = null, current = { rows: [], unknown: [] };
const $ = id => document.getElementById(id);
const fmt = n => "Rs " + Math.round(n).toLocaleString("en-PK");
const qtyFmt = q => (Math.round(q * 100) / 100).toString();

/* UI strings per language. Urdu mode is Urdu-script primary (many
   shopkeepers/customers only read Urdu script) with Roman Urdu as a
   secondary help; Pashto/Sindhi/Saraiki use their native script. */
const I18N = {
 en:{shopTitle:"🏪 Your shop details",shopNameLabel:"Shop name",ownerLabel:"Shopkeeper name",shopHint:"This name appears on the printed bill and WhatsApp order. Type it once, it is saved on this phone.",orderLabel:"🗣️ Speak or type your order",mic:"🎤 Speak your order",done:"✅ Done — Enter",makeList:"🧾 Make order list",clear:"Clear",sample:"▶ Try a sample order",micHint:"Tap the mic once, then keep speaking your whole order — pausing will not stop it. Tap Done when finished. Voice works best on Chrome/Android; typing works just as well.",bill:"Order Bill",wa:"💬 Send on WhatsApp",print:"🖨️ Print bill / PDF",ratesTitle:"💰 Rate list — shopkeeper can change rates (PKR)",item:"Item",qty:"Quantity",rate:"Rate",amount:"Amount",total:"Total",remove:"Remove",empty:"No order yet. Speak or type above and the list will appear here.",unknown:"Please confirm rate:",listening:"Listening…",listeningHint:"keep speaking your whole order, tap Done when finished.",doneMsg:"Done! Your order list is ready — see the bill below, send on WhatsApp or print.",langSet:"Language: English — now speak or type.",shopPh:"e.g. Al-Madina Kiryana Store",ownerPh:"e.g. Muhammad Ahmed",orderPh:"e.g. two kg sugar, one dozen eggs, half kg tea"},
 ur:{shopTitle:"🏪 اپنی دکان کی تفصیل (Apni dukaan ki tafseel)",shopNameLabel:"دکان کا نام (Dukaan ka naam)",ownerLabel:"دکان دار کا نام (Dukaan daar ka naam)",shopHint:"یہ نام پرنٹ بل کے اوپر اور واٹس ایپ آرڈر میں آئے گا۔ ایک دفعہ لکھ دیں، فون میں محفوظ ہو جائے گا۔",orderLabel:"🗣️ اپنا آرڈر بولیں یا لکھیں (Apna order bolen ya likhen)",mic:"🎤 بول کر آرڈر دیں",done:"✅ بس، ہو گیا — Enter",makeList:"🧾 آرڈر لسٹ بنائیں",clear:"صاف کریں",sample:"▶ نمونہ آرڈر آزمائیں",micHint:"مائیک ایک دفعہ دبائیں، پھر آرام سے سارا آرڈر بولتے جائیں — بیچ میں رکنے سے بند نہیں ہوگا۔ آرڈر مکمل ہو جائے تو ”بس، ہو گیا“ دبائیں۔",bill:"آرڈر بل",wa:"💬 واٹس ایپ پر بھیجیں",print:"🖨️ بل پرنٹ / PDF",ratesTitle:"💰 ریٹ لسٹ — دکان دار اپنے ریٹ بدل سکتا ہے (PKR)",item:"چیز",qty:"مقدار",rate:"ریٹ",amount:"رقم",total:"کل رقم (Total)",remove:"ہٹائیں",empty:"ابھی کوئی آرڈر نہیں۔ اوپر بولیں یا لکھیں، لسٹ یہاں بن جائے گی۔",unknown:"ریٹ کی تصدیق کریں:",listening:"سن رہا ہوں…",listeningHint:"سارا آرڈر بولتے جائیں، ختم ہو تو ”بس، ہو گیا“ دبائیں۔",doneMsg:"ہو گیا! آرڈر لسٹ تیار ہے — نیچے بل دیکھ لیں، واٹس ایپ یا پرنٹ کر سکتے ہیں۔",langSet:"زبان: اردو — اب بولیں یا لکھیں۔",shopPh:"مثلاً: المدینہ کریانہ اسٹور",ownerPh:"مثلاً: محمد احمد",orderPh:"مثلاً: دو کلو چینی، ایک درجن انڈے، آدھا کلو چائے پتی"},
 ps:{shopTitle:"🏪 ستاسو د دوکان معلومات",shopNameLabel:"د دوکان نوم",ownerLabel:"د دوکاندار نوم",shopHint:"دا نوم به د چاپ په بل او واټس اپ امر کې راشي. یو ځل یې ولیکئ، په تلیفون کې به خوندي شي.",orderLabel:"🗣️ خپل امر ووایاست یا ولیکئ",mic:"🎤 په خبرو امر ورکړئ",done:"✅ بس، وشو — Enter",makeList:"🧾 د امر لست جوړ کړئ",clear:"پاک کړئ",sample:"▶ نمونه امر وازمایاست",micHint:"مایک یو ځل کېکاږئ، بیا ټول امر په ارامۍ ووایاست — درېدل به یې بند نه کړي. چې خلاص شو، ”بس، وشو“ کېکاږئ.",bill:"د امر بل",wa:"💬 په واټس اپ یې ولېږئ",print:"🖨️ بل چاپ / PDF",ratesTitle:"💰 د نرخونو لست — دوکاندار نرخونه بدلولی شي (PKR)",item:"توکی",qty:"اندازه",rate:"نرخ",amount:"پیسې",total:"ټولې پیسې",remove:"لرې کړئ",empty:"تر اوسه امر نشته. پورته ووایاست یا ولیکئ، لست به دلته جوړ شي.",unknown:"نرخ تایید کړئ:",listening:"اورېدونکی یم…",listeningHint:"ټول امر ووایاست، چې خلاص شو ”بس، وشو“ کېکاږئ.",doneMsg:"وشو! د امر لست چمتو دی — لاندې بل وګورئ، واټس اپ یا چاپ یې کړئ.",langSet:"ژبه: پښتو — اوس ووایاست یا ولیکئ.",shopPh:"لکه: المدینه کریانه دوکان",ownerPh:"لکه: محمد احمد",orderPh:"لکه: دوه کيلو بوره، يو درجن هګۍ"},
 sd:{shopTitle:"🏪 توهان جي دڪان جي تفصيل",shopNameLabel:"دڪان جو نالو",ownerLabel:"دڪاندار جو نالو",shopHint:"هي نالو پرنٽ بل جي مٿان ۽ واٽس ايپ آرڊر ۾ ايندو. هڪ دفعو لکو، فون ۾ محفوظ ٿي ويندو.",orderLabel:"🗣️ پنهنجو آرڊر چئو يا لکو",mic:"🎤 ڳالهائي آرڊر ڏيو",done:"✅ بس، ٿي ويو — Enter",makeList:"🧾 آرڊر لسٽ ٺاهيو",clear:"صاف ڪريو",sample:"▶ نمونو آرڊر آزمايو",micHint:"مائڪ هڪ دفعو دٻايو، پوءِ آرام سان سڄو آرڊر چوندا رهو — وچ ۾ رڪڻ سان بند نه ٿيندو. آرڊر پورو ٿئي ته ”بس، ٿي ويو“ دٻايو.",bill:"آرڊر بل",wa:"💬 واٽس ايپ تي موڪليو",print:"🖨️ بل پرنٽ / PDF",ratesTitle:"💰 ريٽ لسٽ — دڪاندار پنهنجا ريٽ بدلائي سگهي ٿو (PKR)",item:"شيءِ",qty:"مقدار",rate:"ريٽ",amount:"رقم",total:"ڪل رقم",remove:"هٽايو",empty:"اڃا ڪو آرڊر ناهي. مٿي چئو يا لکو، لسٽ هتي ٺهي ويندي.",unknown:"ريٽ جي تصديق ڪريو:",listening:"ٻڌي رهيو آهيان…",listeningHint:"سڄو آرڊر چوندا رهو، ختم ٿئي ته ”بس، ٿي ويو“ دٻايو.",doneMsg:"ٿي ويو! آرڊر لسٽ تيار آهي — هيٺ بل ڏسو، واٽس ايپ يا پرنٽ ڪري سگهو ٿا.",langSet:"ٻولي: سنڌي — هاڻي چئو يا لکو.",shopPh:"مثال: المدينه ڪريانه اسٽور",ownerPh:"مثال: محمد احمد",orderPh:"مثال: ٻه ڪلو کنڊ، هڪ درجن آنا"},
 skr:{shopTitle:"🏪 اپݨی دکان دی تفصیل",shopNameLabel:"دکان دا ناں",ownerLabel:"دکان دار دا ناں",shopHint:"اے ناں پرنٹ بل دے اتے تے واٹس ایپ آرڈر وچ آسی۔ ہک واری لکھ ڈیو، فون وچ محفوظ تھی ویسی۔",orderLabel:"🗣️ اپݨا آرڈر بولو یا لکھو",mic:"🎤 بول تے آرڈر ڈیو",done:"✅ بس، تھی گیا — Enter",makeList:"🧾 آرڈر لسٹ بݨاؤ",clear:"صاف کرو",sample:"▶ نمونہ آرڈر آزماؤ",micHint:"مائیک ہک واری دباؤ، ول آرام نال سارا آرڈر بولیندے رہو — وچ رُکݨ نال بند نہ تھیسی۔ آرڈر مکمل تھیوے تاں ”بس، تھی گیا“ دباؤ۔",bill:"آرڈر بل",wa:"💬 واٹس ایپ تے بھیجو",print:"🖨️ بل پرنٹ / PDF",ratesTitle:"💰 ریٹ لسٹ — دکان دار اپݨے ریٹ بدل سڳدے (PKR)",item:"شے",qty:"مقدار",rate:"ریٹ",amount:"رقم",total:"کل رقم",remove:"ہٹاؤ",empty:"ہالے کوئی آرڈر کائنی۔ اتے بولو یا لکھو، لسٹ اتھاں بݨ ویسی۔",unknown:"ریٹ دی تصدیق کرو:",listening:"سݨدا پیاں…",listeningHint:"سارا آرڈر بولیندے رہو، ختم تھیوے تاں ”بس، تھی گیا“ دباؤ۔",doneMsg:"تھی گیا! آرڈر لسٹ تیار ہے — تلے بل ڈیکھو، واٹس ایپ یا پرنٹ کر سڳدو۔",langSet:"زبان: سرائیکی — ہݨ بولو یا لکھو۔",shopPh:"مثال: المدینہ کریانہ اسٹور",ownerPh:"مثال: محمد احمد",orderPh:"مثال: ڈو کلو کھنڈ، ہک درجن آنڈے"}
};
let curLang = "ur";
const t = k => (I18N[curLang] && I18N[curLang][k]) || I18N.en[k] || k;
/* Item display names in Pashto/Sindhi/Saraiki script (from ml/languages.py);
   Urdu uses catalog.urdu, English/Roman uses catalog.name. Each order row
   shows the selected language's script first, with the other script as a
   smaller second line so everyone can read it. */
const ITEM_NAMES = {"Cheeni (Sugar)": {"ps": "بوره", "sd": "کنڊ", "skr": "کھنڈ"}, "Atta (Flour)": {"ps": "اوړه", "sd": "اٽو", "skr": "آٹا"}, "Chawal (Rice)": {"ps": "وريجې", "sd": "چانور", "skr": "چاول"}, "Chai Patti (Tea)": {"ps": "چای", "sd": "چانهه", "skr": "چاہ"}, "Doodh (Milk)": {"ps": "شيدې", "sd": "کير", "skr": "کھیر"}, "Anday (Eggs)": {"ps": "هګۍ", "sd": "آنا", "skr": "آنڈے"}, "Ghee": {"ps": "غوړي", "sd": "گيهه", "skr": "گھیو"}, "Tail (Cooking Oil)": {"ps": "تېل", "sd": "تيل", "skr": "تیل"}, "Daal Chana": {"ps": "دال", "sd": "دال", "skr": "دال"}, "Namak (Salt)": {"ps": "مالګه", "sd": "لوڻ", "skr": "لونڑ"}, "Laal Mirch (Red Chilli)": {"ps": "مرچ", "sd": "مرچ", "skr": "مرچ"}, "Haldi (Turmeric)": {"ps": "کورکمن", "sd": "هيڊ", "skr": "ہلدی"}, "Sabun (Soap)": {"ps": "صابن", "sd": "صابڻ", "skr": "صابن"}, "Shampoo": {"ps": "شامپو", "sd": "شيمپو", "skr": "شیمپو"}, "Bread": {"ps": "ډوډۍ", "sd": "ڊبل روٽي", "skr": "روٹی"}, "Dahi (Yogurt)": {"ps": "مستې", "sd": "ڏهي", "skr": "دہی"}, "Aloo (Potato)": {"ps": "کچالو", "sd": "پٽاٽو", "skr": "آلو"}, "Pyaaz (Onion)": {"ps": "پياز", "sd": "بصر", "skr": "گنڈھے"}, "Tamatar (Tomato)": {"ps": "روميان", "sd": "ٽماٽو", "skr": "ٹماٹر"}, "Murghi (Chicken)": {"ps": "چرګ", "sd": "ڪڪڙ", "skr": "ککڑ"}, "Gosht (Beef)": {"ps": "غوښه", "sd": "گوشت", "skr": "گوشت"}, "Biscuit": {"ps": "بسکټ", "sd": "بسڪٽ", "skr": "بسکٹ"}, "Juice": {"ps": "جوس", "sd": "جوس", "skr": "جوس"}, "Pani (Water)": {"ps": "اوبه", "sd": "پاڻي", "skr": "پانڑی"}, "Makhan (Butter)": {"ps": "کوچ", "sd": "مکڻ", "skr": "مکھن"}, "Nimbu (Lemon)": {"ps": "ليمو", "sd": "ليمون", "skr": "لیموں"}, "Seb (Apple)": {"ps": "مڼه", "sd": "صوف", "skr": "سیب"}, "Kela (Banana)": {"ps": "کېله", "sd": "ڪيلو", "skr": "کیلا"}, "Adrak (Ginger)": {"ps": "ادرک", "sd": "ادرڪ", "skr": "ادرک"}, "Lehsan (Garlic)": {"ps": "هوږه", "sd": "ٿوم", "skr": "تھوم"}, "Hari Mirch (Green Chilli)": {"ps": "شنه مرچ", "sd": "سائي مرچ", "skr": "ساوی مرچ"}, "Surf (Detergent)": {"ps": "سرف", "sd": "سرف", "skr": "سرف"}};
function itemDisplay(c) {
  if (curLang === "en") return { primary: c.name, secondary: c.urdu };
  if (curLang === "ur") return { primary: c.urdu, secondary: c.name };
  const native = (ITEM_NAMES[c.name] && ITEM_NAMES[c.name][curLang]) || c.urdu;
  return { primary: native, secondary: c.name + " · " + c.urdu };
}
function applyI18n() {
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  $("shopName").placeholder = t("shopPh");
  $("ownerName").placeholder = t("ownerPh");
  $("orderText").placeholder = t("orderPh");
}

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function shopDetails() {
  return { shop: $("shopName").value.trim(), owner: $("ownerName").value.trim() };
}
function renderBillHead() {
  const { shop, owner } = shopDetails();
  $("billShop").textContent = shop || "Apni Dukaan";
  $("billOwner").textContent = owner ? "Dukaan daar: " + owner : "";
  $("billDate").textContent = new Date().toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });
}
function initShop() {
  try {
    $("shopName").value = localStorage.getItem("nexoraVoiceShop") || "";
    $("ownerName").value = localStorage.getItem("nexoraVoiceOwner") || "";
  } catch (e) { /* localStorage unavailable */ }
  ["shopName", "ownerName"].forEach(id => $(id).addEventListener("input", () => {
    try {
      localStorage.setItem("nexoraVoiceShop", $("shopName").value);
      localStorage.setItem("nexoraVoiceOwner", $("ownerName").value);
    } catch (e) { /* ignore */ }
    renderBillHead();
  }));
  renderBillHead();
}

function renderPrices() {
  $("priceList").innerHTML = CATALOG.map((c, i) =>
    `<div class="price-row"><span>${c.name}</span><input type="number" min="0" value="${prices[i]}" data-price="${i}"><small>/${c.unit}</small></div>`).join("");
  document.querySelectorAll("[data-price]").forEach(inp => inp.addEventListener("input", () => {
    prices[+inp.dataset.price] = parseFloat(inp.value) || 0; renderOrder();
  }));
}
function renderOrder() {
  const out = $("orderOut");
  if (!current.rows.length) {
    out.innerHTML = '<div class="empty">' + t("empty") + '</div>';
  } else {
    let total = 0;
    const trs = current.rows.map((r, idx) => {
      const c = CATALOG[r.itemIndex];
      const amount = r.qty * unitFactor(c.unit, r.unit) * prices[r.itemIndex];
      total += amount;
      const d = itemDisplay(c);
      return `<tr><td><b>${d.primary}</b><br><small>${d.secondary}</small></td><td class="num">${qtyFmt(r.qty)} ${r.unit}</td><td class="num">${fmt(prices[r.itemIndex])}/${c.unit}</td><td class="num"><b>${fmt(amount)}</b></td><td class="no-print"><button type="button" class="remove" data-remove="${idx}">${t("remove")}</button></td></tr>`;
    }).join("");
    out.innerHTML = `<table><thead><tr><th>${t("item")}</th><th class="num">${t("qty")}</th><th class="num">${t("rate")}</th><th class="num">${t("amount")}</th><th class="no-print"></th></tr></thead><tbody>${trs}</tbody></table>
    <div class="total"><span>${t("total")}</span><span>${fmt(total)}</span></div>`;
    document.querySelectorAll("[data-remove]").forEach(b => b.addEventListener("click", () => {
      current.rows.splice(+b.dataset.remove, 1); renderOrder();
    }));
  }
  $("unknownOut").innerHTML = current.unknown.length ?
    `<div class="unknown"><b>${t("unknown")}</b> ${current.unknown.map(u => "“" + esc(u) + "”").join(", ")}</div>` : "";
}
function doParse() {
  if (!MODEL) return;
  current = extractOrder(MODEL, CATALOG, $("orderText").value);
  renderOrder();
}

function init() {
  const sel = $("langSelect");
  sel.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("");
  /* Language chips ONLY change the language. They never insert a sample
     or any items — that was the old bug (sample buttons were labelled by
     language, so tapping a language added doodh/biscuit to the order). */
  const chips = $("langChips");
  chips.innerHTML = Object.entries(LANGS).map(([k, v]) =>
    `<button type="button" class="lang-chip${k === sel.value ? " active" : ""}" data-lang="${k}">${v.label}</button>`).join("");
  function setLang(k) {
    sel.value = k;
    chips.querySelectorAll(".lang-chip").forEach(c => c.classList.toggle("active", c.dataset.lang === k));
    /* Script + direction follow the chosen language: Urdu/Pashto/Sindhi/
       Saraiki speech (ur-PK/ps-AF/sd-PK/skr-PK) is transcribed by the
       browser in that language's own script and shown RTL; English is
       transcribed in English and shown LTR. Typed Roman Urdu still works
       in any mode — the ML model handles Roman and native script. */
    const ta = $("orderText");
    ta.dir = LANGS[k].dir; ta.lang = LANGS[k].htmlLang;
    ta.style.textAlign = LANGS[k].dir === "rtl" ? "right" : "left";
    $("orderOut").dir = LANGS[k].dir;
    $("unknownOut").dir = LANGS[k].dir;
    curLang = k;
    applyI18n();
    renderOrder();
    $("micStatus").textContent = t("langSet");
  }
  setLang(sel.value);
  chips.querySelectorAll(".lang-chip").forEach(c => c.addEventListener("click", () => setLang(c.dataset.lang)));
  sel.addEventListener("change", () => setLang(sel.value));
  /* Sample only on this explicit button, in the currently chosen language. */
  $("sampleBtn").addEventListener("click", () => {
    $("orderText").value = LANGS[sel.value].sample;
    doParse();
  });
  $("parseBtn").addEventListener("click", doParse);
  $("orderText").addEventListener("input", doParse);
  $("clearBtn").addEventListener("click", () => { $("orderText").value = ""; current = { rows: [], unknown: [] }; renderOrder(); });
  $("waBtn").addEventListener("click", () => {
    if (!current.rows.length) { alert("Pehle order list banayein."); return; }
    let total = 0;
    const lines = current.rows.map(r => {
      const c = CATALOG[r.itemIndex];
      const amount = r.qty * unitFactor(c.unit, r.unit) * prices[r.itemIndex]; total += amount;
      return `• ${c.name} — ${qtyFmt(r.qty)} ${r.unit} = ${fmt(amount)}`;
    });
    const { shop, owner } = shopDetails();
    let msg = "";
    if (shop) msg += "*" + shop + "*\n";
    if (owner) msg += "Dukaan daar: " + owner + "\n";
    msg += "Assalam o Alaikum, mera order:\n" + lines.join("\n") + `\n\nTotal: ${fmt(total)}`;
    if (current.unknown.length) msg += "\nRate confirm karein: " + current.unknown.join(", ");
    msg += "\n— Nexora AI Voice Order Assistant se bheja gaya";
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank");
  });
  $("printBtn").addEventListener("click", () => { renderBillHead(); window.print(); });

  /* Continuous listening: one tap starts, it keeps listening across
     pauses and items (auto-restarting whenever the browser ends a
     session) until the user taps "Bas, ho gaya — Enter". */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = $("micBtn"), doneBtn = $("doneBtn"), micStatus = $("micStatus");
  if (!SR) {
    micStatus.textContent = "Is browser mein voice recognition nahi hai. Chrome ya Android par kholein, ya order likh dein — result waisa hi milega.";
    micBtn.disabled = true; micBtn.style.opacity = .5;
  } else {
    let rec = null, wantListening = false, finalSeen = 0;
    function setListeningUI(on) {
      micBtn.classList.toggle("listening", on);
      micBtn.textContent = on ? "🎤 " + t("listening") : t("mic");
      micBtn.disabled = on;
      doneBtn.hidden = !on;
    }
    function startRec() {
      const lang = LANGS[sel.value];
      rec = new SR();
      rec.lang = lang.speech;
      rec.interimResults = true;
      rec.continuous = true;
      finalSeen = 0;
      rec.onstart = () => {
        setListeningUI(true);
        micStatus.innerHTML = '<span class="live-dot"></span>' + t("listening") + " (" + lang.label + ") — " + t("listeningHint");
      };
      rec.onresult = e => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) {
            if (i < finalSeen) continue;
            finalSeen = i + 1;
            const text = res[0].transcript.trim();
            if (text) {
              const ta = $("orderText");
              ta.value = (ta.value ? ta.value.replace(/[, ]+$/, "") + ", " : "") + text;
              doParse();
            }
          } else {
            interim += res[0].transcript;
          }
        }
        micStatus.innerHTML = '<span class="live-dot"></span>' + t("listening") +
          (interim ? " <i>" + esc(interim.trim()) + "</i>" : " " + t("listeningHint"));
      };
      rec.onerror = e => {
        if (e.error === "language-not-supported") {
          wantListening = false; setListeningUI(false);
          micStatus.textContent = "Is browser mein " + lang.label + " voice supported nahi hai. Order likh dein, ya Urdu/English voice try karein — list phir bhi ban jayegi.";
        } else if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          wantListening = false; setListeningUI(false);
          micStatus.textContent = "Mic ki ijazat nahi mili. Browser mein mic allow karein, ya order likh dein.";
        }
        /* "no-speech" / "aborted" / "network": stay in listening mode,
           onend will auto-restart. */
      };
      rec.onend = () => {
        if (wantListening) {
          /* Browser ended the session (pause/timeout) — restart so
             listening continues until the user taps Done. */
          setTimeout(() => { if (wantListening) { try { startRec(); } catch (err) { /* retry next end */ } } }, 250);
        } else {
          setListeningUI(false);
        }
      };
      try { rec.start(); } catch (err) { /* already started */ }
    }
    micBtn.addEventListener("click", () => {
      if (wantListening) return;
      wantListening = true;
      startRec();
    });
    doneBtn.addEventListener("click", () => {
      wantListening = false;
      if (rec) { try { rec.stop(); } catch (err) { /* ignore */ } }
      setListeningUI(false);
      doParse();
      micStatus.textContent = current.rows.length ? t("doneMsg") : t("empty");
    });
  }

  initShop();
  renderPrices(); renderOrder();
  fetch(window.MODEL_URL || "js/model.json")
    .then(r => r.json())
    .then(m => { MODEL = m; doParse(); })
    .catch(() => { $("micStatus").textContent = "Model load nahi hua, page refresh karein."; });
}
document.addEventListener("DOMContentLoaded", init);
