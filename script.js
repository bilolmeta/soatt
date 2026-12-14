"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = (n, l = 2) => String(n).padStart(l, "0");

/* ===================== BO'LIMLAR (TABLAR) ===================== */
function showTab(name) {
  if (!["soat", "sekundomer", "taymer"].includes(name)) name = "soat";
  $$(".tab").forEach(t => {
    const on = t.dataset.tab === name;
    t.classList.toggle("active", on);
    t.setAttribute("aria-selected", String(on));
  });
  $$(".panel").forEach(p => { p.hidden = p.id !== "p-" + name; });
  if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
}
$$(".tab").forEach(t => t.addEventListener("click", () => showTab(t.dataset.tab)));
window.addEventListener("hashchange", () => showTab(location.hash.slice(1)));

/* ===================== SOAT (O'ZBEKISTON VAQTI) ===================== */
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const DAYS = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

const tzFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Tashkent", hourCycle: "h23",
  year: "numeric", month: "numeric", day: "numeric",
  hour: "numeric", minute: "numeric", second: "numeric"
});
function tashkentNow() {
  const o = {};
  tzFormat.formatToParts(new Date()).forEach(p => { if (p.type !== "literal") o[p.type] = parseInt(p.value, 10); });
  o.hour = o.hour % 24;
  o.weekday = new Date(Date.UTC(o.year, o.month - 1, o.day)).getUTCDay();
  return o;
}

/* Analog soat belgilari */
(function drawTicks() {
  let html = "";
  for (let i = 0; i < 60; i++) {
    const big = i % 5 === 0, len = big ? 10 : 5, a = (i * 6 * Math.PI) / 180;
    const r1 = 96, r2 = r1 - len;
    html += `<line class="tick${big ? " big-t" : ""}" x1="${(Math.sin(a) * r1).toFixed(2)}" y1="${(-Math.cos(a) * r1).toFixed(2)}" x2="${(Math.sin(a) * r2).toFixed(2)}" y2="${(-Math.cos(a) * r2).toFixed(2)}"/>`;
  }
  $("#ticks").innerHTML = html;
})();

function dayPart(h) {
  if (h < 5) return "Tun";
  if (h < 12) return "Xayrli tong";
  if (h < 17) return "Xayrli kun";
  if (h < 22) return "Xayrli kech";
  return "Xayrli tun";
}
let lastSec = -1;
function renderClock() {
  const t = tashkentNow();
  if (t.second === lastSec) return;
  lastSec = t.second;
  $("#clock-time").textContent = `${pad(t.hour)}:${pad(t.minute)}:${pad(t.second)}`;
  $("#clock-date").textContent = `${t.day}-${MONTHS[t.month - 1]}, ${t.year}-yil, ${DAYS[t.weekday]}`;
  $("#day-part").textContent = dayPart(t.hour);
  $("#s-hand").setAttribute("transform", `rotate(${t.second * 6})`);
  $("#m-hand").setAttribute("transform", `rotate(${t.minute * 6 + t.second * 0.1})`);
  $("#h-hand").setAttribute("transform", `rotate(${(t.hour % 12) * 30 + t.minute * 0.5})`);
}
renderClock();
setInterval(renderClock, 200);

/* ===================== SEKUNDOMER ===================== */
const sw = { running: false, start: 0, elapsed: 0, raf: 0, laps: [], lastTotal: 0 };
const swDisplay = $("#sw-display"), swToggle = $("#sw-toggle"), swLap = $("#sw-lap");

function fmtSW(ms) {
  const c = Math.floor(ms / 10) % 100, s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60000) % 60, h = Math.floor(ms / 3600000);
  return (h ? pad(h) + ":" : "") + `${pad(m)}:${pad(s)}.${pad(c)}`;
}
const swNow = () => sw.elapsed + (sw.running ? performance.now() - sw.start : 0);
function swTick() {
  swDisplay.textContent = fmtSW(swNow());
  if (sw.running) sw.raf = requestAnimationFrame(swTick);
}
function swSetButtons() {
  swToggle.textContent = sw.running ? "To‘xtatish" : (sw.elapsed > 0 ? "Davom ettirish" : "Boshlash");
  swToggle.classList.toggle("stop", sw.running);
  swLap.disabled = !sw.running;
}
swToggle.addEventListener("click", () => {
  if (sw.running) {
    sw.elapsed = swNow();
    sw.running = false;
    cancelAnimationFrame(sw.raf);
  } else {
    sw.start = performance.now();
    sw.running = true;
    swTick();
  }
  swSetButtons();
  swDisplay.textContent = fmtSW(swNow());
});
swLap.addEventListener("click", () => {
  if (!sw.running) return;
  const total = swNow();
  sw.laps.push({ split: total - sw.lastTotal, total });
  sw.lastTotal = total;
  renderLaps();
});
$("#sw-reset").addEventListener("click", () => {
  sw.running = false;
  cancelAnimationFrame(sw.raf);
  sw.elapsed = 0; sw.lastTotal = 0; sw.laps = [];
  swDisplay.textContent = fmtSW(0);
  renderLaps();
  swSetButtons();
});
function renderLaps() {
  const table = $("#laps-table"), body = $("#laps");
  table.hidden = sw.laps.length === 0;
  $("#laps-hint").hidden = sw.laps.length > 0;
  let best = -1, worst = -1;
  if (sw.laps.length >= 2) {
    const splits = sw.laps.map(l => l.split);
    best = splits.indexOf(Math.min(...splits));
    worst = splits.indexOf(Math.max(...splits));
  }
  body.innerHTML = sw.laps.map((l, i) =>
    `<tr class="${i === best ? "best" : i === worst ? "worst" : ""}"><td>${i + 1}</td><td>${fmtSW(l.split)}</td><td>${fmtSW(l.total)}</td></tr>`
  ).reverse().join("");
}
swSetButtons();

