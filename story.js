// Story mode: "The Tiger Man".
// Kapitel 0 (gyden): ham, der er bange, kommer løbende. Tiger-manden kommer, tager ham, og man når lige ind ad døren.
// Kapitel 1 (tagene) og 2 (fabrikken): parkour og fjender (slime-mænd og lilla mænd), der kaster slim efter en.
// Kapitel 3 (parken): ham fra GIF'en, tiger-manden som BOSS med vennen i munden, og den stærke mand, der vækker vennen til live.
// Verdenen ligger langt væk fra hallen (x = 1000 og frem), så den ikke kan ses fra de andre modes.
// Bruger tingene fra spil.js, level4.js, m4.js og detaljer.js, så den skal hentes til sidst.

(() => {
  // ---------- Tal: ret dem, som du vil ----------
  const OX = 1000;            // hvor story-verdenen ligger (x)
  const SPILLER_LIV = 100;
  const FJENDE_LIV = 100;     // M4 tager 36 pr. skud, hovedskud dobbelt
  const BOSS_LIV = 4500;
  const KAST_SKADE = 12;      // når en slimklat rammer en
  const SLAG_SKADE = 22;      // tigerens slag
  const SPRING_SKADE = 30;    // når tigeren lander tæt på en
  const TRIN = 0.4, STAA_KANT = 0.25;

  const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const tmp = v3(), tmp2 = v3();
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- Udseende: CSS til boblerne, filmbarerne, boss-baren osv. ----------
  const css = document.createElement("style");
  css.textContent = `
  .story-lag { position: fixed; inset: 0; pointer-events: none; z-index: 8; font-family: Bahnschrift, "Segoe UI", sans-serif; }
  .story-lag[hidden] { display: none; }
  .story-bar { position: absolute; left: 0; right: 0; height: 0; background: #000; transition: height .6s ease; z-index: 3; }
  .story-bar.top { top: 0; } .story-bar.bund { bottom: 0; }
  .story-lag.film .story-bar { height: 11vh; }
  .story-boble { position: absolute; left: 0; top: 0; translate: -50% calc(-100% - 18px); background: #fff; color: #111;
    border: 3px solid #111; border-radius: 20px; padding: 8px 16px 11px; max-width: 340px; min-width: 90px; text-align: center;
    font: 700 21px/1.22 "Comic Sans MS", "Comic Neue", "Segoe Print", cursive; box-shadow: 5px 6px 0 rgba(0,0,0,.55);
    opacity: 0; scale: .5; transition: opacity .15s, scale .25s cubic-bezier(.3,1.7,.5,1); transform-origin: 50% 100%; z-index: 4; }
  .story-boble.vis { opacity: 1; scale: 1; }
  .story-boble::before, .story-boble::after { content: ""; position: absolute; left: 50%; translate: -50% 0; border: solid transparent; }
  .story-boble::before { bottom: -21px; border-width: 21px 13px 0; border-top-color: #111; }
  .story-boble::after { bottom: -15px; border-width: 16px 9px 0; border-top-color: #fff; }
  .story-boble small { display: block; font: 800 11px/1 Bahnschrift, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: var(--bf, #888); margin-bottom: 5px; }
  .story-boble.raab { background: #fff3c4; font-size: 25px; animation: boble-ryst .09s infinite alternate; }
  .story-boble.raab::after { border-top-color: #fff3c4; }
  .story-boble.du { position: fixed; left: 50% !important; top: auto !important; bottom: 15vh; translate: -50% 0; background: #d9f6ff; }
  .story-boble.du::after { border-top-color: #d9f6ff; }
  @keyframes boble-ryst { from { transform: translate(-1.5px, 1px) rotate(-.6deg); } to { transform: translate(1.5px, -1px) rotate(.6deg); } }
  .story-maal { position: absolute; left: 0; top: 0; translate: -50% -50%; text-align: center; color: #39ff88; font: 700 13px/1.2 Bahnschrift, sans-serif;
    letter-spacing: .1em; text-shadow: 0 0 6px #000, 0 0 2px #000; opacity: 0; transition: opacity .3s; }
  .story-maal.vis { opacity: 1; }
  .story-maal i { display: block; width: 16px; height: 16px; margin: 0 auto 4px; border: 3px solid currentColor; rotate: 45deg; animation: maal-puls 1s infinite; }
  @keyframes maal-puls { 50% { scale: 1.35; } }
  .story-opgave { position: absolute; top: 16px; left: 50%; translate: -50% 0; background: rgba(5,6,10,.7); color: #fff; padding: 9px 18px 9px 14px;
    border-left: 4px solid #ff9a1f; font: 700 15px/1.2 Bahnschrift, sans-serif; letter-spacing: .07em; text-transform: uppercase; opacity: 0; transition: opacity .3s; white-space: nowrap; }
  .story-opgave.vis { opacity: 1; }
  .story-lag.film .story-opgave { opacity: 0; }
  .story-boss { position: absolute; top: 18px; left: 50%; translate: -50% 0; width: min(620px, 70vw); text-align: center; opacity: 0; transition: opacity .4s; }
  .story-boss.vis { opacity: 1; }
  .story-boss span { color: #ffb03a; font: 800 20px/1 Bahnschrift, sans-serif; letter-spacing: .3em; text-shadow: 0 0 12px #ff4a00, 0 2px 0 #000; }
  .story-boss-bar { margin-top: 8px; height: 16px; background: rgba(0,0,0,.7); border: 2px solid #ffb03a; border-radius: 3px; overflow: hidden; position: relative; box-shadow: 0 0 18px rgba(255,90,0,.45); }
  .story-boss-bar .spor { position: absolute; inset: 0; background: #fff; transform-origin: left; transition: scale .6s .2s; }
  .story-boss-bar .fyld { position: absolute; inset: 0; background: linear-gradient(#ff5a1a, #b3120a); transform-origin: left; }
  .story-boss.rasende .fyld { background: linear-gradient(#ff2020, #6a0000); animation: rasende .25s infinite alternate; }
  @keyframes rasende { to { filter: brightness(1.5); } }
  .story-titel { position: absolute; left: 0; right: 0; top: 36%; text-align: center; color: #fff; opacity: 0; transition: opacity .6s; z-index: 5; }
  .story-titel.vis { opacity: 1; }
  .story-titel small { display: block; font: 700 16px/1 Bahnschrift, sans-serif; letter-spacing: .5em; color: #ff9a1f; margin-bottom: 14px; }
  .story-titel b { display: block; font: 800 clamp(40px, 7vw, 92px)/1 Bahnschrift, Impact, sans-serif; letter-spacing: .12em; text-shadow: 0 0 30px rgba(255,120,30,.5), 0 4px 0 #000; }
  .story-titel p { margin: 22px 0 0; font: 600 16px/1.6 Bahnschrift, sans-serif; color: #c9ccd2; letter-spacing: .12em; }
  .story-titel.vis b { animation: titel-ind .9s ease-out; }
  @keyframes titel-ind { from { letter-spacing: .5em; filter: blur(8px); } }
  .story-slim { position: absolute; inset: 0; opacity: 0; background: radial-gradient(circle at 30% 40%, rgba(80,255,80,.55) 0 12%, transparent 13%),
    radial-gradient(circle at 70% 60%, rgba(60,230,60,.5) 0 9%, transparent 10%), radial-gradient(circle at 55% 25%, rgba(90,255,90,.45) 0 6%, transparent 7%),
    radial-gradient(ellipse at center, transparent 40%, rgba(40,200,40,.45)); }
  .story-slim.vis { animation: slim-plask 1.1s ease-out; }
  @keyframes slim-plask { from { opacity: 1; } to { opacity: 0; } }
  .story-roed { position: absolute; inset: 0; opacity: 0; background: radial-gradient(ellipse at center, transparent 45%, rgba(160,0,0,.75)); transition: opacity .4s; }
  .story-blink { position: absolute; inset: 0; background: #fff; opacity: 0; z-index: 5; }
  .story-blink.vis { animation: hvid-blink 1.4s ease-out; }
  @keyframes hvid-blink { 0% { opacity: 0; } 15% { opacity: 1; } 100% { opacity: 0; } }
  .story-fade { position: absolute; inset: 0; background: #000; opacity: 0; z-index: 6; }
  .story-lag .story-titel.oeverst { z-index: 7; }
  .story-doed { position: absolute; left: 0; right: 0; top: 40%; text-align: center; font: 800 72px/1 Bahnschrift, Impact, sans-serif; letter-spacing: .2em;
    color: #ff2a2a; text-shadow: 0 0 30px #900, 0 4px 0 #000; opacity: 0; transition: opacity .3s; z-index: 7; }
  .story-doed.vis { opacity: 1; }

  /* Den store START STORY-knap på startskærmen. Den svæver rundt og gløder. */
  .story-start { position: relative; display: flex; align-items: center; gap: 18px; margin: 4px auto 18px; padding: 14px 34px 14px 16px; cursor: pointer;
    border: 3px solid #111; border-radius: 16px; color: #fff; text-align: left;
    background: repeating-linear-gradient(115deg, #ff8a1a 0 26px, #1a1208 26px 38px, #ff8a1a 38px 70px, #120c05 70px 78px);
    box-shadow: 0 0 0 3px #ffb03a, 0 0 40px rgba(255,120,20,.6), 6px 8px 0 rgba(0,0,0,.6);
    animation: story-svaev 3.2s ease-in-out infinite, story-gloed 1.6s ease-in-out infinite; }
  .story-start:hover { animation-play-state: paused; filter: brightness(1.15); }
  .story-start:focus-visible { outline: 3px solid #fff; outline-offset: 4px; }
  .story-start .story-ansigt { width: 72px; height: 72px; border-radius: 50%; border: 3px solid #111; background: #000 center/cover; flex: none; box-shadow: 0 0 14px #ff5a00; }
  .story-start b { display: block; font: 800 40px/1 Bahnschrift, Impact, sans-serif; letter-spacing: .08em; text-shadow: 0 3px 0 #000, 0 0 12px #000; }
  .story-start small { display: block; margin-top: 6px; font: 700 14px/1.2 Bahnschrift, sans-serif; letter-spacing: .12em; text-transform: uppercase;
    background: rgba(0,0,0,.72); padding: 3px 8px; border-radius: 4px; width: fit-content; }
  @keyframes story-svaev { 0%, 100% { transform: translate(0, 0) rotate(-1.5deg); } 25% { transform: translate(14px, -7px) rotate(1deg); }
    50% { transform: translate(0, -12px) rotate(1.8deg) scale(1.04); } 75% { transform: translate(-14px, -5px) rotate(-1deg); } }
  @keyframes story-gloed { 50% { box-shadow: 0 0 0 3px #ffd27a, 0 0 70px rgba(255,140,30,.95), 6px 8px 0 rgba(0,0,0,.6); } }
  @media (prefers-reduced-motion: reduce) { .story-start { animation: none; } }
  body[data-tilstand="story"] .liv-boks { display: grid; }
  .story-vaaben { position: absolute; left: 50%; bottom: 84px; translate: -50% 0; display: flex; gap: 6px; transition: opacity .3s; }
  .story-vaaben span { padding: 6px 10px; font: 600 13px/1.2 Bahnschrift, sans-serif; letter-spacing: 1px; color: rgba(232,238,242,.7); background: rgba(14,20,27,.6); border-radius: 4px; border-bottom: 2px solid transparent; }
  .story-vaaben span.valgt { color: #fff; background: rgba(14,20,27,.88); border-bottom-color: #ff9a1f; }
  .story-vaaben kbd { font-size: 12px; min-width: 1.5em; padding: 0 4px; }
  .story-lag.film .story-vaaben { opacity: 0; }
  `;
  document.head.appendChild(css);

  // ---------- HTML-laget ovenpå spillet ----------
  const lag = document.createElement("div");
  lag.className = "story-lag";
  lag.hidden = true;
  lag.innerHTML = `
    <div class="story-bar top"></div><div class="story-bar bund"></div>
    <div class="story-maal"><i></i><b></b></div>
    <div class="story-opgave"></div>
    <div class="story-boss"><span>TIGER MAN</span><div class="story-boss-bar"><div class="spor"></div><div class="fyld"></div></div></div>
    <div class="story-slim"></div>
    <div class="story-roed"></div>
    <div class="story-blink"></div>
    <div class="story-titel"><small></small><b></b><p></p></div>
    <div class="story-doed">YOU DIED</div>
    <div class="story-vaaben"><span data-v="m4"><kbd>1</kbd> M4</span><span data-v="perle"><kbd>5</kbd> Orb</span></div>
    <div class="story-fade"></div>`;
  document.body.appendChild(lag);
  const L = (k) => lag.querySelector(k);
  const fadeEl = L(".story-fade"), titelEl = L(".story-titel"), opgaveEl = L(".story-opgave"), maalEl = L(".story-maal");
  const bossEl = L(".story-boss"), slimEl = L(".story-slim"), roedEl = L(".story-roed"), blinkEl = L(".story-blink"), doedEl = L(".story-doed");

  // Den store knap på startskærmen
  const startKnap = document.createElement("button");
  startKnap.className = "story-start";
  startKnap.innerHTML = `<span class="story-ansigt"></span><span><b>START STORY</b><small>The Tiger Man · 4 chapters</small></span>`;
  startKnap.querySelector(".story-ansigt").style.backgroundImage = `url(${TIGEREN_BILLEDE})`;
  $("start").insertBefore(startKnap, $("start").querySelector(".modes"));
  startKnap.onclick = () => { tilstand = "story"; nyRunde(); };

  // ---------- Teksturer ----------
  function lavLaerred(b, h, tegn) {
    const c = document.createElement("canvas");
    c.width = b; c.height = h;
    tegn(c.getContext("2d"), b, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = MAX_ANISO;
    return t;
  }
  function billedTex(src) {
    const t = new THREE.TextureLoader().load(src);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const fyrTex = billedTex(FYREN_BILLEDE);
  const tigerAnsigt = billedTex(TIGEREN_BILLEDE);
  const staerkTex = billedTex(STAERK_BILLEDE);
  // Den lilla mand (fra level 2): ansigtet i en cirkel
  const lillaTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const b = new Image();
    b.onload = () => {
      const g = c.getContext("2d");
      g.save(); g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.clip();
      g.drawImage(b, 60, 20, 320, 320, 0, 0, 256, 256);
      g.fillStyle = "rgba(150,60,255,.25)"; g.fillRect(0, 0, 256, 256);
      g.restore();
      g.lineWidth = 10; g.strokeStyle = "#c06bff"; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.stroke();
      t.needsUpdate = true;
    };
    b.src = MANDEN_BILLEDE;
    return t;
  })();
  // Ham fra GIF'en
  const gifVideo = document.createElement("video");
  gifVideo.muted = true; gifVideo.loop = true; gifVideo.playsInline = true;
  gifVideo.src = GIF_VIDEO;
  const gifTex = new THREE.VideoTexture(gifVideo);
  gifTex.colorSpace = THREE.SRGBColorSpace;

  const murTex = lavLaerred(256, 256, (g) => {
    g.fillStyle = "#1c1210"; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
      const x = k * 64 + (r % 2 ? 32 : 0);
      g.fillStyle = `hsl(${8 + Math.random() * 14}, ${30 + Math.random() * 15}%, ${20 + Math.random() * 12}%)`;
      g.fillRect(x + 2, r * 32 + 2, 60, 28);
      g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(x + 2, r * 32 + 22, 60, 8);
    }
  });
  const asfaltTex = betonTekstur("#26272a", "rgba(0,0,0,0)", [1, 1]);
  const betonTex = betonTekstur("#4c4f54", "#3a3d42", [1, 1]);
  const tagTex = betonTekstur("#2e3034", "#24262a", [1, 1]);
  const metalTex = lavLaerred(128, 128, (g) => {
    g.fillStyle = "#4a5058"; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#5c636c";
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      g.save(); g.translate(x * 16 + 8, y * 16 + 8); g.rotate((x + y) % 2 ? 0.7 : -0.7); g.fillRect(-5, -1.5, 10, 3); g.restore();
    }
    g.strokeStyle = "#30353b"; g.lineWidth = 2; g.strokeRect(0, 0, 128, 128);
  });
  const traeTex = lavLaerred(128, 128, (g) => {
    g.fillStyle = "#7a5530"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) { g.fillStyle = `hsl(28, 45%, ${28 + Math.random() * 10}%)`; g.fillRect(0, i * 32 + 2, 128, 28); }
    g.strokeStyle = "#3a2510"; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 128); g.stroke();
  });
  const facadeTegn = (lys) => (g) => {
    g.fillStyle = lys ? "#000" : "#2b2e36"; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const taendt = ((x * 7 + y * 13) % 5) === 0 || ((x + y * 3) % 7) === 2;
      g.fillStyle = lys ? (taendt ? "#ffd08a" : "#000") : (taendt ? "#ffcf8a" : "#14161b");
      g.fillRect(x * 32 + 8, y * 32 + 7, 16, 18);
    }
  };
  const facadeTex = lavLaerred(128, 128, facadeTegn(false));
  const facadeLys = lavLaerred(128, 128, facadeTegn(true));
  const stribeTex = lavLaerred(64, 128, (g) => {
    g.fillStyle = "#e8781c"; g.fillRect(0, 0, 64, 128);
    g.fillStyle = "#1a0e05";
    for (let i = 0; i < 6; i++) { g.beginPath(); const y = i * 22 + 6; g.moveTo(0, y); g.quadraticCurveTo(32, y + 14, 64, y + 2); g.lineTo(64, y + 8); g.quadraticCurveTo(32, y + 18, 0, y + 7); g.fill(); }
  });
  const camoTex = lavLaerred(128, 128, (g) => {
    g.fillStyle = "#4b4a34"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++) { g.fillStyle = ["#2f2f22", "#6b6646", "#3b3a28"][i % 3]; g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 14, 4 + Math.random() * 8, Math.random() * 3, 0, 7); g.fill(); }
  });
  const giftTex = lavLaerred(128, 128, (g) => {
    g.fillStyle = "#1fae2a"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(${150 + Math.random() * 100},255,${80 + Math.random() * 80},${0.25 + Math.random() * 0.4})`; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 9, 0, 7); g.fill(); }
  });
  const hazardTex = lavLaerred(64, 16, (g) => {
    g.fillStyle = "#f2c200"; g.fillRect(0, 0, 64, 16);
    g.fillStyle = "#111"; for (let i = -1; i < 5; i++) { g.beginPath(); g.moveTo(i * 16, 16); g.lineTo(i * 16 + 8, 16); g.lineTo(i * 16 + 16, 0); g.lineTo(i * 16 + 8, 0); g.fill(); }
  });
  const tekstTex = (tekst, farve, font, b = 512, h = 128, skygge = farve) => lavLaerred(b, h, (g) => {
    g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = skygge; g.shadowBlur = 18; g.fillStyle = farve; g.fillText(tekst, b / 2, h / 2);
  });

  const std = (color, map, ekstra = {}) => new THREE.MeshStandardMaterial({ color, map: map || null, roughness: 0.85, ...ekstra });
  const lys = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const M = {
    asfalt: std(0x9a9a9a, asfaltTex, { roughness: 0.6 }),
    mur: std(0xb0a8a4, murTex),
    beton: std(0xb5b8bc, betonTex),
    tag: std(0xaaaaaa, tagTex),
    metal: std(0xc4c8ce, metalTex, { metalness: 0.5, roughness: 0.5 }),
    moerkMetal: std(0x2c3036, null, { metalness: 0.6, roughness: 0.45 }),
    trae: std(0xffffff, traeTex),
    groen: std(0x24502e, null, { roughness: 0.6, metalness: 0.3 }),
    facade: [0, 1, 2, 3, 4, 5].map((i) => i === 2 ? std(0x9a9a9a, tagTex) : std(0xcfd3da, facadeTex, { emissive: 0xffc98a, emissiveMap: facadeLys, emissiveIntensity: 0.9 })),
    pyt: new THREE.MeshStandardMaterial({ color: 0x07080b, roughness: 0.05, metalness: 0.8 }),
    pose: new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.4 }),
    gift: new THREE.MeshBasicMaterial({ map: giftTex, color: 0x9dff9d, toneMapped: false }),
    hazard: std(0xffffff, hazardTex),
    roer: std(0x6b7078, null, { metalness: 0.6, roughness: 0.4 }),
    rust: std(0x7a4a2a, null, { metalness: 0.3, roughness: 0.8 }),
    blad: std(0x18321c, null, { roughness: 0.9 }),
    stamme: std(0x3a2a1c),
    sten: std(0x8a8d92, betonTex),
    vand: new THREE.MeshStandardMaterial({ color: 0x2a6fb0, roughness: 0.05, metalness: 0.4, emissive: 0x0a2a4a }),
    bil: std(0x9a1010, null, { metalness: 0.6, roughness: 0.35 }),
    rude: std(0x10141c, null, { metalness: 0.9, roughness: 0.1 }),
    gummi: std(0x111111)
  };

  // Box med teksturen gentaget efter størrelsen (så mursten ikke bliver strakt ud)
  function boksGeo(b, h, d, flise) {
    const g = new THREE.BoxGeometry(b, h, d);
    if (!flise) return g;
    const uv = g.attributes.uv;
    const spaend = [[d, h], [d, h], [b, d], [b, d], [b, h], [b, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const j = f * 4 + i;
      uv.setXY(j, uv.getX(j) * spaend[f][0] / flise, uv.getY(j) * spaend[f][1] / flise);
    }
    return g;
  }

  // Saml mange geometrier (der allerede er flyttet på plads) til én. Fladerne sorteres efter materiale,
  // så der kun bliver én tegning pr. materiale.
  function samlGeo(geoer) {
    const pos = [], nor = [], uv = [], prMat = [];
    let off = 0;
    for (const g of geoer) {
      const n = g.attributes.position.count;
      for (let i = 0; i < n * 3; i++) { pos.push(g.attributes.position.array[i]); nor.push(g.attributes.normal.array[i]); }
      for (let i = 0; i < n * 2; i++) uv.push(g.attributes.uv.array[i]);
      const idx = g.index.array;
      const grupper = g.groups.length ? g.groups : [{ start: 0, count: idx.length, materialIndex: 0 }];
      for (const gr of grupper) {
        const liste = prMat[gr.materialIndex] || (prMat[gr.materialIndex] = []);
        for (let i = gr.start; i < gr.start + gr.count; i++) liste.push(idx[i] + off);
      }
      off += n;
      g.dispose();
    }
    const ud = new THREE.BufferGeometry();
    ud.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    ud.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    ud.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const alle = [];
    prMat.forEach((liste, m) => { if (!liste) return; ud.addGroup(alle.length, liste.length, m); for (const i of liste) alle.push(i); });
    ud.setIndex(alle);
    ud.computeBoundingSphere();
    return ud;
  }

  // ---------- Kapitlerne ----------
  const storyGruppe = new THREE.Group();
  storyGruppe.visible = false;
  scene.add(storyGruppe);
  const kapitler = [];
  function nytKapitel(lille, navn, nr, ekstra) {
    const k = { lille, navn, x0: OX + nr * 200, gruppe: new THREE.Group(), kasser: [], skydbare: [], flyt: [], fjendeData: [], fjender: [], ...ekstra };
    k.gruppe.visible = false;
    storyGruppe.add(k.gruppe);
    kapitler.push(k);
    return k;
  }
  // En kasse man kan stå på og ikke gå igennem. x er i forhold til kapitlets midte, top er overkanten.
  function blok(k, x, top, z, b, h, d, mat, ekstra = {}) {
    const m = new THREE.Mesh(boksGeo(b, h, d, ekstra.flise === undefined ? 3 : ekstra.flise), mat);
    m.position.set(k.x0 + x, top - h / 2, z);
    m.receiveShadow = true;
    k.gruppe.add(m);
    k.skydbare.push(m);
    const kasse = { x: k.x0 + x, z, b, d, top, hoejde: h, mesh: m, ...ekstra };
    if (!ekstra.ingenKollision) k.kasser.push(kasse);
    return kasse;
  }
  function pynt(k, obj, x, y, z) { obj.position.set(k.x0 + x, y, z); k.gruppe.add(obj); return obj; }
  const mesh = (geo, mat) => new THREE.Mesh(geo, mat);
  function lampe(k, x, y, z, farve, styrke, afstand) {
    const l = new THREE.PointLight(farve, styrke, afstand, 2);
    l.position.set(k.x0 + x, y, z);
    k.gruppe.add(l);
    const paere = mesh(new THREE.SphereGeometry(0.16, 10, 8), lys(farve));
    paere.position.copy(l.position);
    k.gruppe.add(paere);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: farve, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.setScalar(2.6);
    gl.position.copy(l.position);
    k.gruppe.add(gl);
    return { l, paere, gl, styrke };
  }
  function skilt(k, tekst, farve, x, y, z, b, h, ry = 0, font = "800 92px Bahnschrift, Impact, sans-serif") {
    const s = mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ map: tekstTex(tekst, farve, font), transparent: true, toneMapped: false, depthWrite: false }));
    s.rotation.y = ry;
    return pynt(k, s, x, y, z);
  }
  // En dør (ramme, dørblad og lys over), der kan låses op. Døren åbner udad mod en.
  function lavDoer(k, x, z, ry, y = 0, aabenFarve = 0x39ff88) {
    const g = new THREE.Group();
    g.position.set(k.x0 + x, y, z);
    g.rotation.y = ry;
    k.gruppe.add(g);
    const ramme = std(0x22252a, null, { metalness: 0.5 });
    for (const sx of [-0.95, 0.95]) { const s = mesh(new THREE.BoxGeometry(0.15, 2.7, 0.25), ramme); s.position.set(sx, 1.35, 0); g.add(s); }
    const over = mesh(new THREE.BoxGeometry(2.05, 0.15, 0.25), ramme); over.position.set(0, 2.72, 0); g.add(over);
    const moerke = mesh(new THREE.PlaneGeometry(1.75, 2.62), new THREE.MeshBasicMaterial({ color: 0xffe2a8, toneMapped: false })); moerke.position.set(0, 1.31, -0.05); g.add(moerke);
    const haengsel = new THREE.Group(); haengsel.position.set(-0.87, 0, 0.02); g.add(haengsel);
    const blad = mesh(new THREE.BoxGeometry(1.74, 2.6, 0.08), std(0x5a2a22, null, { metalness: 0.4, roughness: 0.6 })); blad.position.set(0.87, 1.31, 0); haengsel.add(blad);
    const greb = mesh(new THREE.BoxGeometry(0.06, 0.06, 0.16), std(0xc0c0c0, null, { metalness: 1, roughness: 0.3 })); greb.position.set(1.55, 1.2, 0.08); haengsel.add(greb);
    const lampeMat = lys(0xff2a2a);
    const lille = mesh(new THREE.BoxGeometry(0.5, 0.18, 0.12), lampeMat); lille.position.set(0, 3.05, 0.05); g.add(lille);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xff2a2a, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.setScalar(2.4); gl.position.set(0, 3.05, 0.2); g.add(gl);
    return {
      g, haengsel, lampeMat, gl, aaben: false, aabning: 0, x: k.x0 + x, z, ry,
      laasOp() { this.aaben = true; lampeMat.color.set(aabenFarve); gl.material.color.set(aabenFarve); },
      nulstil() { this.aaben = false; this.aabning = 0; haengsel.rotation.y = 0; lampeMat.color.set(0xff2a2a); gl.material.color.set(0xff2a2a); },
      // Et punkt lige foran døren (der hvor man skal hen)
      foran(af = 1) { return v3(this.x + Math.sin(ry) * af, y + 1.4, this.z + Math.cos(ry) * af); }
    };
  }

  // ========== KAPITEL 0: GYDEN ==========
  const GYDE = nytKapitel("PROLOGUE", "THE ALLEY", 0, {
    taage: [0x06070b, 5, 50], regn: true, hemi: 0.22, maane: 0.25, start: [0, 0, 8, 0], faldY: -20
  });
  {
    const k = GYDE;
    const V = 6.8; // væggenes midte (gyden er 12 m bred)
    blok(k, 0, 0, -8, 2 * V + 2, 1, 92, M.asfalt, { flise: 4 });
    blok(k, -V, 14, -8, 1.6, 14, 92, M.mur);
    blok(k, V, 14, -15.5, 1.6, 14, 77, M.mur);     // højre væg, op til åbningen ind til sidegyden
    blok(k, V, 14, 33.5, 1.6, 14, 3, M.mur);       // det sidste stykke højre væg efter åbningen
    blok(k, 0, 14, -54.5, 2 * V, 14, 1, M.mur);
    blok(k, 0, 14, 34.5, 2 * V, 14, 1, M.mur);
    // ---- Flugtruten: til venstre ind i en sidegyde (B), slalom mellem containere, og så ind i den sidste gyde (C) med døren ----
    blok(k, 24, 0, 27.5, 38, 1, 13, M.asfalt, { flise: 4 });              // gulv i sidegyden
    blok(k, 24.4, 14, 22.2, 36, 14, 1.6, M.mur);                          // sidegydens nordvæg
    blok(k, 19.7, 14, 32.8, 26.6, 14, 1.6, M.mur);                        // sidegydens sydvæg (åben for enden ind til C)
    blok(k, 42.2, 14, 42, 1.6, 14, 42, M.mur);                            // østvæggen (for enden af B og langs C)
    blok(k, 37.2, 0, 47, 10, 1, 31, M.asfalt, { flise: 4 });              // gulv i den sidste gyde
    blok(k, 32.2, 14, 47.4, 1.6, 14, 29.2, M.mur);                        // vestvæg i C
    blok(k, 37.2, 14, 62.3, 10, 14, 1, M.mur);                            // endevæg med døren
    // Store containere man skal løbe udenom (for høje til at hoppe over)
    for (const [x, z, b, d] of [[14, 25.5, 2.4, 5], [22, 29.5, 2.4, 5], [30, 25.5, 2.4, 5], [35.25, 40, 4.5, 2.4], [38.95, 48, 4.9, 2.4], [35.25, 55, 4.5, 2.4]]) {
      blok(k, x, 1.7, z, b, 1.7, d, M.groen, { flise: 0 });
      const laag = mesh(new THREE.BoxGeometry(b + 0.1, 0.08, d + 0.1), M.moerkMetal); pynt(k, laag, x, 1.74, z);
    }
    for (const [x, z, s] of [[9, 23.6, 0.9], [26, 31.2, 0.8], [33.7, 35, 0.9], [40.6, 51, 0.8]]) blok(k, x, s, z, s, s, s, M.trae, { flise: 0 });
    for (const [x, z, s] of [[11, 28, 1.6], [25, 27, 2], [37, 44, 1.8], [36, 58, 1.5]]) {
      const p = mesh(new THREE.CircleGeometry(s, 24), M.pyt); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; pynt(k, p, x, 0.015, z);
    }
    skilt(k, "EXIT ←", "#39ff88", 0, 3.2, 33.95, 3.2, 1.1, Math.PI, "italic 900 90px Impact, sans-serif");
    skilt(k, "→", "#ff8a1a", 41.35, 2.6, 27.5, 2.2, 1.6, -Math.PI / 2, "900 160px Impact, sans-serif");
    lampe(k, 16, 5, 23.2, 0xffb15c, 30, 16);
    lampe(k, 30, 5, 31.9, 0xff5a3c, 30, 16);
    lampe(k, 33.2, 5, 47, 0xffb15c, 30, 16);
    // Containere, kasser og affald
    for (const [x, z] of [[4.9, -6], [-4.9, -24], [-4.9, 21], [4.9, -38]]) {
      blok(k, x, 1.4, z, 1.8, 1.4, 1.2, M.groen, { flise: 0 });
      const laag = mesh(new THREE.BoxGeometry(1.9, 0.08, 1.3), M.moerkMetal); pynt(k, laag, x, 1.44, z);
    }
    for (const [x, z, s] of [[5.2, 12, 0.8], [5.3, 13, 0.6], [-5.3, -36, 0.9], [5.2, -30, 0.7], [-5.2, 4, 0.8], [2.5, -46, 1]]) blok(k, x, s, z, s, s, s, M.trae, { flise: 0 });
    const posGeo = new THREE.IcosahedronGeometry(0.4, 1);
    for (let i = 0; i < 12; i++) {
      const p = mesh(posGeo, M.pose); p.scale.set(1, 0.75, 1);
      pynt(k, p, (i % 2 ? 5.3 : -5.3) + rnd(-0.3, 0.3), 0.28, rnd(-46, 28));
    }
    for (const [x, z, s] of [[-1, -2, 1.6], [2.4, -16, 2.2], [-2.2, 10, 1.3], [0.6, 24, 1.8], [0, -38, 2.5], [-3, -28, 1.4]]) {
      const p = mesh(new THREE.CircleGeometry(s, 24), M.pyt); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; pynt(k, p, x, 0.015, z);
    }
    // Brandtrappe på højre væg
    for (const y of [4.5, 8]) {
      const plat = mesh(new THREE.BoxGeometry(1.2, 0.08, 4), M.moerkMetal); pynt(k, plat, V - 1.4, y, -16);
      const gel = mesh(new THREE.BoxGeometry(0.05, 0.9, 4), M.moerkMetal); pynt(k, gel, V - 1.98, y + 0.45, -16);
    }
    const stige = mesh(new THREE.BoxGeometry(0.5, 4, 0.05), M.moerkMetal); stige.rotation.z = 0.5; pynt(k, stige, V - 1.4, 6.2, -13.9);
    for (let i = 0; i < 14; i++) {
      const v = mesh(new THREE.PlaneGeometry(1.1, 1.4), lys(Math.random() < 0.4 ? 0xffc77a : 0x1a1d24));
      const venstre = i % 2 === 0;
      v.rotation.y = venstre ? Math.PI / 2 : -Math.PI / 2;
      pynt(k, v, venstre ? -V + 0.81 : V - 0.81, rnd(6, 12), rnd(-48, 30));
    }
    skilt(k, "TIGER WAS HERE", "#ff8a1a", -V + 0.82, 2.6, -14, 6, 1.5, Math.PI / 2, "italic 900 70px Impact, sans-serif");
    skilt(k, "RUN", "#e8e8e8", V - 0.82, 2.2, 4, 2.6, 1.1, -Math.PI / 2, "italic 900 96px Impact, sans-serif");
    k.lamper = [lampe(k, -V + 1.2, 5, -44, 0xffb15c, 50, 22), lampe(k, V - 1.2, 5, -12, 0xffb15c, 40, 20), lampe(k, -V + 1.2, 5, 16, 0xffb15c, 40, 20)];
    k.doer = lavDoer(k, 37.2, 61.7, Math.PI);
    k.doerLys = lampe(k, 37.2, 3.6, 61.0, 0x9dffb0, 14, 10);
    skilt(k, "EXIT", "#39ff88", 37.2, 3.6, 61.75, 1.4, 0.45, Math.PI);
    k.damp = [];
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0x9aa4b4, transparent: true, opacity: 0.15, depthWrite: false }));
      k.damp.push(pynt(k, s, -2.4, 0, -3));
      s.userData.t = i / 7;
    }
    const rist = mesh(new THREE.PlaneGeometry(1, 1), M.moerkMetal); rist.rotation.x = -Math.PI / 2; pynt(k, rist, -2.4, 0.01, -3);
  }

  // ========== KAPITEL 1: TAGENE ==========
  const TAGE = nytKapitel("CHAPTER 1", "THE ROOFTOPS", 1, {
    taage: [0x0b1120, 25, 160], regn: true, hemi: 0.45, maane: 0.6, start: [0, 0, 0, 0], faldY: -14
  });
  {
    const k = TAGE;
    const hus = (x, z, b, d, top, ekstra) => blok(k, x, top, z, b, 40, d, M.facade, { flise: 4, ...ekstra });
    // Lave kanter langs siderne af tagene, så man ikke falder af ved et uheld
    const kanter = (z, d, top, b) => { for (const s of [-1, 1]) blok(k, s * (b / 2 - 0.15), top + 0.55, z, 0.3, 0.55, d, M.beton, { flise: 1 }); };
    // Del 1
    hus(0, -5, 14, 14, 0); kanter(-5, 14, 0, 14);
    hus(0, -22, 16, 14, 0.6); kanter(-22, 14, 0.6, 16);
    hus(0, -35.5, 5, 6, 1.6);
    blok(k, 0, 1.6, -42.5, 0.7, 0.15, 8, M.trae, { flise: 1 }); // planke
    hus(0, -54, 18, 15, 1.0, { cp: true }); kanter(-54, 15, 1.0, 18);
    k.flyt.push(blok(k, 0, 1.0, -65.5, 4, 0.4, 4, M.metal, { flise: 2, flytAkse: "x", fra: -5, til: 5, fart: 0.5 }));
    hus(0, -79, 18, 19, 2.0, { cp: true }); kanter(-79, 19, 2.0, 18);
    // Del 2: trædesten i zigzag, et stort tag, en platform der kører frem og tilbage, og det sidste tag
    hus(-4, -92, 3, 3, 2.6); hus(0, -96.5, 3, 3, 3.2); hus(4, -101, 3, 3, 3.8);
    hus(0, -113, 18, 18, 3.8, { cp: true }); kanter(-113, 18, 3.8, 18);
    k.flyt.push(blok(k, 0, 3.8, -126, 3.5, 0.4, 3.5, M.metal, { flise: 2, flytAkse: "z", fra: -124.5, til: -131.5, fart: 0.45 }));
    hus(0, -144, 18, 18, 4.4, { cp: true }); kanter(-144, 18, 4.4, 18);
    // Ventilationskasser (dækning)
    for (const [x, z, top] of [[-2.5, -20, 0.6], [3, -25, 0.6], [-4, -50, 1.0], [2, -57, 1.0], [5, -53, 1.0], [-3, -76, 2.0], [3.5, -78, 2.0], [-3, -110, 3.8], [4, -115, 3.8], [-5, -118, 3.8], [3, -140, 4.4], [-4, -145, 4.4]]) {
      blok(k, x, top + 1.1, z, 1.6, 1.1, 1.3, M.metal, { flise: 1 });
    }
    const taarn = new THREE.Group();
    const tank = mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 16), M.rust); tank.position.y = 4.6; taarn.add(tank);
    const tagHat = mesh(new THREE.ConeGeometry(1.55, 0.8, 16), M.rust); tagHat.position.y = 6.1; taarn.add(tagHat);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ben = mesh(new THREE.BoxGeometry(0.12, 3.5, 0.12), M.moerkMetal); ben.position.set(a, 1.75, b); taarn.add(ben); }
    pynt(k, taarn, 7, 1.0, -59);
    // Udgangen: et lille trappehus med en dør på det sidste tag
    blok(k, 0, 4.4 + 3, -151.5, 4.5, 3, 3, M.beton, { flise: 2 });
    k.doer = lavDoer(k, 0, -149.98, 0, 4.4);
    // Byen rundt om: mange huse med lys i vinduerne. De samles i ét mesh (og antennerne i ét), så de tegnes på én gang.
    const huse = [], antenner = [];
    for (let i = 0; i < 80; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * rnd(22, 95), z = rnd(-250, 50), b = rnd(8, 20), d = rnd(8, 20), top = rnd(-6, 45);
      const h = top + 60;
      huse.push(boksGeo(b, h, d, 4).translate(k.x0 + x, top - h / 2, z));
      if (top > 20 && Math.random() < 0.5) {
        antenner.push(new THREE.CylinderGeometry(0.08, 0.08, 6, 6).translate(k.x0 + x, top + 3, z));
        const roed = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xff2020, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        roed.scale.setScalar(2); pynt(k, roed, x, top + 6, z); roed.userData.blink = Math.random() * 6;
        (k.blink = k.blink || []).push(roed);
      }
    }
    for (let i = 0; i < 12; i++) huse.push(boksGeo(rnd(10, 20), 60, rnd(10, 20), 4).translate(k.x0 + rnd(-16, 16), rnd(-40, -20), -175 - i * 5));
    k.gruppe.add(mesh(samlGeo(huse), M.facade));
    k.gruppe.add(mesh(samlGeo(antenner), M.moerkMetal));
    const maane = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xdde6ff, transparent: true, depthWrite: false, fog: false }));
    maane.scale.setScalar(40); pynt(k, maane, -60, 70, -260);
    const neon = skilt(k, "TIGER CORP", "#ff8a1a", 0, 30, -250, 34, 8.5, 0);
    neon.material.fog = false;
    k.lamper = [lampe(k, -5, 3.5, -22, 0xffc47a, 30, 22), lampe(k, 5, 4.5, -55, 0xffc47a, 30, 24), lampe(k, 0, 6, -85, 0xffc47a, 35, 26), lampe(k, 0, 8, -128, 0xffc47a, 40, 30)];
    k.fjendeData = [["slime", -4, -26, 0.6], ["slime", 4, -27.5, 0.6], ["slime", -5, -58, 1.0], ["lilla", 5.5, -57.5, 1.0], ["slime", -5, -81, 2.0], ["lilla", 5, -83, 2.0],
      ["slime", -5, -110, 3.8], ["lilla", 5, -114, 3.8], ["slime", 0, -120, 3.8], ["lilla", -5, -142, 4.4], ["slime", 5, -146, 4.4], ["lilla", 0, -148, 4.4]];
  }

  // ========== KAPITEL 2: FABRIKKEN ==========
  const FABRIK = nytKapitel("CHAPTER 2", "THE SLIME FACTORY", 2, {
    taage: [0x08110b, 16, 100], regn: false, hemi: 0.35, maane: 0, start: [0, 0, 1, 0], faldY: -2.4, gift: true
  });
  {
    const k = FABRIK;
    const L0 = 10, L1 = -170, LM = (L0 + L1) / 2, LD = L0 - L1;
    blok(k, -16.5, 16, LM, 1, 22, LD, M.metal, { flise: 4 });
    blok(k, 16.5, 16, LM, 1, 22, LD, M.metal, { flise: 4 });
    blok(k, 0, 16, L0 - 0.5, 34, 22, 1, M.metal, { flise: 4 });
    blok(k, 0, 16, L1 - 0.5, 34, 22, 1, M.metal, { flise: 4 });
    const loft = mesh(new THREE.PlaneGeometry(34, LD), std(0x15181c)); loft.rotation.x = Math.PI / 2; pynt(k, loft, 0, 16, LM);
    // Giftigt slim i bunden
    const gift = mesh(new THREE.PlaneGeometry(32, LD - 1, 1, 1), M.gift); gift.rotation.x = -Math.PI / 2; pynt(k, gift, 0, -3, LM);
    giftTex.repeat.set(6, 32);
    k.giftMesh = gift;
    const plade = (x, z, b, d, top, ekstra = {}) => {
      const kasse = blok(k, x, top, z, b, 0.5, d, M.metal, { flise: 2, ...ekstra });
      // gul/sort kant (følger med, hvis platformen kører) og ben ned i slimet
      const kant = mesh(new THREE.BoxGeometry(b + 0.04, 0.12, d + 0.04), M.hazard); kant.position.y = -0.06; kasse.mesh.add(kant);
      if (!ekstra.flytAkse) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ben = mesh(new THREE.CylinderGeometry(0.12, 0.12, top + 3.5, 8), M.roer); pynt(k, ben, x + sx * (b / 2 - 0.3), (top - 3.5) / 2 - 0.25, z + sz * (d / 2 - 0.3));
      }
      return kasse;
    };
    plade(0, -3, 10, 12, 0);
    plade(0, -14.5, 1.2, 11, 0);
    plade(0, -26, 12, 12, 0);
    plade(2, -35, 2, 2, 0.8);
    plade(0, -39, 2, 2, 1.6);
    plade(-2, -43, 2, 2, 2.4);
    plade(0, -52, 16, 14, 2.4, { cp: true });
    plade(11, -52, 5, 10, 6);
    k.flyt.push(plade(0, -62, 3.5, 3, 2.4, { flytAkse: "x", fra: -6, til: 6, fart: 0.6 }));
    plade(0, -75, 14, 20, 2.4, { cp: true });
    // Del 2: søjler op, en stor platform, en platform der kører på langs, og kontrolrummet til sidst
    plade(3, -88.5, 2, 2, 3.0);
    plade(-1, -92, 2, 2, 3.6);
    plade(-5, -95.5, 2, 2, 4.2);
    plade(0, -106, 14, 14, 4.2, { cp: true });
    k.flyt.push(plade(0, -118, 3, 3, 4.2, { flytAkse: "z", fra: -115.5, til: -123, fart: 0.5 }));
    plade(0, -138.5, 14, 23, 4.2, { cp: true });
    blok(k, 0, 4.2 + 4, -152, 8, 4, 2, M.metal, { flise: 2 });
    k.doer = lavDoer(k, 0, -150.98, 0, 4.2);
    // Kasser: dækning og trapper op til den høje gangbro
    for (const [x, z, top, s] of [[-1.5, -23, 0, 1.2], [3, -24, 0, 1.2], [-4, -30, 0, 1], [6, -48, 2.4, 1], [8, -50, 3.4, 1], [8.2, -52.2, 4.3, 1], [-5, -50, 2.4, 1.2], [3, -70, 2.4, 1.2], [-3, -76, 2.4, 1.2], [5, -81, 2.4, 1.2],
      [-4, -103, 4.2, 1.2], [4, -108, 4.2, 1.2], [-3, -131, 4.2, 1.2], [3, -136, 4.2, 1.2], [-5, -142, 4.2, 1.2], [5, -145, 4.2, 1]]) {
      blok(k, x, top + s, z, s, s, s, M.trae, { flise: 0 });
    }
    // Rør, tanke og lamper
    for (const y of [9, 11]) for (const s of [-1, 1]) {
      const r = mesh(new THREE.CylinderGeometry(0.5, 0.5, LD - 2, 12), M.roer); r.rotation.x = Math.PI / 2; pynt(k, r, s * 15.3, y, LM);
    }
    for (const [x, z] of [[-12, -8], [12, -30], [-12, -60], [12, -88], [-12, -120], [12, -145]]) {
      const t = mesh(new THREE.CylinderGeometry(2.4, 2.4, 14, 20), M.rust); pynt(k, t, x, 4, z);
      const ring = mesh(new THREE.TorusGeometry(2.45, 0.1, 6, 24), M.hazard); ring.rotation.x = Math.PI / 2; pynt(k, ring, x, 6, z);
    }
    for (const z of [-15, -55, -100, -140]) {
      const kaede = mesh(new THREE.CylinderGeometry(0.03, 0.03, 5), M.moerkMetal); pynt(k, kaede, 0, 13.5, z);
      const skaerm = mesh(new THREE.ConeGeometry(0.9, 0.5, 16, 1, true), std(0x2a3a2c, null, { side: THREE.DoubleSide })); pynt(k, skaerm, 0, 11, z);
    }
    k.lamper = [lampe(k, 0, 10.6, -15, 0xdfffe6, 60, 28), lampe(k, 0, 10.6, -55, 0xdfffe6, 60, 28), lampe(k, 0, 10.6, -100, 0xdfffe6, 60, 28), lampe(k, 0, 10.6, -140, 0xdfffe6, 60, 28), lampe(k, 0, -1, -75, 0x39ff5a, 80, 60)];
    skilt(k, "DANGER: SLIME", "#f2c200", -15.95, 5, -20, 7, 1.6, Math.PI / 2);
    skilt(k, "NO SWIMMING", "#ff4040", 15.95, 5, -60, 7, 1.6, -Math.PI / 2);
    skilt(k, "CONTROL ROOM", "#39ff88", 0, 8.9, -150.98, 5, 1.1, 0);
    k.fjendeData = [["lilla", -3.5, -29, 0], ["lilla", 4, -30.5, 0], ["slime", -5, -55.5, 2.4], ["slime", 5, -56.5, 2.4], ["lilla", 11.5, -53.5, 6], ["lilla", -4, -79, 2.4], ["slime", 4, -82, 2.4], ["lilla", 0, -84, 2.4],
      ["lilla", -4, -108, 4.2], ["slime", 4, -110, 4.2], ["lilla", 0, -112, 4.2], ["slime", -5, -133, 4.2], ["lilla", 5, -136, 4.2], ["slime", -4, -144, 4.2], ["lilla", 4, -147, 4.2]];
  }

  // ========== KAPITEL 3: PARKEN (finalen) ==========
  const PARK = nytKapitel("FINAL CHAPTER", "THE TIGER MAN", 3, {
    taage: [0x0a0d16, 30, 105], regn: false, hemi: 0.5, maane: 0.7, start: [0, 0, 19, 0], faldY: -20
  });
  const PARK_KANT = 27; // så langt ud kan tigeren og klumperne gå
  {
    const k = PARK;
    const W = 28.5; // murenes midte
    blok(k, 0, 0, 0, 2 * W + 2, 1, 2 * W + 2, M.sten, { flise: 3 });
    blok(k, 0, 0, -W - 14, 8, 1, 26, M.asfalt, { flise: 4 });
    blok(k, -(W + 3) / 2, 5, -W, W - 3, 5, 1, M.mur);
    blok(k, (W + 3) / 2, 5, -W, W - 3, 5, 1, M.mur);
    blok(k, 0, 5, W, 2 * W, 5, 1, M.mur);
    blok(k, -W, 5, 0, 1, 5, 2 * W, M.mur);
    blok(k, W, 5, 0, 1, 5, 2 * W, M.mur);
    blok(k, -4.5, 7, -W - 14, 1, 7, 26, M.mur);
    blok(k, 4.5, 7, -W - 14, 1, 7, 26, M.mur);
    blok(k, 0, 7, -W - 27.5, 10, 7, 1, M.mur);
    // Porten
    for (const s of [-1, 1]) blok(k, s * 3.4, 6.2, -W, 0.8, 6.2, 1.2, M.beton, { flise: 1 });
    const bue = mesh(new THREE.BoxGeometry(7.6, 0.8, 1.2), M.beton); pynt(k, bue, 0, 6.6, -W);
    skilt(k, "TIGER PARK", "#ffb03a", 0, 6.6, -W + 0.65, 6, 0.75, 0);
    // Springvandet i midten
    const fontKasse = blok(k, 0, 0.7, -2, 5, 0.7, 5, M.beton, { flise: 1 });
    const vand = mesh(new THREE.PlaneGeometry(4.4, 4.4), M.vand); vand.rotation.x = -Math.PI / 2; pynt(k, vand, 0, 0.62, -2);
    const soejle = mesh(new THREE.CylinderGeometry(0.3, 0.45, 2.2, 12), M.sten); pynt(k, soejle, 0, 1.8, -2);
    const skaal = mesh(new THREE.CylinderGeometry(1, 0.4, 0.35, 16), M.sten); pynt(k, skaal, 0, 2.9, -2);
    // Resterne, når tigeren har smadret det: knækkede kantstykker, et rør der stikker op, og en stor vandpyt
    const rester = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const v = (i / 7) * Math.PI * 2 + rnd(-0.2, 0.2);
      const stk = mesh(new THREE.BoxGeometry(rnd(0.8, 1.6), rnd(0.2, 0.55), 0.45), M.beton);
      stk.position.set(Math.cos(v) * 2.3, 0.15, Math.sin(v) * 2.3);
      stk.rotation.set(rnd(-0.4, 0.4), -v + Math.PI / 2, rnd(-0.3, 0.3));
      rester.add(stk);
    }
    const roer = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 10), M.roer); roer.position.y = 0.3; rester.add(roer);
    const pyt = mesh(new THREE.CircleGeometry(4.5, 32), M.vand); pyt.rotation.x = -Math.PI / 2; pyt.position.y = 0.02; rester.add(pyt);
    rester.visible = false;
    pynt(k, rester, 0, 0, -2);
    // Vandet, der sprøjter op af det knækkede rør
    const gejser = [];
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xa8dcff, transparent: true, opacity: 0.55, depthWrite: false }));
      g.userData = { t: i / 16, v: rnd(0, 6.3) };
      g.visible = false;
      gejser.push(pynt(k, g, 0, 0.5, -2));
    }
    k.springvand = { kasse: fontKasse, dele: [fontKasse.mesh, vand, soejle, skaal], rester, gejser };
    k.nulstil = () => {
      const sv = k.springvand;
      for (const d of sv.dele) d.visible = true;
      if (!k.kasser.includes(sv.kasse)) k.kasser.push(sv.kasse);
      if (!k.skydbare.includes(sv.kasse.mesh)) k.skydbare.push(sv.kasse.mesh);
      sv.rester.visible = false;
      for (const g of sv.gejser) g.visible = false;
      for (const s of k.sproejt) s.visible = true;
      for (const b of brokker.splice(0)) storyGruppe.remove(b.m);
      k.smadret = false;
    };
    k.sproejt = [];
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0x9fd8ff, transparent: true, opacity: 0.5, depthWrite: false }));
      s.scale.setScalar(0.35); s.userData = { t: i / 10, v: rnd(0, 6.3) };
      k.sproejt.push(pynt(k, s, 0, 3, -2));
    }
    // Kasser, en bil og bænke
    blok(k, -12, 1.2, 7, 2, 1.2, 2, M.trae, { flise: 0 });
    blok(k, -13.3, 2.4, 8.6, 1.4, 1.2, 1.4, M.trae, { flise: 0 });
    blok(k, 13, 1.2, -9, 2, 1.2, 2, M.trae, { flise: 0 });
    blok(k, -14, 1.2, -14, 2, 1.2, 2, M.trae, { flise: 0 });
    blok(k, 8, 1.2, 14, 2, 1.2, 2, M.trae, { flise: 0 });
    blok(k, -20, 1.2, -4, 2, 1.2, 2, M.trae, { flise: 0 });
    blok(k, 19, 1.0, 16, 2.1, 0.75, 4.4, M.bil, { flise: 0 });
    blok(k, 19, 1.65, 16.3, 1.8, 0.65, 2.3, M.rude, { flise: 0 });
    for (const [a, b] of [[-0.95, -1.4], [0.95, -1.4], [-0.95, 1.4], [0.95, 1.4]]) {
      const hjul = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 16), M.gummi); hjul.rotation.z = Math.PI / 2; pynt(k, hjul, 19 + a, 0.36, 16 + b);
    }
    for (const [x, z, ry] of [[-22, -5, Math.PI / 2], [22, 2, -Math.PI / 2], [-7, 23, Math.PI], [7, -23, 0]]) {
      const baenk = new THREE.Group();
      const saede = mesh(new THREE.BoxGeometry(2, 0.08, 0.5), M.trae); saede.position.y = 0.5; baenk.add(saede);
      const ryg = mesh(new THREE.BoxGeometry(2, 0.5, 0.06), M.trae); ryg.position.set(0, 0.8, -0.24); baenk.add(ryg);
      baenk.rotation.y = ry;
      pynt(k, baenk, x, 0, z);
    }
    for (const [x, z] of [[-21, -20], [21, -19], [-22, 19], [22, 8], [-10, -22], [10, 22], [-23, 4], [23, -6]]) {
      const t = new THREE.Group();
      const st = mesh(new THREE.CylinderGeometry(0.22, 0.32, 4, 8), M.stamme); st.position.y = 2; t.add(st);
      for (const [a, b, c, s] of [[0, 4.6, 0, 1.8], [0.9, 4, 0.4, 1.3], [-0.8, 4.2, -0.5, 1.4]]) { const kr = mesh(new THREE.IcosahedronGeometry(s, 1), M.blad); kr.position.set(a, b, c); t.add(kr); }
      pynt(k, t, x, 0, z);
    }
    k.lamper = [];
    for (const [x, z] of [[-18, -18], [18, -18], [-18, 18], [18, 18]]) {
      const pael = mesh(new THREE.CylinderGeometry(0.08, 0.12, 5, 8), M.moerkMetal); pynt(k, pael, x, 2.5, z);
      k.lamper.push(lampe(k, x, 5.1, z, 0xffc98a, 55, 28));
    }
    const maane = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xdde6ff, transparent: true, depthWrite: false, fog: false }));
    maane.scale.setScalar(30); pynt(k, maane, 40, 55, -100);
  }

  {
    const antal = (k) => { let n = 0; k.gruppe.traverse((o) => { if (o.isPointLight) n++; }); return n; };
    const maks = Math.max(...kapitler.map(antal));
    for (const k of kapitler) for (let i = antal(k); i < maks; i++) { const l = new THREE.PointLight(0x000000, 0, 1); l.position.set(k.x0, -50, 0); k.gruppe.add(l); }
  }

  // ---------- Lys og regn ----------
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  const gemt = { hemi: hemi ? hemi.intensity : 0, hemiFarve: hemi ? hemi.color.clone() : null, loft: loftLys.intensity, naer: scene.fog.near, fjern: scene.fog.far };
  const maaneLys = new THREE.DirectionalLight(0x8fa6ff, 0);
  storyGruppe.add(maaneLys);
  storyGruppe.add(maaneLys.target);

  const REGN = 1400;
  const regnPos = new Float32Array(REGN * 6);
  const regnGeo = new THREE.BufferGeometry();
  regnGeo.setAttribute("position", new THREE.BufferAttribute(regnPos, 3));
  const regn = new THREE.LineSegments(regnGeo, new THREE.LineBasicMaterial({ color: 0x9fb4d8, transparent: true, opacity: 0.32 }));
  regn.frustumCulled = false;
  storyGruppe.add(regn);
  function nulstilRegn() {
    const p = kamera.position;
    for (let i = 0; i < REGN; i++) {
      const x = p.x + rnd(-16, 16), y = p.y + rnd(-8, 12), z = p.z + rnd(-16, 16);
      regnPos.set([x, y, z, x - 0.03, y - 0.5, z], i * 6);
    }
    regnGeo.attributes.position.needsUpdate = true;
  }
  function opdaterRegn(dt) {
    const p = kamera.position;
    for (let i = 0; i < REGN; i++) {
      const j = i * 6;
      let y = regnPos[j + 1] - 24 * dt;
      let x = regnPos[j], z = regnPos[j + 2];
      if (y < p.y - 9 || Math.abs(x - p.x) > 17 || Math.abs(z - p.z) > 17) { y = p.y + rnd(6, 12); x = p.x + rnd(-16, 16); z = p.z + rnd(-16, 16); }
      regnPos[j] = x; regnPos[j + 1] = y; regnPos[j + 2] = z;
      regnPos[j + 3] = x - 0.03; regnPos[j + 4] = y - 0.5; regnPos[j + 5] = z;
    }
    regnGeo.attributes.position.needsUpdate = true;
  }

  // ---------- Personerne ----------
  const hudMat = std(0xd9a58a, null, { roughness: 0.7 });
  const skoMat = std(0x141414);
  // En person: ben med knæ, krop, arme og et hoved, der er et billede (det drejer sig altid mod en)
  function lavPerson({ tex, hovedB = 0.5, hovedH = 0.66, troeje, bukser, arm = hudMat, str = 1, video = false }) {
    const p = new THREE.Group();
    const krop = new THREE.Group();
    p.add(krop);
    const m = (mat, b, h, d, x, y, z, foraelder = krop) => { const k = mesh(new THREE.BoxGeometry(b, h, d), mat); k.position.set(x, y, z); k.castShadow = true; foraelder.add(k); return k; };
    const ben = [-0.13, 0.13].map((x) => {
      const hofte = new THREE.Group(); hofte.position.set(x, 0.92, 0); krop.add(hofte);
      m(bukser, 0.2, 0.47, 0.22, 0, -0.23, 0, hofte);
      const knae = new THREE.Group(); knae.position.y = -0.46; hofte.add(knae);
      m(bukser, 0.18, 0.42, 0.2, 0, -0.21, 0, knae);
      m(skoMat, 0.2, 0.09, 0.3, 0, -0.42, 0.04, knae);
      return { hofte, knae };
    });
    const torso = m(troeje, 0.56, 0.72, 0.3, 0, 1.28, 0);
    const arme = [-0.36, 0.36].map((x) => {
      const skulder = new THREE.Group(); skulder.position.set(x, 1.58, 0); krop.add(skulder);
      m(troeje, 0.17, 0.27, 0.17, 0, -0.12, 0, skulder);
      m(arm, 0.13, 0.5, 0.13, 0, -0.45, 0, skulder);
      return skulder;
    });
    m(hudMat, 0.16, 0.14, 0.16, 0, 1.7, 0);
    const hoved = new THREE.Group();
    hoved.position.y = 1.7 + hovedH / 2 - 0.06;
    krop.add(hoved);
    const ansigt = mesh(new THREE.PlaneGeometry(hovedB, hovedH), new THREE.MeshBasicMaterial({ map: tex, transparent: !video, alphaTest: video ? 0 : 0.35, side: THREE.DoubleSide, toneMapped: false, color: 0xdddddd }));
    hoved.add(ansigt);
    p.scale.setScalar(str);
    p.userData = { krop, ben, arme, hoved, ansigt, torso, fase: Math.random() * 6, hovedH, str, billboard: true, tilstand: "staa", vend: 0 };
    return p;
  }
  // Løb/gang: benene og armene svinger, kroppen hopper lidt
  function animer(p, dt, fart) {
    const u = p.userData;
    const s = Math.min(1, fart / 4);
    u.fase += dt * (2 + fart * 1.6);
    const sv = Math.sin(u.fase);
    u.ben[0].hofte.rotation.x = sv * 0.9 * s;
    u.ben[1].hofte.rotation.x = -sv * 0.9 * s;
    u.ben[0].knae.rotation.x = Math.max(0, Math.cos(u.fase)) * 1.2 * s;
    u.ben[1].knae.rotation.x = Math.max(0, -Math.cos(u.fase)) * 1.2 * s;
    u.arme[0].rotation.x = -sv * 0.95 * s;
    u.arme[1].rotation.x = sv * 0.95 * s;
    u.arme[0].rotation.z = u.arme[1].rotation.z = 0;
    u.krop.position.y = Math.abs(Math.cos(u.fase)) * 0.09 * s;
    u.krop.rotation.x = 0.18 * s;
  }
  function nulstilPose(p) {
    const u = p.userData;
    for (const b of u.ben) { b.hofte.rotation.set(0, 0, 0); b.knae.rotation.set(0, 0, 0); }
    for (const a of u.arme) a.rotation.set(0, 0, 0);
    u.krop.position.set(0, 0, 0); u.krop.rotation.set(0, 0, 0);
    p.rotation.set(0, p.rotation.y, 0);
  }
  // Hovedet (billedet) drejes, så man altid ser ansigtet
  function vendHoved(p) {
    const u = p.userData;
    if (!u.billboard) return;
    u.hoved.getWorldPosition(tmp);
    const vinkel = Math.atan2(kamera.position.x - tmp.x, kamera.position.z - tmp.z);
    u.hoved.rotation.y = vinkel - p.rotation.y - (p.parent === stol ? stol.rotation.y : 0);
  }
  const hovedPos = (p, op = 0) => { p.userData.hoved.getWorldPosition(tmp2); return tmp2.clone().add(v3(0, op, 0)); };
  const drejMod = (a, b, f) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * f; };

  // Ham, der er bange (og som bliver taget)
  const fyren = lavPerson({ tex: fyrTex, hovedB: 0.5, hovedH: 0.67, troeje: std(0x34373c), bukser: std(0x1b1c21) });
  { // rygsæk og en blodplet, der vises, når tigeren har taget ham
    const saek = mesh(new THREE.BoxGeometry(0.42, 0.5, 0.18), std(0x101114)); saek.position.set(0, 1.3, -0.24); fyren.userData.krop.add(saek);
    const plet = mesh(new THREE.BoxGeometry(0.4, 0.3, 0.02), std(0x7a0808, null, { roughness: 0.4 })); plet.position.set(0.05, 1.2, 0.16); plet.visible = false;
    fyren.userData.krop.add(plet); fyren.userData.plet = plet;
  }
  // Tiger-manden: stor, med camo-vest, stribede arme og tigeransigtet
  const tigerKropMat = std(0xffffff, camoTex);
  const tiger = lavPerson({ tex: tigerAnsigt, hovedB: 0.82, hovedH: 1.16, troeje: tigerKropMat, bukser: std(0x2a2a22), arm: std(0xffffff, stribeTex), str: 1.9 });
  {
    const u = tiger.userData;
    // Halen: 7 led, der svinger efter hinanden
    const haleMat = std(0xffffff, stribeTex);
    u.hale = [];
    let led = new THREE.Group(); led.position.set(0, 0.98, -0.16); u.krop.add(led);
    for (let i = 0; i < 7; i++) {
      const tyk = 0.075 - i * 0.007;
      const stk = mesh(new THREE.CylinderGeometry(tyk * 0.85, tyk, 0.2, 7), i === 6 ? std(0x1a0e05) : haleMat);
      stk.rotation.x = Math.PI / 2; stk.position.z = -0.1; stk.castShadow = true;
      led.add(stk);
      u.hale.push(led);
      const naeste = new THREE.Group(); naeste.position.z = -0.2; led.add(naeste); led = naeste;
    }
    u.dampUr = 1; u.snerrUr = 5; u.ryst = 0; u.torsoY = u.torso.position.y;
    for (const [x, y] of [[-0.15, 1.38], [0.15, 1.38], [0, 1.16]]) { const lomme = mesh(new THREE.BoxGeometry(0.2, 0.18, 0.08), std(0x3a3a28)); lomme.position.set(x, y, 0.18); u.krop.add(lomme); }
    for (const a of u.arme) for (let i = 0; i < 3; i++) { const klo = mesh(new THREE.ConeGeometry(0.025, 0.12, 6), std(0xf2eee0)); klo.position.set((i - 1) * 0.04, -0.75, 0.04); klo.rotation.x = Math.PI; a.add(klo); }
    u.oejne = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xff2000, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    u.oejne.scale.setScalar(1.8); u.oejne.position.z = -0.05; u.hoved.add(u.oejne);
    u.mund = v3(0.13, -0.24, 0.05); // hvor munden sidder på billedet
  }
  // Ham fra GIF'en (videoen er hans hoved)
  const gif = lavPerson({ tex: gifTex, hovedB: 0.72, hovedH: 0.72, troeje: std(0x2b4bd0, null, { metalness: 0.3, roughness: 0.5 }), bukser: std(0x1c2233), arm: std(0x2b4bd0, null, { metalness: 0.3, roughness: 0.5 }), video: true });
  {
    const ramme = mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xd7ff2a, side: THREE.DoubleSide, toneMapped: false }));
    ramme.position.z = -0.01; gif.userData.hoved.add(ramme);
    const krave = mesh(new THREE.BoxGeometry(0.6, 0.12, 0.34), std(0xd7ff2a)); krave.position.y = 1.62; gif.userData.krop.add(krave);
    const pistol = mesh(new THREE.BoxGeometry(0.07, 0.11, 0.3), std(0x1a2a6a, null, { metalness: 0.6, roughness: 0.3 })); pistol.position.set(0, -0.72, 0.1); gif.userData.arme[1].add(pistol);
    gif.userData.vaaben = pistol;
  }
  // Den stærke mand: hele billedet, der går og vipper
  const staerk = new THREE.Group();
  {
    const plan = mesh(new THREE.PlaneGeometry(3.0, 3.28), new THREE.MeshBasicMaterial({ map: staerkTex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, toneMapped: false, color: 0xe0e0e0 }));
    plan.position.y = 1.64;
    staerk.add(plan);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xa040ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.setScalar(6); gl.position.set(0, 1.8, -0.2); staerk.add(gl);
    staerk.userData = { plan, gl, hoved: plan, hovedH: 3.28, str: 1, fase: 0 };
  }
  // Kørestolen (fyren sidder i den til sidst)
  const stol = new THREE.Group();
  {
    const s = std(0x2a2d33, null, { metalness: 0.7, roughness: 0.35 });
    const blaa = std(0x1d3f8a);
    const k = (mat, b, h, d, x, y, z) => { const m = mesh(new THREE.BoxGeometry(b, h, d), mat); m.position.set(x, y, z); stol.add(m); };
    k(blaa, 0.5, 0.07, 0.46, 0, 0.52, 0);
    k(blaa, 0.5, 0.5, 0.05, 0, 0.82, -0.23);
    for (const x of [-0.27, 0.27]) {
      k(s, 0.04, 0.04, 0.46, x, 0.72, 0);
      k(s, 0.03, 0.5, 0.03, x, 0.55, -0.23);
      k(s, 0.03, 0.03, 0.2, x, 1.05, -0.3);
      const hjul = mesh(new THREE.TorusGeometry(0.31, 0.03, 8, 28), s); hjul.rotation.y = Math.PI / 2; hjul.position.set(x * 1.12, 0.33, -0.05); stol.add(hjul);
      for (let i = 0; i < 4; i++) { const eger = mesh(new THREE.BoxGeometry(0.01, 0.6, 0.012), s); eger.rotation.x = i * Math.PI / 4; eger.position.copy(hjul.position); stol.add(eger); }
      const lille = mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), s); lille.rotation.y = Math.PI / 2; lille.position.set(x * 0.8, 0.08, 0.28); stol.add(lille);
    }
    k(s, 0.4, 0.03, 0.14, 0, 0.12, 0.4);
    stol.visible = false;
  }
  const personer = [fyren, tiger, gif];
  for (const p of [...personer, staerk, stol]) { p.visible = false; storyGruppe.add(p); }

  // ---------- Effekter: ringe, blod på jorden, slimklatter, damp ----------
  const effekter = [];
  function chokboelge(pos, farve = 0xffb03a, str = 7) {
    const m = mesh(ringGeo, new THREE.MeshBasicMaterial({ color: farve, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y += 0.1;
    storyGruppe.add(m);
    effekter.push({ m, liv: 0.6, start: 0.6, vaekst: str });
  }
  const pletGeo = new THREE.CircleGeometry(1, 14);
  const pletter = [];
  function blodPlet(pos, s = rnd(0.12, 0.35)) {
    const m = mesh(pletGeo, new THREE.MeshBasicMaterial({ color: 0x6a0606, transparent: true, opacity: 0.85, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.scale.setScalar(s); m.position.set(pos.x, (pos.y || 0) + 0.02 + Math.random() * 0.01, pos.z);
    storyGruppe.add(m);
    pletter.push({ m, liv: 14 });
    if (pletter.length > 60) { const p = pletter.shift(); storyGruppe.remove(p.m); p.m.material.dispose(); }
  }
  const blodFarve = typeof BLOD_FARVE !== "undefined" ? BLOD_FARVE : new THREE.Color(0x6e0a0a);
  const partikler = (pos, antal, farve, str, fart, tyngde, liv) => { if (typeof lavPartikler === "function") lavPartikler(pos, antal, farve, str, fart, tyngde, liv); };
  const SLIM_FARVE = new THREE.Color(0x4cff4c), LILLA_FARVE = new THREE.Color(0xb060ff), GUL_FARVE = new THREE.Color(0xffd27a);
  // Dråber, der falder fra tigerens mund
  const draaber = [];
  const draabeGeo = new THREE.SphereGeometry(0.045, 6, 4);
  const draabeMat = new THREE.MeshBasicMaterial({ color: 0x9a0a0a });
  function draabe(pos) {
    const m = mesh(draabeGeo, draabeMat); m.scale.y = 2.2; m.position.copy(pos);
    storyGruppe.add(m);
    draaber.push({ m, vy: 0 });
  }

  // ---------- Lyde ----------
  // Lydfiler (tigerbrøl og snerren fra billeder/broel.js). De pakkes ud første gang og gemmes.
  const lydBuffere = {};
  function hentKlip(navn, src) {
    if (lydBuffere[navn] !== undefined || typeof src !== "string") return;
    lydBuffere[navn] = null;
    const k = lydKontekst();
    fetch(src).then((r) => r.arrayBuffer()).then((a) => k.decodeAudioData(a)).then((b) => { lydBuffere[navn] = b; }).catch(() => {});
  }
  function spilKlip(navn, styrke = 1, hastighed = 1) {
    const b = lydBuffere[navn];
    if (!b || !indst.lyd) return false;
    const k = lydKontekst();
    const kilde = k.createBufferSource();
    kilde.buffer = b;
    kilde.playbackRate.value = hastighed;
    const g = k.createGain();
    g.gain.value = styrke * indst.lyd / 100;
    kilde.connect(g).connect(typeof lydUd === "function" ? lydUd() : k.destination);
    kilde.start();
    return true;
  }
  function hentLyde() {
    if (typeof TIGER_BROEL !== "undefined") hentKlip("broel", TIGER_BROEL);
    if (typeof TIGER_SNERR !== "undefined") hentKlip("snerr", TIGER_SNERR);
  }
  const sLyd = {
    broel() { if (spilKlip("broel", 1.1, rnd(0.92, 1.02))) { tone(60, 0.9, 0.25, "sine", 35); return; } this.broelGammel(); },
    snerr(styrke = 0.8, hastighed = 1) { if (!spilKlip("snerr", styrke, hastighed)) tone(120 * hastighed, 0.5, 0.25, "sawtooth", 60); },
    broelGammel() { tone(95, 1.3, 0.5, "sawtooth", 38); tone(150, 1.0, 0.35, "square", 55, 0.08); stoej(1.2, 260, 0.6); stoej(0.8, 900, 0.25, 0.1); },
    skrig() { tone(820, 1.1, 0.18, "sawtooth", 260); tone(870, 0.9, 0.12, "triangle", 330, 0.05); },
    trin() { stoej(0.05, 300, 0.12); },
    tungtTrin() { tone(55, 0.3, 0.6, "sine", 30); stoej(0.18, 140, 0.5); },
    doer() { tone(260, 0.9, 0.12, "sawtooth", 520); stoej(0.4, 700, 0.15); },
    kast() { tone(340, 0.18, 0.15, "sine", 120); },
    plask() { stoej(0.25, 900, 0.35); tone(200, 0.2, 0.2, "sine", 80); },
    blip() { tone(560 + Math.random() * 120, 0.05, 0.05, "square", 520); },
    slag() { stoej(0.15, 500, 0.6); tone(110, 0.2, 0.4, "square", 50); },
    land() { tone(48, 0.6, 0.7, "sine", 25); stoej(0.5, 180, 0.7); },
    op() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 0.18, "triangle", f, i * 0.12)); },
    doed() { tone(300, 1.2, 0.3, "sawtooth", 60); stoej(0.6, 300, 0.3); },
    sejr() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 0.2, "triangle", f, i * 0.18)); },
    hjerte() { tone(62, 0.12, 0.35, "sine", 45); tone(55, 0.1, 0.28, "sine", 40, 0.18); }
  };

  // ---------- Historien kører som en række trin, der venter på hinanden ----------
  const STOP = { stop: true };
  const ventere = [];
  const vent = (sek) => new Promise((res, rej) => ventere.push({ sek, res, rej }));
  const naar = (fn) => new Promise((res, rej) => ventere.push({ fn, res, rej }));
  const stille = (p) => { if (p && p.catch) p.catch(() => {}); return p; };
  function koerVentere(dt) {
    for (let i = ventere.length - 1; i >= 0; i--) {
      const v = ventere[i];
      if (v.fn ? v.fn() : (v.sek -= dt) <= 0) { ventere.splice(i, 1); v.res(); }
    }
  }
  function stopHistorien() { for (const v of ventere.splice(0)) v.rej(STOP); }

  // ---------- Tegnebobler ----------
  const NAVNE = { fyren: ["Scared guy", "#2a7fff"], tiger: ["Tiger Man", "#ff6a00"], gif: ["Survivor", "#5c8a00"], staerk: ["Strong Man", "#8a2be2"], du: ["You", "#0a8fb0"] };
  const ANKRE = { fyren: () => fyren, tiger: () => tiger, gif: () => gif, staerk: () => staerk };
  const bobler = {};
  function sig(hvem, tekst, sek) {
    let b = bobler[hvem];
    if (!b) {
      const el = document.createElement("div");
      el.className = "story-boble" + (hvem === "du" ? " du" : "");
      el.innerHTML = "<small></small><p style='margin:0'></p>";
      el.querySelector("small").textContent = NAVNE[hvem][0];
      el.style.setProperty("--bf", NAVNE[hvem][1]);
      lag.appendChild(el);
      b = bobler[hvem] = { el, p: el.querySelector("p") };
    }
    for (const [h, a] of Object.entries(bobler)) if (h !== hvem && a.el.classList.contains("vis")) { a.el.classList.remove("vis"); a.id++; }
    b.fuld = tekst; b.vist = 0; b.tid = sek; b.id = (b.id || 0) + 1;
    b.p.textContent = "";
    b.el.classList.toggle("raab", /!!|RAAA|GRR|AAAH/.test(tekst));
    b.el.classList.add("vis");
    const id = b.id;
    return vent(sek).then(() => { if (b.id === id) b.el.classList.remove("vis"); });
  }
  const snak = (hvem, tekst, sek) => stille(sig(hvem, tekst, sek));
  function skjulBobler() { for (const b of Object.values(bobler)) { b.el.classList.remove("vis"); b.id++; } }
  function opdaterBobler(dt) {
    kamera.updateMatrixWorld();
    for (const [hvem, b] of Object.entries(bobler)) {
      if (!b.el.classList.contains("vis")) continue;
      // Skrivemaskine: bogstaverne kommer et ad gangen
      if (b.vist < b.fuld.length) {
        const foer = Math.floor(b.vist);
        b.vist += dt * 45;
        if (Math.floor(b.vist) !== foer && foer % 3 === 0) sLyd.blip();
        b.p.textContent = b.fuld.slice(0, Math.floor(b.vist));
      }
      if (hvem === "du") continue;
      const p = ANKRE[hvem]();
      const u = p.userData;
      const pos = hovedPos(p, (u.hovedH / 2 + 0.12) * (u.str || 1));
      if (p === staerk) pos.y = staerk.position.y + 3.4;
      saetPaaSkaerm(b.el, pos, 70);
    }
  }
  // Sæt et HTML-element der, hvor et punkt i 3D er på skærmen. Er det bag en, sættes det ude i kanten.
  function saetPaaSkaerm(el, pos, kant) {
    tmp.copy(pos).project(kamera);
    let x = tmp.x, y = tmp.y;
    if (tmp.z > 1) { x = -x; y = -y; if (Math.abs(x) < 1 && Math.abs(y) < 1) { const s = 1 / Math.max(Math.abs(x), Math.abs(y), 0.001); x *= s; y *= s; } }
    const px = Math.min(innerWidth - kant, Math.max(kant, (x * 0.5 + 0.5) * innerWidth));
    const py = Math.min(innerHeight - 30, Math.max(kant * 1.6, (-y * 0.5 + 0.5) * innerHeight));
    el.style.left = px + "px";
    el.style.top = py + "px";
    return tmp.z <= 1 && Math.abs(tmp.x) <= 1 && Math.abs(tmp.y) <= 1;
  }

  // ---------- Små hjælpere til historien ----------
  function fade(til, sek) {
    fadeEl.style.transition = `opacity ${sek}s`;
    fadeEl.style.opacity = til;
    return vent(sek);
  }
  function titel(lille, stor, sek, under = "") {
    titelEl.querySelector("small").textContent = lille;
    titelEl.querySelector("b").textContent = stor;
    titelEl.querySelector("p").innerHTML = under;
    titelEl.classList.add("vis");
    return vent(sek).then(() => titelEl.classList.remove("vis"));
  }
  const film = (paa) => lag.classList.toggle("film", paa);
  function opgave(tekst) { opgaveEl.textContent = tekst || ""; opgaveEl.classList.toggle("vis", !!tekst); }
  let maalPunkt = null;
  function maal(pos, tekst) { maalPunkt = pos; maalEl.style.opacity = ""; maalEl.dataset.tekst = tekst || ""; maalEl.querySelector("b").textContent = tekst || ""; maalEl.classList.toggle("vis", !!pos); }
  let frys = null; // står man fast (i en filmscene)? Med frys.r kan man gå rundt inden for et lille område
  const frysSpiller = () => { frys = kamera.position.clone(); fart.set(0, 0); };
  let kig = null;
  function kigPaa(pos, sek = 0.6) {
    const d = pos.clone().sub(kamera.position);
    kig = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)), t: 0, sek };
  }
  let ryst = 0, rystX = 0, rystY = 0;
  const rystelse = (s) => { ryst = Math.max(ryst, s); };

  // ---------- Fjenderne: slime-mænd og lilla mænd, der kaster slim ----------
  const slimeKrop = std(0x3fd04a, null, { roughness: 0.25, emissive: 0x0c3a10, transparent: true, opacity: 0.92 });
  const lillaKrop = std(0x5a2a9a, null, { roughness: 0.6 });
  const kast = [];
  const kastGeo = new THREE.SphereGeometry(0.22, 12, 8);
  const klumpGeo = new THREE.IcosahedronGeometry(0.11, 0);
  const klumpMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.3, metalness: 0.2 });
  const KLUMP_FARVE = new THREE.Color(0x111111), ORANGE_FARVE = new THREE.Color(0xff8a1a);
  const KLUMP_SKADE = 4;   // en sort klump tager kun lidt liv
  const KLUMP_LIV = 60;
  const kastMat = new THREE.MeshBasicMaterial({ color: 0x66ff4a, toneMapped: false });
  function lavFjende(k, [type, x, z, top]) {
    if (type === "klump") return lavKlump(k, x, z, top);
    const slim = type === "slime";
    const p = lavPerson({ tex: slim ? slimeTex : lillaTex, hovedB: 0.66, hovedH: 0.66, troeje: slim ? slimeKrop : lillaKrop, bukser: slim ? slimeKrop : std(0x241238), arm: slim ? slimeKrop : lillaKrop, str: 1.08, video: slim });
    p.position.set(k.x0 + x, top, z);
    storyGruppe.add(p);
    const f = { p, type, liv: FJENDE_LIV, doed: false, doer: 0, kastUr: rnd(1.2, 3), hjem: p.position.clone(), fase: Math.random() * 6, blink: 0, dele: [] };
    p.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.isMeshStandardMaterial) o.material = o.material.clone();
      o.userData = { fjende: f, del: o === p.userData.ansigt ? "hoved" : "krop" };
      f.dele.push(o);
      skydbart.push(o);
    });
    // En lille glød over hovedet, så man kan se dem på afstand
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: slim ? 0x4cff4c : 0xb060ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.setScalar(1.6); p.userData.hoved.add(gl); gl.position.z = -0.05;
    p.visible = true;
    return f;
  }
  // En Fitwi klump: en lille tiger-mand (halv størrelse) med tiger-ansigtet
  function lavKlump(k, x, z, top) {
    const p = lavPerson({ tex: tigerAnsigt, hovedB: 0.82, hovedH: 1.16, troeje: tigerKropMat, bukser: std(0x2a2a22), arm: std(0xffffff, stribeTex), str: 0.5 });
    p.position.set(k.x0 + x, top, z);
    storyGruppe.add(p);
    const f = { p, type: "klump", klump: true, liv: KLUMP_LIV, doed: false, doer: 0, kastUr: rnd(1.2, 2.6), hjem: p.position.clone(), fase: Math.random() * 6, hop: Math.random() * 6, blink: 0, dele: [] };
    p.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.isMeshStandardMaterial) o.material = o.material.clone();
      o.userData = { fjende: f, del: o === p.userData.ansigt ? "hoved" : "krop" };
      f.dele.push(o);
      skydbart.push(o);
    });
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xff8a1a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.scale.setScalar(2); p.userData.hoved.add(gl); gl.position.z = -0.05;
    p.visible = true;
    return f;
  }
  // Tigeren slipper en flok Fitwi klumper fri rundt om sig
  function slipKlumper(n) {
    for (let i = 0; i < n; i++) {
      const v = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const x = tiger.position.x + Math.cos(v) * 2.6, z = tiger.position.z + Math.sin(v) * 2.6;
      const f = lavKlump(PARK, x - PARK.x0, z, 0);
      f.kastUr = rnd(1.5, 3);
      PARK.fjender.push(f);
      partikler(v3(x, 0.6, z), 12, ORANGE_FARVE, 0.07, 4, 10, 0.6);
    }
    sLyd.snerr(0.5, 1.7);
    rystelse(0.3);
  }
  function fjernFjende(f) {
    storyGruppe.remove(f.p);
    for (const d of f.dele) { const i = skydbart.indexOf(d); if (i >= 0) skydbart.splice(i, 1); }
  }
  // fraHjaelper: skuddet kom fra ham den blå (så tæller det ikke med i dine point)
  function skadFjende(f, maengde, punkt, hoved, fraHjaelper = false) {
    if (f.doed) return;
    f.liv -= maengde;
    f.blink = 1;
    const farve = f.type === "slime" ? SLIM_FARVE : f.klump ? ORANGE_FARVE : blodFarve;
    partikler(punkt, 6, farve, 0.06, 3.5, 12, 0.6);
    if (!fraHjaelper) {
      streak++; bedsteStreak = Math.max(bedsteStreak, streak);
      visTraef();
      if (typeof visSkadeTal === "function") visSkadeTal(punkt, Math.round(maengde), hoved);
    }
    if (f.liv <= 0) {
      f.doed = true; f.doer = 1;
      for (const d of f.dele) { const i = skydbart.indexOf(d); if (i >= 0) skydbart.splice(i, 1); }
      partikler(punkt, 30, f.type === "slime" ? SLIM_FARVE : f.klump ? ORANGE_FARVE : LILLA_FARVE, 0.1, 6, 10, 1);
      if (f.klump) sLyd.snerr(0.3, 1.9);
      else tone(160, 0.4, 0.2, "sawtooth", 40);
      if (!fraHjaelper) {
        drab++; point = drab;
        visBesked(f.klump ? "FITWI KLUMP DOWN" : hoved ? "HEADSHOT" : "KILL");
        if (typeof killFeed === "function") killFeed(V.navn, hoved);
        if (streak >= 3) visStreak();
      }
      opdaterOpgave();
    } else if (!fraHjaelper) lyd.ramt(0);
  }
  function opdaterFjender(dt) {
    const t = performance.now() / 1000;
    for (const f of aktivt ? aktivt.fjender : []) {
      const p = f.p, u = p.userData;
      if (f.doed) {
        if (f.doer > 0) {
          f.doer -= dt;
          p.rotation.x = Math.max(-Math.PI / 2, p.rotation.x - dt * 4);
          p.scale.setScalar((f.klump ? 0.5 : 1.08) * Math.max(0.01, Math.min(1, f.doer * 1.5)));
          if (f.doer <= 0) p.visible = false;
        }
        continue;
      }
      tmp.set(kamera.position.x - p.position.x, 0, kamera.position.z - p.position.z);
      const afst = tmp.length();
      p.rotation.y = Math.atan2(tmp.x, tmp.z);
      // Går lidt frem og tilbage, så de er sværere at ramme
      if (f.klump) {
        tmp2.set(kamera.position.x - f.hjem.x, 0, kamera.position.z - f.hjem.z);
        const a = tmp2.length();
        tmp2.normalize();
        f.hjem.addScaledVector(tmp2, (a > 8 ? 3.4 : a < 4 ? -2.5 : 0) * dt);
        f.hjem.x = Math.max(PARK.x0 - PARK_KANT, Math.min(PARK.x0 + PARK_KANT, f.hjem.x));
        f.hjem.z = Math.max(-PARK_KANT, Math.min(PARK_KANT, f.hjem.z));
        f.hop += dt * 8;
      }
      const side = Math.sin(t * 0.9 + f.fase) * (f.klump ? 2 : 1.3);
      const foer = p.position.x;
      p.position.x = f.hjem.x + Math.cos(p.rotation.y) * side;
      p.position.z = f.hjem.z - Math.sin(p.rotation.y) * side;
      if (f.klump) p.position.y = f.hjem.y + Math.abs(Math.sin(f.hop)) * 0.45;
      animer(p, dt, Math.abs(p.position.x - foer) / dt * 0.6);
      u.krop.position.y += Math.sin(t * 3 + f.fase) * 0.03;
      // Kaster slim, når man er tæt nok på
      if (afst < 36 && !doerNu && !frys) {
        f.kastUr -= dt;
        if (f.kastUr < 0.5) { u.arme[1].rotation.x = -2.8 * (1 - f.kastUr / 0.5); u.arme[1].rotation.z = 0.2; }
        if (f.kastUr <= 0) {
          f.kastUr = f.klump ? rnd(1.0, 2.0) : rnd(2.0, 3.4);
          u.arme[1].getWorldPosition(tmp2);
          const fra = tmp2.clone().add(v3(0, 0.3, 0));
          const til = kamera.position.clone().add(v3(fart.x * 0.35, -0.35, fart.y * 0.35));
          const v = til.sub(fra).normalize().multiplyScalar(15);
          const m = mesh(f.klump ? klumpGeo : kastGeo, f.klump ? klumpMat : kastMat);
          const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: f.type === "slime" ? 0x4cff4c : 0xc070ff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
          gl.scale.setScalar(1.3); m.add(gl);
          m.position.copy(fra);
          storyGruppe.add(m);
          if (f.klump) { v.multiplyScalar(0.85); m.remove(gl); gl.material.dispose(); }
          kast.push({ m, v, liv: 4, klump: f.klump, skade: f.klump ? KLUMP_SKADE : KAST_SKADE });
          sLyd.kast();
        }
      }
      // Hvid, når de bliver ramt
      f.blink = Math.max(0, f.blink - dt * 7);
      for (const d of f.dele) if (d.material.emissive) d.material.emissiveIntensity = 1, d.material.emissive.setScalar(f.blink * 0.8).add(f.type === "slime" ? new THREE.Color(0x0c3a10) : new THREE.Color(0));
      vendHoved(p);
    }
  }
  function iKasse(pos) {
    for (const b of aktivt.kasser) {
      if (Math.abs(pos.x - b.x) < b.b / 2 && Math.abs(pos.z - b.z) < b.d / 2 && pos.y < b.top && pos.y > b.top - b.hoejde) return true;
    }
    return false;
  }
  function opdaterKast(dt) {
    for (let i = kast.length - 1; i >= 0; i--) {
      const s = kast[i];
      s.m.position.addScaledVector(s.v, dt);
      s.liv -= dt;
      tmp.copy(kamera.position); tmp.y -= 0.5;
      const ramt = s.m.position.distanceTo(tmp) < 0.75;
      if (ramt || s.liv <= 0 || iKasse(s.m.position)) {
        partikler(s.m.position, 10, s.klump ? KLUMP_FARVE : SLIM_FARVE, 0.07, 3, 10, 0.5);
        if (ramt) skadSpiller(s.skade, !s.klump);
        else sLyd.plask();
        storyGruppe.remove(s.m);
        if (s.m.children[0]) s.m.children[0].material.dispose();
        kast.splice(i, 1);
      }
    }
  }

  // ---------- Spilleren: liv, død og checkpoints ----------
  let liv = SPILLER_LIV, sidstRamt = 9, doerNu = false, doedsfald = 0, drab = 0, tid = 0, faerdig = false, naaetKapitel = 0;
  let checkpoint = null, under = null, hudFoer = "", hjerteUr = 0, laastBesked = 0;
  function skadSpiller(n, slim = false) {
    if (doerNu || frys || faerdig) return;
    liv -= n;
    sidstRamt = 0;
    rystelse(0.25);
    if (slim) { sLyd.plask(); slimEl.classList.remove("vis"); void slimEl.offsetWidth; slimEl.classList.add("vis"); }
    else sLyd.slag();
    const b = $("skadeBlink"); b.classList.remove("vis"); void b.offsetWidth; b.classList.add("vis");
    if (liv <= 0) stille(doed());
  }
  async function doed(fald = false) {
    if (doerNu) return;
    doerNu = true;
    doedsfald++;
    liv = 0;
    sLyd.doed();
    if (!fald) doedEl.classList.add("vis");
    await fade(1, fald ? 0.35 : 1);
    doedEl.classList.remove("vis");
    for (const s of kast.splice(0)) storyGruppe.remove(s.m);
    tilCheckpoint();
    liv = SPILLER_LIV;
    if (boss.aktiv) { tiger.position.set(PARK.x0, 0, -12); boss.tilstand = "pause"; boss.ur = 2; }
    await fade(0, 0.6);
    doerNu = false;
  }
  function tilCheckpoint() {
    const c = checkpoint;
    kamera.position.set(c.x, c.y + OEJE_HOEJDE, c.z);
    kamera.rotation.set(0, c.yaw, 0);
    fart.set(0, 0); fartY = 0;
  }
  function opdaterHudStory() {
    const n = `${Math.ceil(liv)}|${aktivt ? aktivt.navn : ""}`;
    if (n === hudFoer) return;
    hudFoer = n;
    $("livFyld").style.width = Math.max(0, liv) + "%";
    $("livTal").textContent = Math.max(0, Math.ceil(liv));
    $("livBoks").classList.toggle("lav", liv <= 30);
    $("zombieInfo").textContent = aktivt ? aktivt.navn : "";
    roedEl.style.opacity = liv < 40 ? (40 - liv) / 40 : 0;
  }
  function opdaterOpgave() {
    const k = aktivt;
    if (!k || !k.fjender.length || !k.doer) return;
    const tilbage = k.fjender.filter((f) => !f.doed).length;
    if (tilbage > 0) { opgave(`Enemies left: ${tilbage}  ·  then reach the exit`); return; }
    if (!k.doer.aaben) {
      k.doer.laasOp();
      sLyd.op();
      visBesked("EXIT OPEN");
    }
    opgave("The exit is open! Get to the door");
    maal(k.doer.foran(0.3), "EXIT");
  }

  // ---------- Skift kapitel ----------
  let aktivt = null;
  function aktiver(k) {
    for (const kk of kapitler) {
      kk.gruppe.visible = kk === k;
      for (const f of kk.fjender) fjernFjende(f);
      kk.fjender = [];
      for (const m of kk.skydbare) { const i = skydbart.indexOf(m); if (i >= 0) skydbart.splice(i, 1); }
    }
    aktivt = k;
    if (!k) return;
    if (k.nulstil) k.nulstil();
    skjulBobler();
    naaetKapitel = Math.max(naaetKapitel, kapitler.indexOf(k));
    skydbart.push(...k.skydbare);
    k.fjender = k.fjendeData.map((d) => lavFjende(k, d));
    if (k.doer) k.doer.nulstil();
    for (const b of k.flyt) { b.x0 = b.x0 ?? b.x; }
    // Lys, tåge og himmel
    const [farve, naer, fjern] = k.taage;
    scene.background.set(farve);
    scene.fog.color.set(farve);
    scene.fog.near = naer; scene.fog.far = fjern;
    if (hemi) { hemi.intensity = k.hemi; hemi.color.set(0x8a9ad0); }
    loftLys.intensity = 0;
    maaneLys.intensity = k.maane;
    maaneLys.position.set(k.x0 - 30, 60, 40);
    maaneLys.target.position.set(k.x0, 0, -30);
    regn.visible = k.regn;
    const [x, y, z, yaw] = k.start;
    checkpoint = { x: k.x0 + x, y, z, yaw };
    tilCheckpoint();
    kamera.position.y = y + OEJE_HOEJDE;
    nulstilRegn();
    for (const p of [...personer, staerk, stol]) p.visible = false;
    for (const s of kast.splice(0)) storyGruppe.remove(s.m);
    maal(null); opgave("");
    hudFoer = "";
    opdaterOpgave();
  }

  // ---------- Personer, der løber hen til et sted ----------
  function loebTil(p, x, z, fart, ved) {
    p.userData.maal = { x, z, fart, ved };
    p.userData.tilstand = "loeb";
    return naar(() => !p.userData.maal);
  }
  function opdaterPersoner(dt) {
    for (const p of personer) {
      if (!p.visible) continue;
      const u = p.userData;
      if (p === tiger && boss.aktiv) continue;
      if (u.spring) {
        const s = u.spring;
        s.t += dt;
        const f = Math.min(1, s.t / s.sek);
        p.position.lerpVectors(s.fra, s.til, f);
        p.position.y += Math.sin(Math.PI * f) * s.h;
        u.arme[0].rotation.x = u.arme[1].rotation.x = -2.6;
        u.ben[0].hofte.rotation.x = -0.9; u.ben[1].hofte.rotation.x = 0.5;
        if (f >= 1) { u.spring = null; nulstilPose(p); sLyd.land(); rystelse(0.6); chokboelge(p.position); s.ved && s.ved(); }
      } else if (u.maal) {
        const m = u.maal;
        tmp.set(m.x - p.position.x, 0, m.z - p.position.z);
        const l = tmp.length();
        const skridt = m.fart * dt;
        if (l <= skridt) {
          p.position.x = m.x; p.position.z = m.z;
          u.maal = null; u.tilstand = "staa";
          nulstilPose(p);
          m.ved && m.ved();
        } else {
          p.position.addScaledVector(tmp.normalize(), skridt);
          p.rotation.y = drejMod(p.rotation.y, Math.atan2(tmp.x, tmp.z), Math.min(1, dt * 12));
          animer(p, dt, m.fart);
          u.trinUr = (u.trinUr || 0) - dt;
          if (u.trinUr <= 0) { u.trinUr = 1.6 / (m.fart + 1); if (p === tiger) { tone(70, 0.12, 0.25, "sine", 40); } else sLyd.trin(); }
        }
      } else if (u.tilstand === "staa" || u.tilstand === "bange") {
        animer(p, dt, 0);
        tmp.set(kamera.position.x - p.position.x, 0, kamera.position.z - p.position.z);
        p.rotation.y = drejMod(p.rotation.y, Math.atan2(tmp.x, tmp.z), Math.min(1, dt * 4));
        if (u.tilstand === "bange") { u.krop.position.x = Math.sin(performance.now() / 22) * 0.025; u.arme[0].rotation.x = u.arme[1].rotation.x = -0.4 + Math.sin(performance.now() / 60) * 0.15; }
      } else if (u.tilstand === "ligger") {
        // ligger på jorden
      } else if (u.tilstand === "haenger") {
        // hænger ud af tigerens mund og sprætter
        const t = performance.now() / 1000;
        u.arme[0].rotation.x = Math.sin(t * 11) * 1.3; u.arme[1].rotation.x = Math.cos(t * 9) * 1.3;
        u.ben[0].hofte.rotation.x = Math.sin(t * 8) * 0.7; u.ben[1].hofte.rotation.x = -Math.sin(t * 8) * 0.7;
      } else if (u.tilstand === "sidder") {
        const t = performance.now() / 1000;
        u.arme[0].rotation.x = -0.6 + Math.sin(t * 2) * 0.1; u.arme[1].rotation.x = -0.6 - Math.sin(t * 2) * 0.1;
      }
      if (u.tilstand !== "haenger") vendHoved(p);
    }
    if (staerk.visible) {
      const u = staerk.userData;
      if (u.maal) {
        const m = u.maal;
        tmp.set(m.x - staerk.position.x, 0, m.z - staerk.position.z);
        const l = tmp.length();
        if (l <= m.fart * dt) { staerk.position.x = m.x; staerk.position.z = m.z; u.maal = null; u.plan.position.y = 1.64; u.plan.rotation.z = 0; m.ved && m.ved(); }
        else {
          staerk.position.addScaledVector(tmp.normalize(), m.fart * dt);
          const foer = Math.sin(u.fase);
          u.fase += dt * 5;
          u.plan.position.y = 1.64 + Math.abs(Math.sin(u.fase)) * 0.22;
          u.plan.rotation.z = Math.sin(u.fase) * 0.07;
          if (Math.sign(foer) !== Math.sign(Math.sin(u.fase))) { sLyd.tungtTrin(); rystelse(0.18); }
        }
      }
      staerk.rotation.y = Math.atan2(kamera.position.x - staerk.position.x, kamera.position.z - staerk.position.z);
    }
  }
  function spring(p, til, sek, h, ved) {
    p.userData.spring = { fra: p.position.clone(), til, t: 0, sek, h, ved };
    p.userData.maal = null;
    return naar(() => !p.userData.spring);
  }
  // Fyren kommer i tigerens mund (han hænger ud til siden), og der drypper blod
  function iMunden() {
    const u = fyren.userData, tu = tiger.userData;
    nulstilPose(fyren);
    const fs = 0.77 / tu.str;
    fyren.position.set(tu.mund.x + 0.95 * fs, tu.mund.y, tu.mund.z + 0.04);
    fyren.rotation.set(0, 0, Math.PI / 2);
    fyren.scale.setScalar(fs);
    tu.hoved.add(fyren);
    u.tilstand = "haenger"; u.maal = null;
    u.plet.visible = true;
  }
  function udAfMunden(pos) {
    storyGruppe.attach(fyren);
    fyren.scale.setScalar(1);
    fyren.rotation.set(-Math.PI / 2, 0, 0);
    fyren.position.set(pos.x, 0.15, pos.z);
    fyren.userData.tilstand = "ligger";
    nulstilPose(fyren);
    fyren.rotation.set(-Math.PI / 2, 0, 0);
  }
  let draabeUr = 0;
  function opdaterBlod(dt) {
    if (fyren.userData.tilstand === "haenger" && tiger.visible) {
      draabeUr -= dt;
      if (draabeUr <= 0) {
        draabeUr = 0.07;
        tiger.userData.hoved.localToWorld(tmp.copy(tiger.userData.mund));
        tmp.y -= 0.1;
        draabe(tmp.clone().add(v3(rnd(-0.15, 0.15), 0, rnd(-0.1, 0.1))));
        if (Math.random() < 0.3) partikler(tmp, 2, blodFarve, 0.05, 1, 9, 0.8);
      }
    }
    for (let i = draaber.length - 1; i >= 0; i--) {
      const d = draaber[i];
      d.vy -= 14 * dt;
      d.m.position.y += d.vy * dt;
      const gulv = aktivt === PARK ? 0 : aktivt === GYDE ? 0 : -50;
      if (d.m.position.y <= gulv) { blodPlet(d.m.position, rnd(0.08, 0.22)); storyGruppe.remove(d.m); draaber.splice(i, 1); }
    }
    for (let i = pletter.length - 1; i >= 0; i--) {
      const p = pletter[i];
      p.liv -= dt;
      if (p.liv < 2) p.m.material.opacity = Math.max(0, p.liv / 2) * 0.85;
      if (p.liv <= 0) { storyGruppe.remove(p.m); p.m.material.dispose(); pletter.splice(i, 1); }
    }
    for (let i = effekter.length - 1; i >= 0; i--) {
      const e = effekter[i];
      e.liv -= dt;
      const f = 1 - e.liv / e.start;
      if (!e.straale) e.m.scale.setScalar(0.5 + f * e.vaekst);
      e.m.material.opacity = Math.max(0, 1 - f);
      if (e.liv <= 0) { storyGruppe.remove(e.m); e.m.material.dispose(); effekter.splice(i, 1); }
    }
  }

  // ---------- BOSS: tiger-manden ----------
  const boss = { aktiv: false, liv: BOSS_LIV, tilstand: "jag", ur: 0, springUr: 5, blink: 0, dele: [] };
  {
    tiger.traverse((o) => {
      if (!o.isMesh) return;
      if (o.material.isMeshStandardMaterial) o.material = o.material.clone();
      o.userData = { boss: true, del: o === tiger.userData.ansigt ? "hoved" : "krop" };
      boss.dele.push(o);
    });
  }
  function bossTilSkydbart(paa) {
    for (const d of boss.dele) {
      const i = skydbart.indexOf(d);
      if (paa && i < 0) skydbart.push(d);
      if (!paa && i >= 0) skydbart.splice(i, 1);
    }
  }
  function opdaterBossBar() {
    const f = Math.max(0, boss.liv / BOSS_LIV);
    bossEl.querySelector(".fyld").style.scale = `${f} 1`;
    bossEl.querySelector(".spor").style.scale = `${f} 1`;
    bossEl.classList.toggle("rasende", f < 0.5);
  }
  function skadBoss(maengde, punkt, hoved, fraHjaelper = false) {
    if (!boss.aktiv) return;
    boss.liv -= maengde;
    boss.blink = 1;
    partikler(punkt, 6, blodFarve, 0.07, 4, 12, 0.6);
    if (!fraHjaelper) {
      streak++; bedsteStreak = Math.max(bedsteStreak, streak);
      visTraef();
      if (typeof visSkadeTal === "function") visSkadeTal(punkt, Math.round(maengde), hoved);
      lyd.ramt(0);
    }
    if (!boss.rasende && boss.liv < BOSS_LIV / 2) {
      boss.rasende = true; visBesked("HE'S ANGRY!"); sLyd.broel(); rystelse(0.6); tiger.userData.oejne.material.opacity = 0.9;
      snak("tiger", "MORE FITWI KLUMPER!!!", 2.2);
      slipKlumper(6);
    }
    if (!boss.sidste && boss.liv < BOSS_LIV / 4 && boss.liv > 0) {
      boss.sidste = true;
      snak("tiger", "FITWI KLUMPER, PROTECT ME!!", 2.2);
      slipKlumper(5);
    }
    opdaterBossBar();
    if (boss.liv <= 0) { boss.aktiv = false; boss.tilstand = "doed"; boss.ur = 0; drab++; point = drab; bossTilSkydbart(false); tiger.userData.tilstand = "ligger"; tiger.userData.maal = null; }
  }
  function opdaterBoss(dt) {
    const u = tiger.userData;
    const t = performance.now() / 1000;
    tmp.set(kamera.position.x - tiger.position.x, 0, kamera.position.z - tiger.position.z);
    const afst = tmp.length();
    const retning = Math.atan2(tmp.x, tmp.z);
    boss.blink = Math.max(0, boss.blink - dt * 8);
    for (const d of boss.dele) if (d.material.emissive) d.material.emissive.setScalar(boss.blink * 0.7);
    u.oejne.material.opacity = boss.rasende ? 0.6 + Math.sin(t * 12) * 0.3 : 0;
    const fart = boss.rasende ? 5.8 : 4.3;
    switch (boss.tilstand) {
      case "jag": {
        tiger.rotation.y = drejMod(tiger.rotation.y, retning, Math.min(1, dt * 8));
        if (afst > 2.6) tiger.position.addScaledVector(tmp.normalize(), fart * dt);
        animer(tiger, dt, fart);
        boss.springUr -= dt;
        u.trinUr = (u.trinUr || 0) - dt;
        if (u.trinUr <= 0) { u.trinUr = 0.32; tone(65, 0.15, 0.3, "sine", 40); rystelse(0.05); }
        if (afst < 3.2) { boss.tilstand = "slag"; boss.ur = 0.45; sLyd.snerr(0.6, 1.15); }
        else if (boss.springUr <= 0 && afst > 5) { boss.tilstand = "dukker"; boss.ur = 0.7; sLyd.broel(); }
        break;
      }
      case "slag": {
        boss.ur -= dt;
        tiger.rotation.y = drejMod(tiger.rotation.y, retning, Math.min(1, dt * 6));
        u.arme[0].rotation.x = u.arme[1].rotation.x = -2.7 * Math.min(1, (0.45 - boss.ur) / 0.3);
        if (boss.ur <= 0) {
          u.arme[0].rotation.x = u.arme[1].rotation.x = 0.4;
          if (afst < 3.9) skadSpiller(SLAG_SKADE); else tone(300, 0.15, 0.15, "sine", 100);
          boss.tilstand = "pause"; boss.ur = boss.rasende ? 0.35 : 0.7;
        }
        break;
      }
      case "dukker": {
        boss.ur -= dt;
        tiger.rotation.y = drejMod(tiger.rotation.y, retning, Math.min(1, dt * 8));
        u.krop.position.y = -0.25; u.krop.rotation.x = 0.4;
        u.arme[0].rotation.x = u.arme[1].rotation.x = -1.6;
        rystelse(0.08);
        if (boss.ur <= 0) {
          const til = v3(kamera.position.x, 0, kamera.position.z);
          til.x = Math.max(PARK.x0 - PARK_KANT + 0.5, Math.min(PARK.x0 + PARK_KANT - 0.5, til.x));
          til.z = Math.max(-PARK_KANT + 0.5, Math.min(PARK_KANT - 0.5, til.z));
          boss.spring = { fra: tiger.position.clone(), til, t: 0, sek: 0.75 + afst * 0.02 };
          boss.tilstand = "spring";
          nulstilPose(tiger);
        }
        break;
      }
      case "spring": {
        const s = boss.spring;
        s.t += dt;
        const f = Math.min(1, s.t / s.sek);
        tiger.position.lerpVectors(s.fra, s.til, f);
        tiger.position.y = Math.sin(Math.PI * f) * 6;
        u.arme[0].rotation.x = u.arme[1].rotation.x = -2.8;
        u.ben[0].hofte.rotation.x = -1; u.ben[1].hofte.rotation.x = 0.6;
        if (f >= 1) {
          tiger.position.y = 0;
          nulstilPose(tiger);
          sLyd.land(); rystelse(0.9); chokboelge(tiger.position, 0xff7a1a, 9);
          partikler(tiger.position.clone().add(v3(0, 0.3, 0)), 20, GUL_FARVE, 0.08, 7, 14, 0.6);
          tmp.set(kamera.position.x - tiger.position.x, 0, kamera.position.z - tiger.position.z);
          if (tmp.length() < 4.5 && kamera.position.y - OEJE_HOEJDE < 1.5) skadSpiller(SPRING_SKADE);
          boss.springUr = boss.rasende ? rnd(3, 4.5) : rnd(6, 8);
          boss.tilstand = "pause"; boss.ur = 0.9;
        }
        break;
      }
      case "pause": {
        boss.ur -= dt;
        animer(tiger, dt, 0);
        tiger.rotation.y = drejMod(tiger.rotation.y, retning, Math.min(1, dt * 4));
        if (boss.ur <= 0) boss.tilstand = "jag";
        break;
      }
      case "doed": {
        boss.ur += dt;
        tiger.rotation.x = Math.max(-Math.PI / 2, -boss.ur * 2.2);
        tiger.position.y = Math.max(-0.2, -boss.ur * 0.2);
        break;
      }
    }
    tiger.position.x = Math.max(PARK.x0 - PARK_KANT, Math.min(PARK.x0 + PARK_KANT, tiger.position.x));
    tiger.position.z = Math.max(-PARK_KANT, Math.min(PARK_KANT, tiger.position.z));
    vendHoved(tiger);
  }

  // ---------- Tigeren lever: trækker vejret, svinger halen, ånder damp og snerrer ----------
  const dampe = [];
  function opdaterTigerLiv(dt) {
    const u = tiger.userData;
    const t = performance.now() / 1000;
    const doed = boss.tilstand === "doed" || u.tilstand === "ligger";
    const loeber = u.tilstand === "loeb" || (boss.aktiv && boss.tilstand === "jag");
    // Vejrtrækning: brystet hæver sig, skuldrene løfter sig (hurtigere, når han løber eller er sur)
    const aande = doed ? 0 : Math.sin(t * (loeber || boss.rasende ? 5.5 : 2.4));
    u.torso.scale.set(1 + aande * 0.035, 1 + aande * 0.02, 1 + aande * 0.09);
    u.torso.position.y = u.torsoY + aande * 0.012;
    for (const a of u.arme) a.position.y = 1.58 + aande * 0.025;
    // Armene hænger lidt ud til siden med kløerne klar, og de rykker lidt
    if (!doed && !loeber && !(boss.aktiv && boss.tilstand !== "pause")) {
      u.arme[0].rotation.z = -0.22 - Math.sin(t * 1.7) * 0.05;
      u.arme[1].rotation.z = 0.22 + Math.sin(t * 1.9 + 1) * 0.05;
      // (animer() sætter armene på plads hvert billede, så det her hober sig ikke op)
      u.arme[0].rotation.x += Math.sin(t * 1.3) * 0.08;
      u.arme[1].rotation.x += Math.sin(t * 1.1 + 2) * 0.08;
    }
    // Hovedet: vipper og nikker, og ryster, når han snerrer
    u.ryst = Math.max(0, u.ryst - dt * 2.2);
    const ryst = u.ryst > 0 ? Math.sin(t * 38) * 0.12 * u.ryst : 0;
    u.hoved.rotation.z = doed ? 0 : Math.sin(t * 0.9) * 0.07 + ryst;
    u.hoved.rotation.x = doed ? 0 : Math.sin(t * 1.4) * 0.04 - (loeber ? 0.08 : 0);
    u.ansigt.scale.set(1 + u.ryst * 0.06, 1 + u.ryst * 0.1, 1);
    // Halen svinger som en piskende kattehale
    const hurtig = loeber ? 7 : boss.rasende ? 4.5 : 2.2;
    u.hale.forEach((led, i) => {
      led.rotation.y = doed ? 0 : Math.sin(t * hurtig - i * 0.55) * (0.18 + i * 0.05);
      led.rotation.x = (i === 0 ? 0.5 : -0.12) + (doed ? 0 : Math.sin(t * hurtig * 0.5 - i * 0.4) * 0.06) + (loeber ? -0.05 : 0);
    });
    // Øjnene gløder svagt rødt, også når han ikke er sur endnu
    if (!boss.rasende && !doed) u.oejne.material.opacity = 0.18 + Math.sin(t * 2.4) * 0.08;
    // Ånde-damp ud af munden
    u.dampUr -= dt;
    if (!doed && u.dampUr <= 0) {
      u.dampUr = loeber ? 0.35 : rnd(1.1, 1.6);
      u.hoved.localToWorld(tmp.copy(u.mund));
      const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xdfe6ee, transparent: true, opacity: 0.2, depthWrite: false }));
      d.position.copy(tmp); d.scale.setScalar(0.3);
      storyGruppe.add(d);
      tmp2.set(Math.sin(tiger.rotation.y), 0, Math.cos(tiger.rotation.y)).multiplyScalar(0.9);
      dampe.push({ d, liv: 1.3, fart: v3(tmp2.x + rnd(-0.2, 0.2), 0.45, tmp2.z + rnd(-0.2, 0.2)) });
    }
    // Snerrer og ryster hovedet engang imellem
    u.snerrUr -= dt;
    if (!doed && u.snerrUr <= 0) {
      u.snerrUr = rnd(4, 7.5);
      if (tiger.position.distanceTo(kamera.position) < 30) { sLyd.snerr(0.35, rnd(0.85, 1.15)); u.ryst = 1; }
    }
  }
  function opdaterDampe(dt) {
    for (let i = dampe.length - 1; i >= 0; i--) {
      const p = dampe[i];
      p.liv -= dt;
      p.d.position.addScaledVector(p.fart, dt);
      p.d.scale.setScalar(0.3 + (1.3 - p.liv) * 0.9);
      p.d.material.opacity = Math.max(0, p.liv / 1.3) * 0.2;
      if (p.liv <= 0) { storyGruppe.remove(p.d); p.d.material.dispose(); dampe.splice(i, 1); }
    }
  }

  // ---------- Springvandet bliver smadret ----------
  const brokker = [];
  function smadrSpringvand() {
    const k = PARK, sv = k.springvand;
    if (k.smadret) return;
    k.smadret = true;
    for (const d of sv.dele) d.visible = false;
    k.kasser.splice(k.kasser.indexOf(sv.kasse), 1);
    const i = skydbart.indexOf(sv.kasse.mesh); if (i >= 0) skydbart.splice(i, 1);
    k.skydbare.splice(k.skydbare.indexOf(sv.kasse.mesh), 1);
    sv.rester.visible = true;
    for (const s of k.sproejt) s.visible = false;
    for (const g of sv.gejser) g.visible = true;
    const midt = v3(k.x0, 0.8, -2);
    for (let n = 0; n < 22; n++) {
      const str = rnd(0.2, 0.6);
      const m = mesh(new THREE.BoxGeometry(str, str * rnd(0.5, 1), str * rnd(0.6, 1.2)), n % 3 ? M.beton : M.sten);
      const v = Math.random() * Math.PI * 2;
      m.position.copy(midt).add(v3(Math.cos(v) * rnd(0.5, 2), rnd(0, 1.5), Math.sin(v) * rnd(0.5, 2)));
      storyGruppe.add(m);
      brokker.push({ m, str, fart: v3(Math.cos(v) * rnd(3, 10), rnd(4, 11), Math.sin(v) * rnd(3, 10)), drej: v3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), ligger: false });
    }
    // Vandet sprøjter ud til alle sider
    const VAND_FARVE = new THREE.Color(0x9fd8ff);
    for (let n = 0; n < 4; n++) partikler(midt.clone().add(v3(rnd(-1, 1), 0.5, rnd(-1, 1))), 20, VAND_FARVE, 0.09, 8, 12, 1.2);
    chokboelge(v3(k.x0, 0, -2), 0x9fd8ff, 12);
    chokboelge(v3(k.x0, 0, -2), 0xffb03a, 8);
    stoej(1.2, 400, 0.8); stoej(0.8, 2500, 0.4, 0.05); tone(45, 0.8, 0.8, "sine", 25);
    stoej(2.5, 1800, 0.15, 0.3); // vandet, der fosser
    rystelse(1.2);
  }
  function opdaterSpringvand(dt) {
    for (const b of brokker) {
      if (b.ligger) continue;
      b.fart.y -= 18 * dt;
      b.m.position.addScaledVector(b.fart, dt);
      b.m.rotation.x += b.drej.x * dt; b.m.rotation.y += b.drej.y * dt; b.m.rotation.z += b.drej.z * dt;
      if (b.m.position.y <= b.str * 0.4) {
        b.m.position.y = b.str * 0.4;
        if (Math.abs(b.fart.y) > 3) { b.fart.y *= -0.3; b.fart.x *= 0.5; b.fart.z *= 0.5; b.drej.multiplyScalar(0.5); }
        else b.ligger = true;
      }
    }
    const sv = PARK.springvand;
    if (aktivt === PARK && PARK.smadret) for (const g of sv.gejser) {
      g.userData.t = (g.userData.t + dt * 0.9) % 1;
      const t = g.userData.t, v = g.userData.v;
      g.position.set(PARK.x0 + Math.cos(v) * t * 1.1, 0.5 + t * 6 - t * t * 5.5, -2 + Math.sin(v) * t * 1.1);
      g.scale.setScalar(0.3 + t * 0.9);
      g.material.opacity = 0.6 * (1 - t);
    }
  }

  // ---------- Hjælperen: ham den blå skyder med ----------
  const hjaelper = { aktiv: false, ur: 0.6, snakUr: 7 };
  const HJAELPER_REPLIKKER = ["I got your back!", "Take THAT, Fitwi klumper!", "Keep shooting the big guy!", "HAHA! Too easy!", "Watch out for the black klumper!"];
  function blaaStraale(fra, til) {
    const g = new THREE.BufferGeometry().setFromPoints([fra, til]);
    const m = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x4ab8ff, transparent: true, opacity: 1, toneMapped: false }));
    storyGruppe.add(m);
    effekter.push({ m, liv: 0.12, start: 0.12, straale: true });
  }
  function opdaterHjaelper(dt) {
    if (!hjaelper.aktiv || !gif.visible) return;
    const u = gif.userData;
    // Mål: den nærmeste klump, ellers tigeren
    let maalF = null, bedst = 1e9;
    for (const f of PARK.fjender) if (!f.doed) { const d = f.p.position.distanceTo(gif.position); if (d < bedst) { bedst = d; maalF = f; } }
    const maalPos = maalF ? maalF.p.position.clone().add(v3(0, 0.5, 0)) : boss.aktiv ? tiger.position.clone().add(v3(0, 2.6, 0)) : null;
    if (!maalPos) return;
    if (!u.maal) {
      gif.rotation.y = drejMod(gif.rotation.y, Math.atan2(maalPos.x - gif.position.x, maalPos.z - gif.position.z), Math.min(1, dt * 10));
      u.arme[1].rotation.x = -1.5;
    }
    hjaelper.ur -= dt;
    if (hjaelper.ur <= 0 && !u.maal) {
      hjaelper.ur = 0.45;
      u.vaaben.getWorldPosition(tmp2);
      blaaStraale(tmp2.clone(), maalPos);
      tone(1100, 0.05, 0.05, "square", 500);
      if (maalF) skadFjende(maalF, 22, maalPos, false, true);
      else skadBoss(18, maalPos, false, true);
    }
    hjaelper.snakUr -= dt;
    if (hjaelper.snakUr <= 0) { hjaelper.snakUr = rnd(9, 14); snak("gif", HJAELPER_REPLIKKER[Math.floor(Math.random() * HJAELPER_REPLIKKER.length)], 2); }
  }

  // ---------- HISTORIEN ----------
  let orbIVerden = null; // orben, vennen kaster i gyden (indtil man samler den op)
  async function prolog() {
    const k = GYDE;
    aktiver(k);
    const x0 = k.x0;
    frysSpiller();
    film(true);
    fyren.visible = true; nulstilPose(fyren); fyren.scale.setScalar(1); fyren.rotation.set(0, 0, 0); fyren.position.set(x0, 0, -42);
    fyren.userData.plet.visible = false; fyren.userData.tilstand = "staa";
    tiger.visible = false; tiger.rotation.set(0, 0, 0);
    await fade(0, 1.8);
    // Man må gå rundt og kigge, mens man snakker med ham (men ikke løbe væk, før tigeren kommer)
    film(false);
    frys = kamera.position.clone();
    frys.r = 4;
    stille(titel("STORY MODE", "THE TIGER MAN", 3.2, "Somewhere in the city. Late at night."));
    await vent(2.2);
    snak("fyren", "HEEELP!!!", 1.8);
    await loebTil(fyren, x0, 4.6, 6.5);
    fyren.userData.tilstand = "bange";
    kigPaa(hovedPos(fyren), 0.8);
    await sig("fyren", "We have to get out of here! RIGHT NOW!", 2.8);
    await sig("du", "What are you talking about?", 2.2);
    await sig("fyren", "He's coming... THE TIGER MAN!!", 2.4);
    // Lampen blinker, og så står han der
    const lampe0 = k.lamper[0];
    for (let i = 0; i < 6; i++) { lampe0.l.intensity = i % 2 ? lampe0.styrke : 0; await vent(0.08); }
    lampe0.l.intensity = lampe0.styrke;
    tiger.visible = true; nulstilPose(tiger); tiger.position.set(x0 - 1, 0, -44); tiger.rotation.set(0, 0, 0);
    tiger.userData.tilstand = "staa";
    sLyd.broel(); rystelse(0.7);
    kigPaa(hovedPos(tiger), 0.6);
    await sig("tiger", "RAAAWR!!!", 1.6);
    kigPaa(hovedPos(fyren), 0.5);
    await sig("fyren", "RUN!!! TO THE DOOR!!", 1.5);
    // Nu må man løbe. Ruten drejer: op ad gyden, til venstre ind i sidegyden, slalom mellem containerne,
    // vennen snubler og bliver taget, og så jager tigeren en gennem den sidste gyde hen til døren.
    film(false); frys = null;
    opgave("Run! Follow your friend!");
    const RUTE = [[0.5, 27.5], [10, 30.2], [14, 30.4], [18, 26], [22, 24.8], [26, 29], [30, 30.4], [37, 33.5], [39.6, 40], [34.6, 48], [39.6, 55], [37.2, 60]];
    const vej = (i) => RUTE[i];
    let ruteNr = 0, flugtSlut = false;
    // Pilen viser hen til næste sving
    stille((async () => {
      while (!flugtSlut && ruteNr < RUTE.length) {
        const [x, z] = vej(ruteNr);
        maal(ruteNr === RUTE.length - 1 ? k.doer.foran(0.4) : v3(x0 + x, 1.4, z), ruteNr === RUTE.length - 1 ? "EXIT" : "RUN");
        await naar(() => flugtSlut || Math.hypot(kamera.position.x - (x0 + x), kamera.position.z - z) < 3.2);
        ruteNr++;
      }
    })());
    // Vennen løber foran og drejer med, og snubler lige efter første slalom
    stille((async () => {
      for (let i = 0; i < 3; i++) await loebTil(fyren, x0 + vej(i)[0], vej(i)[1], 5.6);
      snak("fyren", "THIS WAY!! HURRY!!", 1.6);
      await loebTil(fyren, x0 + vej(3)[0], vej(3)[1], 5.6);
      fyren.userData.tilstand = "ligger";
      fyren.rotation.x = Math.PI / 2; fyren.position.y = 0.15;
      snak("fyren", "MY SHOELACE!! NOOO!!", 2.4);
      tone(300, 0.3, 0.2, "triangle", 120);
    })());
    // Tigeren kommer brølende bagfra, hurtigere end en selv
    stille((async () => {
      await vent(0.6);
      sLyd.broel(); rystelse(0.5);
      for (let i = 0; i < 4 && fyren.userData.tilstand !== "ligger"; i++) {
        await loebTil(tiger, x0 + vej(i)[0] - (i === 0 ? 0.5 : 0), vej(i)[1], 7.2);
        if (i < 3 && fyren.userData.tilstand !== "ligger") { sLyd.snerr(1, 1.1); rystelse(0.35); }
      }
    })());
    // Tunge trin og rystelser, så længe tigeren er efter en
    stille((async () => {
      while (!flugtSlut) {
        if (tiger.userData.tilstand === "loeb") { sLyd.tungtTrin(); rystelse(0.12); }
        await vent(0.36);
      }
    })());
    await naar(() => fyren.userData.tilstand === "ligger" && (kamera.position.x > x0 + 21 || tiger.position.distanceTo(fyren.position) < 9 || tiger.userData.tilstand !== "loeb"));
    // Tigeren springer på ham
    frysSpiller(); film(true);
    tiger.userData.maal = null;
    // Lige inden tigeren når ham, kaster vennen sin orb hen til en (den ligger og gløder, til man samler den op)
    if (window.storyOrb && !storyOrb.har) {
      kigPaa(hovedPos(fyren, -1), 0.35);
      await sig("fyren", "TAKE MY ORB!! CATCH!!", 1.1);
      const kugle = storyOrb.lavKugle();
      orbIVerden = kugle;
      const fra = fyren.position.clone().add(v3(0, 0.7, 0));
      const mod = v3(fyren.position.x - kamera.position.x, 0, fyren.position.z - kamera.position.z);
      const afstand = mod.length();
      mod.normalize();
      const til = v3(kamera.position.x, kamera.position.y - OEJE_HOEJDE + 0.32, kamera.position.z).addScaledVector(mod, Math.min(2.2, afstand * 0.5));
      kugle.position.copy(fra);
      storyGruppe.add(kugle);
      tone(700, 0.25, 0.08, "sine", 1400);
      const t0 = tid, varighed = 0.85;
      await naar(() => {
        const f = Math.min(1, (tid - t0) / varighed);
        kugle.position.lerpVectors(fra, til, f);
        kugle.position.y += Math.sin(Math.PI * f) * 2.4;
        kugle.rotation.y += 0.3;
        kig = { yaw: Math.atan2(-(kugle.position.x - kamera.position.x), -(kugle.position.z - kamera.position.z)), pitch: Math.atan2(kugle.position.y - kamera.position.y, Math.hypot(kugle.position.x - kamera.position.x, kugle.position.z - kamera.position.z)), t: 0, sek: 0.12 };
        return f >= 1;
      });
      partikler(til.clone(), 18, new THREE.Color(0xff9ae0), 0.06, 3, 8, 0.6);
      tone(1320, 0.3, 0.08, "sine", 2640); tone(990, 0.4, 0.06, "triangle", 1980, 0.06);
      // Den hopper lidt og gløder, og når man går hen til den, samler man den op
      const hvile = til.clone();
      stille(naar(() => {
        if (orbIVerden !== kugle) return true;
        const s = tid;
        kugle.position.y = hvile.y + Math.sin(s * 3) * 0.08;
        kugle.userData.gloed.material.opacity = 0.45 + Math.sin(s * 5) * 0.2;
        if (!frys && !doerNu && Math.hypot(kamera.position.x - hvile.x, kamera.position.z - hvile.z) < 1.7) {
          storyGruppe.remove(kugle); orbIVerden = null;
          partikler(hvile.clone(), 24, new THREE.Color(0xff9ae0), 0.06, 4, 6, 0.7);
          storyOrb.giv(true);
          if (!flugtSlut) opgave("Get to the door! DON'T LOOK BACK!");
          return true;
        }
        return false;
      }));
    }
    kigPaa(hovedPos(fyren, -1), 0.5);
    sLyd.broel();
    await spring(tiger, v3(fyren.position.x - 0.9, 0, fyren.position.z), Math.min(1.1, 0.5 + tiger.position.distanceTo(fyren.position) * 0.03), 4);
    iMunden();
    sLyd.skrig(); rystelse(0.6);
    tiger.userData.hoved.localToWorld(tmp.copy(tiger.userData.mund));
    partikler(tmp, 30, blodFarve, 0.08, 5, 12, 0.9);
    for (let i = 0; i < 6; i++) blodPlet(v3(tiger.position.x + rnd(-1, 1), 0, tiger.position.z + rnd(-1, 1)), rnd(0.2, 0.5));
    snak("fyren", "AAAAH!! SAVE YOURSELF!!!", 2.2);
    kigPaa(hovedPos(tiger), 0.4);
    await vent(2.0);
    sLyd.broel();
    sLyd.snerr();
    await sig("tiger", "GRRR... MINE! AND YOU'RE NEXT!", 1.6);
    // Døren låses op, og tigeren jager en, med vennen i munden. Den følger ens spor, så den ikke går gennem væggene.
    sLyd.doer();
    k.doer.laasOp();
    film(false); frys = null;
    opgave(orbIVerden ? "Grab the orb! Then get to the door!" : "Get to the door! DON'T LOOK BACK!");
    const spor = [];
    stille((async () => {
      while (!flugtSlut) {
        const sidst = spor[spor.length - 1];
        if (!sidst || Math.hypot(kamera.position.x - sidst.x, kamera.position.z - sidst.z) > 1) spor.push({ x: kamera.position.x, z: kamera.position.z });
        await vent(0.1);
      }
    })());
    stille((async () => {
      await vent(0.5);
      while (!flugtSlut) {
        const afst = Math.hypot(kamera.position.x - tiger.position.x, kamera.position.z - tiger.position.z);
        if (spor.length && afst > 2.6) {
          const p = spor.shift();
          await loebTil(tiger, p.x, p.z, afst > 9 ? 7 : 5.4);
        } else {
          if (afst <= 2.6) { sLyd.snerr(1, 1.2); rystelse(0.5); if (typeof grafikRamt === "function") grafikRamt(0.5); await vent(0.5); }
          else await vent(0.1);
        }
      }
    })());
    // Lyset blinker, mens man løber
    stille((async () => {
      while (!flugtSlut) {
        await vent(rnd(1.2, 2.6));
        const l = k.lamper[Math.floor(Math.random() * k.lamper.length)];
        for (let i = 0; i < 4; i++) { l.l.intensity = i % 2 ? l.styrke : 0; await vent(0.07); }
        l.l.intensity = l.styrke;
      }
    })());
    await naar(() => { k.doer.aabning = Math.min(1, k.doer.aabning + 0.02); return kamera.position.z > 59.6 && Math.abs(kamera.position.x - (x0 + 37.2)) < 2.4; });
    flugtSlut = true;
    tiger.userData.maal = null;
    frysSpiller(); maal(null); opgave("");
    sLyd.broel();
    tiger.visible = false;
    await fade(1, 0.8);
  }

  function harOrb() { // fra kapitel 1 har man altid orben (også hvis man ikke nåede at samle den op)
    if (orbIVerden) { storyGruppe.remove(orbIVerden); orbIVerden = null; }
    if (window.storyOrb && !storyOrb.har) storyOrb.giv(false);
  }
  async function bane(k) {
    harOrb();
    aktiver(k);
    frys = null; film(false);
    if (k.gift) { stille(fade(0, 1)); } else await fade(0, 1);
    stille(titel(k.lille, k.navn, 2.8));
    await naar(() => {
      const d = k.doer;
      if (d.aaben) d.aabning = Math.min(1, d.aabning + 0.03);
      const foran = d.foran(0.6);
      tmp.set(kamera.position.x - foran.x, 0, kamera.position.z - foran.z);
      const naer = tmp.length() < 1.6 && Math.abs(kamera.position.y - OEJE_HOEJDE - (foran.y - 1.4) - 0) < 3.5;
      if (naer && !d.aaben && laastBesked <= 0) { visBesked("LOCKED"); laastBesked = 2.5; tone(140, 0.2, 0.2, "square", 100); }
      return d.aaben && naer;
    });
    frysSpiller(); maal(null); opgave("");
    sLyd.doer();
    await fade(1, 0.8);
  }

  async function finale() {
    harOrb();
    const k = PARK;
    aktiver(k);
    const x0 = k.x0;
    frysSpiller(); film(true);
    gif.visible = true; nulstilPose(gif); gif.position.set(x0 + 19.5, 0, 19.5); gif.userData.tilstand = "staa";
    gifVideo.play().catch(() => {});
    await fade(0, 1.4);
    await titel(k.lille, k.navn, 2.6);
    await loebTil(gif, x0 + 2.2, 15, 2.8);
    gif.userData.tilstand = "staa";
    kigPaa(hovedPos(gif), 0.7);
    await sig("gif", "Yo... you survived TOO??", 2.6);
    await sig("du", "Barely. The Tiger Man took my friend.", 2.8);
    await sig("gif", "Wait... do you hear that?", 2.2);
    for (let i = 0; i < 3; i++) { sLyd.tungtTrin(); rystelse(0.25 + i * 0.15); await vent(0.45); }
    // Tigeren springer ind over muren med vennen i munden
    tiger.visible = true; nulstilPose(tiger); tiger.rotation.set(0, 0, 0); tiger.position.set(x0, 0, -30);
    if (fyren.parent !== tiger.userData.hoved) { fyren.visible = true; iMunden(); }
    fyren.visible = true;
    sLyd.broel();
    kigPaa(v3(x0, 4, -16), 0.5);
    await spring(tiger, v3(x0, 0, -2), 1.25, 9);
    smadrSpringvand();
    kigPaa(v3(x0, 1.5, -2), 0.3);
    await vent(1.1);
    await spring(tiger, v3(x0, 0, 4), 0.6, 1.5);
    kigPaa(hovedPos(tiger), 0.4);
    sLyd.broel();
    await sig("tiger", "GRRRAAAWR!!!", 1.7);
    snak("fyren", "...help... me...", 2);
    await sig("gif", "I'm not leaving you alone. LET'S GET HIM!", 2.4);
    stille(loebTil(gif, x0 + 14, 12, 6));
    kigPaa(hovedPos(tiger), 0.4);
    sLyd.broel();
    await sig("tiger", "ATTACK, ALL MY FITWI KLUMPER!!!", 2.6);
    slipKlumper(6);
    // BOSS!
    film(false); frys = null;
    boss.liv = BOSS_LIV; boss.rasende = false; boss.sidste = false; boss.tilstand = "pause"; boss.ur = 0.8; boss.springUr = 5; boss.aktiv = true;
    hjaelper.aktiv = true; hjaelper.ur = 1; hjaelper.snakUr = 4;
    bossTilSkydbart(true);
    opdaterBossBar();
    bossEl.classList.add("vis");
    visBesked("BOSS FIGHT");
    opgave("");
    await naar(() => boss.tilstand === "doed");
    hjaelper.aktiv = false;
    // De klumper, der er tilbage, springer i luften
    for (const f of PARK.fjender) if (!f.doed) skadFjende(f, 999, f.p.position.clone().add(v3(0, 0.5, 0)), false, true);
    // Han falder, og vennen falder ud af munden
    bossEl.classList.remove("vis"); opgave("");
    sLyd.broel(); rystelse(0.8);
    frysSpiller(); film(true);
    kigPaa(hovedPos(tiger), 0.5);
    await vent(0.9);
    const ved = tiger.position.clone().add(v3(1.4, 0, 0.8));
    udAfMunden(ved);
    partikler(v3(ved.x, 0.5, ved.z), 25, blodFarve, 0.08, 4, 12, 0.8);
    await vent(0.4);
    sLyd.sejr();
    visBesked("TIGER MAN DEFEATED");
    await vent(1.4);
    // Den stærke mand kommer gående ind gennem porten
    staerk.visible = true; staerk.position.set(x0, 0, -40); staerk.userData.gl.material.opacity = 0;
    staerk.userData.maal = { x: x0, z: -19, fart: 3.2, ved: () => { staerk.userData.maal = { x: ved.x - 2.4, z: ved.z - 1.2, fart: 3.2 }; } };
    kigPaa(v3(x0, 2.5, -22), 0.8);
    await naar(() => staerk.position.z > -24);
    kigPaa(v3(staerk.position.x, 2.4, staerk.position.z), 0.5);
    await naar(() => { kigPaa(v3(staerk.position.x, 2.3, staerk.position.z), 0.2); return !staerk.userData.maal; });
    await sig("staerk", "Step aside. I've got this.", 2.6);
    // Han giver ham liv igen: lilla lyn og et hvidt glimt
    const traade = [];
    for (let i = 0; i < 3; i++) {
      const m = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xc070ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      storyGruppe.add(m); traade.push(m);
    }
    staerk.userData.gl.material.opacity = 0.8;
    tone(120, 2.2, 0.25, "sawtooth", 900);
    const slutUr = { t: 0 };
    await naar(() => {
      slutUr.t += 1 / 60;
      const fra = v3(staerk.position.x, 1.8, staerk.position.z);
      const til = v3(ved.x, 0.4, ved.z);
      traade.forEach((m, i) => {
        const midt = fra.clone().lerp(til, 0.5).add(v3(rnd(-0.4, 0.4), rnd(-0.3, 0.3) + i * 0.2, rnd(-0.4, 0.4)));
        m.position.copy(midt); m.scale.set(1 + Math.random(), fra.distanceTo(til), 1);
        m.lookAt(til); m.rotateX(Math.PI / 2);
        m.material.opacity = Math.random() < 0.3 ? 0 : 0.9;
      });
      if (Math.random() < 0.5) partikler(v3(ved.x + rnd(-0.6, 0.6), 0.4, ved.z + rnd(-0.6, 0.6)), 3, LILLA_FARVE, 0.06, 2, -3, 0.9);
      rystelse(0.12);
      return slutUr.t > 2.4;
    });
    for (const m of traade) { storyGruppe.remove(m); m.material.dispose(); }
    blinkEl.classList.remove("vis"); void blinkEl.offsetWidth; blinkEl.classList.add("vis");
    sLyd.op();
    await vent(0.25);
    // ... og nu sidder han i en kørestol
    staerk.userData.gl.material.opacity = 0;
    stol.visible = true;
    stol.position.set(ved.x, 0, ved.z);
    stol.rotation.set(0, Math.atan2(kamera.position.x - ved.x, kamera.position.z - ved.z), 0);
    stol.add(fyren);
    fyren.position.set(0, 0.56 - 0.92, -0.02); fyren.rotation.set(0, 0, 0); fyren.scale.setScalar(1);
    nulstilPose(fyren);
    for (const b of fyren.userData.ben) { b.hofte.rotation.x = -Math.PI / 2; b.knae.rotation.x = Math.PI / 2; }
    fyren.userData.tilstand = "sidder";
    fyren.userData.plet.visible = true;
    await vent(1.2);
    kigPaa(hovedPos(fyren), 0.6);
    await sig("fyren", "I'm... ALIVE?!", 2.2);
    await sig("fyren", "Wait... why can't I feel my legs??", 2.8);
    await sig("staerk", "I'm strong. Not a doctor.", 2.6);
    gif.visible = true; gif.position.set(ved.x + 2.8, 0, ved.z + 2.2); gif.userData.tilstand = "staa"; nulstilPose(gif);
    gifVideo.currentTime = 4.2; gifVideo.play().catch(() => {});
    await sig("gif", "HAHAHAHA!!", 2.2);
    await sig("du", "...let's just go home.", 2.2);
    faerdig = true;
    sLyd.sejr();
    await fade(0.75, 1.2);
    titelEl.classList.add("oeverst");
    await titel("THANKS FOR PLAYING", "THE END", 4.5, "A Nymarkskolen × App Kings production<br>Story mode · Aim Trainer 2026");
    titelEl.classList.remove("oeverst");
    await fade(1, 0.8);
    film(false);
    slut();
  }

  const KAPITEL_TRIN = [prolog, () => bane(TAGE), () => bane(FABRIK), finale];
  let koerer = 0;
  async function historie(fra = 0) {
    const id = ++koerer;
    try {
      for (let i = fra; i < KAPITEL_TRIN.length; i++) {
        if (id !== koerer) return;
        await KAPITEL_TRIN[i]();
      }
    } catch (e) {
      if (e !== STOP) console.error(e);
    }
  }

  // ---------- Selve tilstanden ----------
  TILSTANDE.story = {
    tavleFarve: "#ff9a1f",

    graenser() {
      const p = kamera.position;
      const fod = p.y - OEJE_HOEJDE;
      let gulv = -200;
      under = null;
      for (const b of aktivt ? aktivt.kasser : []) {
        const top = b.top, bund = b.top - b.hoejde;
        const dx = Math.abs(p.x - b.x) - b.b / 2;
        const dz = Math.abs(p.z - b.z) - b.d / 2;
        if (top <= fod + TRIN) {
          if (dx < STAA_KANT && dz < STAA_KANT && top + OEJE_HOEJDE > gulv) { gulv = top + OEJE_HOEJDE; under = b; }
        } else if (dx < RADIUS && dz < RADIUS && bund < p.y + 0.15) {
          if (dx > dz) p.x = b.x + Math.sign(p.x - b.x || 1) * (b.b / 2 + RADIUS);
          else p.z = b.z + Math.sign(p.z - b.z || 1) * (b.d / 2 + RADIUS);
        }
      }
      if (frys) { const r = frys.r || 0; return { minX: frys.x - r, maxX: frys.x + r, minZ: frys.z - r, maxZ: frys.z + r, gulv }; }
      return { minX: -1e5, maxX: 1e5, minZ: -1e5, maxZ: 1e5, gulv };
    },

    start() {
      saetFarver({ vaeg: 0x333333, gulv: 0x333333, loft: 0x111111, stribe: 0xff9a1f, gelaender: 0x333333, lampe: 0xffffff, baggrund: 0x05060a });
      skiftVaaben("m4");
      if (window.storyOrb) storyOrb.mist(); // orben får man først i gyden, når vennen kaster den
      if (orbIVerden) { storyGruppe.remove(orbIVerden); orbIVerden = null; }
      rundeStartet = true; // ingen 3-2-1 i story mode
      storyGruppe.visible = true;
      lag.hidden = false;
      liv = SPILLER_LIV; sidstRamt = 9; doerNu = false; doedsfald = 0; drab = 0; tid = 0; faerdig = false; naaetKapitel = 0;
      boss.aktiv = false; boss.tilstand = "jag";
      fadeEl.style.transition = "none"; fadeEl.style.opacity = 1;
      skjulBobler(); film(false); opgave(""); maal(null);
      bossEl.classList.remove("vis"); doedEl.classList.remove("vis"); titelEl.classList.remove("vis", "oeverst");
      hentSlimeVideo(); slimeVideo.play().catch(() => {});
      hentLyde();
      hjaelper.aktiv = false; boss.sidste = false;
      // Personerne ligger, hvor de hører til
      if (fyren.parent !== storyGruppe) storyGruppe.attach(fyren);
      if (!personer.includes(fyren)) personer.unshift(fyren);
      fyren.scale.setScalar(1); fyren.rotation.set(0, 0, 0); stol.visible = false;
      tiger.rotation.set(0, 0, 0); tiger.position.y = 0; tiger.userData.oejne.material.opacity = 0;
      historie(0);
    },

    opdater(dt, klar) {
      if (!aktivt) return;
      if (!faerdig) tid += dt;
      koerVentere(dt);
      laastBesked -= dt;

      // Platforme, der kører frem og tilbage (man kører med, når man står på dem)
      const nu = performance.now() / 1000;
      for (const b of aktivt.flyt) {
        const akse = b.flytAkse || "x";
        const f = (Math.sin(nu * b.fart * 2) + 1) / 2;
        const ny = (akse === "x" ? aktivt.x0 : 0) + b.fra + (b.til - b.fra) * f;
        const flyttet = ny - b[akse];
        b[akse] = ny;
        b.mesh.position[akse] = ny;
        if (under === b && paaJorden) kamera.position[akse] += flyttet;
      }
      // Døren åbner langsomt
      const d = aktivt.doer;
      if (d) d.haengsel.rotation.y = -d.aabning * 1.7;

      opdaterPersoner(dt);
      opdaterFjender(dt);
      opdaterKast(dt);
      if (tiger.visible && (boss.aktiv || boss.tilstand === "doed")) opdaterBoss(dt);
      if (tiger.visible) opdaterTigerLiv(dt);
      opdaterDampe(dt);
      opdaterHjaelper(dt);
      if (aktivt === PARK) opdaterSpringvand(dt);
      opdaterBlod(dt);
      if (aktivt.regn) opdaterRegn(dt);
      if (aktivt.giftMesh) giftTex.offset.set(nu * 0.02, nu * 0.05);
      if (aktivt.damp) for (const s of aktivt.damp) { s.userData.t = (s.userData.t + dt * 0.25) % 1; const t = s.userData.t; s.position.y = t * 4; s.scale.setScalar(0.6 + t * 2.5); s.material.opacity = 0.18 * Math.sin(t * Math.PI); }
      if (aktivt.sproejt) for (const s of aktivt.sproejt) { s.userData.t = (s.userData.t + dt * 0.8) % 1; const t = s.userData.t; s.position.set(aktivt.x0 + Math.cos(s.userData.v) * t * 1.6, 3 + t * 1.2 - t * t * 2.6, -2 + Math.sin(s.userData.v) * t * 1.6); }
      if (aktivt.blink) for (const s of aktivt.blink) s.material.opacity = Math.sin(nu * 2 + s.userData.blink) > 0.6 ? 1 : 0.1;
      if (aktivt === GYDE) { const l = aktivt.lamper[1]; if (Math.random() < 0.02) l.l.intensity = l.styrke * rnd(0.2, 1); else l.l.intensity += (l.styrke - l.l.intensity) * 0.1; }

      // Checkpoints, fald og liv
      if (under && under.cp && paaJorden && (checkpoint.kasse !== under)) {
        checkpoint = { x: under.x, y: under.top, z: under.z, yaw: kamera.rotation.y, kasse: under };
        visBesked("CHECKPOINT");
        tone(660, 0.12, 0.15, "triangle"); tone(990, 0.2, 0.15, "triangle", 990, 0.1);
      }
      if (!doerNu && kamera.position.y < aktivt.faldY) {
        if (aktivt.gift) { sLyd.plask(); slimEl.classList.remove("vis"); void slimEl.offsetWidth; slimEl.classList.add("vis"); }
        stille(doed(true));
      }
      sidstRamt += dt;
      if (sidstRamt > 3.5 && liv < SPILLER_LIV && !doerNu) liv = Math.min(SPILLER_LIV, liv + dt * 7);
      if (liv <= 30 && !doerNu) { hjerteUr -= dt; if (hjerteUr <= 0) { sLyd.hjerte(); hjerteUr = 0.85; } }
      opdaterHudStory();
      if (vaabenFoer !== vaabenNavn) { vaabenFoer = vaabenNavn; for (const el of lag.querySelectorAll(".story-vaaben span")) el.classList.toggle("valgt", el.dataset.v === vaabenNavn); }

      // Mål-pilen
      if (maalPunkt) {
        const synlig = saetPaaSkaerm(maalEl, maalPunkt, 40);
        const af = Math.round(kamera.position.distanceTo(maalPunkt));
        maalEl.querySelector("b").dataset.af = af;
        maalEl.querySelector("b").textContent = `${maalEl.dataset.tekst || "EXIT"} · ${af} m`;
        maalEl.style.opacity = synlig ? 1 : 0.6;
      }

      // Kameraet: drej hen mod det, der sker (i filmscener), og ryst ved brøl og spring
      kamera.rotation.x -= rystX; kamera.rotation.y -= rystY;
      if (kig) {
        kig.t += dt;
        const a = 1 - Math.exp(-dt * 7);
        kamera.rotation.y = drejMod(kamera.rotation.y, kig.yaw, a);
        kamera.rotation.x += (kig.pitch - kamera.rotation.x) * a;
        if (kig.t > kig.sek) kig = null;
      }
      ryst *= Math.exp(-dt * 5);
      rystX = (Math.random() - 0.5) * ryst * 0.06;
      rystY = (Math.random() - 0.5) * ryst * 0.06;
      kamera.rotation.x += rystX; kamera.rotation.y += rystY;

      // Lyd: regn
      if (aktivt.regn) { regnUr -= dt; if (regnUr <= 0) { regnUr = 0.95; stoej(1.1, 5200, 0.02); } }

      opdaterBobler(dt);
    },

    // Ramte skuddet en fjende eller tigeren?
    ramt(ramt) {
      const u = ramt.object.userData;
      if (u.fjende) {
        const hoved = u.del === "hoved";
        skadFjende(u.fjende, V.skade * (hoved ? 2 : 1), ramt.point, hoved);
        return true;
      }
      if (u.boss) {
        const hoved = u.del === "hoved";
        skadBoss(V.skade * (hoved ? 1.5 : 1), ramt.point, hoved);
        return true;
      }
      return false;
    },

    tavle(c) {
      c.textAlign = "center";
      c.font = "700 120px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#ff9a1f";
      c.fillText("STORY", 512, 240);
    },

    resultat() {
      const k = faerdig ? (doedsfald === 0 ? "S" : doedsfald <= 2 ? "A" : doedsfald <= 5 ? "B" : "C") : null;
      let nyRekord = false;
      const rekord = +localStorage.getItem("aimStoryRekord") || 0;
      if (faerdig && (!rekord || tid < rekord)) { nyRekord = true; localStorage.setItem("aimStoryRekord", tid.toFixed(1)); }
      const tekst = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
      return {
        titel: faerdig ? "Story complete!" : "Story",
        karakter: k,
        nyRekord,
        raekker: [
          ["Chapter reached", faerdig ? "The End" : kapitler[naaetKapitel].navn.toLowerCase().replace(/^./, (c) => c.toUpperCase())],
          ["Time", tekst(tid)],
          ["Kills", drab],
          ["Deaths", doedsfald],
          ["Accuracy", praecision() + "%"],
          ["Best time", nyRekord ? tekst(tid) : rekord ? tekst(rekord) : "–"]
        ]
      };
    },

    rydOp() {
      koerer++;
      stopHistorien();
      aktiver(null);
      storyGruppe.visible = false;
      boss.aktiv = false; bossTilSkydbart(false); hjaelper.aktiv = false;
      for (const s of kast.splice(0)) storyGruppe.remove(s.m);
      for (const d of draaber.splice(0)) storyGruppe.remove(d.m);
      skjulBobler(); film(false); opgave(""); maal(null);
      bossEl.classList.remove("vis");
      lag.hidden = true;
      frys = null; kig = null; ryst = 0;
      kamera.rotation.x -= rystX; kamera.rotation.y -= rystY; rystX = rystY = 0;
      gifVideo.pause();
      // Lys og tåge tilbage til hallen
      if (hemi) { hemi.intensity = gemt.hemi; hemi.color.copy(gemt.hemiFarve); }
      loftLys.intensity = gemt.loft;
      scene.fog.near = gemt.naer; scene.fog.far = gemt.fjern;
      regn.visible = false;
    },

    visRekord() {
      const r = +localStorage.getItem("aimStoryRekord") || 0;
      startKnap.querySelector("small").textContent = r ? `The Tiger Man · Best time ${Math.floor(r / 60)}:${String(Math.floor(r % 60)).padStart(2, "0")}` : "The Tiger Man · 4 chapters";
    }
  };
  let regnUr = 0, vaabenFoer = "";
  TILSTANDE.story.visRekord();

  // Kun M4'eren i story mode: tal-tasterne og musehjulet skifter ikke våben (men 7 rækker stadig fingeren)
  addEventListener("keydown", (e) => {
    if (tilstand === "story" && spiller && /^(Digit|Numpad)[0-689]$/.test(e.code)) e.stopImmediatePropagation();
  }, true);
  addEventListener("wheel", (e) => { if (tilstand === "story" && spiller) e.stopImmediatePropagation(); }, true);
  // Slime-videoen skal spille i story mode (level 4 sætter den på pause, når man skifter våben)
  VED_SKIFT.push(() => { if (tilstand === "story") { hentSlimeVideo(); slimeVideo.play().catch(() => {}); } });
  // Laget skjules, når man ikke spiller story
  OPDATERINGER.push(() => { const vis = tilstand === "story" && spiller; if (lag.hidden === vis) lag.hidden = !vis; });

  // Til test: hop direkte til et kapitel (0-3)
  // Tilbage til menuen: hallen kommer frem igen bag startskærmen
  $("menuKnap").addEventListener("click", () => { if (tilstand === "story") { TILSTANDE.story.rydOp(); kamera.position.copy(START_STED); saetFarver(LEVEL_FARVER[1]); } });

  window.storyHop = (n) => { koerer++; stopHistorien(); historie(n); };
  window.storyInfo = () => ({ tid: +tid.toFixed(2), ventere: ventere.length, fyrZ: +fyren.position.z.toFixed(1), kapitel: aktivt && aktivt.navn, liv, drab, doedsfald, boss: boss.liv, bossTilstand: boss.tilstand, fjender: aktivt ? aktivt.fjender.filter((f) => !f.doed).length : 0, frys: !!frys, faerdig });
  window.storyIntern = { boss, kapitler, tiger, fyren, gif, staerk, skadBoss, skadFjende, get aktivt() { return aktivt; } };
})();
