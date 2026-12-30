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
    out.innerHTML = '<div class="empty">Abhi koi order nahi. Upar bolen ya likhen, list yahan ban jayegi.</div>';
  } else {
    let total = 0;
    const trs = current.rows.map((r, idx) => {
      const c = CATALOG[r.itemIndex];
      const amount = r.qty * unitFactor(c.unit, r.unit) * prices[r.itemIndex];
      total += amount;
      return `<tr><td><b>${c.name}</b><br><small>${c.urdu}</small></td><td class="num">${qtyFmt(r.qty)} ${r.unit}</td><td class="num">${fmt(prices[r.itemIndex])}/${c.unit}</td><td class="num"><b>${fmt(amount)}</b></td><td class="no-print"><button type="button" class="remove" data-remove="${idx}">Hataein</button></td></tr>`;
    }).join("");
    out.innerHTML = `<table><thead><tr><th>Item</th><th class="num">Miqdaar</th><th class="num">Rate</th><th class="num">Raqam</th><th class="no-print"></th></tr></thead><tbody>${trs}</tbody></table>
    <div class="total"><span>Total</span><span>${fmt(total)}</span></div>`;
    document.querySelectorAll("[data-remove]").forEach(b => b.addEventListener("click", () => {
      current.rows.splice(+b.dataset.remove, 1); renderOrder();
    }));
  }
  $("unknownOut").innerHTML = current.unknown.length ?
    `<div class="unknown"><b>Rate confirm karein:</b> ye cheezein rate list mein nahi mili, dukaan daar se rate pooch lein — ${current.unknown.map(u => "“" + esc(u) + "”").join(", ")}</div>` : "";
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
    $("micStatus").textContent = "Zuban: " + LANGS[k].label + " — ab bolen ya likhen.";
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
      micBtn.textContent = on ? "🎤 Sun raha hun…" : "🎤 Bol kar order dein";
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
        micStatus.innerHTML = '<span class="live-dot"></span>Sun raha hun (' + lang.label + ") — saara order araam se bolte jayein, khatam ho to “Bas, ho gaya” dabayein.";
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
        micStatus.innerHTML = '<span class="live-dot"></span>Sun raha hun…' +
          (interim ? " <i>" + esc(interim.trim()) + "</i>" : " bolte jayein, khatam ho to “Bas, ho gaya” dabayein.");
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
      micStatus.textContent = current.rows.length
        ? "Ho gaya! Order list tayyar hai — neechay bill dekh lein, WhatsApp ya print kar sakte hain."
        : "Ho gaya, lekin order samajh nahi aaya. Dobara bolen ya likh dein.";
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
