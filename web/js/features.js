"use strict";
/* Shopkeeper features (2026-12-30): custom prices saved on this device,
   add-your-own items, thermal receipt printing (58mm/80mm POS roll),
   and udhaar khata (credit ledger). All data stays in this browser's
   localStorage — nothing is uploaded anywhere. */
(function () {
  const LS_PRICES = "nexoraVoicePrices", LS_CUSTOM = "nexoraVoiceCustomItems",
        LS_KHATA = "nexoraVoiceKhata", LS_RECEIPT = "nexoraVoiceReceiptWidth";
  const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };

  /* ---------- date + day (bill, receipt, khata, header) ---------- */
  const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const DAYS_UR = ["اتوار","پیر","منگل","بدھ","جمعرات","جمعہ","ہفتہ"];
  function dateDay(d) {
    d = d || new Date();
    return DAYS[d.getDay()] + " (" + DAYS_UR[d.getDay()] + "), " +
      d.toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" });
  }
  function dateDayTime(d) {
    d = d || new Date();
    return dateDay(d) + " · " + d.toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" });
  }
  function showToday() {
    const el = $("todayLine");
    if (el) el.textContent = "Aaj: " + dateDay();
    const bd = $("billDate");
    if (bd) bd.textContent = dateDayTime();
  }

  /* ---------- custom items: load before first render ---------- */
  const customItems = load(LS_CUSTOM, []);
  customItems.forEach(c => {
    if (!CATALOG.some(x => x.name.toLowerCase() === c.name.toLowerCase())) {
      CATALOG.push({ name: c.name, urdu: c.urdu || c.name, unit: c.unit || "piece",
                     price_pkr: c.price_pkr || 0, aliases: c.aliases || [c.name.toLowerCase()], custom: true });
      prices.push(c.price_pkr || 0);
    }
  });

  /* ---------- custom prices: apply saved, save on edit ---------- */
  function applySavedPrices() {
    const saved = load(LS_PRICES, {});
    CATALOG.forEach((c, i) => { if (saved[c.name] != null) prices[i] = saved[c.name]; });
  }
  function savePrices() {
    const out = {};
    CATALOG.forEach((c, i) => { if (prices[i] !== c.price_pkr) out[c.name] = prices[i]; });
    save(LS_PRICES, out);
  }

  /* ---------- alias scan: items the ML model was not trained on ----------
     Expanded catalogue + shopkeeper-added items are matched by name/alias
     in the typed/spoken text, with quantity/unit read from nearby words. */
  const QTY_WORDS = { ek:1, aik:1, one:1, do:2, two:2, teen:3, three:3, chaar:4, char:4, four:4,
    paanch:5, panch:5, five:5, chhe:6, six:6, saat:7, seven:7, aath:8, eight:8, nau:9, nine:9,
    das:10, ten:10, aadha:0.5, adha:0.5, half:0.5, pao:0.25, sawa:1.25, derh:1.5, dhai:2.5,
    "ایک":1, "دو":2, "تین":3, "چار":4, "پانچ":5, "چھ":6, "سات":7, "آٹھ":8, "نو":9, "دس":10, "آدھا":0.5 };
  const UNIT_WORDS = { kilo:"kg", kg:"kg", کلو:"kg", gram:"gram", گرام:"gram", liter:"liter", litre:"liter",
    لیٹر:"liter", packet:"packet", پیکٹ:"packet", darjan:"darjan", dozen:"darjan", درجن:"darjan",
    piece:"piece", adad:"piece", عدد:"piece", bottle:"bottle", بوتل:"bottle", dabba:"packet", ڈبہ:"packet" };
  function aliasScan() {
    const text = " " + $("orderText").value.toLowerCase().replace(/[,،؛۔.!?؟]/g, " ") + " ";
    const tokens = text.trim().split(/\s+/).filter(Boolean);
    CATALOG.forEach((c, itemIndex) => {
      if (current.rows.some(r => r.itemIndex === itemIndex)) return;
      const names = [c.name.toLowerCase()].concat(c.aliases || [])
        .map(a => a.toLowerCase()).filter(a => a.length > 2)
        .sort((a, b) => b.length - a.length);
      for (const alias of names) {
        const at = tokens.join(" ").indexOf(alias);
        if (at < 0) continue;
        const before = tokens.join(" ").slice(0, at).trim().split(/\s+/).filter(Boolean).slice(-3);
        let qty = null, unit = null;
        before.forEach(w => {
          if (/^\d+(\.\d+)?$/.test(w)) qty = parseFloat(w);
          else if (QTY_WORDS[w] != null) qty = QTY_WORDS[w];
          else if (UNIT_WORDS[w]) unit = UNIT_WORDS[w];
        });
        current.rows.push({ itemIndex, qty: qty == null ? 1 : qty,
                            unit: unit || c.unit, span: alias, confidence: 1 });
        current.unknown = current.unknown.filter(u => !alias.includes(u) && !u.includes(alias));
        break;
      }
    });
  }
  const origParse = doParse;
  doParse = function () { origParse(); if ($("orderText").value.trim()) { aliasScan(); renderOrder(); } };

  /* ---------- bill total helper ---------- */
  function billLines() {
    let total = 0;
    const lines = current.rows.map(r => {
      const c = CATALOG[r.itemIndex];
      const amount = r.qty * unitFactor(c.unit, r.unit) * prices[r.itemIndex];
      total += amount;
      return { name: c.name, urdu: c.urdu, qty: r.qty, unit: r.unit,
               rate: prices[r.itemIndex], baseUnit: c.unit, amount };
    });
    return { lines, total };
  }

  /* ---------- thermal receipt (58mm / 80mm POS roll) ---------- */
  function printReceipt(widthMm) {
    if (!current.rows.length) { alert("Pehle order list banayein."); return; }
    save(LS_RECEIPT, widthMm);
    const { lines, total } = billLines();
    const { shop, owner } = shopDetails();
    const now = new Date();
    const rows = lines.map(l =>
      `<div class="r-item"><span>${esc(l.name)}</span><span>${fmt(l.amount)}</span></div>` +
      `<div class="r-sub">${qtyFmt(l.qty)} ${l.unit} x ${fmt(l.rate)}/${l.baseUnit}</div>`).join("");
    $("receipt").innerHTML =
      `<div class="r-shop">${esc(shop || "Apni Dukaan")}</div>` +
      (owner ? `<div class="r-center">${esc(owner)}</div>` : "") +
      `<div class="r-center">${esc(dateDayTime(now))}</div>` +
      `<div class="r-line"></div>${rows}<div class="r-line"></div>` +
      `<div class="r-total"><span>TOTAL</span><span>${fmt(total)}</span></div>` +
      `<div class="r-center" style="margin-top:6px">Shukriya! Dobara tashreef layein.</div>` +
      `<div class="r-center r-small">Powered by Nexora AI · nexoraai.team</div>`;
    let pageStyle = $("receiptPageStyle");
    if (!pageStyle) { pageStyle = document.createElement("style"); pageStyle.id = "receiptPageStyle"; document.head.appendChild(pageStyle); }
    pageStyle.textContent = `@page { size: ${widthMm}mm auto; margin: 2mm; }`;
    document.body.classList.add("thermal");
    $("receipt").style.width = (widthMm - 4) + "mm";
    const cleanup = () => { document.body.classList.remove("thermal"); window.removeEventListener("afterprint", cleanup); };
    window.addEventListener("afterprint", cleanup);
    setTimeout(() => window.print(), 60);
    setTimeout(cleanup, 4000);
  }

  /* ---------- udhaar khata ---------- */
  let khata = load(LS_KHATA, {});
  const khataSave = () => save(LS_KHATA, khata);
  const balance = cust => cust.entries.reduce((s, e) => s + (e.type === "payment" ? -e.amount : e.amount), 0);
  let openCustomer = null;

  function renderKhata() {
    const q = ($("khataSearch").value || "").trim().toLowerCase();
    const names = Object.keys(khata).filter(n => !q || khata[n].name.toLowerCase().includes(q))
      .sort((a, b) => balance(khata[b]) - balance(khata[a]));
    $("khataList").innerHTML = names.length ? names.map(n => {
      const bal = balance(khata[n]);
      return `<button type="button" class="khata-row" data-customer="${esc(n)}">
        <span>${esc(khata[n].name)}</span>
        <b class="${bal > 0 ? "due" : "clear"}">${bal > 0 ? fmt(bal) + " udhaar" : "Hisaab saaf"}</b></button>`;
    }).join("") : '<div class="empty">Abhi koi khata nahi. Bill bana kar "Khata mein likhen" dabayein.</div>';
    document.querySelectorAll("[data-customer]").forEach(b =>
      b.addEventListener("click", () => { openCustomer = b.dataset.customer; renderKhataDetail(); }));
    renderKhataDetail();
  }
  function renderKhataDetail() {
    const box = $("khataDetail");
    if (!openCustomer || !khata[openCustomer]) { box.innerHTML = ""; return; }
    const cust = khata[openCustomer], bal = balance(cust);
    const hist = cust.entries.slice().reverse().map(e => `
      <div class="khata-entry">
        <div><b>${e.type === "payment" ? "Adaigi (payment)" : "Udhaar"}</b>
          <small>${esc(dateDayTime(new Date(e.date)))}</small>
          ${e.items && e.items.length ? `<br><small>${e.items.map(i => esc(i.name) + " " + qtyFmt(i.qty) + " " + i.unit).join(", ")}</small>` : ""}
        </div>
        <div class="khata-amt ${e.type === "payment" ? "clear" : "due"}">${e.type === "payment" ? "−" : "+"}${fmt(e.amount)}
          <button type="button" class="remove" data-del-entry="${e.id}">Hataein</button></div>
      </div>`).join("");
    box.innerHTML = `
      <div class="khata-head"><b>${esc(cust.name)}</b>
        <span class="${bal > 0 ? "due" : "clear"}">${bal > 0 ? "Baqaya: " + fmt(bal) : "Hisaab saaf hai"}</span></div>
      <div class="row" style="margin-top:10px">
        <input id="payAmount" type="number" min="0" placeholder="Adaigi ki raqam (Rs)" class="khata-input">
        <button type="button" class="btn-main" id="payBtn">Adaigi likhen</button>
        ${bal > 0 ? '<button type="button" class="btn-sample" id="payFullBtn">Poora hisaab saaf</button>' : ""}
      </div>
      <div style="margin-top:12px">${hist || '<div class="empty">Koi entry nahi.</div>'}</div>`;
    const addPayment = amt => {
      if (!(amt > 0)) { alert("Sahi raqam likhen."); return; }
      cust.entries.push({ id: Date.now() + "", date: new Date().toISOString(), type: "payment", amount: amt, items: [] });
      khataSave(); renderKhata();
    };
    $("payBtn").addEventListener("click", () => addPayment(parseFloat($("payAmount").value) || 0));
    const full = $("payFullBtn");
    if (full) full.addEventListener("click", () => addPayment(bal));
    box.querySelectorAll("[data-del-entry]").forEach(b => b.addEventListener("click", () => {
      if (!confirm("Ye entry hata dein? Hisaab badal jayega.")) return;
      cust.entries = cust.entries.filter(e => e.id !== b.dataset.delEntry);
      khataSave(); renderKhata();
    }));
  }
  function saveBillToKhata() {
    const name = $("khataName").value.trim();
    if (!current.rows.length) { alert("Pehle order list banayein."); return; }
    if (!name) { alert("Customer ka naam likhen, phir khata mein likhen."); $("khataName").focus(); return; }
    const { lines, total } = billLines();
    const key = name.toLowerCase();
    if (!khata[key]) khata[key] = { name, entries: [] };
    khata[key].entries.push({ id: Date.now() + "", date: new Date().toISOString(), type: "udhaar",
      amount: Math.round(total), items: lines.map(l => ({ name: l.name, qty: l.qty, unit: l.unit, amount: Math.round(l.amount) })) });
    khataSave();
    openCustomer = key;
    $("khataName").value = "";
    renderKhata();
    $("khataCard").scrollIntoView({ behavior: "smooth", block: "start" });
    alert(name + " ke khate mein " + fmt(total) + " udhaar likh diya gaya. Kul baqaya: " + fmt(balance(khata[key])));
  }

  /* ---------- add / delete shopkeeper items ---------- */
  function renderCustomItems() {
    const mine = CATALOG.map((c, i) => ({ c, i })).filter(x => x.c.custom);
    $("customList").innerHTML = mine.length ? mine.map(({ c, i }) =>
      `<div class="price-row"><span>${esc(c.name)} <small>/${c.unit}</small></span>
       <b>${fmt(prices[i])}</b>
       <button type="button" class="remove" data-del-item="${esc(c.name)}">Hataein</button></div>`).join("")
      : '<p class="hint">Abhi koi apni item nahi jodi.</p>';
    document.querySelectorAll("[data-del-item]").forEach(b => b.addEventListener("click", () => {
      if (!confirm('"' + b.dataset.delItem + '" hata dein?')) return;
      const idx = CATALOG.findIndex(c => c.name === b.dataset.delItem);
      if (idx >= 0) { CATALOG.splice(idx, 1); prices.splice(idx, 1); }
      save(LS_CUSTOM, load(LS_CUSTOM, []).filter(c => c.name !== b.dataset.delItem));
      current.rows = current.rows.filter(r => r.itemIndex !== idx)
        .map(r => r.itemIndex > idx ? { ...r, itemIndex: r.itemIndex - 1 } : r);
      renderPrices(); renderCustomItems(); renderOrder();
    }));
  }
  function addItem() {
    const name = $("newItemName").value.trim();
    const urdu = $("newItemUrdu").value.trim();
    const price = parseFloat($("newItemPrice").value) || 0;
    const unit = $("newItemUnit").value;
    if (!name) { alert("Item ka naam likhen (misal: Rooh Afza)."); return; }
    if (CATALOG.some(c => c.name.toLowerCase() === name.toLowerCase())) { alert("Ye item pehle se list mein hai."); return; }
    const item = { name, urdu: urdu || name, unit, price_pkr: price,
                   aliases: [name.toLowerCase()].concat(urdu ? [urdu] : []) };
    CATALOG.push({ ...item, custom: true });
    prices.push(price);
    const stored = load(LS_CUSTOM, []); stored.push(item); save(LS_CUSTOM, stored);
    $("newItemName").value = ""; $("newItemUrdu").value = ""; $("newItemPrice").value = "";
    renderPrices(); renderCustomItems(); doParse();
    alert('"' + name + '" jod diya gaya. Ab order mein "' + name.toLowerCase() + '" bolen ya likhen, list mein aa jayega.');
  }

  /* ---------- printer connection (Bluetooth thermal / system) ---------- */
  let btDevice = null, btChar = null;
  function printerStatus(msg, ok) {
    const el = $("printerStatus");
    if (el) { el.textContent = msg; el.className = "hint " + (ok ? "printer-ok" : "printer-off"); }
  }
  async function connectBluetoothPrinter() {
    if (!navigator.bluetooth) {
      printerStatus("Is browser/device mein Web Bluetooth nahi hai (iPhone Safari mein nahi hota). Koi baat nahi: printer ko phone/laptop ki Settings se connect karke neeche wale Receipt Print button se print karein — wohi sab se pakka tareeqa hai.", false);
      return;
    }
    try {
      printerStatus("Printer dhund rahe hain… list mein apna thermal printer chunein.", false);
      btDevice = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: [0x18f0, 0xff00, 0xffe0, 0xae30,
          "000018f0-0000-1000-8000-00805f9b34fb", "e7810a71-73ae-499d-8c15-faa9aef0c3f2"]
      });
      btDevice.addEventListener("gattserverdisconnected", () => {
        btChar = null;
        printerStatus("Bluetooth printer disconnect ho gaya. Dobara Connect dabayein, ya Receipt Print (system printer) istemal karein.", false);
      });
      const server = await btDevice.gatt.connect();
      const services = await server.getPrimaryServices();
      for (const svc of services) {
        const chars = await svc.getCharacteristics();
        const w = chars.find(c => c.properties.write || c.properties.writeWithoutResponse);
        if (w) { btChar = w; break; }
      }
      if (!btChar) throw new Error("writable characteristic not found");
      printerStatus("Connected: " + (btDevice.name || "Bluetooth printer") + " — ab 'Bluetooth Printer par Receipt' dabayein.", true);
    } catch (e) {
      btChar = null;
      printerStatus("Bluetooth connect nahi hua (" + (e && e.name ? e.name : "error") + "). Printer ON karke phone ki Bluetooth settings se pehle pair karein, phir dobara try karein. Ya Receipt Print button se system printer par print karein — woh hamesha chalta hai.", false);
    }
  }
  async function printReceiptBluetooth() {
    if (!current.rows.length) { alert("Pehle order list banayein."); return; }
    if (!btChar) { alert("Pehle 'Bluetooth Printer Connect' dabakar printer connect karein."); return; }
    const { lines, total } = billLines();
    const { shop, owner } = shopDetails();
    const enc = new TextEncoder();
    const parts = [];
    const push = t => parts.push(enc.encode(t));
    push("\x1b\x40\x1b\x61\x01\x1b\x45\x01" + (shop || "Apni Dukaan") + "\n\x1b\x45\x00");
    if (owner) push(owner + "\n");
    push(dateDayTime() + "\n--------------------------------\n\x1b\x61\x00");
    lines.forEach(l => {
      push(l.name + "  " + fmt(l.amount) + "\n");
      push("  " + qtyFmt(l.qty) + " " + l.unit + " x " + fmt(l.rate) + "/" + l.baseUnit + "\n");
    });
    push("--------------------------------\n\x1b\x45\x01TOTAL  " + fmt(total) + "\x1b\x45\x00\n");
    push("\x1b\x61\x01Shukriya! Dobara tashreef layein.\nPowered by Nexora AI\n\n\n\x1d\x56\x00");
    try {
      for (const part of parts) {
        for (let i = 0; i < part.length; i += 180) {
          const chunk = part.slice(i, i + 180);
          if (btChar.properties.writeWithoutResponse) await btChar.writeValueWithoutResponse(chunk);
          else await btChar.writeValue(chunk);
        }
      }
      printerStatus("Receipt Bluetooth printer par bhej di gayi: " + (btDevice.name || "printer"), true);
    } catch (e) {
      printerStatus("Bluetooth print nahi hua. Printer check karke dobara try karein, ya Receipt Print (system printer) istemal karein.", false);
    }
  }

  /* ---------- wire up ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    applySavedPrices();
    renderPrices(); renderOrder(); renderCustomItems(); renderKhata();
    $("priceList").addEventListener("input", savePrices);
    $("resetPricesBtn").addEventListener("click", () => {
      if (!confirm("Saare rate asal (default) par wapas kar dein?")) return;
      try { localStorage.removeItem(LS_PRICES); } catch (e) { /* ignore */ }
      CATALOG.forEach((c, i) => prices[i] = c.price_pkr);
      renderPrices(); renderOrder();
    });
    $("addItemBtn").addEventListener("click", addItem);
    $("receipt58Btn").addEventListener("click", () => printReceipt(58));
    $("receipt80Btn").addEventListener("click", () => printReceipt(80));
    $("khataSaveBtn").addEventListener("click", saveBillToKhata);
    $("khataSearch").addEventListener("input", renderKhata);
    $("btConnectBtn").addEventListener("click", connectBluetoothPrinter);
    $("btPrintBtn").addEventListener("click", printReceiptBluetooth);
    $("sysPrintBtn").addEventListener("click", () => printReceipt(load(LS_RECEIPT, 80)));
    showToday();
    setInterval(showToday, 60000);
    if (!navigator.bluetooth) printerStatus("Status: Bluetooth direct connect is browser mein available nahi. Printer ko phone/laptop se connect karke Receipt Print dabayein.", false);
  });
})();
