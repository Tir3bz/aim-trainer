// Lyd: baggrundsmusik, menulyde og lyde til begivenheder, med hver sin lydstyrke i Settings.
// Musikken laves af browseren mens man spiller (ingen lydfiler): en mørk, elektronisk loop i a-mol.
//   - I menuerne spiller kun et roligt tæppe af synth og en blød arpeggio.
//   - Når man spiller, kommer bas og trommer med.
//   - Når man pauser, bliver musikken dæmpet og lyder, som om den kommer fra et andet rum.
// Alle effektlyde fra spil.js går gennem en "effekt-kanal", så de kan skrues op og ned for sig selv.

if (indst.musik === undefined) indst.musik = 55;
if (indst.effekter === undefined) indst.effekter = 100;
if (indst.uiLyd === undefined) indst.uiLyd = 70;
gemIndst();

const LYD = { k: null, effekt: null, musik: null, musikFilter: null, ui: null, rum: null, ekko: null };

// Kanalerne laves første gang, der skal spilles en lyd (browseren tillader først lyd efter et klik)
function lydKanaler() {
  const k = lydKontekst();
  if (LYD.k === k) return LYD;
  LYD.k = k;
  // En "limiter" til sidst, så mange lyde på én gang ikke skratter
  const limiter = k.createDynamicsCompressor();
  limiter.threshold.value = -6;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.15;
  limiter.connect(k.destination);

  LYD.effekt = k.createGain();
  LYD.effekt.connect(limiter);
  LYD.ui = k.createGain();
  LYD.ui.connect(limiter);

  // Rumklang: lavet af støj der dør langsomt ud (som en stor betonhal)
  LYD.rum = k.createConvolver();
  const len = Math.floor(k.sampleRate * 2.6);
  const ir = k.createBuffer(2, len, k.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  LYD.rum.buffer = ir;
  const rumGain = k.createGain();
  rumGain.gain.value = 0.35;
  LYD.rum.connect(rumGain).connect(limiter);

  // Musikken: egen kanal med et filter (bruges til at dæmpe den i pausemenuen)
  LYD.musik = k.createGain();
  LYD.musikFilter = k.createBiquadFilter();
  LYD.musikFilter.type = "lowpass";
  LYD.musikFilter.frequency.value = 18000;
  LYD.musik.connect(LYD.musikFilter).connect(limiter);
  const musikRum = k.createGain();
  musikRum.gain.value = 0.6;
  LYD.musikFilter.connect(musikRum).connect(LYD.rum);

  // Ekko til arpeggioen (to "taps", der bliver svagere)
  LYD.ekko = k.createDelay(1);
  LYD.ekko.delayTime.value = 60 / MUSIK_BPM * 0.75;
  const tilbage = k.createGain();
  tilbage.gain.value = 0.38;
  const ekkoFilter = k.createBiquadFilter();
  ekkoFilter.type = "lowpass";
  ekkoFilter.frequency.value = 2600;
  LYD.ekko.connect(ekkoFilter).connect(tilbage).connect(LYD.ekko);
  ekkoFilter.connect(LYD.musik);

  saetLydstyrker();
  return LYD;
}

function saetLydstyrker() {
  if (!LYD.k) return;
  const t = LYD.k.currentTime;
  // tone() og stoej() ganger allerede med den samlede lydstyrke, så effekt-kanalen tager kun "Effects"
  LYD.effekt.gain.setTargetAtTime(indst.effekter / 100, t, 0.05);
  LYD.ui.gain.setTargetAtTime((indst.lyd / 100) * (indst.uiLyd / 100), t, 0.05);
  LYD.musik.gain.setTargetAtTime((indst.lyd / 100) * (indst.musik / 100) * 0.42, t, 0.3);
}

// Alle effektlyde fra spil.js (tone og stoej) sendes nu gennem effekt-kanalen
lydUd = () => lydKanaler().effekt;

// ---------- Små lyde til menuer og knapper ----------
function uiTone(frek, varighed, styrke, type = "sine", slutFrek = frek, forsinkelse = 0, rum = 0.25) {
  if (!indst.lyd || !indst.uiLyd) return;
  const { k, ui } = lydKanaler();
  const t = k.currentTime + forsinkelse;
  const o = k.createOscillator();
  const g = k.createGain();
  o.type = type;
  o.frequency.setValueAtTime(frek, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, slutFrek), t + varighed);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrke, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + varighed);
  o.connect(g).connect(ui);
  if (rum) { const r = k.createGain(); r.gain.value = rum; g.connect(r).connect(LYD.rum); }
  o.start(t);
  o.stop(t + varighed + 0.02);
}
function uiSus(varighed, fra, til, styrke, forsinkelse = 0) {
  if (!indst.lyd || !indst.uiLyd) return;
  const { k, ui } = lydKanaler();
  const t = k.currentTime + forsinkelse;
  if (!stoejBuffer) stoej(0.001, 1000, 0); // laver støj-bufferen i spil.js
  if (!stoejBuffer) return;
  const kilde = k.createBufferSource();
  kilde.buffer = stoejBuffer;
  kilde.loop = true;
  const f = k.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(fra, t);
  f.frequency.exponentialRampToValueAtTime(til, t + varighed);
  const g = k.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(styrke, t + varighed * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + varighed);
  kilde.connect(f).connect(g).connect(ui);
  const r = k.createGain(); r.gain.value = 0.3; g.connect(r).connect(LYD.rum);
  kilde.start(t, Math.random() * 0.5);
  kilde.stop(t + varighed + 0.05);
}

