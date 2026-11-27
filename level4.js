// Level 4 i challenge: slime-videoen i firkanter, der popper op tilfældige steder på en stor mur.
// Man skyder dem med en sort M4 med uendelig ammo og røde tracers (m4.js).
// Man kommer hertil gennem portal nummer tre (20 tigerhoveder i level 3).
// Bruger tingene fra spil.js, så den skal hentes efter spil.js.

// ---------- Tal: ret dem, som du vil ----------
const FIRKANT_STR = 3.4;          // firkanternes størrelse i meter
const FIRKANT_AFSTAND = 3.8;      // fra midten af én plads til den næste
const MUR_KOLONNER = 11;          // pladser på muren vandret
const MUR_RAEKKER = 4;            // og lodret
const FIRKANT_ANTAL = 6;          // så mange firkanter er der på muren på én gang
const MUR_BUND_Y = 11.2;          // midten af den nederste række (over gelænderet)
const FIRKANT_Z = RUM_FORAN + 22; // hvor langt ude i rummet muren står
const TAVLE_STR = 0.55;           // tavlen bliver mindre og sidder øverst på muren

// ---------- Videoen ----------
// Med en server (Docker) hentes mp4-filen. Åbnes spillet som fil, skal videoen hentes som tekst (slime.js).
const slimeVideo = document.createElement("video");
slimeVideo.muted = true;
slimeVideo.loop = true;
slimeVideo.playsInline = true;
slimeVideo.crossOrigin = "anonymous";
let slimeKlar = false;
function hentSlimeVideo() {
  if (slimeKlar) return;
  slimeKlar = true;
  if (location.protocol === "file:") {
    const s = document.createElement("script");
    s.src = "billeder/slime.js";
    s.onload = () => { slimeVideo.src = SLIME_VIDEO; slimeVideo.play().catch(() => {}); };
    document.head.appendChild(s);
  } else {
    slimeVideo.src = "billeder/slime.mp4";
    slimeVideo.play().catch(() => {});
  }
}
const slimeTex = new THREE.VideoTexture(slimeVideo);
slimeTex.colorSpace = THREE.SRGBColorSpace;
// Videoen er bredere end høj: vis kun midten, så den passer i en firkant
slimeTex.repeat.set(482 / 640, 1);
slimeTex.offset.set((1 - 482 / 640) / 2, 0);

// ---------- Banen: en stor mørk mur af mursten med neon-kant ----------
const level4Bane = new THREE.Group();
level4Bane.visible = false;
scene.add(level4Bane);
const MUR_B = MUR_KOLONNER * FIRKANT_AFSTAND + 3;
const MUR_TOP = LOFT - 0.2;
const MUR_BUND = MUR_BUND_Y - FIRKANT_STR / 2 - 1.2;
function pladsX(i) { return ((i % MUR_KOLONNER) - (MUR_KOLONNER - 1) / 2) * FIRKANT_AFSTAND; }
function pladsY(i) { return MUR_BUND_Y + Math.floor(i / MUR_KOLONNER) * FIRKANT_AFSTAND; }
// Tavlen sidder øverst i midten, så de pladser bruges ikke
const TAVLE_H = (TAVLE_B * 400 / 1024) * TAVLE_STR;
const TAVLE_Y = MUR_TOP - TAVLE_H / 2 - 0.3;
const PLADSER = [];
for (let i = 0; i < MUR_KOLONNER * MUR_RAEKKER; i++) {
  const underTavlen = pladsY(i) + FIRKANT_STR / 2 > TAVLE_Y - TAVLE_H / 2 - 0.2 && Math.abs(pladsX(i)) - FIRKANT_STR / 2 < TAVLE_B * TAVLE_STR / 2 + 0.2;
  if (!underTavlen) PLADSER.push(i);
}
{
  // Mursten tegnet på et lærred
  const c = document.createElement("canvas");
  c.width = 512; c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#0a0610"; g.fillRect(0, 0, 512, 256);
  for (let r = 0; r < 8; r++) for (let k = -1; k < 8; k++) {
    const x = k * 64 + (r % 2 ? 32 : 0);
    g.fillStyle = "hsl(" + (280 + Math.random() * 20) + ", 30%, " + (18 + Math.random() * 14) + "%)";
    g.fillRect(x + 3, r * 32 + 3, 58, 26);
  }
  const murTex = new THREE.CanvasTexture(c);
  murTex.colorSpace = THREE.SRGBColorSpace;
  murTex.wrapS = murTex.wrapT = THREE.RepeatWrapping;
  murTex.repeat.set(MUR_B / 8, (MUR_TOP - MUR_BUND) / 4);
  const mur = new THREE.Mesh(new THREE.PlaneGeometry(MUR_B, MUR_TOP - MUR_BUND), new THREE.MeshStandardMaterial({ map: murTex, roughness: 0.9 }));
  mur.position.set(0, (MUR_TOP + MUR_BUND) / 2, FIRKANT_Z - 0.4);
  level4Bane.add(mur);
  // Neon-kant hele vejen rundt
  const neon = new THREE.MeshBasicMaterial({ color: 0xff7ad9, toneMapped: false });
  for (const y of [MUR_BUND, MUR_TOP]) {
    const streg = new THREE.Mesh(new THREE.BoxGeometry(MUR_B, 0.14, 0.14), neon);
    streg.position.set(0, y, FIRKANT_Z - 0.3);
    level4Bane.add(streg);
  }
  for (const x of [-MUR_B / 2, MUR_B / 2]) {
    const streg = new THREE.Mesh(new THREE.BoxGeometry(0.14, MUR_TOP - MUR_BUND, 0.14), neon);
    streg.position.set(x, (MUR_TOP + MUR_BUND) / 2, FIRKANT_Z - 0.3);
    level4Bane.add(streg);
  }
  // Tomme pladser: en svag ramme, så man kan se, hvor firkanterne kan komme
  const rammeMat = new THREE.MeshBasicMaterial({ color: 0x4ad8ff, transparent: true, opacity: 0.18, toneMapped: false });
  const rammeGeo = new THREE.RingGeometry(FIRKANT_STR * 0.66, FIRKANT_STR * 0.7, 4, 1, Math.PI / 4);
  for (const i of PLADSER) {
    const ramme = new THREE.Mesh(rammeGeo, rammeMat);
    ramme.position.set(pladsX(i), pladsY(i), FIRKANT_Z - 0.35);
    level4Bane.add(ramme);
  }
}

