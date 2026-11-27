// Aim Trainer 3D: et stort rum, hvor man står på en lille bro og skyder kugler.
// En stor tavle i rummet viser tiden og hvor mange kugler man har ramt.
// Man rammer kun præcist, når man står stille. 3D'en laves med Three.js (vendor/three.min.js).

// ---------- Indstillinger: ret tallene, som du vil ----------
const SPILLETID = 60;        // sekunder pr. runde
const ANTAL_KUGLER = 4;      // hvor mange kugler der er på én gang
const KUGLE_STR = 0.8;       // kuglernes radius i meter
const KUGLE_FART = 1.2;      // hvor hurtigt kuglerne svæver rundt (0 = de står stille)
const KUGLE_MIN_Y = 6;       // kuglerne svæver mindst så højt oppe (broen er 10 m oppe)

// Rummet
const RUM_BREDDE = 64;       // fra væg til væg (x)
const RUM_FORAN = -26;       // forvæggen med tavlen (z)
const RUM_BAGVED = 30;       // bagvæggen bag broen (z)
const LOFT = 26;

// Broen man står på
const BRO_HOEJDE = 10;       // hvor højt oppe broen er
const BRO_BREDDE = 3.5;
const BRO_START = 18;        // broens forreste ende (z). Den går herfra og tilbage til bagvæggen.

const LOEB_FART = 6;         // meter i sekundet, når man løber
const GAA_FART = 3;          // når man holder Shift
const HOP = 7;
const TYNGDEKRAFT = 18;
const OEJE_HOEJDE = 1.7;

// Våbnene. Level 1: AK-47 (skyder så længe man holder knappen nede). Level 2: pistol (ét skud pr. klik).
const VAABEN = {
  ak:     { navn: "AK-47",  magasin: 30, skudPrSekund: 10, reload: 2.2, auto: true,  rekyl: 0.55, skade: 36, lyd: "ak" },
  pistol: { navn: "Pistol", magasin: 12, skudPrSekund: 6,  reload: 1.5, auto: false, rekyl: 0.35, skade: 30, lyd: "pistol" }
};
// Flere våben (revolver, sniper, shotgun, SMG) lægges ind fra vaaben.js

// ---------- Spiltilstande: challenge (her i filen), zombie (zombie.js) og free aim (friaim.js) ----------
let tilstand = "challenge";
const TILSTANDE = {};                 // zombie.js og friaim.js lægger sig ind her
const T = () => TILSTANDE[tilstand];  // den tilstand, man spiller lige nu (undefined = challenge)
let zoomet = false;                   // kigger man i snipersigtet? (sættes fra vaaben.js)
let sensFaktor = 1;                   // musen er langsommere, når man zoomer
const OPDATERINGER = [];              // funktioner der kører hvert billede (katana.js og detaljer.js lægger dem her)
const VED_SKIFT = [];                 // funktioner der kører, når man skifter våben
let kameraY = 0;                      // ekstra op/ned for kameraet (gang og landing), kun når der tegnes
let musDX = 0, musDY = 0;             // hvor meget musen har flyttet sig siden sidste billede (til våbnets sving)
let V = VAABEN.ak;           // det våben man har lige nu

// Portalen: rammer man så mange kugler i level 1, åbner portalen til level 2
const PORTAL_VED = 10;
const PORTAL_KRAV = { 1: PORTAL_VED, 2: 20, 3: 20 }; // 20 lilla hoveder åbner portalen til level 3, 20 tigerhoveder til level 4
const LEVEL_VAABEN = { 1: "ak", 2: "pistol", 3: "banan", 4: "banan" };
let level = 1;
let levelStart = 0; // point, man havde, da levelet startede

// Spredning i grader (hvor meget skuddene spreder sig)
const SPRED_STILLE = 0;      // står man stille, rammer det første skud præcist
const SPRED_GAA = 1.0;       // går man med Shift
const SPRED_LOEB = 4.5;      // løber man
const SPRED_LUFT = 7;        // hopper man

const GESTUS_TID = 1.8;      // hvor længe fingeren er oppe, når man trykker 7

// Farver
const ORANGE = 0xff7a1a;
const CYAN = 0x3ee8ff;

// ---------- Settings: gemmes i browseren ----------
const STANDARD = { sens: 0.2, lyd: 60, farve: "#3ee8ff", laengde: 0, tyk: 4, gap: 4, prik: true, spredVis: true };
let indst = { ...STANDARD };
try { indst = { ...STANDARD, ...JSON.parse(localStorage.getItem("aimIndstillinger") || "{}") }; } catch {}
// Musen var for hurtig: sæt den ned til 0.2 én gang, også hvis en gammel værdi var gemt
if (!indst.sensNed) { indst.sens = 0.2; indst.sensNed = true; gemIndst(); }
// Sigtekornet skal være en prik: sæt det én gang, bagefter kan man selv ændre det i Settings
if (!indst.prikSat) { indst.laengde = 0; indst.tyk = 4; indst.prik = true; indst.prikSat = true; gemIndst(); }

// Rekorden: flest træffere i én runde. Gemmes i browseren.
let rekord = +localStorage.getItem("aimRekord") || 0;

function gemIndst() {
  localStorage.setItem("aimIndstillinger", JSON.stringify(indst));
}

// Sætter sigtekornet i CSS ud fra indstillingerne
function tegnSigte() {
  const r = document.documentElement.style;
  r.setProperty("--sf", indst.farve);
  r.setProperty("--sl", indst.laengde + "px");
  r.setProperty("--st", indst.tyk + "px");
  r.setProperty("--sg", indst.gap + "px");
  r.setProperty("--prikvis", indst.prik ? "block" : "none");
}
tegnSigte();

// ---------- Skærme og HUD ----------
const $ = (id) => document.getElementById(id);
const skaerme = { start: $("start"), pause: $("pause"), slut: $("slut"), indstillinger: $("indstillinger") };
let forrigeSkaerm = "start";
function visSkaerm(navn) {
  for (const [n, s] of Object.entries(skaerme)) s.hidden = n !== navn;
  $("hud").hidden = navn === "start" || navn === "slut" || (navn === "indstillinger" && forrigeSkaerm !== "pause");
}

// ---------- 3D-verdenen ----------
// "high-performance" beder computeren bruge det rigtige grafikkort, hvis den har to (bærbare har tit det)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
// Skarphed: vi starter så skarpt som skærmen kan (højst 2). Kan computeren ikke følge med,
// sænker spillet selv skarpheden lidt, og hæver den igen når der er luft (se "Automatisk skarphed" i løkken).
const MAX_SKARP = Math.min(devicePixelRatio || 1, 2);
const MIN_SKARP = Math.max(0.6, MAX_SKARP * 0.5);
let skarp = MAX_SKARP;
renderer.setPixelRatio(skarp);
const MAX_ANISO = Math.min(16, renderer.capabilities.getMaxAnisotropy()); // skarpe teksturer på skrå (gulvet)
renderer.setSize(innerWidth, innerHeight);
renderer.autoClear = false; // vi tegner selv: først verdenen, så våbnet ovenpå
renderer.toneMapping = THREE.ACESFilmicToneMapping; // filmagtige farver
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;                   // skygger
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$("verden").appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a2c30);
scene.fog = new THREE.Fog(0x2a2c30, 45, 110); // lidt dis langt væk giver dybde i rummet

// Refleksioner: vi bygger et lille usynligt rum med lyse lamper i loftet og en orange stribe,
// og laver det om til et "spejlbillede", som metal, våben og kugler kan genspejle.
// Det laves én gang, når spillet starter, så det koster ingenting mens man spiller.
(() => {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rum = new THREE.Scene();
  const dele = [];
  const tilfoej = (geo, farve, styrke, x, y, z, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(farve).multiplyScalar(styrke), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, 0);
    rum.add(m);
    dele.push(m);
  };
  tilfoej(new THREE.BoxGeometry(30, 14, 30), 0x1c1d21, 1, 0, 5, 0);                 // mørke vægge
  for (const x of [-8, 0, 8]) for (const z of [-8, 0, 8]) {
    tilfoej(new THREE.PlaneGeometry(3, 3), 0xfff4e0, 3.2, x, 11.9, z, Math.PI / 2);  // lamperne i loftet
  }
  tilfoej(new THREE.PlaneGeometry(30, 0.4), 0xff7a1a, 1.6, 0, 3, -14.9);             // orange stribe på væggen
  tilfoej(new THREE.PlaneGeometry(30, 0.4), 0xff7a1a, 1.6, 0, 3, 14.9);
  tilfoej(new THREE.PlaneGeometry(30, 30), 0x3a3732, 1, 0, -1.9, 0, -Math.PI / 2);   // gulvet
  scene.environment = pmrem.fromScene(rum, 0.03).texture;
  for (const m of dele) { m.geometry.dispose(); m.material.dispose(); }
  pmrem.dispose();
})();

// Lys: lyset kommer fra loftet og laver bløde skygger
scene.add(new THREE.HemisphereLight(0xf4f6ff, 0x4a453e, 2.2));
const loftLys = new THREE.DirectionalLight(0xfff4e6, 2.2);
loftLys.position.set(10, 34, 16);
loftLys.castShadow = true;
loftLys.shadow.mapSize.set(2048, 2048);
loftLys.shadow.radius = 3;
Object.assign(loftLys.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 90 });
loftLys.shadow.bias = -0.0005;
scene.add(loftLys);

// Betontekstur: laves af browseren med lidt støj og fuger, så væggene ikke er helt glatte
function betonTekstur(grund, fuge, gentag) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = grund;
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const lys = Math.random() < 0.5;
    g.fillStyle = lys ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)";
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
  g.strokeStyle = fuge;
  g.lineWidth = 3;
  g.strokeRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...gentag);
  tex.anisotropy = MAX_ANISO;
  return tex;
}

// Et blødt lys-skær (bruges rundt om kuglerne og til glimt)
const skaerTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.45)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();

const kamera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 300);
kamera.rotation.order = "YXZ"; // først drej til siden, så op/ned

// Lys fra mundingen, der blinker ved hvert skud. Det er der hele tiden (styrke 0),
// for at tænde og slukke et lys får browseren til at bygge alle materialer om, og så hakker det.
const mundingLys = new THREE.PointLight(0xffb45a, 0, 14, 2);
scene.add(mundingLys);