const uiLyd = {
  hover: () => uiTone(2400, 0.035, 0.05, "sine", 2600, 0, 0.1),
  klik: () => { uiTone(1200, 0.06, 0.12, "triangle", 900); uiTone(1800, 0.08, 0.06, "sine", 1800, 0.035); },
  vaelg: () => { uiTone(440, 0.25, 0.1, "triangle", 440); uiTone(660, 0.3, 0.08, "triangle", 660, 0.06); uiTone(880, 0.45, 0.07, "sine", 880, 0.12); uiSus(0.45, 400, 3000, 0.12); },
  ind: () => uiSus(0.35, 600, 2400, 0.08),
  ud: () => uiSus(0.3, 2200, 500, 0.06),
  tik: () => uiTone(3000, 0.02, 0.04, "square", 3000, 0, 0),
  til: () => { uiTone(700, 0.07, 0.1, "triangle", 1000); },
  fra: () => { uiTone(700, 0.07, 0.1, "triangle", 480); }
};

// Hover- og klik-lyde på alle knapper (også dem der kommer til senere, fx level-kortene)
let sidstHover = null;
document.addEventListener("pointerover", (e) => {
  const knap = e.target.closest("button, .mode, .level-kort, kbd");
  if (!knap || knap === sidstHover) return;
  sidstHover = knap;
  if (knap.matches("button, .mode, .level-kort")) uiLyd.hover();
});
document.addEventListener("pointerout", (e) => { if (!e.relatedTarget || !sidstHover || !sidstHover.contains(e.relatedTarget)) sidstHover = null; });
document.addEventListener("click", (e) => {
  const knap = e.target.closest("button");
  if (!knap) return;
  if (knap.matches(".mode, .level-kort, [data-tilstand]")) uiLyd.vaelg();
  else uiLyd.klik();
}, true);
// Skyderne tikker, når man trækker i dem
document.addEventListener("input", (e) => { if (e.target.matches('input[type="range"]')) uiLyd.tik(); });
document.addEventListener("change", (e) => { if (e.target.matches('input[type="checkbox"]')) (e.target.checked ? uiLyd.til : uiLyd.fra)(); });

// ---------- Baggrundsmusikken ----------
const MUSIK_BPM = 96;
const SEKSTENDEL = 60 / MUSIK_BPM / 4;
// Akkorderne (i - VI - III - VII i a-mol): Am, F, C, G. Hver varer 2 takter.
const AKKORDER = [
  { bas: 45, toner: [57, 60, 64, 69] },  // Am
  { bas: 41, toner: [53, 57, 60, 65] },  // F
  { bas: 48, toner: [55, 60, 64, 67] },  // C
  { bas: 43, toner: [55, 59, 62, 67] }   // G
];
const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
// Arpeggio-mønster (hvilken tone i akkorden for hver sekstendel, -1 = pause)
const ARP = [0, 2, 1, 3, 2, 1, 3, 2, 0, 2, 1, 3, 2, 3, 1, -1];
// Trommer: K = stortromme, S = lilletromme, h = hi-hat
const TROMMER = "K.h.S.hKK.h.S.hh";
const BAS = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 0];

