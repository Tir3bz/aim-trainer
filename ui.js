// UI-polish: små detaljer der får menuerne og HUD'en til at føles levende.
// Rører ikke selve spillet: den lytter bare på det, spil.js allerede gør (klasser, tekst, hidden),
// og lægger effekter ovenpå. Styles ligger i ui.css.
// (Partiklerne bag menuerne og skydernes fyld laves af menueffekter.js, så dem gør denne fil ikke.)
(() => {
  if (window.uiPolishKoert) return; // må kun køre én gang, selv hvis scriptet står to gange i index.html
  window.uiPolishKoert = true;
  const roligt = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (id) => document.getElementById(id);
  const SVG = (indhold) => `<svg class="ui-ikon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${indhold}</svg>`;

  // ---------- Ikoner ----------
  const IKON = {
    challenge: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
    zombie: '<path d="M12 3c-4.4 0-8 3.1-8 7.5 0 2.6 1.3 4.5 3 5.6V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2.9c1.7-1.1 3-3 3-5.6C20 6.1 16.4 3 12 3Z"/><circle cx="9" cy="11" r="1.6" fill="currentColor"/><circle cx="15" cy="11" r="1.6" fill="currentColor"/><path d="M10 20v-2M14 20v-2"/>',
    fri: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
    parkour: '<circle cx="15" cy="4.5" r="1.8"/><path d="m7 21 3-6 3 2v4M6 11l3-3h4l2 3 3 1M10 15l2-6"/>',
    story: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13M9 7h6M9 11h4"/>',
    ukendt: '<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7Z"/>',
    indst: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    spil: '<path d="M7 4.5v15l12-7.5Z" fill="currentColor" stroke="none"/>',
    igen: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    menu: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    tilbage: '<path d="M15 18 9 12l6-6"/>'
  };

  function knapIkon(knap, navn) {
    if (!knap || knap.querySelector(".ui-ikon")) return;
    knap.insertAdjacentHTML("afterbegin", SVG(IKON[navn]));
  }
  function pyntKnapper() {
    document.querySelectorAll("[data-indstillinger]").forEach((k) => knapIkon(k, "indst"));
    knapIkon($("fortsaetKnap"), "spil");
    knapIkon($("igenKnap"), "igen");
    knapIkon($("stopKnap"), "stop");
    knapIkon($("menuSlutKnap"), "stop");
    knapIkon($("menuKnap"), "menu");
    knapIkon($("tilbageKnap"), "tilbage");
    knapIkon($("levelTilbageKnap"), "tilbage");
  }

  // Mode-kortene får et ikon i et lille felt. Virker også for nye modes (fx story), der kommer til senere.
  function pyntModes() {
    document.querySelectorAll(".mode").forEach((kort) => {
      if (kort.querySelector(".mode-ikon")) return;
      const navn = IKON[kort.dataset.tilstand] ? kort.dataset.tilstand : "ukendt";
      const felt = document.createElement("span");
      felt.className = "mode-ikon";
      felt.innerHTML = SVG(IKON[navn]);
      kort.prepend(felt);
    });
  }

  // Pause- og slutskærmen samles i et glas-panel
  function lavPanel(id) {
    const s = $(id);
    if (!s || s.querySelector(":scope > .ui-panel")) return;
    const panel = document.createElement("div");
    panel.className = "ui-panel";
    while (s.firstChild) panel.appendChild(s.firstChild);
    s.appendChild(panel);
  }

  // ---------- Lyskegle der følger musen på kortene ----------
  document.addEventListener("pointermove", (e) => {
    const kort = e.target.closest && e.target.closest(".mode");
    if (!kort) return;
    const r = kort.getBoundingClientRect();
    kort.style.setProperty("--mx", (e.clientX - r.left) + "px");
    kort.style.setProperty("--my", (e.clientY - r.top) + "px");
  }, { passive: true });

  // ---------- Ripple ved klik ----------
  document.addEventListener("pointerdown", (e) => {
    if (roligt || !e.target.closest) return;
    const el = e.target.closest(".knap, .mode, .level-kort");
    if (!el) return;
    const r = el.getBoundingClientRect();
    const b = document.createElement("span");
    b.className = "ui-boelge";
    b.style.left = (e.clientX - r.left) + "px";
    b.style.top = (e.clientY - r.top) + "px";
    el.appendChild(b);
    setTimeout(() => b.remove(), 600);
  });

  // ---------- Resultatet: tal der tæller op, og konfetti ved ny rekord ----------
  function taelOp(td) {
    const m = /^(\d+)(.*)$/.exec(td.textContent.trim());
    if (!m || roligt) return;
    const slut = Number(m[1]), rest = m[2];
    if (slut < 2) return;
    const start = performance.now() + 250, varighed = 700 + Math.min(slut, 600);
    const trin = (nu) => {
      const k = Math.max(0, Math.min(1, (nu - start) / varighed)), e = 1 - Math.pow(1 - k, 3);
      td.textContent = Math.round(slut * e) + rest;
      if (k < 1) requestAnimationFrame(trin);
    };
    td.textContent = "0" + rest;
    requestAnimationFrame(trin);
  }
  function konfetti() {
    if (roligt) return;
    const farver = ["#3ee8ff", "#ffcc33", "#ff7a1a", "#39ff88", "#ff5ad1", "#ffffff"];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement("i");
      c.className = "ui-konfetti";
      c.style.left = Math.random() * 100 + "vw";
      c.style.background = farver[i % farver.length];
      c.style.setProperty("--dx", (Math.random() - 0.5) * 30 + "vw");
      c.style.setProperty("--r", (Math.random() * 900 - 450) + "deg");
      c.style.setProperty("--t", 1.8 + Math.random() * 1.6 + "s");
      c.style.animationDelay = Math.random() * 0.5 + "s";
      document.body.appendChild(c);
      setTimeout(() => c.remove(), 4200);
    }
  }

  // ---------- HUD-reaktioner ----------
  const kantPuls = document.createElement("div");
  kantPuls.className = "ui-kant-puls";
  function puls(guld) {
    kantPuls.classList.remove("vis", "guld");
    void kantPuls.offsetWidth;
    kantPuls.classList.toggle("guld", !!guld);
    kantPuls.classList.add("vis");
  }
  function genstart(el, klasse) {
    el.classList.remove(klasse);
    void el.offsetWidth;
    el.classList.add(klasse);
  }

  function lyt() {
    const hud = $("hud");
    if (hud) hud.appendChild(kantPuls);

    // Hitmarker -> sigtekornet giver et lille ryk
    const tm = $("traefmarker"), sigte = $("sigte");
    if (tm && sigte) new MutationObserver(() => {
      if (tm.classList.contains("vis")) genstart(sigte, "ui-ram");
    }).observe(tm, { attributes: true, attributeFilter: ["class"] });

    // Stor besked (KILL, HEADSHOT, LEVEL ...) -> svag lys-puls i kanten
    const besked = $("besked");
    if (besked) new MutationObserver(() => {
      if (!besked.classList.contains("vis")) return;
      puls(/HEAD|LEVEL|PORTAL|WAVE/.test(besked.textContent.toUpperCase()));
    }).observe(besked, { attributes: true, attributeFilter: ["class"] });

    // Ammo: lille ryk ved hvert skud og gul når der er lidt tilbage
    const ammo = $("ammo"), mag = $("magasin");
    if (ammo) new MutationObserver(() => {
      const boks = ammo.parentElement, n = Number(ammo.textContent);
      const max = Number((mag?.textContent || "").replace(/[^\d]/g, "")) || 0;
      genstart(boks, "ui-skud");
      boks.classList.toggle("ui-lav", max > 0 && n > 0 && n <= Math.max(1, Math.ceil(max * 0.25)));
    }).observe(ammo, { childList: true, characterData: true, subtree: true });

    // Resultatrækker tæller op
    const raekker = $("resultatRaekker");
    if (raekker) new MutationObserver(() => {
      raekker.querySelectorAll("tr").forEach((tr) => {
        if (tr.dataset.ui) return;
        tr.dataset.ui = "1";
        if (tr.children[1]) taelOp(tr.children[1]);
      });
    }).observe(raekker, { childList: true });

    // Slutskærmen kommer frem med "New best!" -> konfetti
    const ny = $("nyRekord"), slut = $("slut");
    if (slut && ny) new MutationObserver(() => {
      if (!slut.hidden && !ny.hidden) konfetti();
    }).observe(slut, { attributes: true, attributeFilter: ["hidden"] });

    // Nye mode-kort (fx story) får også ikon
    const modes = document.querySelector(".modes");
    if (modes) new MutationObserver(pyntModes).observe(modes, { childList: true });
  }

  pyntKnapper();
  pyntModes();
  lavPanel("pause");
  lavPanel("slut");
  lyt();
})();
