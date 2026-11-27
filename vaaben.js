// Flere våben til zombie og free aim: revolver, sniper, shotgun og SMG.
// Skift våben med tasterne (se VAABEN_TASTER) eller musehjulet. Sniperen zoomer, når man holder højre museknap nede.
// Bruger tingene fra spil.js (VAABEN, vaaben, kasse, roer, arm, materialerne osv.), så den skal hentes efter spil.js.

// ---------- Våbnenes tal: ret dem, som du vil ----------
// skade: hvor meget en zombie mister pr. træffer (en zombie har 100 liv)
// spred: ekstra spredning i grader (sniperen rammer kun præcist i sigtet)
// hagl: hvor mange hagl en shotgun skyder på én gang
Object.assign(VAABEN, {
  revolver: { navn: "Revolver", magasin: 6,  skudPrSekund: 2.2, reload: 2.6, auto: false, rekyl: 1.4,  ryk: 3,   skade: 75,  lyd: "revolver", glimt: 0.9, lys: 10 },
  sniper:   { navn: "Sniper",   magasin: 5,  skudPrSekund: 0.9, reload: 3.0, auto: false, rekyl: 2.0,  ryk: 4,   skade: 160, lyd: "sniper",   glimt: 1.3, lys: 12, spred: 6, zoom: 4 },
  shotgun:  { navn: "Shotgun",  magasin: 8,  skudPrSekund: 1.3, reload: 2.8, auto: false, rekyl: 2.0,  ryk: 3.5, skade: 22,  lyd: "shotgun",  glimt: 1.4, lys: 12, hagl: 9, haglSpred: 3.5 },
  smg:      { navn: "SMG",      magasin: 35, skudPrSekund: 15,  reload: 1.8, auto: true,  rekyl: 0.32, ryk: 0.7, skade: 22,  lyd: "smg",      glimt: 0.7, lys: 7, spred: 0.6 }
});

// Hvilken tast giver hvilket våben. 3 er katanaen (katana.js). 7 er fingeren, så SMG ligger på 8.
const VAABEN_TASTER = [["1", "ak"], ["2", "pistol"], ["3", "katana"], ["4", "revolver"], ["5", "sniper"], ["6", "shotgun"], ["8", "smg"]];
const VAABEN_RAEKKE = VAABEN_TASTER.map(([, navn]) => navn);

// Finder våbnet til en tast. I challenge kan man kun skifte til katanaen (3) og tilbage til levelets våben (1, 2 eller 3 igen).
function vaabenTilTast(kode) {
  const m = /^(Digit|Numpad)([0-9])$/.exec(kode);
  if (!m) return null;
  const fundet = VAABEN_TASTER.find(([tast]) => tast === m[2]);
  if (!fundet) return null;
  if (tilstand === "challenge") {
    const levelVaaben = LEVEL_VAABEN[level];
    if (fundet[1] === "katana") return vaabenNavn === "katana" ? levelVaaben : "katana";
    if (m[2] === "1" || m[2] === "2") return levelVaaben;
    return null;
  }
  return fundet[1];
}

// ---------- Modellerne ----------
const sortMetal = new THREE.MeshStandardMaterial({ color: 0x232326, roughness: 0.45, metalness: 0.6 });
const olivenMat = new THREE.MeshStandardMaterial({ color: 0x3d4434, roughness: 0.7 });
const glasMat = new THREE.MeshStandardMaterial({ color: 0x3ee8ff, roughness: 0.1, metalness: 0.3, emissive: 0x0a3a44 });

// Et nyt våben med hænder og arme. "venstre" er venstre hånd, som skjules når man rækker fingeren.
function nytVaaben(navn, munding, placering = [0, 0, 0]) {
  const model = new THREE.Group();
  model.position.set(...placering);
  model.visible = false;
  vaaben.add(model);
  const venstre = new THREE.Group();
  model.add(venstre);
  MODELLER[navn] = model;
  MUNDING[navn] = new THREE.Vector3(...munding);
  VENSTRE_HAENDER.push(venstre);
  return { model, venstre };
}

