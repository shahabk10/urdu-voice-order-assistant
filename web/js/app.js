"use strict";
const LANGS = {
  ur:  { label: "Urdu (اردو)", speech: "ur-PK", sample: "do kilo cheeni, ek darjan anday, aadha kilo chai patti aur ek packet namak" },
  en:  { label: "English", speech: "en-PK", sample: "two kg sugar, one dozen eggs, half kg tea and one packet salt" },
  ps:  { label: "Pashto (پښتو)", speech: "ps-AF", sample: "دوه کيلو بوره، يو درجن هګۍ او درې پاکټ بسکټ" },
  sd:  { label: "Sindhi (سنڌي)", speech: "sd-PK", sample: "ٻه ڪلو کنڊ، هڪ درجن آنا ۽ ٽي پيڪٽ بسڪٽ" },
  skr: { label: "Saraiki (سرائیکی)", speech: "skr-PK", sample: "ڈو کلو کھنڈ، ہک درجن آنڈے تے ترے پیکٹ بسکٹ" }
};
const prices = CATALOG.map(c => c.price_pkr);
let MODEL = null, current = { rows: [], unknown: [] };
const $ = id => document.getElementById(id);
const fmt = n => "Rs " + Math.round(n).toLocaleString("en-PK");
const qtyFmt = q => (Math.round(q * 100) / 100).toString();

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
    out.innerHTML = '<div class="empty">Abhi koi order nahi. Upar bolen, likhen ya sample dabayein.</div>';
  } else {
    let total = 0;
    const trs = current.rows.map((r, idx) => {
      const c = CATALOG[r.itemIndex];
      const amount = r.qty * unitFactor(c.unit, r.unit) * prices[r.itemIndex];
      total += amount;
      return `<tr><td><b>${c.name}</b><br><small>${c.urdu}</small></td><td class="num">${qtyFmt(r.qty)} ${r.unit}</td><td class="num">${fmt(prices[r.itemIndex])}/${c.unit}</td><td class="num"><b>${fmt(amount)}</b></td><td class="no-print"><button class="remove" data-remove="${idx}">Hataein</button></td></tr>`;
    }).join("");
    out.innerHTML = `<table><thead><tr><th>Item</th><th class="num">Miqdaar</th><th class="num">Rate</th><th class="num">Raqam</th><th class="no-print"></th></tr></thead><tbody>${trs}</tbody></table>
    <div class="total"><span>Total</span><span>${fmt(total)}</span></div>`;
    document.querySelectorAll("[data-remove]").forEach(b => b.addEventListener("click", () => {
      current.rows.splice(+b.dataset.remove, 1); renderOrder();
    }));
  }
  $("unknownOut").innerHTML = current.unknown.length ?
    `<div class="unknown"><b>Rate confirm karein:</b> ye cheezein rate list mein nahi mili, dukaan daar se rate pooch lein — ${current.unknown.map(u => "“" + u.replace(/</g, "&lt;") + "”").join(", ")}</div>` : "";
}
function doParse() {
  if (!MODEL) return;
  current = extractOrder(MODEL, CATALOG, $("orderText").value);
  renderOrder();
}

function init() {
  const sel = $("langSelect");
  sel.innerHTML = Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("");
  $("samples").innerHTML = Object.entries(LANGS).map(([k, v]) =>
    `<button data-lang="${k}">Sample: ${v.label}</button>`).join("");
  document.querySelectorAll("#samples button").forEach(b => b.addEventListener("click", () => {
    sel.value = b.dataset.lang;
    $("orderText").value = LANGS[b.dataset.lang].sample;
    doParse();
  }));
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
    let msg = "Assalam o Alaikum, mera order:\n" + lines.join("\n") + `\n\nTotal: ${fmt(total)}`;
    if (current.unknown.length) msg += "\nRate confirm karein: " + current.unknown.join(", ");
    msg += "\n— Nexora AI Voice Order Assistant se bheja gaya";
    window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank");
  });
  $("printBtn").addEventListener("click", () => window.print());

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = $("micBtn"), micStatus = $("micStatus");
  if (!SR) {
    micStatus.textContent = "Is browser mein voice recognition nahi hai. Chrome ya Android par kholein, ya order likh dein — result waisa hi milega.";
    micBtn.disabled = true; micBtn.style.opacity = .5;
  } else {
    let rec = null, listening = false;
    micBtn.addEventListener("click", () => {
      if (listening) { rec.stop(); return; }
      const lang = LANGS[sel.value];
      rec = new SR(); rec.lang = lang.speech; rec.interimResults = true; rec.continuous = false;
      rec.onstart = () => { listening = true; micBtn.classList.add("listening"); micBtn.textContent = "⏹ Sun raha hun… rokne ke liye dabayein"; micStatus.textContent = "Boliye (" + lang.label + ")…"; };
      rec.onresult = e => {
        let final = "", interim = "";
        for (const res of e.results) { if (res.isFinal) final += res[0].transcript; else interim += res[0].transcript; }
        if (final) { const ta = $("orderText"); ta.value = (ta.value ? ta.value.replace(/[, ]+$/, "") + ", " : "") + final.trim(); doParse(); }
        if (interim) micStatus.textContent = "Sun raha hun: " + interim;
      };
      rec.onerror = e => {
        micStatus.textContent = (e.error === "language-not-supported")
          ? "Is browser mein " + lang.label + " voice supported nahi hai. Order likh dein, ya Urdu/English voice try karein — list phir bhi ban jayegi."
          : "Voice mein masla aaya (" + e.error + "). Mic ki ijazat dein ya order likh dein.";
      };
      rec.onend = () => { listening = false; micBtn.classList.remove("listening"); micBtn.textContent = "🎤 Bol kar order dein"; };
      rec.start();
    });
  }

  renderPrices(); renderOrder();
  fetch(window.MODEL_URL || "js/model.json")
    .then(r => r.json())
    .then(m => { MODEL = m; doParse(); })
    .catch(() => { $("micStatus").textContent = "Model load nahi hua, page refresh karein."; });
}
document.addEventListener("DOMContentLoaded", init);