addEventListener("resize", () => {
  kamera.aspect = innerWidth / innerHeight;
  kamera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// Alt man kan skyde på (vægge, gulv, loft, broen, tavlen og kuglerne)
const skydbart = [];
const halvB = RUM_BREDDE / 2;
const rumLaengde = RUM_BAGVED - RUM_FORAN;
const rumMidtZ = (RUM_BAGVED + RUM_FORAN) / 2;

function flade(b, h, mat, x, y, z, rx = 0, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  m.receiveShadow = true;
  scene.add(m);
  skydbart.push(m);
  return m;
}
function klods(b, h, d, mat, x, y, z, skydbar = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = skydbar;
  scene.add(m);
  if (skydbar) skydbart.push(m);
  return m;
}

// Gulv langt nede, vægge og loft (med betontekstur)
const gulvMat = new THREE.MeshLambertMaterial({ map: betonTekstur("#5a5751", "rgba(0,0,0,0.25)", [16, 14]) });
const vaegMat = new THREE.MeshLambertMaterial({ map: betonTekstur("#bdb7ab", "rgba(0,0,0,0.12)", [10, 4]) });
const loftMat = new THREE.MeshBasicMaterial({ color: 0x5f5c57 });
flade(RUM_BREDDE, rumLaengde, gulvMat, 0, 0, rumMidtZ, -Math.PI / 2);
flade(RUM_BREDDE, rumLaengde, loftMat, 0, LOFT, rumMidtZ, Math.PI / 2);
flade(RUM_BREDDE, LOFT, vaegMat, 0, LOFT / 2, RUM_FORAN);                         // forvæg (med tavlen)
flade(RUM_BREDDE, LOFT, vaegMat, 0, LOFT / 2, RUM_BAGVED, 0, Math.PI);            // bagvæg
flade(rumLaengde, LOFT, vaegMat, -halvB, LOFT / 2, rumMidtZ, 0, Math.PI / 2);     // venstre væg
flade(rumLaengde, LOFT, vaegMat, halvB, LOFT / 2, rumMidtZ, 0, -Math.PI / 2);     // højre væg

// Orange striber hele vejen rundt (i broens højde og nede ved gulvet)
const stribeMat = new THREE.MeshBasicMaterial({ color: ORANGE, toneMapped: false });
for (const y of [1.5, BRO_HOEJDE]) {
  klods(RUM_BREDDE, 0.3, 0.05, stribeMat, 0, y, RUM_FORAN + 0.03, false);
  klods(RUM_BREDDE, 0.3, 0.05, stribeMat, 0, y, RUM_BAGVED - 0.03, false);
  klods(0.05, 0.3, rumLaengde, stribeMat, -halvB + 0.03, y, rumMidtZ, false);
  klods(0.05, 0.3, rumLaengde, stribeMat, halvB - 0.03, y, rumMidtZ, false);
}

// Firkantede lamper i loftet
const lampeMat = new THREE.MeshBasicMaterial({ color: 0xfff8e8, toneMapped: false });
for (let x = -24; x <= 24; x += 12) {
  for (let z = RUM_FORAN + 8; z <= RUM_BAGVED - 6; z += 12) {
    klods(3, 0.1, 3, lampeMat, x, LOFT - 0.06, z, false);
    klods(3.3, 0.25, 3.3, new THREE.MeshLambertMaterial({ color: 0x2c2e33 }), x, LOFT - 0.02, z, false); // kanten rundt om
    // Et svagt lys-skær under lampen
    const skaer = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xfff0d0, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    skaer.position.set(x, LOFT - 0.6, z);
    skaer.scale.set(9, 4, 1);
    scene.add(skaer);
  }
}

// Betonsøjler langs væggene, så væggene ikke er helt flade
const soejleMat = new THREE.MeshLambertMaterial({ map: betonTekstur("#a69f92", "rgba(0,0,0,0.15)", [1, 6]) });
for (let z = RUM_FORAN + 6; z < RUM_BAGVED - 2; z += 9) {
  klods(1.4, LOFT, 0.8, soejleMat, -halvB + 0.4, LOFT / 2, z);
  klods(1.4, LOFT, 0.8, soejleMat, halvB - 0.4, LOFT / 2, z);
}
for (let x = -24; x <= 24; x += 12) klods(1.4, LOFT, 0.8, soejleMat, x, LOFT / 2, RUM_FORAN + 0.4);
// Bjælker i loftet på tværs af rummet
for (let z = RUM_FORAN + 2; z < RUM_BAGVED; z += 12) klods(RUM_BREDDE, 0.9, 0.6, soejleMat, 0, LOFT - 0.45, z, false);

// Markeringer malet på gulvet: en stor skydeskive og linjer
const gulvTegning = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.strokeStyle = "rgba(255,122,26,0.55)";
  for (const [r, tyk] of [[240, 10], [180, 6], [120, 6], [60, 6]]) {
    g.lineWidth = tyk;
    g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke();
  }
  g.fillStyle = "rgba(255,122,26,0.55)";
  g.beginPath(); g.arc(256, 256, 20, 0, Math.PI * 2); g.fill();
  g.fillRect(250, 0, 12, 512);
  g.fillRect(0, 250, 512, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = MAX_ANISO;
  return tex;
})();
const skiveGulv = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshLambertMaterial({ map: gulvTegning, transparent: true, depthWrite: false }));
skiveGulv.rotation.x = -Math.PI / 2;
skiveGulv.position.set(0, 0.02, -2);
skiveGulv.receiveShadow = true;
scene.add(skiveGulv);
// Gule advarselsstriber langs væggene nede ved gulvet
const advarsel = (() => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 32;
  const g = c.getContext("2d");
  g.fillStyle = "#1c1c1c"; g.fillRect(0, 0, 256, 32);
  g.fillStyle = "#e8b72a";
  for (let x = -32; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 0); g.lineTo(x + 32, 0); g.lineTo(x + 16, 32); g.fill(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
})();
for (const [b, x, z, ry] of [[RUM_BREDDE, 0, RUM_FORAN + 0.02, 0], [RUM_BREDDE, 0, RUM_BAGVED - 0.02, Math.PI], [rumLaengde, -halvB + 0.02, rumMidtZ, Math.PI / 2], [rumLaengde, halvB - 0.02, rumMidtZ, -Math.PI / 2]]) {
  const t = advarsel.clone();
  t.repeat.set(b / 2, 1);
  t.needsUpdate = true;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(b, 0.5), new THREE.MeshLambertMaterial({ map: t }));
  s.position.set(x, 0.25, z);
  s.rotation.y = ry;
  scene.add(s);
}

