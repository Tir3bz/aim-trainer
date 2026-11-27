// Detaljer og animationer, der gør spillet mere levende:
// våbnet svinger efter musen, trækkes frem ved skift, F inspicerer det, kameraet vugger når man går og dykker når man lander,
// fodtrin, gnister hvor skuddene rammer, blod og skadetal på zombier, kill feed og musehjulet skifter våben.
// Bruger tingene fra spil.js, så den skal hentes til sidst.

// ---------- Våbnet: sving efter musen, træk-animation og inspicér (F) ----------
let svingX = 0, svingY = 0;   // våbnet hænger lidt efter, når man drejer
let traek = 0;                // 1 → 0 mens våbnet trækkes frem efter et skift
let inspicer = 0;             // sekunder tilbage af inspektionen
const INSPICER_TID = 2.4;

VED_SKIFT.push(() => { traek = 1; inspicer = 0; });
addEventListener("keydown", (e) => {
  if (e.code === "KeyF" && spiller && laast && !zoomet && genlader === 0) inspicer = INSPICER_TID;
});
document.addEventListener("mousedown", () => { inspicer = 0; }); // skyder man, stopper inspektionen

// ---------- Musehjulet skifter våben (ikke i challenge) ----------
let hjulPause = 0;
document.addEventListener("wheel", (e) => {
  if (!laast || !spiller || tilstand === "challenge" || hjulPause > 0) return;
  const liste = VAABEN_RAEKKE.filter((n) => VAABEN[n]);
  const i = liste.indexOf(vaabenNavn);
  skiftVaaben(liste[(i + (e.deltaY > 0 ? 1 : -1) + liste.length) % liste.length]);
  hjulPause = 0.12; // et hjul-klik ad gangen
}, { passive: true });

// ---------- Kameraet: gang og landing ----------
let gangFase = 0, landDyk = 0, forrigeFartY = 0, varPaaJorden = true, skridt = 0;

// ---------- Små partikler: gnister og blod ----------
// Alle partikler tegnes som ÉT objekt (InstancedMesh), så grafikkortet kun skal tegne én gang,
// i stedet for op til 200 gange pr. billede. Hver partikel er bare tal i en liste.
const MAKS_PARTIKLER = 200;
const partikler = []; // { pos, fart, tyngde, liv, start, str, farve }
const partikelMesh = new THREE.InstancedMesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshBasicMaterial({ toneMapped: false }),
  MAKS_PARTIKLER
);
partikelMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
partikelMesh.setColorAt(0, new THREE.Color()); // så der er plads til en farve pr. partikel
partikelMesh.count = 0;
partikelMesh.frustumCulled = false; // partiklerne er spredt ud, så vi tegner dem altid
scene.add(partikelMesh);
const GNIST_FARVE = new THREE.Color(0xffd27a);
const BLOD_FARVE = new THREE.Color(0x6e0a0a);
const partikelMatrix = new THREE.Matrix4();

function lavPartikler(punkt, antal, farve, str, fart, tyngde, liv) {
  for (let i = 0; i < antal; i++) {
    if (partikler.length >= MAKS_PARTIKLER) partikler.shift();
    const l = liv * (0.6 + Math.random() * 0.6);
    partikler.push({
      pos: punkt.clone(),
      fart: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize().multiplyScalar(fart * (0.4 + Math.random() * 0.8)),
      tyngde, liv: l, start: l, str, farve
    });
  }
}
function gnister(punkt) { lavPartikler(punkt, 7, GNIST_FARVE, 0.035, 6, 14, 0.35); }
function blod(punkt) { lavPartikler(punkt, 10, BLOD_FARVE, 0.06, 3.5, 12, 0.6); }

// ---------- Skadetal der flyver op fra zombierne ----------
const skadeTal = [];
const projekt = new THREE.Vector3();
function visSkadeTal(punkt, tal, hoved) {
  const el = document.createElement("div");
  el.className = "skade-tal" + (hoved ? " hoved" : "");
  el.textContent = tal;
  $("skadeTalLag").appendChild(el);
  skadeTal.push({ el, pos: punkt.clone(), liv: 0.8 });
  if (skadeTal.length > 12) { skadeTal[0].el.remove(); skadeTal.shift(); }
}

// ---------- Kill feed oppe til højre ----------
function killFeed(vaabenTekst, hoved) {
  const el = document.createElement("div");
  el.className = "kill" + (hoved ? " hoved" : "");
  el.innerHTML = "<b></b> <span>▸</span> ZOMBIE" + (hoved ? " <i>HEADSHOT</i>" : "");
  el.firstChild.textContent = vaabenTekst.toUpperCase();
  const feed = $("killFeed");
  feed.prepend(el);
  while (feed.children.length > 5) feed.lastChild.remove();
  setTimeout(() => el.classList.add("vaek"), 3500);
  setTimeout(() => el.remove(), 4200);
}