const musik = {
  korer: false,
  naeste: 0,      // tidspunktet for den næste sekstendel
  trin: 0,        // hvilken sekstendel vi er nået til (0 → 128 = 8 takter)
  styrke: 0,      // 0 = menu (kun tæppe og arpeggio), 1 = i spillet (bas og trommer med)
  maalStyrke: 0,
  pause: false
};

function musikStart() {
  if (musik.korer || !indst.lyd) return;
  const { k } = lydKanaler();
  musik.korer = true;
  musik.naeste = k.currentTime + 0.1;
  musik.trin = 0;
}

// Et synth-tæppe: to skæve savtakker gennem et blødt filter, langsom ind og ud
function musikTaeppe(t, toner, varighed) {
  const { k, musik: ud } = LYD;
  const g = k.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.05, t + varighed * 0.3);
  g.gain.setValueAtTime(0.05, t + varighed * 0.75);
  g.gain.linearRampToValueAtTime(0.0001, t + varighed + 0.6);
  const f = k.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(500, t);
  f.frequency.linearRampToValueAtTime(1400, t + varighed * 0.5);
  f.frequency.linearRampToValueAtTime(600, t + varighed);
  f.Q.value = 2;
  f.connect(g).connect(ud);
  for (const n of toner) {
    for (const skaev of [-7, 7]) {
      const o = k.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = hz(n - 12);
      o.detune.value = skaev;
      o.connect(f);
      o.start(t);
      o.stop(t + varighed + 0.7);
    }
  }
}

function musikNode(t, n, varighed, styrke, type, filterFrek, tilEkko) {
  const { k, musik: ud } = LYD;
  const o = k.createOscillator();
  o.type = type;
  o.frequency.value = hz(n);
  const f = k.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(filterFrek, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(200, filterFrek * 0.25), t + varighed);
  const g = k.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrke, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + varighed);
  o.connect(f).connect(g).connect(ud);
  if (tilEkko) g.connect(LYD.ekko);
  o.start(t);
  o.stop(t + varighed + 0.05);
}

function musikTromme(t, slags, styrke) {
  const { k, musik: ud } = LYD;
  if (slags === "K") {
    const o = k.createOscillator();
    const g = k.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.55 * styrke, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
    o.connect(g).connect(ud);
    o.start(t);
    o.stop(t + 0.35);
    return;
  }
  if (!stoejBuffer) return;
  const kilde = k.createBufferSource();
  kilde.buffer = stoejBuffer;
  const f = k.createBiquadFilter();
  const g = k.createGain();
  const lang = slags === "S" ? 0.18 : 0.04;
  if (slags === "S") { f.type = "bandpass"; f.frequency.value = 1800; f.Q.value = 0.8; }
  else { f.type = "highpass"; f.frequency.value = 7500; }
  g.gain.setValueAtTime((slags === "S" ? 0.22 : 0.07) * styrke, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + lang);
  kilde.connect(f).connect(g).connect(ud);
  if (slags === "S") { const r = k.createGain(); r.gain.value = 0.5; g.connect(r).connect(LYD.rum); musikNode(t, 50, 0.08, 0.06 * styrke, "triangle", 2000, false); }
  kilde.start(t, Math.random() * 0.5);
  kilde.stop(t + lang + 0.02);
}

// Planlægger de næste toner lidt ude i fremtiden (så musikken ikke hakker, selvom spillet har travlt)
setInterval(() => {
  if (!musik.korer || !LYD.k) return;
  const k = LYD.k;
  if (k.state !== "running") { musik.naeste = k.currentTime + 0.1; return; }
  if (musik.naeste < k.currentTime - 0.5) musik.naeste = k.currentTime + 0.05; // fanen har været skjult
  while (musik.naeste < k.currentTime + 0.15) {
    const t = musik.naeste, i = musik.trin % 16, takt = Math.floor(musik.trin / 16);
    const akkord = AKKORDER[Math.floor(takt / 2) % AKKORDER.length];
    // Styrken glider mod målet (menu → spil), én sekstendel ad gangen
    musik.styrke += (musik.maalStyrke - musik.styrke) * 0.06;
    const s = musik.styrke;
    if (i === 0 && takt % 2 === 0) musikTaeppe(t, akkord.toner.slice(0, 3), SEKSTENDEL * 32);
    // Arpeggioen: blød i menuen, lysere og skarpere i spillet
    const a = ARP[i];
    if (a >= 0) musikNode(t, akkord.toner[a] + 12, SEKSTENDEL * 1.6, 0.035 + s * 0.015, s > 0.5 ? "square" : "triangle", 1800 + s * 2400, true);
    // Bassen og trommerne kommer med, når man spiller
    if (s > 0.05) {
      if (BAS[i]) musikNode(t, akkord.bas - 12 + (i === 13 ? 12 : 0), SEKSTENDEL * 1.8, 0.16 * s, "sawtooth", 420 + s * 300, false);
      const tr = TROMMER[i];
      if (tr !== "." && !(takt % 8 === 7 && i >= 12 && tr === "h")) musikTromme(t, tr, s);
      // En lille tromme-fill hver 8. takt
      if (takt % 8 === 7 && i >= 12) musikTromme(t, "S", s * (0.5 + (i - 12) * 0.15));
    }
    musik.naeste += SEKSTENDEL;
    musik.trin = (musik.trin + 1) % 128;
  }
}, 30);