// Støv der svæver langsomt rundt i lyset
const STOEV = 500;
const stoevPos = new Float32Array(STOEV * 3);
for (let i = 0; i < STOEV; i++) {
  stoevPos[i * 3] = (Math.random() - 0.5) * RUM_BREDDE;
  stoevPos[i * 3 + 1] = Math.random() * LOFT;
  stoevPos[i * 3 + 2] = RUM_FORAN + Math.random() * rumLaengde;
}
const stoevGeo = new THREE.BufferGeometry();
stoevGeo.setAttribute("position", new THREE.BufferAttribute(stoevPos, 3));
const stoev = new THREE.Points(stoevGeo, new THREE.PointsMaterial({ map: skaerTex, color: 0xfff2dc, size: 0.12, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(stoev);

// Broen: et dæk med gelænder og to søjler ned til gulvet
const broMat = new THREE.MeshLambertMaterial({ color: 0x3d4248 });
const gelaenderMat = new THREE.MeshLambertMaterial({ color: 0xffb54a });
const broLaengde = RUM_BAGVED - BRO_START;
const broMidtZ = (RUM_BAGVED + BRO_START) / 2;
klods(BRO_BREDDE, 0.4, broLaengde, broMat, 0, BRO_HOEJDE - 0.2, broMidtZ);
for (const x of [-BRO_BREDDE / 2 + 0.3, BRO_BREDDE / 2 - 0.3]) klods(0.4, BRO_HOEJDE - 0.4, 0.4, broMat, x, (BRO_HOEJDE - 0.4) / 2, BRO_START + 1);
for (const side of [-1, 1]) {
  const x = side * (BRO_BREDDE / 2 - 0.05);
  klods(0.08, 0.08, broLaengde, gelaenderMat, x, BRO_HOEJDE + 1.05, broMidtZ);   // håndliste
  klods(0.05, 0.05, broLaengde, gelaenderMat, x, BRO_HOEJDE + 0.55, broMidtZ);   // midterliste
  for (let z = BRO_START; z <= RUM_BAGVED; z += 2) klods(0.07, 1.1, 0.07, gelaenderMat, x, BRO_HOEJDE + 0.55, z);
}
klods(BRO_BREDDE, 0.08, 0.08, gelaenderMat, 0, BRO_HOEJDE + 1.05, BRO_START + 0.05); // gelænder forrest
klods(BRO_BREDDE, 0.05, 0.05, gelaenderMat, 0, BRO_HOEJDE + 0.55, BRO_START + 0.05);

// ---------- Den store tavle med tid og træffere ----------
const tavleLaerred = document.createElement("canvas");
tavleLaerred.width = 1024;
tavleLaerred.height = 400;
const tavleTex = new THREE.CanvasTexture(tavleLaerred);
tavleTex.colorSpace = THREE.SRGBColorSpace;
tavleTex.anisotropy = MAX_ANISO;
const TAVLE_B = 24;
const tavle = new THREE.Mesh(new THREE.PlaneGeometry(TAVLE_B, TAVLE_B * 400 / 1024), new THREE.MeshBasicMaterial({ map: tavleTex, toneMapped: false }));
tavle.position.set(0, 15, RUM_FORAN + 0.2); // lidt foran pladen bagved, så de ikke blinker
scene.add(tavle);
skydbart.push(tavle);
klods(TAVLE_B + 0.6, TAVLE_B * 400 / 1024 + 0.6, 0.1, new THREE.MeshLambertMaterial({ color: 0x1b1d21 }), 0, 15, RUM_FORAN + 0.03, false);

function tegnTavleNu(tid, ramt, praecision) {
  const c = tavleLaerred.getContext("2d");
  c.fillStyle = "#111418";
  c.fillRect(0, 0, 1024, 400);
  c.strokeStyle = T() ? T().tavleFarve : level === 1 ? "#ff7a1a" : level === 2 ? "#ff3df0" : level === 3 ? "#ffd21f" : "#ff7ad9";
  c.lineWidth = 8;
  c.strokeRect(4, 4, 1016, 392);
  c.fillRect(0, 0, 0, 0);
  // Skillelinje i midten
  c.fillStyle = "#2c3138";
  c.fillRect(620, 40, 4, 320);
  if (T() && T().tavle) { T().tavle(c); tavleTex.needsUpdate = true; return; } // zombie og free aim

  c.textAlign = "center";
  c.font = "600 40px Bahnschrift, 'Segoe UI', sans-serif";
  c.fillStyle = "#9aa4ae";
  c.fillText(`LEVEL ${level}  ·  TIME`, 320, 78);
  c.fillText(PORTAL_KRAV[level] ? `HITS  ·  PORTAL ${Math.min(ramt - levelStart, PORTAL_KRAV[level])}/${PORTAL_KRAV[level]}` : "HITS", 822, 78);

  const min = Math.floor(tid / 60), sek = tid % 60;
  c.font = "700 230px Bahnschrift, 'Segoe UI', sans-serif";
  c.fillStyle = tid <= 10 ? "#ff5050" : "#ffffff";
  c.fillText(`${min}:${String(sek).padStart(2, "0")}`, 320, 300);
  c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
  c.fillStyle = "#9aa4ae";
  c.fillText(`BEST ${Math.max(rekord, ramt)}`, 320, 350);

  c.font = "700 190px Bahnschrift, 'Segoe UI', sans-serif";
  c.fillStyle = "#3ee8ff";
  c.fillText(String(ramt), 822, 280);
  c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
  c.fillStyle = "#ffcc33";
  c.fillText(`ACC ${praecision}%`, 822, 350);
  tavleTex.needsUpdate = true;
}
// Tavlen tegnes højst én gang pr. billede. Uden det blev den tegnet og sendt til grafikkortet
// ved hvert eneste skud (10 gange i sekundet med AK'en).
let tavleTal = null;
function tegnTavle(tid, ramt, praecision) { tavleTal = [tid, ramt, praecision]; }
function tegnTavleHvisNoedvendigt() {
  if (!tavleTal) return;
  tegnTavleNu(...tavleTal);
  tavleTal = null;
}
tegnTavle(SPILLETID, 0, 0);

// ---------- Kuglerne man skal ramme ----------
const kugler = [];
const kugleGeo = new THREE.SphereGeometry(KUGLE_STR, 48, 32); // mange flader = rund kant, ikke kantet

// Level 2: kugler med mandens ansigt. Ansigtet sidder på forsiden af kuglen, og kuglen kigger altid på en.
const ansigtGeo = new THREE.SphereGeometry(KUGLE_STR * 1.15, 48, 28);
ansigtGeo.rotateY(-Math.PI / 2); // drej, så ansigtet sidder der, hvor kuglen "kigger" hen
const ansigtTex = (() => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const billede = new Image();
  billede.onload = () => {
    const g = c.getContext("2d");
    // Resten af kuglen er lilla
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#c07bff");
    grad.addColorStop(1, "#6b2fb8");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 512);
    // Ansigtet i en cirkel midt på (det bliver forsiden af kuglen)
    g.save();
    g.beginPath();
    g.arc(512, 256, 175, 0, Math.PI * 2);
    g.clip();
    g.translate(1024, 0);
    g.scale(-1, 1); // spejlvend, så ansigtet vender rigtigt på kuglen
    g.drawImage(billede, 60, 20, 320, 320, 1024 - 512 - 185, 256 - 185, 370, 370);
    g.restore();
    g.lineWidth = 10;
    g.strokeStyle = "#ff3df0";
    g.beginPath();
    g.arc(512, 256, 175, 0, Math.PI * 2);
    g.stroke();
    tex.needsUpdate = true;
  };
  billede.src = MANDEN_BILLEDE;
  return tex;
})();

function lavKugle() {
  if (portal) return; // når portalen er åben, kommer der ikke flere kugler
  if (level === 4 && typeof lavSlimeFirkant === "function") return lavSlimeFirkant(); // level 4: firkanter (level4.js)
  const ansigt = level >= 2;
  const tiger = level === 3 && typeof lavTigerHoved === "function";
  const kugle = tiger ? lavTigerHoved() : ansigt
    ? new THREE.Mesh(ansigtGeo, new THREE.MeshStandardMaterial({ map: ansigtTex, roughness: 0.6, transparent: true }))
    : new THREE.Mesh(kugleGeo, new THREE.MeshStandardMaterial({ color: ORANGE, emissive: 0xff5a00, emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.1, transparent: true }));
  kugle.castShadow = true;
  // Et blødt skær rundt om kuglen, så man kan se den på lang afstand (orange i level 1, lilla i level 2)
  const skaer = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: tiger ? 0xffb03a : ansigt ? 0xc06bff : 0xff8a2a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  skaer.scale.setScalar(KUGLE_STR * 5);
  kugle.add(skaer);
  const v = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.6, Math.random() - 0.5).normalize().multiplyScalar(KUGLE_FART * (0.4 + Math.random() * 0.6) * (tiger ? 2.6 : 1)); // tigerhovederne flyver hurtigere
  kugle.userData = { kugle: true, fodt: performance.now(), fart: v, doer: 0, ny: 0, fase: Math.random() * 6, skaer, ansigt, tiger };
  scene.add(kugle);
  kugler.push(kugle);
  skydbart.push(kugle);
  // Find et sted ude i rummet foran broen: ikke for tæt på, og hvor gelænderet ikke står i vejen
  for (let forsoeg = 0; forsoeg < 60; forsoeg++) {
    const x = (Math.random() - 0.5) * (RUM_BREDDE - 8);
    const y = KUGLE_MIN_Y + Math.random() * (LOFT - 4 - KUGLE_MIN_Y);
    const z = RUM_FORAN + 5 + Math.random() * (BRO_START - 6 - RUM_FORAN - 5);
    kugle.position.set(x, y, z);
    kugle.updateMatrixWorld();
    if (kugle.position.distanceTo(kamera.position) > 12 && kanSe(kugle)) break;
  }
  kugle.scale.setScalar(0.01); // den popper frem
}

function fjernKugle(k) {
  scene.remove(k);
  // Hver kugle har sine egne materialer: ryd dem op, ellers fylder de mere og mere op i grafikkortet.
  // (Formen og ansigts-billedet deles af alle kuglerne, så dem rører vi ikke.)
  k.material.dispose();
  k.userData.skaer.material.dispose();
  kugler.splice(kugler.indexOf(k), 1);
  const i = skydbart.indexOf(k);
  if (i >= 0) skydbart.splice(i, 1);
}

function fjernAlleKugler() {
  while (kugler.length) fjernKugle(kugler[0]);
}

// Kuglerne svæver langsomt rundt og hopper af væggene. Nye kugler popper frem, ramte kugler eksploderer.
function flytKugler(dt) {
  const t = performance.now() / 1000;
  for (const k of [...kugler]) {
    const u = k.userData;
    if (u.doer > 0) {
      u.doer -= dt;
      k.scale.setScalar(1 + (0.15 - u.doer) * 6);
      k.material.opacity = Math.max(0, u.doer / 0.15);
      u.skaer.material.opacity = k.material.opacity;
      if (u.doer <= 0) { fjernKugle(k); lavKugle(); }
      continue;
    }
    // Popper frem (lidt for stor og så tilbage), og pulserer langsomt bagefter
    u.ny = Math.min(1, u.ny + dt * 6);
    const pop = u.ny < 1 ? Math.sin(u.ny * Math.PI * 0.75) / Math.sin(Math.PI * 0.75) : 1;
    k.scale.setScalar(Math.max(0.01, pop));
    if (u.ansigt) k.lookAt(kamera.position); // manden kigger altid på en
    if (u.tiger) { // tigerhovederne vipper og flyver i bølger
      k.rotateZ(Math.sin(t * 5 + u.fase) * 0.3);
      k.position.y += Math.cos(t * 2.5 + u.fase) * dt * 2.5;
    }
    else k.material.emissiveIntensity = 0.45 + Math.sin(t * 4 + u.fase) * 0.15;
    k.position.addScaledVector(u.fart, dt);
    const p = k.position;
    if (Math.abs(p.x) > halvB - 4) u.fart.x = -Math.sign(p.x) * Math.abs(u.fart.x);
    if (p.y < KUGLE_MIN_Y || p.y > LOFT - 4) u.fart.y = p.y < KUGLE_MIN_Y ? Math.abs(u.fart.y) : -Math.abs(u.fart.y);
    if (p.z < RUM_FORAN + 5) u.fart.z = Math.abs(u.fart.z);
    if (p.z > BRO_START - 6) u.fart.z = -Math.abs(u.fart.z);
  }
}

// ---------- Effekter: stumper når en kugle eksploderer, og lysstriber fra skuddene ----------
const stumper = [];
const stumpGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
const stumpMat = [
  new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, toneMapped: false }),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, toneMapped: false }),
  new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, toneMapped: false })
];
function eksplosion(punkt) {
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(stumpGeo, stumpMat[i % 3]);
    s.position.copy(punkt);
    s.userData = {
      fart: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(5 + Math.random() * 7),
      drej: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(12),
      liv: 0.55 + Math.random() * 0.3
    };
    scene.add(s);
    stumper.push(s);
  }
  // Et hvidt glimt hvor kuglen var
  const glimt = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xffe2b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glimt.position.copy(punkt);
  glimt.scale.setScalar(4);
  glimt.userData = { liv: 0.2, glimt: true };
  scene.add(glimt);
  stumper.push(glimt);
  // En trykbølge: en ring der vokser og forsvinder
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  ring.position.copy(punkt);
  ring.lookAt(kamera.position);
  ring.userData = { liv: 0.3, ring: true };
  scene.add(ring);
  stumper.push(ring);
}
const ringGeo = new THREE.RingGeometry(0.85, 1, 40);

