// Katana: tryk 3. Klik for at hugge (skiftevis fra højre og venstre). Man løber hurtigere med den.
// Rammer zombier og kugler, der er tæt på foran en. Bruger tingene fra spil.js og vaaben.js.

// ---------- Tal: ret dem, som du vil ----------
VAABEN.katana = {
  navn: "Katana",
  naerkamp: true,     // hugger i stedet for at skyde
  auto: true,         // man kan holde knappen nede og blive ved med at hugge
  magasin: 1, skudPrSekund: 2.6, reload: 1, rekyl: 0,
  skade: 120,         // en zombie har 100 liv: ét hug dræber i de første bølger
  fart: 1.45          // man løber 45 % hurtigere med katanaen
};
const HUG_RAEKKEVIDDE = 3.2;   // meter
const HUG_VINKEL = 0.45;       // hvor bredt hugget rammer (cos til vinklen, mindre = bredere)
const SVING_TID = 0.36;        // sekunder et hug tager

// ---------- Modellen ----------
const staal = new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 0.95, roughness: 0.18 });
const aeg = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, emissive: 0x334455 });
const guld = new THREE.MeshStandardMaterial({ color: 0xb8943a, metalness: 0.9, roughness: 0.35 });
const moerkGuld = new THREE.MeshStandardMaterial({ color: 0x3a2f1a, metalness: 0.7, roughness: 0.5 });
const sortSnor = new THREE.MeshStandardMaterial({ color: 0x15121a, roughness: 0.9 });
const lysSnor = new THREE.MeshStandardMaterial({ color: 0xd8c9a3, roughness: 0.8 });

const katanaModel = new THREE.Group();
katanaModel.position.set(0.02, -0.02, 0.06);
katanaModel.visible = false;
vaaben.add(katanaModel);
MODELLER.katana = katanaModel;
MUNDING.katana = new THREE.Vector3(0, 0, 0);

const sving = new THREE.Group();      // drejer rundt om grebet, når man hugger
katanaModel.add(sving);
const kniv = new THREE.Group();       // selve sværdet: bladet peger op ad y-aksen
sving.add(kniv);

kasse(kniv, sortSnor, 0.034, 0.25, 0.03, 0, 0, 0);                        // håndtaget
for (let i = 0; i < 5; i++) {                                              // mønsteret på håndtaget
  const ruder = kasse(kniv, lysSnor, 0.016, 0.016, 0.034, 0, -0.09 + i * 0.045, 0);
  ruder.rotation.z = Math.PI / 4;
}
kasse(kniv, guld, 0.04, 0.025, 0.036, 0, -0.135, 0);                       // knappen i enden
const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.012, 24), moerkGuld); // parerpladen
tsuba.position.y = 0.135;
kniv.add(tsuba);
kasse(kniv, guld, 0.02, 0.03, 0.032, 0, 0.156, 0);                         // messingkraven
// Bladet: seks stykker, der bøjer en anelse bagud, så det får katanaens kurve.
// Den flade side vender mod en, så man kan se bladet og den blanke æg.
let y = 0.17, x = 0, vinkel = 0;
for (let i = 0; i < 6; i++) {
  const l = 0.12;
  const stykke = new THREE.Group();
  stykke.position.set(x, y, 0);
  stykke.rotation.z = vinkel;
  kniv.add(stykke);
  const bred = i === 5 ? 0.026 : 0.036;
  kasse(stykke, staal, bred, l, 0.01, 0, l / 2, 0);
  kasse(stykke, aeg, 0.007, l, 0.011, bred / 2 - 0.002, l / 2, 0);         // den skarpe, blanke æg
  kasse(stykke, staal, 0.003, l, 0.012, -bred / 2 + 0.006, l / 2, 0);     // ryggen (lidt mørkere linje)
  y += Math.cos(vinkel) * l;
  x -= Math.sin(vinkel) * l;
  vinkel += 0.035;
}
const spids = kasse(kniv, aeg, 0.02, 0.06, 0.01, x - 0.004, y + 0.02, 0); // spidsen
spids.rotation.z = vinkel + 0.45;

// Hænderne: højre oppe ved parerpladen, venstre længere nede. Armene går ned mod skærmkanten.
kasse(kniv, handskeMat, 0.06, 0.08, 0.06, 0, 0.07, 0);
arm(kniv, [0.01, 0.06, 0.03], [0.22, -0.28, 0.42], 0.045);
const katanaVenstre = new THREE.Group();
kniv.add(katanaVenstre);
kasse(katanaVenstre, handskeMat, 0.06, 0.08, 0.06, 0, -0.07, 0);
arm(katanaVenstre, [-0.01, -0.08, 0.03], [-0.25, -0.32, 0.4], 0.045);
VENSTRE_HAENDER.push(katanaVenstre);

// Hvile-stilling: sværdet skråt op mod venstre og lidt frem
const HVILE = { x: -0.35, z: 0.8, py: 0 };
kniv.rotation.set(HVILE.x, 0, HVILE.z);

