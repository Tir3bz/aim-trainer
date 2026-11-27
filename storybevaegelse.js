// Friere bevægelse i story mode: air strafing og bunny hop (b-hop), plus små detaljer der gør farten til at mærke:
// kameraet dykker lidt når man lander, synsfeltet bliver bredere ved høj fart, fartstriber i kanten, fodtrin og en fartmåler.
// Kun i story mode: de andre modes bruger stadig den almindelige bevaeg() fra spil.js.
// Kollision og gulv kommer stadig fra TILSTANDE.story.graenser() (story.js).
// Skal hentes efter spil.js og story.js.
(() => {
  // ---------- Tal: ret dem, som du vil ----------
  const LOEB = 7;            // m/s på jorden (resten af spillet bruger 6)
  const GAA = 3.2;           // med Shift
  const JORD_ACCEL = 14;     // hvor hurtigt man når op på fart / stopper på jorden
  const LUFT_ACCEL = 40;     // air strafing: hvor meget man kan styre i luften
  const LUFT_MAKS = 1.1;     // hvor meget fart man kan lægge til "sidelæns" pr. tik i luften (som i Source)
  const BHOP_BONUS = 1.06;   // perfekt hop (Space holdt/trykket lige ved landing) giver lidt ekstra fart
  const MAKS_FART = 15;      // loft over vandret fart
  const HOP_KRAFT = 7.2;
  const HOP_BUFFER = 0.15;   // Space trykket så længe før landing tæller stadig som perfekt hop
  const GRUND_FOV = 75;
  const EKSTRA_FOV = 12;     // ekstra synsfelt ved topfart

  const iStory = () => tilstand === "story";

  // ---------- Fartstriber og fartmåler (HUD) ----------
  const stil = document.createElement("style");
  stil.textContent = `
    .sb-striber { position: fixed; inset: -10%; z-index: 4; pointer-events: none; opacity: 0;
      background: repeating-conic-gradient(from 0deg, rgba(255,255,255,0.0) 0deg 2.2deg, rgba(220,240,255,0.55) 2.4deg 2.6deg, rgba(255,255,255,0) 2.8deg 7deg);
      -webkit-mask: radial-gradient(circle at center, transparent 38%, #000 75%);
      mask: radial-gradient(circle at center, transparent 38%, #000 75%);
      animation: sb-drej 0.6s linear infinite; }
    @keyframes sb-drej { to { transform: rotate(7deg); } }
    .sb-fart { position: fixed; left: 50%; bottom: 140px; z-index: 5; transform: translateX(-50%); pointer-events: none;
      font: 700 0.8rem Bahnschrift, "Segoe UI", sans-serif; letter-spacing: 0.18em; color: rgba(232,238,242,0.75);
      text-shadow: 0 1px 3px rgba(0,0,0,0.7); font-variant-numeric: tabular-nums; transition: color 0.2s, opacity 0.3s; opacity: 0; }
    .sb-fart b { font-size: 1.25rem; color: #fff; margin-right: 4px; }
    .sb-fart.hurtig b { color: #ffcc33; text-shadow: 0 0 12px rgba(255,204,51,0.7); }
    .sb-fart.vis { opacity: 1; }
    .sb-fart i { display: block; font-style: normal; font-size: 0.65rem; color: #3ee8ff; height: 1em; }
    @media (prefers-reduced-motion: reduce) { .sb-striber { display: none; } }
  `;
  document.head.appendChild(stil);
  const striber = document.createElement("div");
  striber.className = "sb-striber";
  const maaler = document.createElement("div");
  maaler.className = "sb-fart";
  maaler.innerHTML = "<b>0.0</b>M/S<i></i>";
  const hud = document.getElementById("hud");
  hud.append(striber, maaler);
  const maalerTal = maaler.querySelector("b"), kaede = maaler.querySelector("i");

  // ---------- Tilstand ----------
  let dyk = 0, dykFart = 0;   // kameraets dyk ved landing (fjeder)
  let visOffset = 0;          // hvor meget kameraet er flyttet lige nu (trækkes fra før fysikken)
  let spaceTid = 9;           // sekunder siden Space blev trykket ned
  let spaceFoer = false;
  let iLuften = 0;            // hvor længe man har været i luften
  let hopKaede = 0;           // antal b-hops i træk
  let skridt = 0;
  let varStory = false;

  function lyd(type, v = 1) {
    if (typeof stoej !== "function") return;
    try {
      if (type === "skridt") stoej(0.045, 500 + Math.random() * 300, 0.035 * v);
      else if (type === "hop") stoej(0.12, 2600, 0.03);
      else if (type === "land") { stoej(0.12, 260, 0.09 * v); }
      else if (type === "bhop" && typeof tone === "function") tone(520 + Math.min(hopKaede, 10) * 60, 0.08, 0.025, "sine", 900 + Math.min(hopKaede, 10) * 60);
    } catch {}
  }

  const gammelBevaeg = bevaeg;
  bevaeg = function (dt) {
    if (!iStory()) {
      if (varStory) afslut();
      return gammelBevaeg(dt);
    }
    varStory = true;
    const p = kamera.position;
    p.y -= visOffset; visOffset = 0;   // fysikken skal ikke se kamera-dykket

    // Space: tryk husket lidt (hop-buffer), og holdt nede = automatisk hop
    const space = !!taster.Space;
    if (space && !spaceFoer) spaceTid = 0;
    spaceFoer = space;
    spaceTid += dt;

    // Ønsket retning
    const frem = (taster.KeyW ? 1 : 0) - (taster.KeyS ? 1 : 0);
    const side = (taster.KeyD ? 1 : 0) - (taster.KeyA ? 1 : 0);
    const vinkel = kamera.rotation.y;
    let wx = side * Math.cos(vinkel) - frem * Math.sin(vinkel);
    let wz = -side * Math.sin(vinkel) - frem * Math.cos(vinkel);
    const wl = Math.hypot(wx, wz);
    if (wl > 0) { wx /= wl; wz /= wl; }
    const maxFart = (taster.ShiftLeft || taster.ShiftRight ? GAA : LOEB) * (V.fart || 1);

    const vilHoppe = space || spaceTid < HOP_BUFFER;
    if (paaJorden) {
      // På jorden: som før, hurtig start og stop. Har man mere fart end normalt (efter b-hop), bremses den blødt.
      const a = Math.min(1, JORD_ACCEL * dt);
      fart.x += (wx * maxFart - fart.x) * a;
      fart.y += (wz * maxFart - fart.y) * a;
    } else {
      // I luften: Source-agtig air strafing. Drej musen samtidig med A/D for at bygge fart op.
      if (wl > 0) {
        const nu = fart.x * wx + fart.y * wz;
        const plus = LUFT_MAKS - nu;
        if (plus > 0) {
          const acc = Math.min(LUFT_ACCEL * maxFart * dt, plus);
          fart.x += wx * acc;
          fart.y += wz * acc;
        }
      }
    }
    // Loft over farten
    const v = Math.hypot(fart.x, fart.y);
    if (v > MAKS_FART) { fart.x *= MAKS_FART / v; fart.y *= MAKS_FART / v; }

    p.x += fart.x * dt;
    p.z += fart.y * dt;

    const g = T() && T().graenser ? T().graenser() : { minX: -1e5, maxX: 1e5, minZ: -1e5, maxZ: 1e5, gulv: p.y };
    p.x = Math.max(g.minX, Math.min(g.maxX, p.x));
    p.z = Math.max(g.minZ, Math.min(g.maxZ, p.z));
    // Frosset (mellemsekvens i story.js): ingen vandret fart, så man ikke skyder af sted bagefter
    if (g.minX === g.maxX && g.minZ === g.maxZ) { fart.set(0, 0); hopKaede = 0; }

    const varPaaJorden = paaJorden;
    const faldFart = fartY;
    paaJorden = p.y <= g.gulv + 0.001;

    // Landing
    if (paaJorden && !varPaaJorden && iLuften > 0.12) {
      const haardt = Math.min(1, Math.max(0, -faldFart - 3) / 12);
      dykFart -= 0.6 + haardt * 2.2;
      if (!vilHoppe) { lyd("land", 0.4 + haardt); hopKaede = 0; }
    }

    // Hop (også b-hop: hop i samme øjeblik man lander, uden at jorden når at bremse)
    if (paaJorden && vilHoppe) {
      const perfekt = iLuften > 0.12; // vi hopper i samme tik, som vi lander
      if (perfekt &&Math.hypot(fart.x, fart.y) > LOEB * 0.8) {
        fart.x *= BHOP_BONUS; fart.y *= BHOP_BONUS;
        hopKaede++;
        lyd("bhop");
      } else {
        hopKaede = 0;
        lyd("hop");
      }
      fartY = HOP_KRAFT;
      paaJorden = false;
      spaceTid = 9;
    }
    fartY -= TYNGDEKRAFT * dt;
    p.y += fartY * dt;
    if (p.y < g.gulv) { p.y = g.gulv; fartY = 0; paaJorden = true; }
    iLuften = paaJorden ? 0 : iLuften + dt;

    // Fodtrin
    const vNu = Math.hypot(fart.x, fart.y);
    if (paaJorden && vNu > 1.5) {
      skridt += dt * vNu;
      if (skridt > 2.3) { skridt = 0; lyd("skridt", Math.min(1, vNu / LOEB)); }
    }

    // Kamera-dyk (en lille fjeder), lagt oven på positionen efter fysikken
    dykFart += (-dyk * 120 - dykFart * 14) * dt;
    dyk += dykFart * dt;
    dyk = Math.max(-0.35, Math.min(0.1, dyk));
    visOffset = dyk * 0.5;
    p.y += visOffset;

    // Synsfelt og fartstriber
    const k = Math.max(0, Math.min(1, (vNu - LOEB) / (MAKS_FART - LOEB)));
    if (!document.body.classList.contains("zoomet")) {
      const maal = GRUND_FOV + k * EKSTRA_FOV;
      if (Math.abs(kamera.fov - maal) > 0.05) {
        kamera.fov += (maal - kamera.fov) * Math.min(1, dt * 6);
        kamera.updateProjectionMatrix();
      }
    }
    striber.style.opacity = (k * 0.55).toFixed(3);

    // Fartmåler
    maaler.classList.add("vis");
    maalerTal.textContent = vNu.toFixed(1);
    maaler.classList.toggle("hurtig", vNu > LOEB + 1);
    kaede.textContent = hopKaede >= 2 ? hopKaede + "× B-HOP" : "";
  };

  // Når man forlader story mode: alt tilbage til normalt
  function afslut() {
    varStory = false;
    kamera.position.y -= visOffset; visOffset = 0; dyk = dykFart = 0; hopKaede = 0;
    striber.style.opacity = 0;
    maaler.classList.remove("vis");
    if (!document.body.classList.contains("zoomet") && kamera.fov !== GRUND_FOV) { kamera.fov = GRUND_FOV; kamera.updateProjectionMatrix(); }
  }
})();