const striber = [];
const stribeLinjeMat = new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, toneMapped: false });
function lysstribe(fra, til) {
  const linje = new THREE.Line(new THREE.BufferGeometry().setFromPoints([fra, til]), stribeLinjeMat.clone());
  linje.userData.liv = 0.07;
  scene.add(linje);
  striber.push(linje);
}

function opdaterEffekter(dt) {
  for (const s of [...stumper]) {
    const u = s.userData;
    u.liv -= dt;
    if (u.glimt) {
      s.material.opacity = Math.max(0, u.liv / 0.2);
      s.scale.setScalar(4 + (0.2 - u.liv) * 20);
    } else if (u.ring) {
      s.material.opacity = Math.max(0, u.liv / 0.3);
      s.scale.setScalar(0.8 + (0.3 - u.liv) * 14);
    } else {
      u.fart.y -= 14 * dt;
      s.position.addScaledVector(u.fart, dt);
      s.rotation.x += u.drej.x * dt;
      s.rotation.y += u.drej.y * dt;
      s.scale.setScalar(Math.max(0.01, u.liv / 0.8));
    }
    if (u.liv <= 0) {
      scene.remove(s);
      if (u.glimt || u.ring) s.material.dispose(); // stumperne deler materialer, glimt og ring har deres egne
      stumper.splice(stumper.indexOf(s), 1);
    }
  }
  for (const l of [...striber]) {
    l.userData.liv -= dt;
    l.material.opacity = Math.max(0, l.userData.liv / 0.07) * 0.85;
    if (l.userData.liv <= 0) { scene.remove(l); l.geometry.dispose(); l.material.dispose(); striber.splice(striber.indexOf(l), 1); }
  }
}

// ---------- Portalen til level 2 ----------
let portal = null;
const PORTAL_STED = new THREE.Vector3(0, BRO_HOEJDE + 1.6, BRO_START + 1.3);

// Hvirvlen inde i portalen: en spiral tegnet af browseren
const hvirvelTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.25, "#e7b8ff");
  grad.addColorStop(0.7, "#7a2cff");
  grad.addColorStop(1, "#2a0a55");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.lineWidth = 6;
  for (let arm = 0; arm < 4; arm++) {
    g.beginPath();
    for (let i = 0; i < 120; i++) {
      const v = arm * Math.PI / 2 + i * 0.07;
      const rad = i * 1.05;
      g.lineTo(128 + Math.cos(v) * rad, 128 + Math.sin(v) * rad);
    }
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
})();

function aabnPortal() {
  portal = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.13, 16, 64), new THREE.MeshBasicMaterial({ color: 0xc77dff, toneMapped: false }));
  const hvirvel = new THREE.Mesh(new THREE.CircleGeometry(1.22, 48), new THREE.MeshBasicMaterial({ map: hvirvelTex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false }));
  const skaer = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xb05bff, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  skaer.scale.setScalar(7);
  portal.add(skaer, hvirvel, ring);
  portal.userData = { hvirvel, ring, alder: 0 };
  portal.position.copy(PORTAL_STED);
  portal.scale.setScalar(0.01);
  scene.add(portal);
  // Alle kugler eksploderer, når portalen åbner
  for (const k of [...kugler]) { eksplosion(k.position); fjernKugle(k); }
  lyd.portal();
  visBesked("PORTAL OPEN");
  $("portalTekst").hidden = false;
}

function opdaterPortal(dt) {
  if (!portal) return;
  const u = portal.userData;
  u.alder += dt;
  portal.scale.setScalar(Math.min(1, u.alder * 2.5));
  u.hvirvel.rotation.z -= dt * 3;
  u.ring.material.color.setHSL(0.78 + Math.sin(u.alder * 3) * 0.04, 1, 0.7);
  // Går man ind i portalen, kommer man til level 2
  const p = kamera.position;
  if (Math.hypot(p.x - PORTAL_STED.x, p.z - PORTAL_STED.z) < 1.1 && Math.abs(p.y - PORTAL_STED.y) < 2) gaaIgennemPortal();
}

function fjernPortal() {
  if (portal) scene.remove(portal);
  portal = null;
  $("portalTekst").hidden = true;
}

function gaaIgennemPortal() {
  fjernPortal();
  fjernAlleKugler(); // ingen gamle mål med over i det nye level
  const blink = $("portalBlink");
  blink.classList.remove("vis");
  void blink.offsetWidth;
  blink.classList.add("vis");
  lyd.gennem();
  saetLevel(level + 1);
  levelStart = point;
  kamera.position.copy(START_STED);
  kamera.rotation.set(0, 0, 0);
  fart.set(0, 0);
  tilbage = SPILLETID; sekund = 0;
  for (let i = 0; i < (level === 4 ? FIRKANT_ANTAL : ANTAL_KUGLER); i++) lavKugle(); // level 4 har altid FIRKANT_ANTAL firkanter (level4.js)
  tegnTavle(tilbage, point, praecision());
  visBesked(level === 3 ? "LEVEL 3 · BANANA GUN" : level === 4 ? "LEVEL 4 · SLIME WALL" : "LEVEL " + level);
}

// Level 1 og level 2 ser forskellige ud og har hvert sit våben
const LEVEL_FARVER = {
  1: { vaeg: 0xffffff, gulv: 0xffffff, loft: 0x5f5c57, stribe: ORANGE, gelaender: 0xffb54a, lampe: 0xfff8e8, baggrund: 0x2a2c30 },
  4: { vaeg: 0x5e4270, gulv: 0x3f2c4e, loft: 0x140c1c, stribe: 0x4ad8ff, gelaender: 0xff7ad9, lampe: 0xffe0f4, baggrund: 0x120a18 },
  3: { vaeg: 0xc98a45, gulv: 0xa8733a, loft: 0x1c130a, stribe: 0xffd21f, gelaender: 0x22201c, lampe: 0xfff0c8, baggrund: 0x1f1408 },
  2: { vaeg: 0x8f7bc4, gulv: 0x7a68a6, loft: 0x231a36, stribe: 0xff3df0, gelaender: 0x3ee8ff, lampe: 0xe3c6ff, baggrund: 0x16101f }
};
function saetLevel(n) {
  level = n;
  saetFarver(LEVEL_FARVER[n]);
  skiftVaaben(LEVEL_VAABEN[n]);
}
function saetFarver(f) {
  vaegMat.color.set(f.vaeg);
  gulvMat.color.set(f.gulv);
  loftMat.color.set(f.loft);
  stribeMat.color.set(f.stribe);
  gelaenderMat.color.set(f.gelaender);
  lampeMat.color.set(f.lampe);
  scene.background.set(f.baggrund);
  if (scene.fog) scene.fog.color.set(f.baggrund);
}

// ---------- Kan man se en kugle? (bruges når nye kugler placeres) ----------
const sigteStraale = new THREE.Raycaster();
const maalPos = new THREE.Vector3();
const kigRetning = new THREE.Vector3();

// Kan man se kuglen (intet i vejen)?
function kanSe(k) {
  maalPos.copy(k.position);
  const til = maalPos.clone().sub(kamera.position);
  sigteStraale.set(kamera.position, til.clone().normalize());
  sigteStraale.far = til.length() + 1;
  const foerste = sigteStraale.intersectObjects(skydbart, false)[0];
  return foerste && foerste.object === k;
}


// ---------- Arme og AK-47 i hånden ----------
// Tegnes i sin egen lille scene oven på verdenen, så våbnet aldrig stikker ind i en væg.
const vaabenScene = new THREE.Scene();
vaabenScene.environment = scene.environment; // våbnet genspejler også lamperne
vaabenScene.add(new THREE.HemisphereLight(0xf4f6ff, 0x4a453e, 2.2));
const vaabenSol = new THREE.DirectionalLight(0xffffff, 2.2);
vaabenSol.position.set(1, 2, 1);
vaabenScene.add(vaabenSol);

const vaabenHolder = new THREE.Group(); // følger kameraet
vaabenScene.add(vaabenHolder);
const vaaben = new THREE.Group();       // våbnet og armene, som hopper ved skud
vaabenHolder.add(vaaben);

// Metal og træ, der genspejler lyset (så våbnet skinner lidt, når man drejer)
const metal = new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.38, metalness: 0.75 });
const trae = new THREE.MeshStandardMaterial({ color: 0x8a4a22, roughness: 0.55, metalness: 0 });
const magasinMat = new THREE.MeshStandardMaterial({ color: 0xa0521d, roughness: 0.5, metalness: 0.1 });
const aermeMat = new THREE.MeshLambertMaterial({ color: 0x35557d });
const handskeMat = new THREE.MeshLambertMaterial({ color: 0x1f2124 });

function kasse(foraelder, mat, b, h, d, x, y, z, rx = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.x = rx;
  foraelder.add(m);
  return m;
}
function roer(foraelder, mat, r, laengde, x, y, z) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, laengde, 20), mat); // våbnet er tæt på, så det skal være rundt
  m.rotation.x = Math.PI / 2; // ligger ned langs våbnet
  m.position.set(x, y, z);
  foraelder.add(m);
  return m;
}
// En arm som et rør fra et punkt til et andet
function arm(foraelder, fra, til, tyk) {
  const a = new THREE.Vector3(...fra), b = new THREE.Vector3(...til);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(tyk * 0.85, tyk, a.distanceTo(b), 20), aermeMat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  foraelder.add(m);
}

const akModel = new THREE.Group(); // AK-47 med arme (level 1)
vaaben.add(akModel);

// AK-47: metal i midten, træ på skæftet og håndbeskytteren, og det buede magasin
kasse(akModel, metal, 0.06, 0.08, 0.34, 0, 0, 0);               // låsekassen
kasse(akModel, metal, 0.055, 0.025, 0.3, 0, 0.05, 0.01);        // dækslet ovenpå
kasse(akModel, metal, 0.012, 0.02, 0.03, 0, 0.065, -0.13);      // bagsigtet
roer(akModel, metal, 0.012, 0.44, 0, 0.02, -0.37);              // løbet
roer(akModel, metal, 0.011, 0.22, 0, 0.048, -0.27);             // gasrøret over løbet
roer(akModel, metal, 0.017, 0.05, 0, 0.02, -0.6);               // mundingen
kasse(akModel, metal, 0.012, 0.055, 0.02, 0, 0.05, -0.55);      // forsigtet
kasse(akModel, trae, 0.072, 0.07, 0.2, 0, 0.0, -0.27);          // håndbeskytter (træ)
kasse(akModel, trae, 0.05, 0.035, 0.17, 0, 0.052, -0.27);       // øverste håndbeskytter
kasse(akModel, trae, 0.045, 0.11, 0.05, 0, -0.08, 0.11, 0.35);  // pistolgreb
kasse(akModel, metal, 0.01, 0.012, 0.07, 0, -0.052, 0.035);     // aftrækkerbøjle
kasse(akModel, trae, 0.05, 0.08, 0.28, 0, -0.025, 0.3, 0.12);   // skæftet