// ---------- Hvert billede ----------
OPDATERINGER.push((dt, iGang) => {
  hjulPause = Math.max(0, hjulPause - dt);

  // Våbnet hænger efter musen og falder langsomt på plads
  const malX = Math.max(-0.09, Math.min(0.09, -musDX * 0.0009));
  const malY = Math.max(-0.07, Math.min(0.07, -musDY * 0.0009));
  svingX += (malX - svingX) * Math.min(1, dt * 9);
  svingY += (malY - svingY) * Math.min(1, dt * 9);
  vaaben.rotation.y += svingX;
  vaaben.rotation.x += svingY;
  vaaben.position.x += svingX * 0.25;

  // Træk: våbnet kommer op nedefra efter et skift
  if (traek > 0) {
    traek = Math.max(0, traek - dt * 3.2);
    const e = traek * traek;
    vaaben.position.y -= e * 0.28;
    vaaben.rotation.x -= e * 0.7;
  }

  // Inspicér (F): våbnet drejes ind foran en, så man kan se det fra siden, og tilbage igen
  if (inspicer > 0) {
    inspicer = Math.max(0, inspicer - dt);
    const p = 1 - inspicer / INSPICER_TID;
    const ind = Math.sin(Math.min(1, p * 4) * Math.PI / 2) * Math.sin(Math.min(1, (1 - p) * 4) * Math.PI / 2);
    vaaben.rotation.y += ind * (0.9 + Math.sin(p * Math.PI * 2) * 0.35);
    vaaben.rotation.z += ind * 0.45;
    vaaben.rotation.x += ind * 0.15;
    vaaben.position.x -= ind * 0.09;
    vaaben.position.y += ind * 0.04;
  }

  // Kameraet vugger, når man går, og dykker ned, når man lander efter et hop
  const v = fart.length();
  if (iGang && paaJorden && v > 0.5) gangFase += dt * v * 1.9;
  const bob = iGang && paaJorden ? Math.sin(gangFase) * 0.028 * Math.min(1, v / LOEB_FART) : 0;
  if (iGang && paaJorden && !varPaaJorden && forrigeFartY < -3) {
    landDyk = Math.min(0.16, -forrigeFartY * 0.018);
    tone(85, 0.12, 0.28, "sine", 50); // bump
  }
  varPaaJorden = paaJorden;
  forrigeFartY = fartY;
  landDyk *= Math.exp(-dt * 9);
  kameraY = bob - landDyk;

  // Fodtrin
  if (iGang && paaJorden && v > 1.5) {
    skridt += v * dt;
    if (skridt >= (v > 4.5 ? 2.4 : 1.8)) {
      skridt = 0;
      stoej(0.05, 260 + Math.random() * 160, 0.16 * Math.min(1, v / LOEB_FART));
    }
  }

  // Lidt bredere synsfelt, når man løber stærkt med katanaen (fart-følelse)
  if (!zoomet) {
    const malFov = 75 + (V.naerkamp && v > 5 ? 7 : 0);
    if (Math.abs(kamera.fov - malFov) > 0.05) {
      kamera.fov += (malFov - kamera.fov) * Math.min(1, dt * 6);
      kamera.updateProjectionMatrix();
    }
  }

  // Partiklerne flyver ud, falder og bliver mindre
  let n = 0;
  for (let i = 0; i < partikler.length; i++) {
    const p = partikler[i];
    p.liv -= dt;
    if (p.liv <= 0) continue;
    p.fart.y -= p.tyngde * dt;
    p.pos.addScaledVector(p.fart, dt);
    const s = p.str * Math.max(0.05, p.liv / p.start);
    partikelMatrix.makeScale(s, s, s).setPosition(p.pos);
    partikelMesh.setMatrixAt(n, partikelMatrix);
    partikelMesh.setColorAt(n, p.farve);
    partikler[n++] = p; // levende partikler rykkes frem i listen, døde falder ud
  }
  partikler.length = n;
  if (partikelMesh.count !== 0 || n !== 0) {
    partikelMesh.count = n;
    partikelMesh.instanceMatrix.needsUpdate = true;
    partikelMesh.instanceColor.needsUpdate = true;
  }

  // Skadetallene stiger op og forsvinder
  for (const s of [...skadeTal]) {
    s.liv -= dt;
    s.pos.y += dt * 1.1;
    projekt.copy(s.pos).project(kamera);
    const bag = projekt.z > 1;
    s.el.style.transform = `translate(${(projekt.x * 0.5 + 0.5) * innerWidth}px, ${(-projekt.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
    s.el.style.opacity = bag ? 0 : Math.min(1, s.liv * 2.5);
    if (s.liv <= 0) { s.el.remove(); skadeTal.splice(skadeTal.indexOf(s), 1); }
  }
});