// Revolver: tromle, langt løb og træskæfte (holdes med to hænder ligesom pistolen)
{
  const { model, venstre } = nytVaaben("revolver", [-0.09, 0.082, -0.31], [-0.09, 0.05, -0.02]);
  roer(model, sortMetal, 0.011, 0.22, 0, 0.03, -0.18);              // løbet
  kasse(model, sortMetal, 0.02, 0.012, 0.22, 0, 0.045, -0.18);      // skinnen oven på løbet
  roer(model, sortMetal, 0.029, 0.06, 0, 0.02, -0.04);              // tromlen
  kasse(model, sortMetal, 0.03, 0.05, 0.1, 0, 0.018, 0.0);          // rammen
  kasse(model, sortMetal, 0.01, 0.026, 0.016, 0, 0.052, 0.04);      // hanen
  kasse(model, sortMetal, 0.008, 0.016, 0.012, 0, 0.055, -0.28);    // forsigte
  kasse(model, sortMetal, 0.008, 0.01, 0.05, 0, -0.02, 0.01);       // aftrækkerbøjle
  kasse(model, trae, 0.034, 0.11, 0.046, 0, -0.06, 0.055, 0.32);   // træskæftet
  kasse(model, handskeMat, 0.05, 0.085, 0.062, 0.008, -0.062, 0.06, 0.32);
  arm(model, [0.02, -0.095, 0.09], [0.24, -0.33, 0.49], 0.045);
  kasse(venstre, handskeMat, 0.05, 0.075, 0.06, -0.022, -0.07, 0.05, 0.32);
  arm(venstre, [-0.03, -0.095, 0.09], [-0.27, -0.33, 0.49], 0.045);
}

// Sniper: langt løb, kikkertsigte, oliven skæfte og et lille magasin
{
  const { model, venstre } = nytVaaben("sniper", [0, 0.015, -0.84]);
  kasse(model, olivenMat, 0.056, 0.07, 0.3, 0, 0, 0);                // låsekassen
  kasse(model, olivenMat, 0.05, 0.1, 0.32, 0, -0.03, 0.3, 0.08);     // skæftet
  kasse(model, olivenMat, 0.06, 0.06, 0.26, 0, -0.005, -0.27);       // forskæftet
  roer(model, sortMetal, 0.011, 0.62, 0, 0.015, -0.48);              // løbet
  roer(model, sortMetal, 0.019, 0.07, 0, 0.015, -0.8);               // mundingsbremse
  roer(model, sortMetal, 0.022, 0.26, 0, 0.085, -0.02);              // kikkerten
  roer(model, sortMetal, 0.031, 0.05, 0, 0.085, -0.17);              // forreste linse-rør
  roer(model, glasMat, 0.026, 0.052, 0, 0.085, -0.171);              // glasset
  roer(model, sortMetal, 0.027, 0.04, 0, 0.085, 0.12);               // okular
  kasse(model, sortMetal, 0.02, 0.03, 0.02, 0, 0.05, -0.09);         // beslag
  kasse(model, sortMetal, 0.02, 0.03, 0.02, 0, 0.05, 0.06);
  kasse(model, sortMetal, 0.055, 0.014, 0.014, 0.04, 0.02, 0.08);    // bundstykkets håndtag
  kasse(model, olivenMat, 0.042, 0.1, 0.045, 0, -0.078, 0.13, 0.35); // greb
  const mag = new THREE.Group();
  model.add(mag);
  kasse(mag, sortMetal, 0.04, 0.06, 0.06, 0, -0.06, -0.02);
  MAG_UD.push([mag, -0.3]);
  kasse(model, handskeMat, 0.075, 0.09, 0.08, 0.005, -0.08, 0.13, 0.35);
  arm(model, [0.02, -0.11, 0.17], [0.2, -0.32, 0.52], 0.045);
  kasse(venstre, handskeMat, 0.09, 0.05, 0.1, -0.005, -0.05, -0.28);
  arm(venstre, [-0.02, -0.06, -0.25], [-0.3, -0.3, 0.15], 0.045);
}