// Magasinet er sin egen gruppe, så det kan tages ud ved reload
const magasinDel = new THREE.Group();
akModel.add(magasinDel);
kasse(magasinDel, magasinMat, 0.042, 0.07, 0.06, 0, -0.07, -0.07, -0.15);
kasse(magasinDel, magasinMat, 0.042, 0.07, 0.06, 0, -0.13, -0.093, -0.35);
kasse(magasinDel, magasinMat, 0.042, 0.07, 0.06, 0, -0.185, -0.128, -0.58);

// Højre hånd på grebet, venstre hånd under håndbeskytteren, og armene ned mod skærmkanten
kasse(akModel, handskeMat, 0.075, 0.09, 0.08, 0.005, -0.085, 0.11, 0.35);
arm(akModel, [0.02, -0.11, 0.15], [0.2, -0.32, 0.5], 0.045);
const venstreHaand = kasse(akModel, handskeMat, 0.09, 0.05, 0.1, -0.005, -0.045, -0.27);
const venstreArm = new THREE.Group();
akModel.add(venstreArm);
arm(venstreArm, [-0.02, -0.06, -0.24], [-0.3, -0.3, 0.15], 0.045);

const VAABEN_HVILE = new THREE.Vector3(0.2, -0.22, -0.42);
vaaben.position.copy(VAABEN_HVILE);
vaaben.scale.setScalar(0.85);

// Mundingsglimt ved løbet, når man skyder
const glimt = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.95 }));
glimt.position.set(0, 0.02, -0.66);
glimt.visible = false;
vaaben.add(glimt);

// Pistol med arme (level 2): to hænder på grebet, lidt mere inde mod midten
const pistolModel = new THREE.Group();
pistolModel.position.set(-0.09, 0.05, -0.02);
pistolModel.visible = false;
vaaben.add(pistolModel);
kasse(pistolModel, metal, 0.036, 0.042, 0.21, 0, 0.026, -0.06);            // slæden
kasse(pistolModel, new THREE.MeshLambertMaterial({ color: 0x1b1b1d }), 0.032, 0.026, 0.18, 0, -0.006, -0.05); // rammen
roer(pistolModel, metal, 0.009, 0.03, 0, 0.026, -0.172);                    // løbets munding
kasse(pistolModel, metal, 0.008, 0.012, 0.012, 0, 0.053, -0.155);           // forsigte
kasse(pistolModel, metal, 0.024, 0.012, 0.012, 0, 0.053, 0.035);            // bagsigte
kasse(pistolModel, new THREE.MeshLambertMaterial({ color: 0x1b1b1d }), 0.034, 0.12, 0.048, 0, -0.07, 0.03, 0.25); // grebet
kasse(pistolModel, metal, 0.008, 0.01, 0.05, 0, -0.03, -0.035);             // aftrækkerbøjle
const pistolMag = new THREE.Group();
pistolModel.add(pistolMag);
kasse(pistolMag, metal, 0.03, 0.02, 0.05, 0, -0.135, 0.046, 0.25);          // magasinets bund
kasse(pistolModel, handskeMat, 0.05, 0.085, 0.062, 0.008, -0.07, 0.038, 0.25); // højre hånd
arm(pistolModel, [0.02, -0.1, 0.07], [0.24, -0.33, 0.47], 0.045);
const pistolVenstre = new THREE.Group();
pistolModel.add(pistolVenstre);
kasse(pistolVenstre, handskeMat, 0.05, 0.075, 0.06, -0.022, -0.078, 0.03, 0.25); // venstre hånd støtter
arm(pistolVenstre, [-0.03, -0.1, 0.07], [-0.27, -0.33, 0.47], 0.045);

const MUNDING = { ak: new THREE.Vector3(0, 0.02, -0.66), pistol: new THREE.Vector3(-0.09, 0.076, -0.21) };
const MODELLER = { ak: akModel, pistol: pistolModel };       // vaaben.js lægger flere ind
const MAG_UD = [[magasinDel, -0.35], [pistolMag, -0.2]];     // magasiner der tages ud ved reload
const VENSTRE_HAENDER = [venstreHaand, venstreArm, pistolVenstre]; // skjules når man rækker fingeren
let vaabenNavn = "ak";
function skiftVaaben(navn) {
  if (!VAABEN[navn]) return;
  vaabenNavn = navn;
  V = VAABEN[navn];
  for (const [n, model] of Object.entries(MODELLER)) model.visible = n === navn;
  glimt.position.copy(MUNDING[navn]);
  glimt.scale.setScalar(V.glimt || (V.auto ? 1 : 0.6));
  if (typeof afZoom === "function") afZoom();
  if (typeof visVaabenBar === "function") visVaabenBar();
  for (const f of VED_SKIFT) f(navn);
  ammo = V.magasin;
  genlader = 0;
  spray = 0;
  if (typeof opdaterHud === "function") opdaterHud();
}

// ---------- Tast 7: venstre hånd kommer op og rækker fingeren ----------
// Hånden vender håndfladen mod en selv: knyttet hånd med langfingeren strakt op.
const fingerHaand = new THREE.Group();
vaabenHolder.add(fingerHaand);
kasse(fingerHaand, handskeMat, 0.1, 0.1, 0.045, 0, 0, 0);                 // håndfladen
kasse(fingerHaand, handskeMat, 0.026, 0.14, 0.028, 0.0, 0.115, 0);        // langfingeren
kasse(fingerHaand, handskeMat, 0.024, 0.035, 0.04, -0.03, 0.06, 0.012);   // pegefinger (bøjet)
kasse(fingerHaand, handskeMat, 0.024, 0.032, 0.04, 0.03, 0.058, 0.012);   // ringfinger (bøjet)
kasse(fingerHaand, handskeMat, 0.022, 0.028, 0.038, 0.055, 0.052, 0.012); // lillefinger (bøjet)
const tommel = kasse(fingerHaand, handskeMat, 0.06, 0.026, 0.03, -0.02, 0.018, 0.03); // tommel hen over
tommel.rotation.z = 0.35;
arm(fingerHaand, [0, -0.05, 0.01], [-0.06, -0.5, 0.12], 0.045);
const FINGER_NEDE = new THREE.Vector3(-0.16, -0.7, -0.5);
const FINGER_OPPE = new THREE.Vector3(-0.13, -0.17, -0.5);
fingerHaand.position.copy(FINGER_NEDE);
fingerHaand.scale.setScalar(0.75);
fingerHaand.visible = false;
let gestus = 0; // sekunder tilbage af gestussen

// Skudhuller: små mørke prikker, hvor skuddene rammer
const huller = [];
const hulGeo = new THREE.SphereGeometry(0.04, 6, 4);
function lavHul(punkt) {
  const hul = new THREE.Mesh(hulGeo, new THREE.MeshBasicMaterial({ color: 0x1a1a1a, transparent: true }));
  hul.position.copy(punkt);
  hul.userData.liv = 3;
  scene.add(hul);
  huller.push(hul);
  if (huller.length > 50) fjernHul(huller[0]);
}
function fjernHul(hul) {
  scene.remove(hul);
  hul.material.dispose();
  huller.splice(huller.indexOf(hul), 1);
}

// Tomme hylstre der flyver ud af våbnet til højre ved hvert skud
const hylstre = [];
const hylsterGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6);
const hylsterMat = new THREE.MeshLambertMaterial({ color: 0xd4a03a });
function lavHylster() {
  let h = hylstre.find((x) => x.userData.liv <= 0); // genbrug et gammelt, hvis der er et
  if (!h) {
    h = new THREE.Mesh(hylsterGeo, hylsterMat);
    vaabenHolder.add(h);
    hylstre.push(h);
  }
  const pistol = !V.auto;
  h.position.set(vaaben.position.x + (pistol ? -0.06 : 0.03), vaaben.position.y + (pistol ? 0.08 : 0.06), vaaben.position.z - 0.05);
  h.rotation.set(Math.random() * 3, Math.random() * 3, Math.PI / 2);
  h.userData = {
    liv: 0.7,
    fart: new THREE.Vector3(0.9 + Math.random() * 0.6, 0.9 + Math.random() * 0.5, 0.2 + Math.random() * 0.3),
    drej: 15 + Math.random() * 15
  };
  h.visible = true;
}
function opdaterHylstre(dt) {
  for (const h of hylstre) {
    const u = h.userData;
    if (u.liv <= 0) continue;
    u.liv -= dt;
    u.fart.y -= 6 * dt;
    h.position.addScaledVector(u.fart, dt);
    h.rotation.x += u.drej * dt;
    h.rotation.y += u.drej * 0.7 * dt;
    if (u.liv <= 0) h.visible = false;
  }
}

// ---------- Lyde (laves af browseren, ingen lydfiler) ----------
let lydK = null;
function lydKontekst() {
  if (!lydK) lydK = new (window.AudioContext || window.webkitAudioContext)();
  if (lydK.state === "suspended") lydK.resume();
  return lydK;
}

// Hvor effektlydene sendes hen. lyd.js laver en kanal med sin egen lydstyrke.
let lydUd = () => lydKontekst().destination;

function tone(frek, varighed, styrke, type = "sine", slutFrek = frek, forsinkelse = 0) {
  if (!indst.lyd) return;
  const k = lydKontekst();
  const t = k.currentTime + forsinkelse;
  const osc = k.createOscillator();
  const g = k.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frek, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, slutFrek), t + varighed);
  g.gain.setValueAtTime(styrke * indst.lyd / 100, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + varighed);
  osc.connect(g).connect(lydUd());
  osc.start(t);
  osc.stop(t + varighed + 0.02);
}

