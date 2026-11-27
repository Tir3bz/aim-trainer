// Den sorte M4 til level 4 (slime-muren): uendelig ammo og røde lysstriber (tracers).
// Bruger tingene fra spil.js og vaaben.js (VAABEN, nytVaaben, kasse, roer, arm, lysstribe osv.), så den skal hentes efter vaaben.js.

// ---------- Tallene: ret dem, som du vil ----------
// uendelig: man skal aldrig lade om. tracer: skuddene laver en rød stribe.
VAABEN.m4 = { navn: "M4", magasin: 30, skudPrSekund: 11, reload: 2, auto: true, rekyl: 0.4, ryk: 0.8, skade: 36, lyd: "ak", glimt: 0.8, lys: 8, uendelig: true, tracer: 0xff1a1a, zoom: 4 }; // zoom: højreklik = sniper-scope
LEVEL_VAABEN[4] = "m4";

// ---------- Modellen: helt sort, med skinne, rødpunktsigte, lige magasin og skæfte ----------
{
  const sort = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.5, metalness: 0.55 });
  const mat = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: 0.8, metalness: 0.1 }); // plastikdelene
  const roedPrik = new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false });
  const { model, venstre } = nytVaaben("m4", [0, 0.012, -0.67]);

  kasse(model, sort, 0.055, 0.06, 0.3, 0, 0.012, -0.02);          // øverste kasse
  kasse(model, sort, 0.05, 0.05, 0.2, 0, -0.035, 0.0);            // nederste kasse
  kasse(model, sort, 0.03, 0.012, 0.52, 0, 0.048, -0.17);         // skinnen ovenpå
  for (let z = 0.06; z > -0.42; z -= 0.035) kasse(model, sort, 0.034, 0.006, 0.012, 0, 0.056, z); // rillerne på skinnen
  kasse(model, mat, 0.066, 0.066, 0.27, 0, 0.012, -0.3);          // håndbeskytteren
  for (const s of [-1, 1]) kasse(model, sort, 0.006, 0.024, 0.25, s * 0.035, 0.012, -0.3); // skinner på siderne
  roer(model, sort, 0.011, 0.18, 0, 0.012, -0.53);                // løbet
  roer(model, sort, 0.016, 0.05, 0, 0.012, -0.64);                // flammedæmperen
  kasse(model, sort, 0.012, 0.05, 0.02, 0, 0.07, -0.41);          // forsigtet
  kasse(model, sort, 0.026, 0.03, 0.03, 0, 0.068, 0.09);          // bagsigtet
  // Rødpunktsigtet
  roer(model, sort, 0.02, 0.07, 0, 0.083, -0.05);
  const prik = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), roedPrik);
  prik.position.set(0, 0.083, -0.012);
  model.add(prik);
  // Skæftet: røret bagud og selve skulderstøtten
  roer(model, sort, 0.017, 0.15, 0, 0.018, 0.2);
  kasse(model, mat, 0.048, 0.085, 0.13, 0, 0.0, 0.3);
  kasse(model, mat, 0.04, 0.1, 0.045, 0, -0.09, 0.08, 0.35);      // pistolgrebet
  kasse(model, sort, 0.01, 0.01, 0.07, 0, -0.068, 0.02);          // aftrækkerbøjlen
  // Magasinet (tages ud ved reload, hvis man nogensinde skulle lade om)
  const mag = new THREE.Group();
  model.add(mag);
  kasse(mag, sort, 0.034, 0.15, 0.06, 0, -0.12, -0.075, -0.12);
  MAG_UD.push([mag, -0.3]);
  // Hænderne
  kasse(model, handskeMat, 0.075, 0.09, 0.08, 0.005, -0.08, 0.08, 0.3);
  arm(model, [0.02, -0.11, 0.12], [0.2, -0.32, 0.5], 0.045);
  kasse(venstre, handskeMat, 0.085, 0.05, 0.09, -0.005, -0.035, -0.32);
  arm(venstre, [-0.02, -0.05, -0.3], [-0.3, -0.3, 0.17], 0.045);
}

// ---------- Uendelig ammo ----------
// Magasinet fyldes op igen hvert billede, så man aldrig skal lade om. HUD'en viser ∞.
OPDATERINGER.push(() => {
  if (V.uendelig) { ammo = V.magasin; genlader = 0; }
});
const gammelHud = opdaterHud;
opdaterHud = function () {
  if (!V.uendelig) return gammelHud();
  hudFoer = ""; // så HUD'en skrives igen, når man skifter til et andet våben
  if ($("ammo").textContent !== "∞") {
    $("ammo").textContent = "∞";
    $("magasin").textContent = "";
    $("ammo").parentElement.classList.remove("tom");
  }
};

// ---------- Røde tracers ----------
// En tyk rød stribe, der lyser og forsvinder hurtigt. Andre våben har den almindelige gule streg.
const tracers = [];
const tracerGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
tracerGeo.rotateX(Math.PI / 2); // ligger langs z, så den kan pege med lookAt
const gammelStribe = lysstribe;
lysstribe = function (fra, til) {
  if (!V.tracer) return gammelStribe(fra, til);
  const laengde = fra.distanceTo(til);
  for (const [tyk, styrke] of [[0.012, 1], [0.05, 0.35]]) { // en skarp kerne og et blødt skær udenom
    const m = new THREE.Mesh(tracerGeo, new THREE.MeshBasicMaterial({ color: V.tracer, transparent: true, opacity: styrke, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    m.scale.set(tyk, tyk, laengde);
    m.position.copy(fra).add(til).multiplyScalar(0.5);
    m.lookAt(til);
    m.userData = { liv: 0.1, start: 0.1, styrke };
    scene.add(m);
    tracers.push(m);
  }
};
OPDATERINGER.push((dt) => {
  for (let i = tracers.length - 1; i >= 0; i--) {
    const m = tracers[i], u = m.userData;
    u.liv -= dt;
    m.material.opacity = Math.max(0, u.liv / u.start) * u.styrke;
    if (u.liv <= 0) {
      scene.remove(m);
      m.material.dispose();
      tracers.splice(i, 1);
    }
  }
});