// Banen og videoen er der kun i level 4.
// Tavlen (og pladen bag den) flyttes op på muren og bliver mindre, så den ikke er skjult bag muren.
const tavlePlade = scene.children.find((o) => o !== tavle && o.position.y === 15 && Math.abs(o.position.z - (RUM_FORAN + 0.03)) < 0.001);
VED_SKIFT.push(() => {
  const vis = tilstand === "challenge" && level === 4;
  level4Bane.visible = vis;
  tavle.position.set(0, vis ? TAVLE_Y : 15, vis ? FIRKANT_Z - 0.2 : RUM_FORAN + 0.2);
  tavle.scale.setScalar(vis ? TAVLE_STR : 1);
  if (tavlePlade) {
    tavlePlade.position.set(0, tavle.position.y, vis ? FIRKANT_Z - 0.25 : RUM_FORAN + 0.03);
    tavlePlade.scale.setScalar(vis ? TAVLE_STR : 1);
  }
  if (vis) { hentSlimeVideo(); slimeVideo.play().catch(() => {}); }
  else slimeVideo.pause();
});

// ---------- Firkanterne ----------
const firkantGeo = new THREE.PlaneGeometry(FIRKANT_STR, FIRKANT_STR);
const firkantRammeGeo = new THREE.PlaneGeometry(FIRKANT_STR + 0.24, FIRKANT_STR + 0.24);
const firkantRammeMat = new THREE.MeshBasicMaterial({ color: 0xff7ad9, toneMapped: false });

// Find en tilfældig ledig plads på muren (ikke en, hvor der allerede er en firkant)
function findPlads() {
  const optaget = new Set(kugler.filter((k) => k.userData.firkant && k.userData.doer === 0).map((k) => k.userData.plads));
  const fri = PLADSER.filter((i) => !optaget.has(i));
  return fri[Math.floor(Math.random() * fri.length)];
}

function lavSlimeFirkant() {
  const plads = findPlads();
  if (plads === undefined) return;
  const k = new THREE.Mesh(firkantGeo, new THREE.MeshBasicMaterial({ map: slimeTex, transparent: true, toneMapped: false }));
  const ramme = new THREE.Mesh(firkantRammeGeo, firkantRammeMat);
  ramme.position.z = -0.02;
  k.add(ramme);
  const skaer = new THREE.Sprite(new THREE.SpriteMaterial({ map: skaerTex, color: 0xff7ad9, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  skaer.scale.setScalar(FIRKANT_STR * 2.2);
  skaer.position.z = -0.1;
  k.add(skaer);
  k.position.set(pladsX(plads), pladsY(plads), FIRKANT_Z);
  k.userData = { kugle: true, firkant: true, plads, fodt: performance.now(), fart: new THREE.Vector3(), doer: 0, ny: 0, fase: 0, skaer };
  k.scale.setScalar(0.01); // den popper frem
  scene.add(k);
  kugler.push(k);
  skydbart.push(k);
}
