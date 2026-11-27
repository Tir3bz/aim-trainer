// Level 3 i challenge: bananpistolen og de flyvende tigerhoveder.
// Man kommer hertil gennem portal nummer to (20 lilla hoveder i level 2).
// Bruger tingene fra spil.js (VAABEN, vaaben, kasse, arm, lyd osv.), så den skal hentes efter spil.js.

// ---------- Bananpistolen: ret tallene, som du vil ----------
VAABEN.banan = { navn: "Banana gun", magasin: 16, skudPrSekund: 7, reload: 1.4, auto: true, rekyl: 0.3, skade: 35, lyd: "banan", glimt: 0.7 };

// ---------- Modellen: en buet banan med greb, aftrækker og to hænder ----------
const bananGul = new THREE.MeshStandardMaterial({ color: 0xf6d23a, roughness: 0.55 });
const bananSkraal = new THREE.MeshStandardMaterial({ color: 0xffe27a, roughness: 0.6, side: THREE.DoubleSide });
const bananBrun = new THREE.MeshStandardMaterial({ color: 0x4a3216, roughness: 0.8 });
const bananGreb = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.5, metalness: 0.4 });

const bananModel = new THREE.Group();
bananModel.position.set(-0.07, 0.04, -0.02);
bananModel.visible = false;
vaaben.add(bananModel);
MODELLER.banan = bananModel;

// Bananen er en bue: enderne peger lidt op, og den er tykkest på midten
const bananPunkt = (t) => new THREE.Vector3(0, 0.02 + 0.14 * (t - 0.5) * (t - 0.5), 0.07 - 0.44 * t);
const bananTyk = (t) => 0.011 + 0.021 * Math.pow(Math.sin(Math.PI * t), 0.6);
const STYKKER = 10;
for (let i = 0; i < STYKKER; i++) {
  const t0 = i / STYKKER, t1 = (i + 1) / STYKKER;
  const a = bananPunkt(t0), b = bananPunkt(t1);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(bananTyk(t1), bananTyk(t0), a.distanceTo(b), 7), bananGul); // 7 sider = bananens kanter
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  bananModel.add(m);
}
// Stilken bagerst og den brune spids foran
const stilk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.035, 8), bananBrun);
stilk.position.copy(bananPunkt(0)).add(new THREE.Vector3(0, 0.008, 0.015));
stilk.rotation.x = Math.PI / 2 - 0.5;
bananModel.add(stilk);
const tip = bananPunkt(1);
const spidsen = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), bananBrun);
spidsen.position.copy(tip);
bananModel.add(spidsen);
// Skrællen er pillet lidt ned foran (tre flapper), så det er der, skuddene kommer ud
for (let i = 0; i < 3; i++) {
  const v = (i / 3) * Math.PI * 2 + 0.4;
  const flap = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.07), bananSkraal);
  const p = bananPunkt(0.86);
  flap.position.set(Math.cos(v) * 0.02, p.y + Math.sin(v) * 0.02, p.z + 0.02);
  flap.rotation.set(Math.PI / 2 + Math.sin(v) * 0.9, Math.cos(v) * 0.9, v);
  bananModel.add(flap);
}
// Grebet og aftrækkeren under bagenden
kasse(bananModel, bananGreb, 0.034, 0.11, 0.046, 0, -0.055, 0.04, 0.25);
kasse(bananModel, bananGreb, 0.008, 0.01, 0.05, 0, -0.02, -0.02);
kasse(bananModel, bananGreb, 0.006, 0.022, 0.006, 0, -0.012, -0.012); // aftrækkeren
// Hænderne (ligesom på pistolen)
kasse(bananModel, handskeMat, 0.05, 0.085, 0.062, 0.008, -0.06, 0.048, 0.25);
arm(bananModel, [0.02, -0.09, 0.08], [0.24, -0.33, 0.47], 0.045);
const bananVenstre = new THREE.Group();
bananModel.add(bananVenstre);
kasse(bananVenstre, handskeMat, 0.05, 0.075, 0.06, -0.022, -0.068, 0.04, 0.25);
arm(bananVenstre, [-0.03, -0.09, 0.08], [-0.27, -0.33, 0.47], 0.045);
VENSTRE_HAENDER.push(bananVenstre);
MUNDING.banan = bananModel.position.clone().add(tip).add(new THREE.Vector3(0, 0, -0.02));

// ---------- Lyde: "pjuu" når man skyder, og en lille brølen når et tigerhoved rammes ----------
const gammelSkudLyd = lyd.skud;
lyd.skud = () => {
  if (V.lyd !== "banan") return gammelSkudLyd();
  tone(980 + Math.random() * 120, 0.13, 0.3, "square", 260);
  stoej(0.05, 3200, 0.2);
};
const gammelRamtLyd = lyd.ramt;
lyd.ramt = (n) => {
  gammelRamtLyd(n);
  if (tilstand === "challenge" && level === 3) { tone(150, 0.28, 0.3, "sawtooth", 70); stoej(0.2, 500, 0.25); }
};

// ---------- Tigerhovederne ----------
// En flad oval med billedet på. Den drejer sig altid mod en (det gør spil.js), så man ser ansigtet.
const tigerTex = (() => {
  const billede = new Image();
  const tex = new THREE.Texture(billede);
  tex.colorSpace = THREE.SRGBColorSpace;
  billede.onload = () => { tex.needsUpdate = true; };
  billede.src = TIGER_BILLEDE;
  return tex;
})();
const tigerGeo = (() => {
  const g = new THREE.CircleGeometry(KUGLE_STR * 1.55, 40);
  const BRED = 0.72; // ovalen i billedet er 72 % så bred, som den er høj
  g.scale(BRED, 1, 1);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * BRED);
  return g;
})();
function lavTigerHoved() {
  return new THREE.Mesh(tigerGeo, new THREE.MeshBasicMaterial({ map: tigerTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false }));
}