// Shotgun: tykt løb, rørmagasin under løbet, pumpe og skæfte i træ
{
  const { model, venstre } = nytVaaben("shotgun", [0, 0.022, -0.66]);
  roer(model, sortMetal, 0.017, 0.56, 0, 0.022, -0.36);              // løbet
  roer(model, sortMetal, 0.014, 0.42, 0, -0.014, -0.3);              // rørmagasinet
  kasse(model, trae, 0.058, 0.052, 0.15, 0, -0.016, -0.3);           // pumpen
  kasse(model, sortMetal, 0.056, 0.075, 0.22, 0, 0, -0.02);          // låsekassen
  kasse(model, sortMetal, 0.01, 0.012, 0.012, 0, 0.043, -0.62);      // kornet
  kasse(model, trae, 0.05, 0.09, 0.3, 0, -0.03, 0.25, 0.1);          // skæftet
  kasse(model, sortMetal, 0.01, 0.012, 0.06, 0, -0.045, 0.04);       // aftrækkerbøjle
  kasse(model, handskeMat, 0.075, 0.09, 0.08, 0.005, -0.07, 0.11, 0.3);
  arm(model, [0.02, -0.1, 0.15], [0.2, -0.32, 0.5], 0.045);
  kasse(venstre, handskeMat, 0.09, 0.05, 0.1, -0.005, -0.05, -0.3);
  arm(venstre, [-0.02, -0.065, -0.27], [-0.3, -0.3, 0.15], 0.045);
}

// SMG: kort og kompakt, lige magasin og et foldet skæfte
{
  const { model, venstre } = nytVaaben("smg", [0, 0.01, -0.36], [0, 0.01, 0.02]);
  kasse(model, sortMetal, 0.05, 0.08, 0.28, 0, 0, -0.04);            // kroppen
  roer(model, sortMetal, 0.018, 0.12, 0, 0.01, -0.24);               // løbsskærm
  roer(model, sortMetal, 0.009, 0.06, 0, 0.01, -0.32);               // løbet
  kasse(model, sortMetal, 0.02, 0.025, 0.08, 0, 0.052, -0.03);       // sigtet
  kasse(model, sortMetal, 0.04, 0.1, 0.045, 0, -0.08, 0.07, 0.3);    // greb
  kasse(model, sortMetal, 0.008, 0.008, 0.2, -0.022, 0.0, 0.2);      // foldet skæfte
  kasse(model, sortMetal, 0.008, 0.008, 0.2, 0.022, 0.0, 0.2);
  const mag = new THREE.Group();
  model.add(mag);
  kasse(mag, sortMetal, 0.034, 0.16, 0.04, 0, -0.115, -0.09);
  MAG_UD.push([mag, -0.3]);
  kasse(model, handskeMat, 0.075, 0.09, 0.08, 0.005, -0.08, 0.07, 0.3);
  arm(model, [0.02, -0.11, 0.11], [0.2, -0.32, 0.5], 0.045);
  kasse(venstre, handskeMat, 0.085, 0.05, 0.09, -0.005, -0.045, -0.2);
  arm(venstre, [-0.02, -0.06, -0.18], [-0.3, -0.3, 0.17], 0.045);
}

// ---------- Våbenbaren nederst på skærmen ----------
function visVaabenBar() {
  const bar = $("vaabenBar");
  if (!bar.children.length) {
    VAABEN_TASTER.forEach(([tast, navn]) => {
      if (!VAABEN[navn]) return;
      const el = document.createElement("span");
      el.dataset.vaaben = navn;
      el.innerHTML = "<kbd></kbd> ";
      el.firstChild.textContent = tast;
      el.append(VAABEN[navn].navn);
      bar.appendChild(el);
    });
  }
  for (const el of bar.children) el.classList.toggle("valgt", el.dataset.vaaben === vaabenNavn);
  if (spiller) tegnTavle(tilbage, point, praecision()); // free aim viser våbnets navn på tavlen
}

// ---------- Snipersigtet: hold højre museknap nede ----------
function afZoom() {
  if (!zoomet) return;
  zoomet = false;
  sensFaktor = 1;
  kamera.fov = 75;
  kamera.updateProjectionMatrix();
  document.body.classList.remove("zoomet");
}
function paaZoom() {
  if (!V.zoom || genlader > 0 || !laast) return;
  zoomet = true;
  sensFaktor = 1 / V.zoom;          // musen bliver langsommere, så man kan sigte præcist
  kamera.fov = 75 / V.zoom;
  kamera.updateProjectionMatrix();
  document.body.classList.add("zoomet");
}
document.addEventListener("mousedown", (e) => { if (e.button === 2) paaZoom(); });
document.addEventListener("mouseup", (e) => { if (e.button === 2) afZoom(); });
document.addEventListener("contextmenu", (e) => { if (laast) e.preventDefault(); });
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement) afZoom(); });