// Ét sekunds støj, der laves én gang og genbruges. Før blev der lavet ny støj ved hvert skud.
let stoejBuffer = null;
function stoej(varighed, frek, styrke, forsinkelse = 0) {
  if (!indst.lyd) return;
  const k = lydKontekst();
  const t = k.currentTime + forsinkelse;
  if (!stoejBuffer) {
    stoejBuffer = k.createBuffer(1, k.sampleRate, k.sampleRate);
    const data = stoejBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const kilde = k.createBufferSource();
  kilde.buffer = stoejBuffer;
  kilde.loop = true; // lange lyde (fx portalen) gentager bare støjen
  const filter = k.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = frek;
  const g = k.createGain();
  g.gain.setValueAtTime(styrke * indst.lyd / 100, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + varighed);
  kilde.connect(filter).connect(g).connect(lydUd());
  kilde.start(t, Math.random() * 0.5); // start et tilfældigt sted i støjen, så skuddene ikke lyder ens
  kilde.stop(t + varighed + 0.02);
}

const lyd = {
  skud: () => {
    const l = V.lyd;
    if (l === "ak") { stoej(0.12, 1100, 0.6); tone(110, 0.11, 0.5, "triangle", 40); }
    else if (l === "pistol") { stoej(0.08, 2300, 0.55); tone(240, 0.08, 0.45, "triangle", 70); }
    else if (l === "revolver") { stoej(0.2, 900, 0.75); tone(95, 0.22, 0.6, "triangle", 35); }
    else if (l === "sniper") { stoej(0.32, 650, 0.85); tone(70, 0.35, 0.65, "triangle", 28); stoej(0.4, 300, 0.25, 0.08); }
    else if (l === "shotgun") { stoej(0.24, 700, 0.9); tone(60, 0.25, 0.65, "triangle", 25); }
    else if (l === "smg") { stoej(0.06, 2000, 0.45); tone(170, 0.05, 0.35, "triangle", 60); }
  },
  portal: () => { tone(220, 0.9, 0.25, "sawtooth", 880); tone(330, 0.9, 0.18, "sine", 1320, 0.1); },
  gennem: () => { stoej(0.6, 800, 0.4); tone(1200, 0.7, 0.3, "sine", 150); },
  // Træffer-lyden går lidt op i tone for hver træffer i træk
  ramt: (n = 0) => { const f = 900 * Math.pow(1.045, Math.min(n, 16)); tone(f, 0.06, 0.22, "triangle", f * 2); stoej(0.08, 4000, 0.15); },
  taeller: (hoej) => tone(hoej ? 1320 : 660, hoej ? 0.35 : 0.15, 0.25, "square", hoej ? 1320 : 660),
  tom: () => tone(500, 0.03, 0.2, "square"),
  reload: () => { stoej(0.06, 2600, 0.4, 0.35); stoej(0.07, 2000, 0.45, V.reload - 0.6); stoej(0.05, 3400, 0.4, V.reload - 0.2); }
};

// ---------- Styring: tastatur og mus ----------
const taster = {};
addEventListener("keydown", (e) => {
  taster[e.code] = true;
  if (e.code === "KeyR") genlad();
  // Tal-tasterne 1-6 skifter våben i zombie og free aim (vaaben.js bestemmer rækkefølgen)
  if (spiller && typeof vaabenTilTast === "function") {
    const navn = vaabenTilTast(e.code);
    if (navn) skiftVaaben(navn);
  }
  if ((e.code === "Digit7" || e.code === "Numpad7") && spiller && gestus === 0) { gestus = GESTUS_TID; skyder = false; }
  // L: fuld skærm og fang musen, så den ikke smutter over på de andre skærme
  if (e.code === "KeyL" && spiller && !laast) {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    fangMus();
  }
});

// Kunne musen ikke fanges, så sig det på pause-skærmen
document.addEventListener("pointerlockerror", musFejl);
addEventListener("keyup", (e) => { taster[e.code] = false; });

let spiller = false;  // er en runde i gang?
let laast = false;    // er musen fanget af spillet?
let skyder = false;   // holder man museknappen nede?
let klik = false;     // er der kommet et nyt klik? (pistolen skyder kun én gang pr. klik)

// Fang musen, ligesom i rigtige skydespil: rå musebevægelser uden Windows' museacceleration.
// Kan browseren ikke det, fanges musen på den almindelige måde.
// Virker de rå bevægelser ikke én gang, husker vi det, så næste klik bruger den almindelige måde med det samme.
let raaMus = true;
let rundeStartet = false; // er musen blevet fanget i denne runde?

function fangMus() {
  const el = renderer.domElement;
  $("musFejl").hidden = true;
  if (raaMus) {
    try {
      const svar = el.requestPointerLock({ unadjustedMovement: true });
      if (svar && svar.catch) {
        svar.catch(() => {
          raaMus = false;
          // Prøv den almindelige måde. Er klikket for gammelt, siger browseren nej, og så beder vi om et nyt klik.
          const igen = el.requestPointerLock();
          if (igen && igen.catch) igen.catch(musFejl);
        });
      }
      return;
    } catch {
      raaMus = false;
    }
  }
  const svar = el.requestPointerLock();
  if (svar && svar.catch) svar.catch(musFejl);
}

// Musen kunne ikke fanges: vis en besked, så man ved, at man skal klikke igen
function musFejl() {
  if (laast) return;
  $("musFejl").hidden = false;
  if (!rundeStartet) spiller = false; // runden kom aldrig i gang, så bliv på skærmen
}

let ignorerMus = 0; // de første bevægelser lige efter musen er fanget, er tit et stort hop

document.addEventListener("pointerlockchange", () => {
  laast = document.pointerLockElement === renderer.domElement;
  skyder = false;
  ignorerMus = 2;
  // Første gang musen fanges i en runde: tæl ned 3-2-1 før det går løs
  if (laast && !rundeStartet && spiller) { nedtaelling = 3.6; visNedtaelling(); }
  if (laast) { $("musFejl").hidden = true; rundeStartet = true; }
  if (spiller && !laast) { forrigeSkaerm = "pause"; visSkaerm("pause"); } // Esc = pause
  if (laast) visSkaerm(null);
});

document.addEventListener("mousemove", (e) => {
  if (!laast) return;
  if (ignorerMus > 0) { ignorerMus--; return; }
  // Chrome på Windows sender nogle gange et kæmpe hop. Det er ikke en rigtig bevægelse, så det springes over.
  if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return;
  musDX += e.movementX;
  musDY += e.movementY;
  const f = 0.0022 * indst.sens * sensFaktor;
  kamera.rotation.y -= e.movementX * f;
  kamera.rotation.x -= e.movementY * f;
  kamera.rotation.x = Math.max(-1.5, Math.min(1.5, kamera.rotation.x)); // ikke kigge helt over hovedet
});

document.addEventListener("mousedown", (e) => { if (laast && e.button === 0) { skyder = true; klik = true; } });
document.addEventListener("mouseup", (e) => { if (e.button === 0) skyder = false; });

// ---------- Bevægelse: man kan gå frem og tilbage på broen ----------
const fart = new THREE.Vector2(0, 0); // vandret fart (x, z)
let fartY = 0;
let paaJorden = true;
const RADIUS = 0.4; // hvor "tyk" spilleren er
const GULV = BRO_HOEJDE + OEJE_HOEJDE; // øjenhøjde når man står på broen
// Gelænderet holder en inde på broen
const BRO_GRAENSER = {
  minX: -(BRO_BREDDE / 2 - RADIUS - 0.05), maxX: BRO_BREDDE / 2 - RADIUS - 0.05,
  minZ: BRO_START + RADIUS, maxZ: RUM_BAGVED - RADIUS, gulv: GULV
};

function bevaeg(dt) {
  const frem = (taster.KeyW ? 1 : 0) - (taster.KeyS ? 1 : 0);
  const side = (taster.KeyD ? 1 : 0) - (taster.KeyA ? 1 : 0);
  const vinkel = kamera.rotation.y;
  let mx = side * Math.cos(vinkel) - frem * Math.sin(vinkel);
  let mz = -side * Math.sin(vinkel) - frem * Math.cos(vinkel);
  const l = Math.hypot(mx, mz);
  const maxFart = (taster.ShiftLeft || taster.ShiftRight ? GAA_FART : LOEB_FART) * (V.fart || 1);
  if (l > 0) { mx = (mx / l) * maxFart; mz = (mz / l) * maxFart; }

  // Man stopper og starter hurtigt på jorden, men langsomt i luften.
  // Det er derfor, man skal stoppe op, før man skyder.
  const a = Math.min(1, (paaJorden ? 14 : 2) * dt);
  fart.x += (mx - fart.x) * a;
  fart.y += (mz - fart.y) * a;

  const p = kamera.position;
  p.x += fart.x * dt;
  p.z += fart.y * dt;

  // Hvor man må gå: på broen (challenge og free aim) eller nede på gulvet (zombie)
  const g = T() && T().graenser ? T().graenser() : BRO_GRAENSER;
  p.x = Math.max(g.minX, Math.min(g.maxX, p.x));
  p.z = Math.max(g.minZ, Math.min(g.maxZ, p.z));

  // Hop og tyngdekraft
  paaJorden = p.y <= g.gulv + 0.001;
  if (taster.Space && paaJorden) { fartY = HOP; paaJorden = false; }
  fartY -= TYNGDEKRAFT * dt;
  p.y += fartY * dt;
  if (p.y < g.gulv) { p.y = g.gulv; fartY = 0; paaJorden = true; }
}

// Hvor meget spreder skuddene sig lige nu (i grader)? Afhænger af hvor hurtigt man bevæger sig.
function bevaegelsesSpred() {
  if (!paaJorden) return SPRED_LUFT;
  const v = fart.length();
  if (v < 0.6) return SPRED_STILLE;
  if (v <= GAA_FART + 0.3) return SPRED_GAA;
  return SPRED_GAA + ((v - GAA_FART) / (LOEB_FART - GAA_FART)) * (SPRED_LOEB - SPRED_GAA);
}

// ---------- Skyd ----------
const straale = new THREE.Raycaster();
const retning = new THREE.Vector2();
let ammo = V.magasin;
let genlader = 0;      // sekunder tilbage af reload (0 = ikke i gang)
let nedkoeling = 0;    // tid til næste skud
let spray = 0;         // hvor mange skud i træk: jo flere, jo mere går skuddene opad (rekyl)
let kick = 0;          // våbnet hopper tilbage, når man skyder
let point = 0, skud = 0, reaktioner = [];
let traefSkud = 0;     // skud der ramte noget (en shotgun kan ramme flere ting med ét skud)
let streak = 0, bedsteStreak = 0; // træffere i træk uden at skyde forbi
let ryk = 0;           // kameraet rykker lidt op ved hvert skud
let nedtaelling = 0;   // 3-2-1 før runden starter

function genlad() {
  if (!spiller || genlader > 0 || ammo === V.magasin || V.naerkamp) return;
  if (typeof afZoom === "function") afZoom(); // man kan ikke kigge i sigtet, mens man lader
  genlader = V.reload;
  spray = 0;
  lyd.reload();
  $("reloadTekst").hidden = false;
}

function praecision() {
  return skud ? Math.round((traefSkud / skud) * 100) : 0;
}

function skyd() {
  ammo--;
  skud++;
  nedkoeling = 1 / V.skudPrSekund;
  kick = 1;
  glimt.visible = true;
  glimt.rotation.z = Math.random() * Math.PI;
  setTimeout(() => (glimt.visible = false), 40);
  lyd.skud();
  lavHylster();
  // Mundingslyset blinker lige foran spilleren og lyser rummet og broen op et kort øjeblik
  kamera.getWorldDirection(kigRetning);
  mundingLys.position.copy(kamera.position).addScaledVector(kigRetning, 1.2);
  mundingLys.intensity = V.lys || (V.auto ? 9 : 6);

  // Retningen: lige frem + spredning fra bevægelse + rekyl fra spray
  const fov = THREE.MathUtils.degToRad(kamera.fov / 2);
  const tilSkaerm = (grader) => Math.tan(THREE.MathUtils.degToRad(grader)) / Math.tan(fov);
  // Spredning fra bevægelse + våbnets egen spredning (fx sniper uden sigte)
  const spred = bevaegelsesSpred() + (zoomet ? 0 : V.spred || 0);
  const rekylOp = Math.min(spray, 8) * V.rekyl;
  const rekylSide = spray > 5 ? (Math.random() - 0.5) * 2.6 : (Math.random() - 0.5) * 0.3 * Math.min(spray, 1);
  spray++;
  ryk += 0.006 * (V.ryk || 1);

  kamera.updateMatrixWorld(); // så skuddet går præcis derhen, hvor man sigter lige nu
  vaabenHolder.updateMatrixWorld(true);
  const munding = glimt.getWorldPosition(new THREE.Vector3());

  // En shotgun skyder mange hagl på én gang. Alle andre våben skyder ét.
  const antal = V.hagl || 1;
  let ramteNoget = false;
  for (let i = 0; i < antal; i++) {
    const vinkel = Math.random() * Math.PI * 2;
    const afstand = Math.sqrt(Math.random()) * (spred + (V.hagl ? V.haglSpred : 0));
    retning.set(
      tilSkaerm(Math.cos(vinkel) * afstand + rekylSide) / kamera.aspect,
      tilSkaerm(Math.sin(vinkel) * afstand + rekylOp)
    );
    straale.setFromCamera(retning, kamera);
    const ramt = straale.intersectObjects(skydbart, false)[0];
    // Lysstribe fra løbet derhen, hvor skuddet ramte (højst 4 striber for en shotgun)
    if (i < 4) lysstribe(munding, ramt ? ramt.point : straale.ray.at(120, new THREE.Vector3()));
    if (traef(ramt)) ramteNoget = true;
  }
  if (ramteNoget) traefSkud++;
  else {
    if (streak >= 3) $("streak").classList.remove("vis");
    streak = 0;
  }
  tegnTavle(tilbage, point, praecision());
}

// Hvad skete der, hvor skuddet ramte? Returnerer true, hvis man ramte et mål.
function traef(ramt) {
  if (!ramt) return false;
  const u = ramt.object.userData;
  if (u.kugle) {
    if (u.doer !== 0) return false;
    const k = ramt.object;
    point++;
    streak++;
    bedsteStreak = Math.max(bedsteStreak, streak);
    reaktioner.push(performance.now() - u.fodt);
    u.doer = 0.15;
    k.material.color.set(0xffffff);
    eksplosion(k.position);
    lyd.ramt(streak);
    visTraef();
    if (streak >= 3) visStreak();
    if (tilstand === "challenge" && PORTAL_KRAV[level] && point - levelStart >= PORTAL_KRAV[level] && !portal) aabnPortal();
    return true;
  }
  if (T() && T().ramt && T().ramt(ramt)) return true; // fx en zombie
  lavHul(ramt.point);
  if (typeof gnister === "function") gnister(ramt.point);
  return false;
}

function visTraef() {
  const m = $("traefmarker");
  m.classList.remove("vis");
  void m.offsetWidth; // så animationen kan starte forfra
  m.classList.add("vis");
}

// Stor tekst under sigtekornet, fx "PORTAL OPEN" og "LEVEL 2"
function visBesked(tekst) {
  const b = $("besked");
  b.textContent = tekst;
  b.classList.remove("vis");
  void b.offsetWidth;
  b.classList.add("vis");
}

function visStreak() {
  const el = $("streak");
  el.textContent = streak + " IN A ROW";
  el.classList.remove("vis", "puls");
  void el.offsetWidth;
  el.classList.add("vis", "puls");
}

// 3-2-1-GO midt på skærmen, med et bip for hvert tal
function visNedtaelling() {
  const el = $("nedtaelling");
  const tal = Math.ceil(nedtaelling - 0.6);
  const tekst = tal > 0 ? String(tal) : nedtaelling > 0 ? "GO" : "";
  if (tekst !== el.textContent) {
    el.textContent = tekst;
    el.classList.remove("vis");
    void el.offsetWidth;
    if (tekst) { el.classList.add("vis"); lyd.taeller(tekst === "GO"); }
  }
}

// HUD'en skrives kun, når tallene har ændret sig. Før blev den skrevet om i hvert eneste billede,
// og det får browseren til at regne hele siden igennem igen.
let hudFoer = "";
function opdaterHud() {
  const nu = V.naerkamp ? "katana" : ammo + "/" + V.magasin;
  if (nu === hudFoer) return;
  hudFoer = nu;
  if (V.naerkamp) {
    $("ammo").textContent = "∞";
    $("magasin").textContent = "";
    $("ammo").parentElement.classList.remove("tom");
    return;
  }
  $("ammo").textContent = ammo;
  $("magasin").textContent = "/ " + V.magasin;
  $("ammo").parentElement.classList.toggle("tom", ammo === 0);
}

// ---------- Start, pause og slut ----------
let tilbage = SPILLETID;
let sekund = 0;
const START_STED = new THREE.Vector3(0, GULV, RUM_BAGVED - 3);

function nyRunde() {
  point = 0; levelStart = 0; skud = 0; traefSkud = 0; reaktioner = []; streak = 0; bedsteStreak = 0; ryk = 0;
  for (const t of Object.values(TILSTANDE)) if (t.rydOp) t.rydOp(); // fjern zombier osv. fra sidste runde
  if (typeof afZoom === "function") afZoom();
  $("streak").classList.remove("vis");
  tilbage = SPILLETID; sekund = 0; fartY = 0; fart.set(0, 0);
  fjernPortal();
  saetLevel(1);
  ammo = V.magasin; genlader = 0; spray = 0; gestus = 0;
  rundeStartet = false;
  nedtaelling = 0;
  $("nedtaelling").textContent = "";
  $("reloadTekst").hidden = true;
  kamera.position.copy(START_STED);
  kamera.rotation.set(0, 0, 0);
  fjernAlleKugler();
  if (T()) T().start();                                   // zombie eller free aim
  else for (let i = 0; i < ANTAL_KUGLER; i++) lavKugle(); // challenge
  hudFoer = "";
  opdaterHud();
  document.body.dataset.tilstand = tilstand;              // så CSS kan vise den rigtige HUD
  tegnTavle(tilbage, 0, 0);
  spiller = true;
  lydKontekst(); // lyd må først starte, når man har klikket
  fangMus();
}

function slut() {
  spiller = false;
  skyder = false;
  document.exitPointerLock();
  if (typeof afZoom === "function") afZoom();
  $("portalTekst").hidden = true;
  $("nedtaelling").classList.remove("vis");
  const snit = reaktioner.length ? Math.round(reaktioner.reduce((a, b) => a + b, 0) / reaktioner.length) : 0;

  // Hver mode giver sin overskrift, karakter, rækker og om det var ny rekord
  let res;
  if (T()) res = T().resultat();
  else {
    const tal = point * (praecision() / 100); // karakter: træffere ganget med præcision
    const nyRekord = point > rekord;
    if (nyRekord) { rekord = point; localStorage.setItem("aimRekord", rekord); }
    res = {
      titel: "Time's up!",
      karakter: tal >= 45 ? "S" : tal >= 35 ? "A" : tal >= 25 ? "B" : tal >= 15 ? "C" : "D",
      nyRekord,
      raekker: [["Hits", point], ["Accuracy", praecision() + "%"], ["Level reached", level], ["Best streak", bedsteStreak], ["Reaction time", snit + " ms"], ["Your best", rekord]]
    };
  }
  $("slutTitel").textContent = res.titel;
  $("karakter").hidden = !res.karakter;
  $("karakter").textContent = res.karakter || "";
  $("karakter").dataset.k = res.karakter || "";
  $("nyRekord").hidden = !res.nyRekord;
  const tabel = $("resultatRaekker");
  tabel.innerHTML = "";
  for (const [navn, vaerdi] of res.raekker) {
    const tr = document.createElement("tr");
    tr.innerHTML = "<td></td><td></td>";
    tr.children[0].textContent = navn;
    tr.children[1].textContent = vaerdi;
    tabel.appendChild(tr);
  }
  visRekorder();
  forrigeSkaerm = "slut";
  visSkaerm("slut");
}

// Startmenuen: vælg en af de tre modes
document.querySelectorAll("[data-tilstand]").forEach((knap) => {
  knap.onclick = () => {
    tilstand = knap.dataset.tilstand;
    nyRunde();
  };
});
$("igenKnap").onclick = nyRunde;
$("menuKnap").onclick = () => { forrigeSkaerm = "start"; visSkaerm("start"); };

// Rekorderne på startmenuen
function visRekorder() {
  $("startRekord").textContent = rekord;
  for (const t of Object.values(TILSTANDE)) if (t.visRekord) t.visRekord();
}
$("fortsaetKnap").onclick = fangMus;
$("stopKnap").onclick = slut;

// ---------- Settings-skærmen ----------
document.querySelectorAll("[data-indstillinger]").forEach((knap) => {
  knap.onclick = () => {
    forrigeSkaerm = knap.closest(".skaerm").id;
    visSkaerm("indstillinger");
  };
});
$("tilbageKnap").onclick = () => visSkaerm(forrigeSkaerm);

// Skydere: sensitivity, lyd og sigtekornets mål
const skydere = { sens: (v) => v.toFixed(2), lyd: (v) => v + "%", laengde: (v) => v, tyk: (v) => v, gap: (v) => v };
for (const [navn, vis] of Object.entries(skydere)) {
  const input = $(navn);
  input.value = indst[navn];
  $(navn + "Vis").textContent = vis(+indst[navn]);
  input.oninput = () => {
    indst[navn] = +input.value;
    $(navn + "Vis").textContent = vis(indst[navn]);
    tegnSigte();
    gemIndst();
  };
}
$("lyd").onchange = () => lyd.ramt(); // lydtest, når man slipper skyderen

for (const navn of ["prik", "spredVis"]) {
  $(navn).checked = indst[navn];
  $(navn).onchange = () => { indst[navn] = $(navn).checked; tegnSigte(); gemIndst(); };
}

const farveKnapper = document.querySelectorAll("#farver button");
function visValgtFarve() {
  farveKnapper.forEach((k) => k.classList.toggle("valgt", k.dataset.farve === indst.farve));
}
farveKnapper.forEach((k) => {
  k.onclick = () => { indst.farve = k.dataset.farve; visValgtFarve(); tegnSigte(); gemIndst(); };
});
visValgtFarve();
visRekorder();

// ---------- Hovedløkken: kører hele tiden ----------
const ur = new THREE.Clock();
kamera.position.copy(START_STED);
let visSpred = 0;
let spredFoer = "";
let bob = 0;
let kugleTid = 0;

// Automatisk skarphed: måler hvor lang tid hvert billede tager.
// Under ca. 50 billeder i sekundet sænkes skarpheden lidt; er der luft, hæves den langsomt igen.
let billedTid = 1 / 60, maaleTid = 0, ventHaev = 0;
function automatiskSkarphed(rigtigDt) {
  billedTid += (rigtigDt - billedTid) * 0.05;
  maaleTid += rigtigDt;
  ventHaev = Math.max(0, ventHaev - rigtigDt);
  if (maaleTid < 1) return;
  maaleTid = 0;
  if (document.hidden) return;
  if (billedTid > 1 / 50 && skarp > MIN_SKARP) {
    skarp = Math.max(MIN_SKARP, skarp - 0.15);
    ventHaev = 6; // vent lidt, før vi prøver at hæve igen, så den ikke hopper frem og tilbage
    renderer.setPixelRatio(skarp);
  } else if (billedTid < 1 / 57 && skarp < MAX_SKARP && ventHaev === 0) {
    skarp = Math.min(MAX_SKARP, skarp + 0.1);
    ventHaev = 3;
    renderer.setPixelRatio(skarp);
  }
}

// Tegner verdenen og så våbnet ovenpå. grafik.js skifter den ud med en flottere udgave (glød, filmfarver, vignet).
let tegnVerden = () => {
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(scene, kamera);
  renderer.clearDepth();
  renderer.render(vaabenScene, kamera);
};

function loop() {
  requestAnimationFrame(loop);
  const rigtigDt = ur.getDelta();
  const dt = Math.min(rigtigDt, 0.05);
  if (rigtigDt < 0.5) automatiskSkarphed(rigtigDt); // lange pauser (fx skiftet fane) tæller ikke

  const iGang = spiller && laast;
  const klar = iGang && nedtaelling <= 0; // runden er rigtigt i gang (efter 3-2-1)
  if (iGang && nedtaelling > 0) {
    nedtaelling -= dt;
    visNedtaelling();
  }
  if (iGang) {
    bevaeg(dt);
    if (klar && tilstand !== "zombie") flytKugler(dt);
    if (T() && T().opdater) T().opdater(dt, klar);

    // Reload
    if (genlader > 0) {
      genlader -= dt;
      if (genlader <= 0) { genlader = 0; ammo = V.magasin; $("reloadTekst").hidden = true; }
    }

    // Skyd, så længe knappen holdes nede (men ikke mens fingeren er oppe)
    nedkoeling -= dt;
    if (klar && (V.auto ? skyder : klik) && nedkoeling <= 0 && genlader === 0 && gestus === 0) {
      klik = false;
      if (V.naerkamp) hug();
      else if (ammo > 0) skyd();
      else { lyd.tom(); nedkoeling = 0.25; genlad(); }
    }
    // Rekylen falder hurtigt tilbage, når man slipper
    if (!skyder) spray = Math.max(0, spray - dt * 12);

    // Uret (kun i challenge, de andre modes har ingen tid)
    if (klar && !T()) sekund += dt;
    if (sekund >= 1) {
      sekund -= 1;
      tilbage--;
      tegnTavle(tilbage, point, praecision());
      if (tilbage <= 0) slut();
    }
    opdaterHud();
  } else if (!spiller) {
    // På startskærmen kigger kameraet langsomt rundt i rummet
    kugleTid += dt;
    kamera.rotation.set(-0.1, Math.sin(kugleTid * 0.2) * 0.6, 0);
  }

  opdaterEffekter(dt);
  opdaterHylstre(dt);
  if (iGang) opdaterPortal(dt);
  ryk *= Math.exp(-dt * 18);
  mundingLys.intensity *= Math.exp(-dt * 35); // mundingslyset slukker hurtigt igen

  // Støvet driver langsomt rundt (hele skyen flyttes, så det koster ingenting)
  const st = performance.now() / 1000;
  stoev.rotation.y = Math.sin(st / 40) * 0.03;
  stoev.position.set(Math.sin(st / 23) * 0.8, Math.sin(st / 9) * 0.6, Math.cos(st / 31) * 0.8);

  // Skudhullerne forsvinder langsomt, og når de er helt væk, fjernes de
  for (const h of [...huller]) {
    h.userData.liv -= dt;
    h.material.opacity = Math.max(0, Math.min(1, h.userData.liv));
    if (h.userData.liv <= 0) fjernHul(h);
  }

  // Sigtekornet åbner sig, når man løber (hvis det er slået til i Settings)
  const fov = THREE.MathUtils.degToRad(kamera.fov / 2);
  const maal = indst.spredVis && iGang ? Math.tan(THREE.MathUtils.degToRad(bevaegelsesSpred())) / Math.tan(fov) * (innerHeight / 2) : 0;
  visSpred += (maal - visSpred) * Math.min(1, dt * 15);
  const spredTekst = visSpred.toFixed(1) + "px";
  if (spredTekst !== spredFoer) { // kun når det ændrer sig
    spredFoer = spredTekst;
    document.documentElement.style.setProperty("--spred", spredTekst);
  }
  tegnTavleHvisNoedvendigt();

  // Tast 7: fingeren kommer op, bliver der lidt, og går ned igen. Våbnet sænkes imens.
  if (gestus > 0 && iGang) gestus = Math.max(0, gestus - dt);
  const g = gestus > 0 ? Math.min(1, (GESTUS_TID - gestus) / 0.22, gestus / 0.28) : 0;
  fingerHaand.visible = g > 0;
  fingerHaand.position.lerpVectors(FINGER_NEDE, FINGER_OPPE, g);
  fingerHaand.rotation.z = (1 - g) * 0.6;
  for (const h of VENSTRE_HAENDER) h.visible = g === 0; // venstre hånd slipper våbnet

  // Våbnet: hopper tilbage ved skud, vugger når man går, og ved reload vipper det og magasinet tages ud
  kick = Math.max(0, kick - dt * 14);
  const v = fart.length();
  bob += dt * v * 1.6;
  const r = genlader > 0 ? 1 - genlader / V.reload : 0;  // 0 → 1 gennem reload
  const vip = genlader > 0 ? Math.sin(r * Math.PI) : 0;
  vaaben.position.set(
    VAABEN_HVILE.x + Math.sin(bob) * 0.008 * (v / LOEB_FART) + g * 0.06,
    VAABEN_HVILE.y + Math.abs(Math.cos(bob)) * 0.01 * (v / LOEB_FART) - vip * 0.06 - g * 0.16,
    VAABEN_HVILE.z + kick * 0.045
  );
  vaaben.rotation.set(kick * 0.08 + vip * 0.2 - g * 0.3, 0, vip * 0.3);
  const magUd = r > 0.2 && r < 0.75 ? Math.sin(((r - 0.2) / 0.55) * Math.PI) : 0;
  for (const [mag, ned] of MAG_UD) mag.position.y = ned * magUd;
  vaabenHolder.visible = spiller && !zoomet; // våbnet skjules, når man kigger i snipersigtet
  vaabenHolder.position.copy(kamera.position);
  vaabenHolder.quaternion.copy(kamera.quaternion);

  // Katana, våbnets sving, gang, landing, gnister osv. (katana.js og detaljer.js)
  for (const f of OPDATERINGER) f(dt, iGang, klar);
  musDX = 0; musDY = 0;
  vaabenHolder.position.copy(kamera.position);
  vaabenHolder.position.y += kameraY;

  // Tegn verdenen, og så våbnet ovenpå. Kameraet rykker lidt op ved hvert skud.
  kamera.position.y += kameraY;
  kamera.rotation.x += ryk;
  tegnVerden();
  kamera.rotation.x -= ryk;
  kamera.position.y -= kameraY;
}
loop();