// Musikken skal i gang ved første klik eller tast (browseren tillader ikke lyd før)
for (const h of ["pointerdown", "keydown"]) addEventListener(h, () => { if (indst.lyd) musikStart(); }, { capture: true });

// ---------- Begivenheder: skærmskift, start, slut, rekord ----------
const visSkaermUdenLyd = visSkaerm;
let skaermFoer = "start";
visSkaerm = function (navn) {
  visSkaermUdenLyd(navn);
  if (navn !== skaermFoer) {
    if (navn === "slut") slutLyd(!$("nyRekord").hidden);
    else if (navn) uiLyd.ind();
    else uiLyd.ud();
  }
  skaermFoer = navn;
  opdaterMusikTilstand();
};

function slutLyd(rekord) {
  // Slutningen: en akkord der falder ned, og ved ny rekord en fanfare
  if (rekord) {
    [72, 76, 79, 84].forEach((n, i) => uiTone(hz(n), 0.5, 0.11, "triangle", hz(n), i * 0.09, 0.5));
    uiTone(hz(88), 1.2, 0.08, "sine", hz(88), 0.4, 0.6);
    uiSus(0.9, 500, 6000, 0.1, 0.05);
  } else {
    [69, 64, 60, 57].forEach((n, i) => uiTone(hz(n), 0.6, 0.09, "triangle", hz(n), i * 0.1, 0.5));
  }
}

// Musikken følger med i hvad der sker: menu, spil eller pause
function opdaterMusikTilstand() {
  const iSpil = spiller && laast;
  musik.maalStyrke = iSpil ? 1 : 0;
  musik.pause = spiller && !laast;
  if (LYD.musikFilter) LYD.musikFilter.frequency.setTargetAtTime(musik.pause ? 650 : 18000, LYD.k.currentTime, 0.25);
}
document.addEventListener("pointerlockchange", () => setTimeout(opdaterMusikTilstand, 0));
setInterval(opdaterMusikTilstand, 500);

// Streaks: et stigende "swoosh" ved 5, 10, 15 ... træffere i træk
const visStreakUdenLyd = visStreak;
visStreak = function () {
  visStreakUdenLyd();
  if (streak % 5 === 0) {
    uiSus(0.5, 600, 5000, 0.09);
    uiTone(hz(76 + Math.min(12, streak / 5 * 2)), 0.35, 0.07, "triangle", hz(88), 0.05, 0.4);
  }
};

// ---------- Settings: musik, effekter, menulyde og grafik ----------
for (const [navn, vis] of [["musik", (v) => v + "%"], ["effekter", (v) => v + "%"], ["uiLyd", (v) => v + "%"]]) {
  const input = $(navn);
  if (!input) continue;
  input.value = indst[navn];
  $(navn + "Vis").textContent = vis(+indst[navn]);
  input.addEventListener("input", () => {
    indst[navn] = +input.value;
    $(navn + "Vis").textContent = vis(indst[navn]);
    saetLydstyrker();
    gemIndst();
  });
}
$("effekter") && $("effekter").addEventListener("change", () => lyd.ramt());
// Den samlede lydstyrke styrer også musik og menulyde
$("lyd").addEventListener("input", () => { saetLydstyrker(); if (indst.lyd && !musik.korer) musikStart(); });

const grafikKnapper = document.querySelectorAll("#grafikValg button");
function visGrafikValg() { grafikKnapper.forEach((b) => b.classList.toggle("valgt", b.dataset.grafik === indst.grafik)); }
grafikKnapper.forEach((b) => b.addEventListener("click", () => {
  indst.grafik = b.dataset.grafik;
  gemIndst();
  visGrafikValg();
  if (typeof visGrafikKlasse === "function") visGrafikKlasse();
}));
visGrafikValg();