// Hugsporet: en lysende bue, der blinker, når man hugger
const spor = new THREE.Mesh(
  new THREE.RingGeometry(0.42, 0.7, 40, 1, 0.2, 2.4),
  new THREE.MeshBasicMaterial({ color: 0xcfefff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
);
spor.position.set(0, -0.02, -0.75);
vaabenHolder.add(spor);

// ---------- Lyde ----------
const katanaLyd = {
  sving: () => { stoej(0.22, 2600, 0.35); tone(900, 0.18, 0.06, "sine", 300); },
  ramt: () => { tone(2400, 0.25, 0.18, "triangle", 1800); stoej(0.12, 700, 0.5); },
  traek: () => { stoej(0.35, 4200, 0.25); tone(3000, 0.4, 0.07, "sine", 3600); }
};

// ---------- At hugge ----------
let svingTid = 0;      // tid tilbage af hugget
let svingSide = 1;     // 1 = fra højre, -1 = fra venstre
let hugTjekket = true; // er der allerede tjekket, om hugget ramte?

function hug() {
  nedkoeling = 1 / V.skudPrSekund;
  svingTid = SVING_TID;
  svingSide *= -1;
  hugTjekket = false;
  katanaLyd.sving();
}

// Hvad står inden for rækkevidde foran en? Kugler og zombier rammes.
function hugRamt() {
  const fra = kamera.position.clone();
  const retning = new THREE.Vector3();
  kamera.getWorldDirection(retning);
  let ramte = 0;
  for (const k of [...kugler]) {
    if (k.userData.doer !== 0) continue;
    const til = k.position.clone().sub(fra);
    if (til.length() - KUGLE_STR <= HUG_RAEKKEVIDDE && til.normalize().dot(retning) >= HUG_VINKEL) {
      traef({ object: k, point: k.position.clone() });
      ramte++;
    }
  }
  if (T() && T().naerkamp) ramte += T().naerkamp(fra, retning, HUG_RAEKKEVIDDE, HUG_VINKEL, V.skade);
  if (ramte) {
    katanaLyd.ramt();
    ryk += 0.025;
  }
}

// Når man trækker katanaen, siger den "sching"
VED_SKIFT.push((navn) => { if (navn === "katana" && spiller) katanaLyd.traek(); });

// ---------- Animation hvert billede ----------
let katanaBob = 0;
OPDATERINGER.push((dt) => {
  if (!katanaModel.visible) { spor.material.opacity = 0; return; }
  const v = fart.length();
  const loeber = Math.min(1, Math.max(0, (v - 3) / 4)); // 0 = står stille, 1 = løber stærkt
  katanaBob += dt * v * 1.7;

  // Hvile: sværdet vugger lidt, og når man løber, holdes det lavere og svinger i takt med skridtene
  let rx = HVILE.x + loeber * 0.35 + Math.sin(katanaBob) * 0.06 * loeber;
  let rz = HVILE.z + Math.sin(katanaBob * 0.5) * 0.08 * loeber;
  let py = -loeber * 0.05 + Math.abs(Math.cos(katanaBob)) * 0.02 * loeber;
  let px = 0;

  // Hug: løft op, hug skråt ned på den anden side, og tilbage igen
  spor.material.opacity *= Math.exp(-dt * 14);
  if (svingTid > 0) {
    svingTid = Math.max(0, svingTid - dt);
    const p = 1 - svingTid / SVING_TID;
    const s = svingSide;
    let ux, uz, upx, upy;
    if (p < 0.25) {            // løft op
      const t = p / 0.25;
      ux = HVILE.x - 0.5 * t; uz = HVILE.z + s * 0.5 * t; upx = s * 0.06 * t; upy = 0.05 * t;
    } else if (p < 0.55) {     // hug!
      const t = (p - 0.25) / 0.3;
      const e = 1 - Math.pow(1 - t, 3);
      ux = HVILE.x - 0.5 + 1.6 * e; uz = HVILE.z + s * (0.5 - 2.2 * e); upx = s * (0.06 - 0.2 * e); upy = 0.05 - 0.13 * e;
      spor.material.opacity = Math.max(spor.material.opacity, 0.75 * Math.sin(t * Math.PI));
      spor.rotation.set(0, 0, s > 0 ? -2.4 : 0.6);
      spor.scale.x = s > 0 ? 1 : -1;
      if (!hugTjekket && t > 0.35) { hugTjekket = true; hugRamt(); }
    } else {                   // tilbage til hvile
      const t = (p - 0.55) / 0.45;
      const e = t * t * (3 - 2 * t);
      ux = HVILE.x + 1.1 * (1 - e); uz = HVILE.z + s * -1.7 * (1 - e); upx = s * -0.14 * (1 - e); upy = -0.08 * (1 - e);
    }
    rx = ux; rz = uz; px = upx; py = upy;
  }
  kniv.rotation.set(rx, 0, rz);
  sving.position.set(px, py, 0);
});