/* ===================== TAYMER ===================== */
const CIRC = 2 * Math.PI * 90;
const tm = { running: false, endAt: 0, total: 0, remaining: 0, timer: 0, audio: null };
const inH = $("#in-h"), inM = $("#in-m"), inS = $("#in-s");
const tmDisplay = $("#tm-display"), tmMsg = $("#tm-msg"), tmToggle = $("#tm-toggle");
const tmCard = $("#timer-card"), ring = $("#ring-fg"), inputsBox = $("#tm-inputs");
ring.style.strokeDasharray = CIRC.toFixed(2);

function clampInput(el, max) {
  let v = parseInt(el.value, 10);
  if (isNaN(v) || v < 0) v = 0;
  if (v > max) v = max;
  el.value = v;
  return v;
}
const readInputs = () => clampInput(inH, 99) * 3600 + clampInput(inM, 59) * 60 + clampInput(inS, 59);
function fmtTM(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}
function setRing(frac) { ring.style.strokeDashoffset = (CIRC * (1 - frac)).toFixed(2); }
function showIdle() {
  const sec = readInputs();
  tmDisplay.textContent = fmtTM(sec);
  setRing(1);
  tmMsg.textContent = sec > 0 ? "Boshlashga tayyor" : "Vaqtni tanlang";
}
[inH, inM, inS].forEach(el => {
  el.addEventListener("input", () => { if (!tm.running && tm.remaining === 0) showIdle(); });
  el.addEventListener("change", () => { if (!tm.running && tm.remaining === 0) showIdle(); });
});
$("#presets").addEventListener("click", e => {
  const c = e.target.closest(".chip");
  if (!c || tm.running) return;
  resetTimer();
  const sec = parseInt(c.dataset.sec, 10);
  inH.value = Math.floor(sec / 3600);
  inM.value = Math.floor((sec % 3600) / 60);
  inS.value = sec % 60;
  showIdle();
});

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    tm.audio = tm.audio || new Ctx();
    const ctx = tm.audio;
    if (ctx.state === "suspended") ctx.resume();
    for (let i = 0; i < 4; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = 880;
      o.connect(g); g.connect(ctx.destination);
      const t0 = ctx.currentTime + i * 0.45;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.3);
      o.start(t0); o.stop(t0 + 0.32);
    }
  } catch (err) { /* ovoz ishlamasa ham taymer ishlayveradi */ }
}
function tmTick() {
  const left = Math.max(0, tm.endAt - Date.now());
  tm.remaining = left;
  const sec = Math.ceil(left / 1000);
  tmDisplay.textContent = fmtTM(sec);
  setRing(tm.total ? left / tm.total : 0);
  document.title = `${fmtTM(sec)} — Taymer`;
  if (left <= 0) finishTimer();
}
function finishTimer() {
  clearInterval(tm.timer);
  tm.running = false; tm.remaining = 0;
  tmCard.classList.add("done");
  tmDisplay.textContent = "00:00:00";
  tmMsg.textContent = "Vaqt tugadi!";
  document.title = "Vaqt tugadi! — Taymer";
  inputsBox.classList.remove("locked");
  tmToggle.textContent = "Qayta boshlash";
  tmToggle.classList.remove("stop");
  tm.finished = true;
  beep();
}
function resetTimer() {
  clearInterval(tm.timer);
  tm.running = false; tm.remaining = 0; tm.finished = false;
  tmCard.classList.remove("done");
  inputsBox.classList.remove("locked");
  tmToggle.textContent = "Boshlash";
  tmToggle.classList.remove("stop");
  document.title = "Soat — O‘zbekiston vaqti, sekundomer va taymer";
  showIdle();
}
tmToggle.addEventListener("click", () => {
  if (tm.running) {                      /* pauza */
    tm.remaining = Math.max(0, tm.endAt - Date.now());
    clearInterval(tm.timer);
    tm.running = false;
    tmToggle.textContent = "Davom ettirish";
    tmToggle.classList.remove("stop");
    tmMsg.textContent = "Pauza";
    return;
  }
  if (tm.finished) resetTimer();
  /* ovoz uchun AudioContext'ni foydalanuvchi bosishi bilan tayyorlaymiz */
  try { const C = window.AudioContext || window.webkitAudioContext; if (C) { tm.audio = tm.audio || new C(); tm.audio.resume(); } } catch (e) {}
  if (tm.remaining <= 0) {               /* yangi boshlash */
    const sec = readInputs();
    if (sec <= 0) { tmMsg.textContent = "Avval vaqtni kiriting"; return; }
    tm.total = sec * 1000;
    tm.remaining = tm.total;
  }
  tm.endAt = Date.now() + tm.remaining;
  tm.running = true;
  inputsBox.classList.add("locked");
  tmToggle.textContent = "Pauza";
  tmToggle.classList.add("stop");
  tmMsg.textContent = "Taymer ishlayapti";
  clearInterval(tm.timer);
  tm.timer = setInterval(tmTick, 100);
  tmTick();
});
$("#tm-reset").addEventListener("click", resetTimer);
showIdle();

/* ===================== BOSHLANISH ===================== */
showTab(location.hash.slice(1));