// ---------- Ægte skudlyde ----------
// Et rigtigt skud er flere lyde oven i hinanden:
//   1) knaldet: et meget kort, skarpt smæld (kuglen bryder lydmuren og krudtet eksploderer)
//   2) braget: en dybere, kort sky af støj, der hurtigt bliver mørkere
//   3) trykket: et dybt "dunk" i bassen, som man mærker mere end hører
//   4) mekanikken: slæden eller bundstykket klikker, haglgeværet pumpes, snigskytteriflen lades om
//   5) ekkoet: lyden kaster tilbage fra væggene i hallen og dør langsomt ud
// Det hele sendes gennem en lille "forvrængning", så det får punch, og hvert skud er en anelse forskelligt.
const SKUD_PROFILER = {
  //          knald (højpas Hz, tid, styrke) · brag (lavpas Hz, tid, styrke) · tryk (Hz, tid, styrke) · ekko · mekanik
  ak:       { knaldHP: 1800, knaldT: 0.035, knald: 0.9, bragLP: 1900, bragT: 0.2,  brag: 0.85, trykF: 110, trykT: 0.12, tryk: 0.7,  rum: 0.55, ekko: 0.32, mek: "bolt" },
  m4:       { knaldHP: 2400, knaldT: 0.03,  knald: 0.95, bragLP: 2300, bragT: 0.16, brag: 0.75, trykF: 120, trykT: 0.1,  tryk: 0.6,  rum: 0.5,  ekko: 0.3,  mek: "bolt" },
  pistol:   { knaldHP: 2600, knaldT: 0.025, knald: 0.85, bragLP: 2600, bragT: 0.13, brag: 0.6,  trykF: 140, trykT: 0.08, tryk: 0.45, rum: 0.45, ekko: 0.26, mek: "slaede" },
  revolver: { knaldHP: 1500, knaldT: 0.045, knald: 1.0,  bragLP: 1500, bragT: 0.32, brag: 1.0,  trykF: 90,  trykT: 0.18, tryk: 0.85, rum: 0.7,  ekko: 0.42, mek: "hane" },
  sniper:   { knaldHP: 1300, knaldT: 0.06,  knald: 1.0,  bragLP: 1200, bragT: 0.45, brag: 1.0,  trykF: 70,  trykT: 0.25, tryk: 1.0,  rum: 0.9,  ekko: 0.55, mek: "bundstykke" },
  shotgun:  { knaldHP: 900,  knaldT: 0.05,  knald: 0.9,  bragLP: 1000, bragT: 0.4,  brag: 1.1,  trykF: 65,  trykT: 0.22, tryk: 1.0,  rum: 0.8,  ekko: 0.5,  mek: "pumpe" },
  smg:      { knaldHP: 2800, knaldT: 0.022, knald: 0.75, bragLP: 2800, bragT: 0.1,  brag: 0.55, trykF: 150, trykT: 0.07, tryk: 0.4,  rum: 0.4,  ekko: 0.22, mek: "bolt" }
};

// Bløde kanter på lyden (forvrængning), så skuddet får "punch" uden at skratte
const skudKurve = (() => {
  const n = 1024, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
  return c;
})();

function skudStoejKilde(k, t, varighed) {
  if (!stoejBuffer) stoej(0.001, 1000, 0);
  const s = k.createBufferSource();
  s.buffer = stoejBuffer;
  s.loop = true;
  s.start(t, Math.random() * 0.8);
  s.stop(t + varighed + 0.05);
  return s;
}

// Et kort mekanisk klik (metal mod metal)
function skudKlik(k, ud, t, frek, styrke, laengde = 0.025) {
  const s = skudStoejKilde(k, t, laengde);
  const f = k.createBiquadFilter();
  f.type = "bandpass"; f.frequency.value = frek; f.Q.value = 3;
  const g = k.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrke, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + laengde);
  s.connect(f).connect(g).connect(ud);
  // En lille metallisk ring i klikket
  const o = k.createOscillator();
  o.type = "triangle";
  o.frequency.value = frek * 0.7;
  const og = k.createGain();
  og.gain.setValueAtTime(styrke * 0.25, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + laengde * 1.6);
  o.connect(og).connect(ud);
  o.start(t); o.stop(t + laengde * 1.6 + 0.02);
}

