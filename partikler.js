// Flere små partikeleffekter, når spilleren gør noget:
// røg fra løbet når man skyder, støvskyer og lysglimt hvor skuddene rammer, en glødende sky når man rammer en kugle,
// og støv ved fødderne når man hopper og lander.
// Alle røgskyer er bløde "sprites" fra én fælles pulje, så der aldrig laves nye objekter, mens man spiller.
// Bruger tingene fra spil.js og detaljer.js, så den skal hentes efter dem.

// En blød, lidt uregelmæssig røgsky (tegnes én gang)
const roegTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  for (let i = 0; i < 14; i++) {
    const x = 64 + (Math.random() - 0.5) * 40, y = 64 + (Math.random() - 0.5) * 40, r = 22 + Math.random() * 26;
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, "rgba(255,255,255,0.22)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const SKYER_MAKS = 90;
const skyer = [];
for (let i = 0; i < SKYER_MAKS; i++) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: roegTex, transparent: true, depthWrite: false, opacity: 0 }));
  s.visible = false;
  s.renderOrder = 3;
  s.userData = { liv: 0, start: 1, fart: new THREE.Vector3(), str0: 1, str1: 1, alfa: 1, drej: 0 };
  scene.add(s);
  skyer.push(s);
}
let naesteSky = 0;

// Lav én sky: hvor, hvilken farve, hvor stor den starter og slutter, hvor længe den lever, og om den lyser (additiv)
function sky(punkt, { farve = 0xcfc8bd, str0 = 0.3, str1 = 1.2, liv = 0.8, fart = null, alfa = 0.6, lys = false } = {}) {
  const s = skyer[naesteSky];
  naesteSky = (naesteSky + 1) % SKYER_MAKS;
  const u = s.userData;
  s.visible = true;
  s.position.copy(punkt);
  s.material.color.set(farve);
  s.material.blending = lys ? THREE.AdditiveBlending : THREE.NormalBlending;
  s.material.map = lys ? skaerTex : roegTex;
  s.material.rotation = Math.random() * Math.PI * 2;
  u.liv = u.start = liv * (0.8 + Math.random() * 0.4);
  u.str0 = str0; u.str1 = str1; u.alfa = alfa;
  u.drej = (Math.random() - 0.5) * 1.5;
  if (fart) u.fart.copy(fart); else u.fart.set(0, 0, 0);
  s.scale.setScalar(str0);
  s.material.opacity = 0;
}

const pTmp = new THREE.Vector3();
const pTmp2 = new THREE.Vector3();
const tilfaeldigRetning = (v, styrke) => v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(styrke);

OPDATERINGER.push((dt) => {
  for (const s of skyer) {
    if (!s.visible) continue;
    const u = s.userData;
    u.liv -= dt;
    if (u.liv <= 0) { s.visible = false; continue; }
    const p = 1 - u.liv / u.start;              // 0 → 1 gennem livet
    s.position.addScaledVector(u.fart, dt);
    u.fart.multiplyScalar(Math.exp(-dt * 2.5));  // luften bremser røgen
    u.fart.y += dt * 0.35;                       // røg stiger langsomt op
    const e = 1 - Math.pow(1 - p, 2.2);
    s.scale.setScalar(u.str0 + (u.str1 - u.str0) * e);
    s.material.rotation += u.drej * dt;
    // Toner hurtigt ind og langsomt ud
    s.material.opacity = u.alfa * Math.min(1, p * 8) * Math.pow(1 - p, 1.5);
  }
});

// ---------- Skud: røg fra løbet ----------
const skydUdenRoeg = skyd;
skyd = function () {
  skydUdenRoeg();
  if (typeof glimt === "undefined" || !glimt.getWorldPosition) return;
  glimt.getWorldPosition(pTmp);
  kamera.getWorldDirection(pTmp2);
  for (let i = 0; i < 2; i++) {
    sky(pTmp.clone().addScaledVector(pTmp2, 0.15 + i * 0.12), {
      farve: 0xdcd6cc, str0: 0.06, str1: 0.45 + Math.random() * 0.2, liv: 0.7,
      fart: pTmp2.clone().multiplyScalar(0.8 + i * 0.6).add(new THREE.Vector3(0, 0.25, 0)), alfa: 0.22
    });
  }
};

// ---------- Træf: støv og glimt hvor skuddet rammer ----------
const traefUdenStoev = traef;
traef = function (ramt) {
  const varKugle = ramt && ramt.object.userData.kugle && ramt.object.userData.doer === 0;
  const res = traefUdenStoev(ramt);
  if (!ramt) return res;
  if (varKugle && res) {
    // En kugle sprænger: en varm glødende sky og lidt røg, der breder sig
    const k = ramt.object.position;
    sky(k, { farve: 0xffb060, str0: 1.2, str1: 5.5, liv: 0.35, alfa: 0.9, lys: true });
    for (let i = 0; i < 5; i++) sky(k, { farve: 0x8d8578, str0: 0.6, str1: 2.6, liv: 1.1, fart: tilfaeldigRetning(new THREE.Vector3(), 2.5), alfa: 0.35 });
  } else if (!res) {
    // Væg, gulv eller bro: en støvsky der puffer ud fra overfladen og et lille glimt
    const n = ramt.face ? ramt.face.normal.clone().transformDirection(ramt.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
    const pkt = ramt.point.clone().addScaledVector(n, 0.05);
    sky(pkt, { farve: 0xffd9a0, str0: 0.15, str1: 0.7, liv: 0.12, alfa: 0.9, lys: true });
    for (let i = 0; i < 3; i++) {
      const v = n.clone().multiplyScalar(1.2 + Math.random() * 1.6).add(tilfaeldigRetning(pTmp2, 0.8));
      sky(pkt, { farve: 0xb9b1a4, str0: 0.12, str1: 0.8 + Math.random() * 0.5, liv: 0.9 + Math.random() * 0.5, fart: v, alfa: 0.5 });
    }
    // Små stumper af beton, der falder ned (bruger partiklerne fra detaljer.js)
    if (typeof lavPartikler === "function") lavPartikler(pkt, 5, new THREE.Color(0x77716a), 0.03, 3, 14, 0.6);
  }
  return res;
};

// ---------- Hop og landing: støv ved fødderne ----------
let pVarPaaJorden = true, pFartY = 0;
OPDATERINGER.push((dt, iGang) => {
  if (!iGang) { pVarPaaJorden = paaJorden; return; }
  const foedder = pTmp.copy(kamera.position);
  foedder.y -= OEJE_HOEJDE - 0.1;
  if (pVarPaaJorden && !paaJorden && fartY > 2) {
    // Afsæt: en lille sky bag en
    for (let i = 0; i < 3; i++) sky(foedder, { farve: 0xb5ada0, str0: 0.2, str1: 0.9, liv: 0.6, fart: tilfaeldigRetning(pTmp2, 1).setY(0.2), alfa: 0.3 });
  }
  if (!pVarPaaJorden && paaJorden && pFartY < -5) {
    // Landing: en ring af støv, der breder sig ud langs gulvet (større ved hårde landinger)
    const st = Math.min(1.6, -pFartY / 10);
    for (let i = 0; i < 10; i++) {
      const v = (i / 10) * Math.PI * 2;
      sky(foedder, { farve: 0xb5ada0, str0: 0.25, str1: 1.1 * st, liv: 0.8, fart: new THREE.Vector3(Math.cos(v), 0.1, Math.sin(v)).multiplyScalar(2.6 * st), alfa: 0.35 });
    }
  }
  pVarPaaJorden = paaJorden;
  pFartY = fartY;
});