function aegteSkud(navn) {
  if (!indst.lyd || !indst.effekter) return;
  const p = SKUD_PROFILER[navn];
  const L = lydKanaler();
  const k = L.k;
  const t = k.currentTime + 0.002;
  const v = () => 0.92 + Math.random() * 0.16; // lidt forskel fra skud til skud
  const styrke = (indst.lyd / 100) * 0.9;

  // Alt samles her, forvrænges en anelse og sendes til effekt-kanalen og ud i hallens ekko
  const samlet = k.createGain();
  samlet.gain.value = styrke;
  const forvraeng = k.createWaveShaper();
  forvraeng.curve = skudKurve;
  forvraeng.oversample = "2x";
  samlet.connect(forvraeng).connect(L.effekt);
  const tilRum = k.createGain();
  tilRum.gain.value = p.rum;
  forvraeng.connect(tilRum).connect(L.rum);
  // Et tydeligt ekko fra den anden ende af hallen (lidt mørkere og forsinket)
  const ekko = k.createDelay(1);
  ekko.delayTime.value = 0.11 + Math.random() * 0.05;
  const ekkoF = k.createBiquadFilter();
  ekkoF.type = "lowpass"; ekkoF.frequency.value = 1400;
  const ekkoG = k.createGain();
  ekkoG.gain.value = p.ekko;
  forvraeng.connect(ekko).connect(ekkoF).connect(ekkoG).connect(L.effekt);
  setTimeout(() => { try { samlet.disconnect(); } catch {} }, 3000);

  // 1) Knaldet
  {
    const s = skudStoejKilde(k, t, p.knaldT);
    const f = k.createBiquadFilter();
    f.type = "highpass"; f.frequency.value = p.knaldHP * v();
    const g = k.createGain();
    g.gain.setValueAtTime(p.knald * v(), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.knaldT);
    s.connect(f).connect(g).connect(samlet);
  }
  // 2) Braget: starter lyst og bliver hurtigt mørkere
  {
    const s = skudStoejKilde(k, t, p.bragT);
    const f = k.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(p.bragLP * v(), t);
    f.frequency.exponentialRampToValueAtTime(180, t + p.bragT);
    f.Q.value = 0.7;
    const g = k.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p.brag * v(), t + 0.003);
    g.gain.exponentialRampToValueAtTime(p.brag * 0.3, t + p.bragT * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.bragT);
    s.connect(f).connect(g).connect(samlet);
  }
  // 3) Trykket i bassen
  {
    const o = k.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(p.trykF * v(), t);
    o.frequency.exponentialRampToValueAtTime(32, t + p.trykT);
    const g = k.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p.tryk, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + p.trykT);
    o.connect(g).connect(samlet);
    o.start(t); o.stop(t + p.trykT + 0.02);
  }
  // 4) Mekanikken (går direkte ud, uden forvrængning, så den lyder tæt på og ren)
  const mek = k.createGain();
  mek.gain.value = styrke;
  mek.connect(L.effekt);
  const mr = k.createGain(); mr.gain.value = 0.2; mek.connect(mr).connect(L.rum);
  setTimeout(() => { try { mek.disconnect(); } catch {} }, 3000);
  if (p.mek === "bolt") skudKlik(k, mek, t + 0.03, 3200 * v(), 0.12);
  else if (p.mek === "slaede") { skudKlik(k, mek, t + 0.025, 3600 * v(), 0.14); skudKlik(k, mek, t + 0.07, 2600 * v(), 0.1); }
  else if (p.mek === "hane") skudKlik(k, mek, t + 0.12, 2200, 0.1, 0.03);
  else if (p.mek === "pumpe") { skudKlik(k, mek, t + 0.42, 1500, 0.32, 0.06); skudKlik(k, mek, t + 0.6, 1900, 0.36, 0.06); }
  else if (p.mek === "bundstykke") { skudKlik(k, mek, t + 0.65, 1700, 0.28, 0.05); skudKlik(k, mek, t + 0.82, 2300, 0.24, 0.05); skudKlik(k, mek, t + 1.05, 2000, 0.3, 0.05); }
}

// Skifter alle skudlyde i spillet ud (bananpistolen og andre sjove våben beholder deres egen lyd)
const skudLydFoer = lyd.skud;
lyd.skud = () => {
  const navn = V === VAABEN.m4 ? "m4" : V.lyd;
  if (SKUD_PROFILER[navn]) aegteSkud(navn);
  else skudLydFoer();
};
