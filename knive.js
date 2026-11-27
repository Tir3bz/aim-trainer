// Knivene i parkour: 1 katana (katana.js), 2 karambit, 3 butterfly, 4 shadow daggers og 5 den lysende kugle.
// Klik for at angribe, F for at inspicere. Hver kniv har sin egen inspicér-animation.
// Bruger tingene fra spil.js, vaaben.js og katana.js, så den skal hentes efter dem (og før detaljer.js).

// ---------- Tal: ret dem, som du vil ----------
const KNIV_FART = 1.3;   // man løber 30 % hurtigere med en kniv (katanaen er 45 %)
Object.assign(VAABEN, {
  karambit:  { navn: "Karambit",       naerkamp: true, kniv: true, auto: true, magasin: 1, skudPrSekund: 2.8, reload: 1, rekyl: 0, skade: 90,  fart: KNIV_FART },
  butterfly: { navn: "Butterfly",      naerkamp: true, kniv: true, auto: true, magasin: 1, skudPrSekund: 2.4, reload: 1, rekyl: 0, skade: 90,  fart: KNIV_FART },
  daggers:   { navn: "Shadow Daggers", naerkamp: true, kniv: true, auto: true, magasin: 1, skudPrSekund: 4,   reload: 1, rekyl: 0, skade: 60,  fart: KNIV_FART },
  perle:     { navn: "Orb",            naerkamp: true, kniv: true, auto: true, magasin: 1, skudPrSekund: 1.5, reload: 1, rekyl: 0, skade: 100, fart: KNIV_FART }
});
const KNIV_RAEKKE = ["katana", "karambit", "butterfly", "daggers", "perle"]; // tast 1-5 i parkour
const KNIV_INSPICER_TID = 3;  // sekunder en inspektion tager (karambitten tager lidt længere, den snurrer mange gange)

// ---------- Materialer ----------
const kStaal = new THREE.MeshStandardMaterial({ color: 0xd9e0e8, metalness: 0.95, roughness: 0.16 });
const kAeg = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.04, emissive: 0x2a3442 });
const kSort = new THREE.MeshStandardMaterial({ color: 0x18181c, metalness: 0.4, roughness: 0.55 });
const kFade = new THREE.MeshStandardMaterial({ color: 0xff4fa8, metalness: 0.85, roughness: 0.2, emissive: 0x3a0a22 }); // pink/lilla "fade"
const kLilla = new THREE.MeshStandardMaterial({ color: 0x7a4cff, metalness: 0.85, roughness: 0.2, emissive: 0x1a0a44 });
const kGroen = new THREE.MeshStandardMaterial({ color: 0x1f6b4a, roughness: 0.6 });
const kMoerk = new THREE.MeshStandardMaterial({ color: 0x0d0f14, metalness: 0.6, roughness: 0.35 });
const kRoed = new THREE.MeshStandardMaterial({ color: 0xc0182a, metalness: 0.3, roughness: 0.4 });


// ---------- Pæne, rene materialer og former ----------
// Poleret stål (spejlblankt), satin-stål (børstet, lidt mat) og G10 (det sorte, ru materiale i knivgreb).
const kPoleret = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, metalness: 1, roughness: 0.07 });
const kSatin = new THREE.MeshStandardMaterial({ color: 0xc7ced6, metalness: 1, roughness: 0.27 });
const kG10 = (() => {
  // Fin struktur i grebet, så det ikke er helt glat plastik
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#808080";
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.22)";
    g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return new THREE.MeshStandardMaterial({ color: 0x1a1c21, roughness: 0.62, metalness: 0.15, bumpMap: t, bumpScale: 0.6 });
})();
// "Fade": bladet går fra gul ved grebet over pink til lilla ude ved spidsen (som et skin i et skydespil)
function fadeMateriale(farver) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 16;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 256, 0);
  farver.forEach((f, i) => grad.addColorStop(i / (farver.length - 1), f));
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 16);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, metalness: 0.92, roughness: 0.16 });
}
const kDopplerBlad = fadeMateriale(["#9af7ff", "#3ee8ff", "#1f6fd8", "#16307a", "#0b1430"]);
const kFadeBlad = fadeMateriale(["#6a3cff", "#c13dff", "#ff4fa8", "#ffb347", "#ffe27a"]);

// En plade: en flad form med runde, slebne kanter. Formen tegnes i (u, v) = (langs z, langs y),
// og tykkelsen ligger langs x. Siderne (kanterne) får deres eget materiale, så de blinker i lyset.
// uv går fra 0 til 1 hen over formen (langs u), så en farveovergang følger kniven.
function plade(form, tyk, flade, kant = flade, fas = 0.0011) {
  const g = new THREE.ExtrudeGeometry(form, { depth: tyk, bevelEnabled: fas > 0, bevelThickness: fas, bevelSize: fas * 0.9, bevelSegments: 3, curveSegments: 28 });
  g.translate(0, 0, -tyk / 2);
  g.rotateY(-Math.PI / 2);
  g.computeBoundingBox();
  const b = g.boundingBox, p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, (p.getZ(i) - b.min.z) / (b.max.z - b.min.z || 1), (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1));
  }
  uv.needsUpdate = true;
  return new THREE.Mesh(g, [flade, kant]);
}
// En lille nitte (rund knap) tværs gennem et greb, langs x
function nitte(foraelder, x, y, z, r, l) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 16), kPoleret);
  m.rotation.z = Math.PI / 2;
  m.position.set(x, y, z);
  foraelder.add(m);
  return m;
}

// Et buet blad: små stykker efter hinanden, der drejer lidt mere for hvert stykke (i y-z-planet).
// Starter i "start" og peger fremad (-z). dA > 0 bøjer nedad. Returnerer enden.
function buetBlad(foraelder, mat, start, antal, l, dA, bredde, slutBredde, tyk, aegMat) {
  let y = start[1], z = start[2], a = 0;
  for (let i = 0; i < antal; i++) {
    const b = bredde + (slutBredde - bredde) * (i / (antal - 1));
    const stykke = new THREE.Group();
    stykke.position.set(start[0], y, z);
    stykke.rotation.x = -a;
    foraelder.add(stykke);
    kasse(stykke, mat, tyk, b, l * 1.08, 0, 0, -l / 2);
    if (aegMat) kasse(stykke, aegMat, tyk * 1.15, b * 0.22, l * 1.08, 0, -b / 2 + b * 0.11, -l / 2); // den blanke æg (nederst/indad)
    y -= Math.sin(a) * l;
    z -= Math.cos(a) * l;
    a += dA;
  }
  return { y, z, a };
}

// En kniv: model (fra vaaben.js' nytVaaben) + "greb", som alt det, der bevæger sig, hænger på.
function nyKniv(navn) {
  const { model, venstre } = nytVaaben(navn, [0, 0, -0.2], [-0.03, 0.08, 0.0]); // lidt højere og mere inde end geværerne
  model.scale.setScalar(1.2); // knivene er små, så de vises lidt større
  const greb = new THREE.Group();
  model.add(greb);
  return { model, venstre, greb };
}

// pose: den del der flyttes og drejes i animationerne. basis: hånden vendt rigtigt (fast).
// grebRetning = hvor pegefinger-siden af grebet peger hen, ryg = cirka hvor håndryggen vender hen.
function lavPose(foraelder, grebRetning, ryg) {
  const pose = new THREE.Group();
  foraelder.add(pose);
  const basis = new THREE.Group();
  pose.add(basis);
  const z = new THREE.Vector3(...grebRetning).normalize();
  const x = new THREE.Vector3(...ryg);
  x.addScaledVector(z, -x.dot(z)).normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  basis.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  return { pose, basis };
}

const ALBUE_H = [0.2, -0.36, 0.4]; // hvor højre arm kommer ind fra (nede til højre, uden for skærmen)
const KNIVE = {}; // navn -> { model, arme, hvile(t), angreb(p, side), inspicer(p), traek(p) }
const AKSE_X = new THREE.Vector3(1, 0, 0);
const lerp = (a, b, t) => a + (b - a) * t;
const glat = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// Karambittens stilling: holdes ude i siden, grebet skråt, så kloen buer frem ind mod midten af skærmen og man ser kurven
const KARAMBIT_GREB = [0.6, 1, 0.25], KARAMBIT_RYG = [-0.5, 0, -0.85], KARAMBIT_STED = [-0.01, 0.07, 0.02];

// ---------- 2: Karambit (buet klo-blad, pegefingeren i ringen) ----------
// Grebet går op og ned i hånden: ringen er øverst ved pegefingeren, kloen kommer ud under lillefingeren og buer frem.
{
  const { model, greb } = nyKniv("karambit");
  greb.position.set(...KARAMBIT_STED); // hele hånden lidt op og ind, så kloen kan ses
  const { pose, basis } = lavPose(greb, KARAMBIT_GREB, KARAMBIT_RYG);
  const haand = lavHaand(basis);
  // Alt ved kniven drejer rundt om ringens midte (pegefingeren), når man inspicerer
  const RING = new THREE.Vector3(0.004, 0.03, 0.046);
  const ringLed = new THREE.Group();
  ringLed.position.copy(RING);
  basis.add(ringLed);
  const kniv = new THREE.Group();
  kniv.position.copy(RING).negate();
  ringLed.add(kniv);
  // Grebet: et let buet greb med tre fingerriller, sort G10 med stål-kanter og to nitter.
  // Formen tegnes i (u, v) = (langs grebet, frem). Ringen sidder øverst, kloen kommer ud forneden.
  const grebForm = new THREE.Shape();
  grebForm.moveTo(-0.05, -0.013);
  grebForm.quadraticCurveTo(-0.036, -0.018, -0.023, -0.0125);
  grebForm.quadraticCurveTo(-0.01, -0.018, 0.004, -0.0125);
  grebForm.quadraticCurveTo(0.017, -0.018, 0.03, -0.0115);
  grebForm.quadraticCurveTo(0.041, -0.008, 0.045, 0.006);
  grebForm.lineTo(0.036, 0.0185);
  grebForm.quadraticCurveTo(-0.005, 0.0175, -0.05, 0.0135);
  grebForm.closePath();
  kniv.add(plade(grebForm, 0.0115, kG10, kSatin, 0.0013));
  nitte(kniv, 0, 0.0015, -0.032, 0.0026, 0.0145);
  nitte(kniv, 0, 0.003, 0.014, 0.0026, 0.0145);
  // Ringen til pegefingeren: poleret stål
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0048, 16, 48), kPoleret);
  ring.rotation.y = Math.PI / 2;            // hullet peger langs x, ligesom pegefingeren
  ring.position.copy(RING);
  kniv.add(ring);
  // Kloen: et buet blad med fade. Ryggen (yderst) og den skarpe æg (inderst i buen) mødes i spidsen.
  const kloForm = new THREE.Shape();
  kloForm.moveTo(-0.049, -0.0125);
  kloForm.quadraticCurveTo(-0.114, -0.021, -0.101, 0.058);   // ryggen ned og rundt til spidsen
  kloForm.quadraticCurveTo(-0.087, 0.006, -0.049, 0.0135);    // æggen tilbage op til grebet
  kloForm.closePath();
  const klo = new THREE.Group();
  kniv.add(klo);
  klo.add(plade(kloForm, 0.0032, kFadeBlad, kPoleret, 0.0014));
  // Parerstykket (en stålkrave mellem greb og blad)
  const kraveForm = new THREE.Shape();
  kraveForm.moveTo(-0.055, -0.0145);
  kraveForm.lineTo(-0.047, -0.0145);
  kraveForm.lineTo(-0.047, 0.0155);
  kraveForm.lineTo(-0.055, 0.0145);
  kraveForm.closePath();
  kniv.add(plade(kraveForm, 0.0125, kSatin, kPoleret, 0.0012));

  const pegefingerIRing = () => { haand.kroel(0, 1.52, 0.25, 0.15); }; // strakt ind gennem ringen
  const HV = { x: 0, y: 0, z: 0 };
  KNIVE.karambit = {
    model, arme: [lavArm(greb, ALBUE_H, haand)],
    inspTid: 4,
    hvile(t) {
      pose.position.set(0, Math.sin(t * 1.3) * 0.004, 0);
      pose.rotation.set(HV.x, HV.y, HV.z);
      ringLed.rotation.x = 0;
      haand.knyt();
      haand.kroel(0, 1.55, 1.25, 0.9); // pegefingeren krummer rundt i ringen
    },
    angreb(p, s) { // et hurtigt skråt snit fra den ene side til den anden
      const e = Math.sin(p * Math.PI);
      pose.rotation.set(HV.x - e * 0.4, HV.y + s * e * 0.7, HV.z + s * e * 0.5);
      pose.position.set(-s * e * 0.1, e * 0.03, -e * 0.08);
    },
    inspicer(p) {
      // Hånden løftes op foran en og vendes, så man ser kniven fra siden. Så slippes grebet,
      // og kniven snurrer en masse gange rundt om pegefingeren i ringen, før den gribes igen.
      const ind = glat(Math.min(p / 0.15, (1 - p) / 0.12));
      pose.position.set(-ind * 0.07, ind * 0.02, ind * 0.08);
      pose.rotation.set(HV.x + ind * 0.15, HV.y + ind * 0.25, HV.z - ind * 0.1);
      const slip = glat(Math.min((p - 0.12) / 0.08, (0.9 - p) / 0.06)); // 0 = holder om grebet, 1 = kun fingeren i ringen
      if (slip > 0) {
        pegefingerIRing();
        for (let i = 1; i < 4; i++) haand.kroel(i, lerp(1.62, 0.35, slip), lerp(1.5, 0.35, slip), lerp(1.15, 0.25, slip));
        haand.tommelfinger(lerp(1.25, 0.5, slip), 0.55, lerp(0.5, 0.1, slip));
      }
      // Snurren: starter langsomt, går stærkt i midten og bremser op igen (7 hele omgange)
      const s = Math.max(0, Math.min(1, (p - 0.18) / 0.68));
      ringLed.rotation.x = glat(s) * Math.PI * 2 * 7;
    },
    traek(p) { ringLed.rotation.x = (1 - glat(p)) * Math.PI * 2 * 2; }
  };
}

// ---------- 3: Butterfly (bladet og det ene håndtag klapper ud og ind) ----------
{
  const { model, greb } = nyKniv("butterfly");
  const { pose, basis } = lavPose(greb, [-0.5, 0.6, -0.62], [0.45, 0.55, 0.7]); // håndryggen vender op mod en
  const haand = lavHaand(basis);
  const kniv = new THREE.Group();   // drejepunktet lige foran pegefingeren. Bladet går frem (+z i hånden), håndtagene tilbage.
  kniv.position.set(0, 0.002, 0.05);
  kniv.rotation.y = Math.PI;
  basis.add(kniv);
  const L = 0.11;
  // Håndtagene: børstet stål med afrundede hjørner og fire aflange huller (som på en rigtig butterfly)
  const haandtagForm = (() => {
    const s = new THREE.Shape();
    const r = 0.0105, l = L;
    s.moveTo(0, -r);
    s.lineTo(l - r, -r);
    s.absarc(l - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(0, r);
    s.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    for (let i = 0; i < 4; i++) {
      const hul = new THREE.Path();
      const u0 = 0.017 + i * 0.022, hl = 0.014, hr = 0.0038;
      hul.moveTo(u0, -hr);
      hul.lineTo(u0 + hl, -hr);
      hul.absarc(u0 + hl, 0, hr, -Math.PI / 2, Math.PI / 2, false);
      hul.lineTo(u0, hr);
      hul.absarc(u0, 0, hr, Math.PI / 2, Math.PI * 1.5, false);
      s.holes.push(hul);
    }
    return s;
  })();
  const lavHaandtag = (x) => {
    const h = new THREE.Group();
    h.position.x = x;
    h.add(plade(haandtagForm, 0.0062, kSatin, kPoleret, 0.0009));
    kniv.add(h);
    return h;
  };
  lavHaandtag(0.0062);                         // håndtag A, det man holder i
  const haandtagB = lavHaandtag(-0.0062);      // håndtag B, det der flipper rundt
  // Låsen for enden af håndtag B
  const laas = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.016, 12), kPoleret);
  laas.rotation.z = Math.PI / 2;
  laas.position.set(0.004, 0, L - 0.006);
  haandtagB.add(laas);
  // Bladet: clip point (ryggen skærer skråt ned mod spidsen), blå "doppler"-fade og blanke, slebne kanter
  const blad = new THREE.Group();
  kniv.add(blad);
  const bladForm = new THREE.Shape();
  bladForm.moveTo(0.002, -0.0098);
  bladForm.lineTo(-0.062, -0.0102);
  bladForm.quadraticCurveTo(-0.092, -0.0095, -0.104, 0.0035);   // bugen op mod spidsen
  bladForm.quadraticCurveTo(-0.088, 0.0062, -0.074, 0.0102);    // clip'en tilbage til ryggen
  bladForm.lineTo(0.002, 0.0102);
  bladForm.absarc(0.002, 0, 0.0102, Math.PI / 2, -Math.PI / 2, true);
  bladForm.closePath();
  blad.add(plade(bladForm, 0.0026, kDopplerBlad, kPoleret, 0.0009));
  // Drejepunkterne: polerede bolte med runde hoveder
  for (const sx of [-1, 1]) {
    const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kPoleret);
    bolt.rotation.z = -sx * Math.PI / 2;
    bolt.position.set(sx * 0.0102, 0, 0);
    kniv.add(bolt);
  }

  // Åben = 1: bladet frem, håndtag B ved siden af A. Lukket = 0: bladet ligger inde mellem håndtagene.
  const saetAaben = (o, retning = 1) => {
    blad.rotation.x = retning * Math.PI * (1 - o);
    haandtagB.rotation.x = o >= 1 ? 0 : -retning * Math.PI * 2 * o;
  };
  const KNIV_STED = kniv.position.clone();
  const tmp = new THREE.Vector3();
  let sidstO = 1;
  // Klik når kniven smækker helt åben eller helt lukket
  const klik = (o) => {
    if ((sidstO < 0.97 && o >= 0.97) || (sidstO > 0.03 && o <= 0.03)) knivLyd.flip();
    sidstO = o;
  };
  // Et flip: håndtag B svinger rundt (åben → lukket eller lukket → åben), og håndleddet vipper, så det er det, der kaster håndtaget
  const flip = (d, fraAaben, ret) => {
    const e = glat(d);
    return { o: fraAaben ? 1 - e : e, ret, vip: Math.sin(d * Math.PI) * ret };
  };
  const HV = { x: 0, y: 0, z: 0 };
  KNIVE.butterfly = {
    model, arme: [lavArm(greb, ALBUE_H, haand)],
    inspTid: 4.4,
    hvile(t) {
      pose.position.set(0, Math.sin(t * 1.3) * 0.004, 0);
      pose.rotation.set(HV.x, HV.y, HV.z);
      kniv.position.copy(KNIV_STED);
      kniv.rotation.set(0, Math.PI, 0);
      haand.knyt();
      saetAaben(1);
    },
    angreb(p) { // stik lige frem
      const e = Math.sin(p * Math.PI);
      pose.rotation.set(-e * 0.3, e * 0.15, 0);
      pose.position.set(-e * 0.05, e * 0.03, -e * 0.16);
    },
    // Rigtige butterfly-tricks: 1) to flips frem og tilbage med håndleddet, 2) en "aerial", hvor den lukkede kniv
    // kastes op, snurrer to gange i luften og gribes, 3) to hurtige baglæns flips, og den smækker åben til sidst.
    inspicer(p) {
      const ind = glat(Math.min(p / 0.1, (1 - p) / 0.1));
      let rx = ind * 0.2, ry = ind * 0.6, rz = -ind * 0.35;
      let px = -ind * 0.14, py = ind * 0.09, pz = ind * 0.08;
      let s = { o: 1, ret: 1, vip: 0 }, luft = 0, snurr = 0, loes = 0;
      if (p >= 0.1 && p < 0.36) {            // 1: lukker og åbner, håndleddet vipper hver vej
        const f = (p - 0.1) / 0.26 * 2, n = Math.min(1, Math.floor(f));
        s = flip(f - n, n === 0, n === 0 ? 1 : -1);
        rz += s.vip * 0.3; rx += Math.abs(s.vip) * 0.2;
      } else if (p >= 0.36 && p < 0.7) {     // 2: aerial
        const f = (p - 0.36) / 0.34;
        if (f < 0.2) { s = flip(f / 0.2, true, 1); rz += s.vip * 0.4; }
        else if (f < 0.8) {
          s = { o: 0, ret: 1, vip: 0 };
          const t = (f - 0.2) / 0.6;
          luft = 4 * t * (1 - t) * 0.17;     // kastebuen
          snurr = -t * Math.PI * 4;          // to omgange
          py -= Math.sin(t * Math.PI) * 0.02; px += Math.sin(t * Math.PI) * 0.01;
          rx -= Math.sin(Math.min(1, t * 3) * Math.PI) * 0.4; // håndleddet smider den op
          loes = Math.sin(t * Math.PI) > 0.15 ? 0.95 : Math.sin(t * Math.PI) / 0.15 * 0.95; // hånden åbner, mens den er i luften
        } else { s = flip((f - 0.8) / 0.2, false, -1); rz += s.vip * 0.4; py -= (1 - (f - 0.8) / 0.2) * 0.015; }
      } else if (p >= 0.7 && p < 0.92) {     // 3: to hurtige flips baglæns
        const f = (p - 0.7) / 0.22 * 2, n = Math.min(1, Math.floor(f));
        s = flip(f - n, n === 0, n === 0 ? -1 : 1);
        rz += s.vip * 0.35; rx += Math.abs(s.vip) * 0.2;
      }
      pose.rotation.set(rx, ry, rz);
      pose.position.set(px, py, pz);
      saetAaben(s.o, s.ret);
      klik(s.o);
      if (luft > 0) { // kniven flyver op (op på skærmen) og snurrer rundt om bolten
        model.updateMatrixWorld(true);
        tmp.copy(KNIV_STED);
        basis.localToWorld(tmp);
        greb.worldToLocal(tmp);
        tmp.y += luft; tmp.z -= luft * 0.25;
        greb.localToWorld(tmp);
        basis.worldToLocal(tmp);
        kniv.position.copy(tmp);
        kniv.rotation.x = snurr;
      }
      if (!loes) loes = (1 - s.o) * 0.5; // fingrene løsner lidt, mens håndtaget flipper forbi
      for (let i = 0; i < 4; i++) haand.kroel(i, 1.62 - loes * 1.2, 1.5 - loes, 1.15 - loes * 0.6);
      if (loes > 0.5) haand.tommelfinger(0.7, 0.3, 0.2); else haand.tommelfinger(1.05, -0.55, 0.55);
    },
    traek(p) { saetAaben(Math.min(1, p * 1.3), 1); } // klapper ud, når man trækker den
  };
}

// ---------- 4: Shadow daggers (to skarpe stikknive, én i hver hånd) ----------
// T-grebet ligger på tværs i knytnæven, og bladet stikker frem mellem langfingeren og ringfingeren.
const dolkStaal = new THREE.MeshStandardMaterial({ color: 0x8c929c, metalness: 0.9, roughness: 0.2 });    // stål
const dolkAeg = new THREE.MeshStandardMaterial({ color: 0xf2f6ff, metalness: 1, roughness: 0.03, emissive: 0x1c2230 }); // de slebne kanter
const dolkForm = (() => {
  // Bladets omrids (bredden langs x, længden langs y): smal hals mellem fingrene, så bred og spids
  const s = new THREE.Shape();
  s.moveTo(-0.005, 0);
  s.lineTo(-0.005, 0.034);
  s.quadraticCurveTo(-0.026, 0.038, -0.024, 0.052);
  s.quadraticCurveTo(-0.015, 0.1, 0, 0.15);
  s.quadraticCurveTo(0.015, 0.1, 0.024, 0.052);
  s.quadraticCurveTo(0.026, 0.038, 0.005, 0.034);
  s.lineTo(0.005, 0);
  s.lineTo(-0.005, 0);
  // Tyndt blad, og kanterne er slebet skråt ned (bevel), så de ser knivskarpe ud
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.0015, bevelEnabled: true, bevelThickness: 0.0022, bevelSize: 0.0042, bevelSegments: 1, curveSegments: 10 });
  g.translate(0, 0, -0.00075);
  g.rotateY(Math.PI / 2); // bredden langs z (som grebet), tykkelsen langs x
  return g;
})();
{
  const { model, greb, venstre } = nyKniv("daggers");
  const lavDolk = (foraelder, side) => {
    const ydre = new THREE.Group();     // hele hånden med dolken (bevæger sig)
    foraelder.add(ydre);
    const spejl = new THREE.Group();    // venstre hånd er spejlvendt
    spejl.scale.x = side;
    ydre.add(spejl);
    // Knytnæve der slår frem: fingrene (y) peger frem, håndryggen (x) op, pegefingeren ind mod midten
    const { pose, basis } = lavPose(spejl, [-1, 0.05, 0.25], [0, 1, 0.15]);
    const haand = lavHaand(basis);
    const dolk = new THREE.Group();     // kan snurre i hånden
    basis.add(dolk);
    // T-grebet: rundt, sort med riller og metalender
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.062, 6, 20), kG10);
    t.rotation.x = Math.PI / 2;
    dolk.add(t);
    for (let i = 0; i < 5; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.0118, 0.0017, 6, 16), kMoerk);
      r.position.z = -0.028 + i * 0.014;
      dolk.add(r);
    }
    for (const zz of [-0.042, 0.042]) roer(dolk, kPoleret, 0.0125, 0.008, 0, 0, zz);
    // Bladet: mørkt stål med lyse, skarpe kanter og en midterryg
    const b = new THREE.Mesh(dolkForm, [dolkStaal, dolkAeg]);
    b.position.y = 0.008;
    dolk.add(b);
    kasse(dolk, dolkAeg, 0.0045, 0.085, 0.0016, 0, 0.08, 0);  // midterryggen
    kasse(dolk, kStaal, 0.012, 0.008, 0.02, 0, 0.012, 0);      // halsen hvor bladet sidder i grebet
    return { ydre, pose, basis, haand, dolk };
  };
  const hoejre = lavDolk(greb, 1);
  const venstreGreb = new THREE.Group();
  venstre.add(venstreGreb);
  const vDolk = lavDolk(venstreGreb, -1);
  const X = { h: 0, v: -0.34 };
  const tmp = new THREE.Vector3();
  KNIVE.daggers = {
    model,
    arme: [lavArm(greb, ALBUE_H, hoejre.haand), lavArm(venstreGreb, [-0.54, -0.36, 0.4], vDolk.haand)],
    hvile(t) {
      const v = Math.sin(t * 1.3) * 0.005;
      hoejre.ydre.position.set(X.h, v, 0);
      vDolk.ydre.position.set(X.v, -v, 0);
      for (const d of [hoejre, vDolk]) {
        d.pose.rotation.set(0.6, 0.3, 0.25); // vippet op, så man kan se bladene
        d.dolk.rotation.set(0, 0, 0);
        d.dolk.position.set(0, 0, 0);
        d.haand.knyt();
      }
    },
    angreb(p, s) { // slag: skiftevis højre og venstre hånd stikker frem
      this.hvile(0);
      const e = Math.sin(p * Math.PI);
      const d = s > 0 ? hoejre : vDolk;
      d.ydre.position.z -= e * 0.2;
      d.ydre.position.x += (s > 0 ? -1 : 1) * e * 0.07;
      d.ydre.position.y += e * 0.04;
      d.pose.rotation.x -= e * 0.3;
    },
    // Kast: dolken kastes op fra hånden, vender rundt i luften og gribes igen. f går fra 0 til 1 for det ene kast.
    kast(d, f, hoejde, omgange) {
      if (f <= 0 || f >= 1) return;
      if (f < 0.18) { // hånden dykker lidt og smider så dolken op
        const e = f / 0.18;
        d.ydre.position.y += -Math.sin(e * Math.PI) * 0.025 + e * 0.02;
        d.pose.rotation.x += e * 0.35;
        return;
      }
      if (f > 0.82) { // gribes og hånden giver lidt efter
        const e = (f - 0.82) / 0.18;
        d.ydre.position.y -= Math.sin(e * Math.PI) * 0.03;
        return;
      }
      const t = (f - 0.18) / 0.64;
      const luft = 4 * t * (1 - t) * hoejde;
      d.ydre.position.y += 0.02 * (1 - t) + Math.sin(t * Math.PI) * 0.015; // hånden følger lidt med op
      const aaben = Math.min(1, Math.sin(t * Math.PI) * 4);
      d.haand.alle(1.62 - aaben * 1.3, 1.5 - aaben * 1.2, 1.15 - aaben * 0.9); // hånden åbner, så den kan gribe den
      d.haand.tommelfinger(1.05 - aaben * 0.4, -0.55 + aaben * 0.9, 0.55 - aaben * 0.4);
      model.updateMatrixWorld(true);
      tmp.set(0, 0, 0);
      d.basis.localToWorld(tmp);
      greb.worldToLocal(tmp);
      tmp.y += luft; tmp.z -= luft * 0.3;
      greb.localToWorld(tmp);
      d.basis.worldToLocal(tmp);
      d.dolk.position.copy(tmp);
      d.dolk.rotation.x = -t * Math.PI * 2 * omgange; // vender rundt (spidsen over enden), ikke rundt om grebet
    },
    // Højre hånd kaster, så venstre, og til sidst kaster de begge to på én gang
    inspicer(p) {
      this.hvile(0);
      const ind = glat(Math.min(p / 0.1, (1 - p) / 0.1));
      for (const [d, s] of [[hoejre, 1], [vDolk, -1]]) {
        d.ydre.position.y += ind * 0.03;
        d.ydre.position.x -= s * ind * 0.03;
        d.ydre.position.z += ind * 0.03;
        d.pose.rotation.set(0.6 - ind * 0.25, 0.3 + ind * 0.25, 0.25 + ind * 0.2);
      }
      this.kast(hoejre, (p - 0.08) / 0.32, 0.2, 1);
      this.kast(vDolk, (p - 0.38) / 0.32, 0.2, 1);
      this.kast(hoejre, (p - 0.68) / 0.26, 0.13, 1);
      this.kast(vDolk, (p - 0.68) / 0.26, 0.13, 1);
    },
    traek(p) { // dolkene kommer op nedefra
      const e = 1 - glat(p);
      hoejre.ydre.position.y -= e * 0.25; vDolk.ydre.position.y -= e * 0.25;
      hoejre.pose.rotation.x += e * 0.8; vDolk.pose.rotation.x += e * 0.8;
    }
  };
}

// ---------- 5: Den lysende kugle med billedet indeni ----------
{
  const { model, greb } = nyKniv("perle");
  const kugleGrp = new THREE.Group();   // kuglen svæver over håndfladen
  greb.add(kugleGrp);
  const R = 0.075;

  // Billedet tegnes rundt (som et vindue) på et lærred, og sidder midt inde i kuglen
  const laerred = document.createElement("canvas");
  laerred.width = laerred.height = 512;
  const tex = new THREE.CanvasTexture(laerred);
  if ("colorSpace" in tex) tex.colorSpace = THREE.SRGBColorSpace;
  // Alle billederne kuglen kan have. T spiser kuglen, og den næste kugle har det næste billede.
  const BILLEDER = [PERLE_BILLEDE, ...(typeof PERLE_FLERE !== "undefined" ? PERLE_FLERE : [])].map((src) => {
    const b = new Image();
    b.onload = () => { if (BILLEDER[billedNr] === b) tegnBillede(); };
    b.src = src;
    return b;
  });
  let billedNr = 0;
  // Hvor ansigtet er i hvert billede (0-1 på tværs og på langs) og hvor tæt vi zoomer ind. Kuglen viser et kvadrat omkring det.
  const FOKUS = [[0.5, 0, 1], [0.56, 0.5, 1], [0.5, 0.3, 0.9], [0.8, 0.45, 0.75]];
  function tegnBillede() {
    const billede = BILLEDER[billedNr];
    if (!billede.complete || !billede.width) return;
    const g = laerred.getContext("2d");
    g.clearRect(0, 0, 512, 512);
    g.save();
    g.beginPath();
    g.arc(256, 256, 250, 0, Math.PI * 2);
    g.clip();
    // Skåret til et kvadrat: midten på tværs og lidt oppe (der hvor ansigterne er)
    const [fx, fy, zoom] = FOKUS[billedNr] || [0.5, 0.35, 1];
    const side = Math.min(billede.width, billede.height) * zoom;
    const sx = Math.max(0, Math.min(billede.width - side, fx * billede.width - side / 2));
    const sy = Math.max(0, Math.min(billede.height - side, fy * billede.height - side / 2));
    g.drawImage(billede, sx, sy, side, side, 0, 0, 512, 512);
    // Kanten bliver blødt lys, så det ligner, at billedet er inde i kuglen
    const kant = g.createRadialGradient(256, 256, 215, 256, 256, 256);
    kant.addColorStop(0, "rgba(255,230,250,0)");
    kant.addColorStop(1, "rgba(255,210,245,0.4)"); // kun en smal, svag kant, så billedet er tydeligt
    g.fillStyle = kant;
    g.fillRect(0, 0, 512, 512);
    g.restore();
    tex.needsUpdate = true;
  }
  const billedSkive = new THREE.Mesh(
    new THREE.CircleGeometry(R * 0.86, 48),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })
  );
  kugleGrp.add(billedSkive);

  // Glasset: halvgennemsigtigt og perlemor-skinnende
  const glas = new THREE.Mesh(
    new THREE.SphereGeometry(R, 48, 32),
    new THREE.MeshStandardMaterial({ color: 0xfff4fb, metalness: 0.1, roughness: 0.25, transparent: true, opacity: 0.1, emissive: 0xff9ae0, emissiveIntensity: 0.08, depthWrite: false })
  );
  kugleGrp.add(glas);
  // Et lille hvidt glimt på glasset
  const glimtPaaGlas = new THREE.Mesh(new THREE.SphereGeometry(R * 0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, toneMapped: false }));
  glimtPaaGlas.position.set(-R * 0.55, R * 0.6, R * 0.5);
  glimtPaaGlas.scale.z = 0.3;
  kugleGrp.add(glimtPaaGlas);

  // Lysskæret rundt om kuglen
  const skaerLaerred = document.createElement("canvas");
  skaerLaerred.width = skaerLaerred.height = 128;
  {
    const g = skaerLaerred.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.3, "rgba(255,190,240,0.55)");
    r.addColorStop(1, "rgba(255,120,220,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }
  const skaer = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(skaerLaerred), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.55 }));
  skaer.scale.setScalar(R * 3.2);
  kugleGrp.add(skaer);
  skaer.renderOrder = -1;
  const lys = new THREE.PointLight(0xff9ae0, 0.004, 0.5, 2); // lyser hånden lidt op (handsken skal stadig se sort ud)
  kugleGrp.add(lys);

  // Hånden: håndfladen opad under kuglen, fingrene krummer lidt op rundt om den
  const { pose, basis } = lavPose(greb, [1, 0, -0.15], [0, -1, 0]);
  const haand = lavHaand(basis);
  const HAAND_STED = new THREE.Vector3(-0.03, -0.045, 0.01);

  const HV = new THREE.Vector3(-0.04, 0.03, -0.02);
  KNIVE.perle = {
    model, arme: [lavArm(greb, ALBUE_H, haand)],
    tex,
    vokse: 1,   // 0 = ingen kugle i hånden (lige kastet eller spist), 1 = fuld kugle
    spis: 0,    // tid tilbage af spise-animationen
    kastet: false,
    sidstT: 0,
    puls: 0,    // lille "pop", når billedet skifter (orb.js)
    // Skift til det næste billede i kuglen (bruges af orb.js i story mode)
    naesteBillede() {
      billedNr = (billedNr + 1) % BILLEDER.length;
      tegnBillede();
      this.puls = 1;
      return [billedNr + 1, BILLEDER.length];
    },
    // Flere billeder kuglen kan vise (data-URL'er). Dem der allerede er med, springes over.
    tilfoejBilleder(kilder) {
      for (const src of kilder) {
        if (!src || BILLEDER.some((b) => b.src === src)) continue;
        const b = new Image();
        b.onload = () => { if (BILLEDER[billedNr] === b) tegnBillede(); };
        b.src = src;
        BILLEDER.push(b);
      }
    },
    hvile(t) {
      const dt = Math.min(0.1, Math.max(0, t - this.sidstT));
      this.sidstT = t;
      const svaev = Math.sin(t * 2) * 0.008;
      kugleGrp.position.set(HV.x, HV.y + svaev, HV.z);
      kugleGrp.rotation.z = 0;
      pose.position.copy(HAAND_STED);
      pose.rotation.set(0, 0, 0);
      haand.alle(0.3, 0.35, 0.25);
      haand.tommelfinger(0.9, 0.2, 0.3);
      glas.material.emissive.setHSL(0.85 + Math.sin(t * 0.7) * 0.08, 1, 0.6); // farven skifter som perlemor
      lys.intensity = 0.004 + Math.sin(t * 3) * 0.001;
      skaer.material.opacity = 0.12 + Math.sin(t * 2.3) * 0.03; // svagt skær, så billedet kan ses
      // En ny kugle vokser frem i hånden efter et kast
      if (knivAngreb <= 0 && this.spis <= 0 && this.vokse < 1) this.vokse = Math.min(1, this.vokse + dt * 1.8);
      if (knivAngreb <= 0) this.kastet = false;
      let s = glat(this.vokse);
      if (this.spis > 0) s = this.spiseAnim(dt);
      if (this.puls > 0) { this.puls = Math.max(0, this.puls - dt * 5); s *= 1 + Math.sin(this.puls * Math.PI) * 0.18; }
      kugleGrp.scale.setScalar(Math.max(0.001, s));
      kugleGrp.visible = s > 0.002;
    },
    // T: hånden fører kuglen op til munden, man bider den i sig (gulp), og en ny kugle med det næste billede vokser frem
    spiseAnim(dt) {
      this.spis = Math.max(0, this.spis - dt);
      const p = 1 - this.spis / PERLE_SPISE_TID;
      const op = p < 0.45 ? glat(p / 0.45) : p < 0.62 ? 1 : 1 - glat((p - 0.62) / 0.3);
      kugleGrp.position.x -= op * 0.1;
      kugleGrp.position.y += op * 0.02;
      kugleGrp.position.z += op * 0.16;
      pose.position.x -= op * 0.1;
      pose.position.y += op * 0.03;
      pose.position.z += op * 0.16;
      pose.rotation.z = op * 0.4;
      haand.alle(0.3 - op * 0.15, 0.35 - op * 0.2, 0.25 - op * 0.1);
      if (p < 0.45) return 1;
      if (p < 0.6) { // bid, bid, slug
        const b = (p - 0.45) / 0.15;
        if (!this.bidt) { this.bidt = true; perleLyd.spis(); perleSlimSkaerm(0.6); }
        return Math.max(0, 1 - b) * (1 + Math.sin(b * Math.PI * 3) * 0.12);
      }
      if (!this.skiftet) { this.skiftet = true; billedNr = (billedNr + 1) % BILLEDER.length; tegnBillede(); }
      return glat((p - 0.62) / 0.3);
    },
    spisNu() {
      if (this.spis > 0 || this.vokse < 1 || knivAngreb > 0) return;
      this.spis = PERLE_SPISE_TID;
      this.bidt = this.skiftet = false;
      knivInspicer = 0;
    },
    angreb(p) { // armen kaster kuglen frem
      if (this.spis > 0) return;
      const ud = p < 0.3 ? -glat(p / 0.3) * 0.5 : p < 0.5 ? -0.5 + glat((p - 0.3) / 0.2) * 1.5 : 1 - glat((p - 0.5) / 0.5);
      pose.position.z -= ud * 0.12;
      pose.position.y += Math.max(0, -ud) * 0.04;
      pose.rotation.x = ud * 0.3;
      kugleGrp.position.z -= ud * 0.12;
      haand.alle(0.3 - Math.max(0, ud) * 0.28, 0.35 - Math.max(0, ud) * 0.33, 0.25 - Math.max(0, ud) * 0.23);
      if (!this.kastet && p >= 0.4) {
        this.kastet = true;
        this.vokse = 0;
        kastPerle();
      }
      if (this.kastet) kugleGrp.visible = false;
    },
    inspicer(p) { // kuglen svæver op midt foran en og bliver stor, så man kan se billedet
      if (this.spis > 0 || this.vokse < 1) return;
      const ind = glat(Math.min(p * 4, (1 - p) * 4));
      kugleGrp.position.set(HV.x - ind * 0.15, HV.y + ind * 0.2 + Math.sin(p * 9) * 0.004, HV.z - ind * 0.02);
      kugleGrp.scale.setScalar(1 + ind * 1.1);
      kugleGrp.rotation.z = Math.sin(p * Math.PI * 2) * 0.08 * ind;
      pose.position.y += ind * 0.04;
      haand.alle(0.3 - ind * 0.22, 0.35 - ind * 0.27, 0.25 - ind * 0.2); // hånden åbner sig, som om den sender kuglen op
      lys.intensity = 0.004 + ind * 0.01;
    },
    traek(p) { kugleGrp.scale.multiplyScalar(Math.max(0.01, p)); }
  };
}

// ---------- Kuglen kastes: den flyver ud i verden og sprøjter slim, hvor den rammer ----------
const PERLE_SPISE_TID = 1.3;
const PERLE_FART = 26;          // meter i sekundet
const SLIM_FARVER = [0xff4fb8, 0xb04cff, 0xffb02e, 0x5ad1ff, 0xffe14a];
const slimMat = (farve) => new THREE.MeshStandardMaterial({ color: farve, roughness: 0.08, metalness: 0.1, emissive: farve, emissiveIntensity: 0.25, transparent: true, opacity: 0.92 });
const perleKast = [];   // kugler i luften
const slimKlatter = []; // klatter på væggene og dråber i luften
const perleStraale = new THREE.Raycaster();

// Lyde: et klask og et slurp
const perleLyd = {
  kast: () => { stoej(0.15, 1800, 0.2); tone(500, 0.18, 0.06, "sine", 900); },
  klask: () => { stoej(0.25, 700, 0.45); tone(220, 0.3, 0.18, "sine", 60); tone(900, 0.12, 0.05, "triangle", 300, 0.03); },
  spis: () => { stoej(0.08, 1200, 0.3); stoej(0.08, 1000, 0.3, 0.12); tone(300, 0.25, 0.15, "sine", 90, 0.25); }
};

// Når man spiser kuglen, bliver skærmen lidt slimet i kanten et øjeblik
const slimSkaerm = document.createElement("div");
slimSkaerm.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:5;opacity:0;background:radial-gradient(ellipse at center, rgba(255,80,200,0) 45%, rgba(255,80,200,0.45) 75%, rgba(170,60,255,0.75) 100%);";
document.body.appendChild(slimSkaerm);
let slimSkaermTid = 0;
function perleSlimSkaerm(styrke) { slimSkaermTid = Math.max(slimSkaermTid, styrke); }

function synlig(o) {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
}

function kastPerle() {
  // Kuglen starter lidt foran kameraet (der hvor hånden er) og flyver derhen, hvor man sigter
  kamera.updateMatrixWorld();
  const retning = new THREE.Vector3();
  kamera.getWorldDirection(retning);
  const start = kamera.position.clone().addScaledVector(retning, 0.5).add(new THREE.Vector3(0, -0.12, 0));
  perleStraale.set(kamera.position, retning);
  perleStraale.camera = kamera;
  perleStraale.far = 120;
  let ramt = null;
  for (const h of perleStraale.intersectObjects(scene.children, true)) {
    if (!h.object.isMesh || h.object.userData.slim || !synlig(h.object)) continue;
    ramt = h; break;
  }
  const maal = ramt ? ramt.point.clone() : kamera.position.clone().addScaledVector(retning, 120);
  // Normalen på det, den rammer (så slimklatten ligger fladt på væggen)
  let normal = retning.clone().negate();
  if (ramt && ramt.face) normal = ramt.face.normal.clone().transformDirection(ramt.object.matrixWorld);
  if (normal.dot(retning) > 0) normal.negate();

  const g = new THREE.Group();
  const billede = new THREE.Sprite(new THREE.SpriteMaterial({ map: KNIVE.perle.tex, transparent: true, toneMapped: false }));
  billede.scale.setScalar(0.4);
  const glas = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff4fb, roughness: 0.05, transparent: true, opacity: 0.3, emissive: 0xff9ae0, emissiveIntensity: 0.6, depthWrite: false }));
  glas.userData.slim = true;
  g.add(billede, glas);
  g.position.copy(start);
  scene.add(g);
  perleKast.push({ g, start, maal, normal, ramt, tid: 0, varighed: Math.max(0.05, start.distanceTo(maal) / PERLE_FART) });
  perleLyd.kast();
}

// Slimklatten: en flad, ujævn plet på det den ramte, med tykke dråber der løber ned, og klatter der sprøjter ud
function sprojtSlim(punkt, normal, ramtObjekt) {
  perleLyd.klask();
  const farve = SLIM_FARVER[Math.floor(Math.random() * SLIM_FARVER.length)];
  const mat = slimMat(farve);
  // Langt væk bliver klatten større, så man kan se den
  const sk = Math.min(3.5, 1.3 + kamera.position.distanceTo(punkt) / 12);
  // Pletten: en cirkel med ujævn kant
  const form = new THREE.Shape();
  const N = 22;
  for (let i = 0; i < N; i++) {
    const v = (i / N) * Math.PI * 2;
    const r = 0.45 * (0.7 + Math.random() * 0.5) * (i % 3 === 0 ? 1.25 : 1);
    if (i === 0) form.moveTo(Math.cos(v) * r, Math.sin(v) * r);
    else form.lineTo(Math.cos(v) * r, Math.sin(v) * r);
  }
  form.closePath();
  const plet = new THREE.Mesh(new THREE.ShapeGeometry(form), mat);
  plet.userData.slim = true;
  plet.position.copy(punkt).addScaledVector(normal, 0.01);
  plet.lookAt(punkt.clone().add(normal));
  plet.scale.setScalar(sk);
  scene.add(plet);
  // Små runde klatter oven på pletten, så den ser tyk og blank ud
  for (let i = 0; i < 7; i++) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.05 + Math.random() * 0.07, 12, 8), mat);
    k.userData.slim = true;
    k.scale.z = 0.35;
    k.position.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, 0.01);
    plet.add(k);
  }
  slimKlatter.push({ m: plet, mat, tid: 0, levetid: 7, type: "plet" });
  // Dråber der løber ned ad væggen (kun hvis den ramte noget lodret)
  if (Math.abs(normal.y) < 0.6) {
    const ned = new THREE.Vector3(0, -1, 0);
    const ned2 = ned.clone().addScaledVector(normal, -ned.dot(normal)).normalize(); // nedad langs væggen
    const side = new THREE.Vector3().crossVectors(normal, ned2).normalize();
    for (let i = 0; i < 5; i++) {
      const d = new THREE.Mesh(new THREE.CapsuleGeometry((0.025 + Math.random() * 0.02) * sk, 1, 4, 8), mat);
      d.userData.slim = true;
      const fra = punkt.clone().addScaledVector(side, (Math.random() - 0.5) * 0.6 * sk).addScaledVector(normal, 0.02);
      d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), ned2);
      d.scale.y = 0.01;
      d.position.copy(fra);
      scene.add(d);
      slimKlatter.push({ m: d, mat, tid: 0, levetid: 7, type: "draabe", ned: ned2, fra, laengde: (0.4 + Math.random() * 0.9) * sk, fart: (0.25 + Math.random() * 0.4) * sk });
    }
  }
  // Klatter der sprøjter ud fra stedet og falder ned
  for (let i = 0; i < 16; i++) {
    const k = new THREE.Mesh(new THREE.SphereGeometry((0.03 + Math.random() * 0.05) * sk, 10, 8), mat);
    k.userData.slim = true;
    k.position.copy(punkt).addScaledVector(normal, 0.05);
    const v = normal.clone().multiplyScalar(2 + Math.random() * 3).add(new THREE.Vector3((Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6));
    scene.add(k);
    slimKlatter.push({ m: k, tid: 0, levetid: 1.2 + Math.random() * 0.6, type: "sprojt", v });
  }
  // Et farvet lysglimt, hvor den rammer
  const glimt = new THREE.PointLight(farve, 6, 6, 2);
  glimt.position.copy(punkt).addScaledVector(normal, 0.4);
  scene.add(glimt);
  slimKlatter.push({ m: glimt, tid: 0, levetid: 0.35, type: "lys" });
  // Rammer den et mål (en kugle i free aim), tæller det som et træf. Zombier tjekkes som et slag lige der.
  if (ramtObjekt && ramtObjekt.object.userData.kugle) traef(ramtObjekt);
  else if (T() && T().naerkamp) T().naerkamp(punkt.clone().addScaledVector(normal, 0.5), normal.clone().negate(), 1.6, -1, VAABEN.perle.skade);
}

OPDATERINGER.push((dt) => {
  // Kuglerne i luften
  for (let i = perleKast.length - 1; i >= 0; i--) {
    const k = perleKast[i];
    k.tid += dt;
    const p = Math.min(1, k.tid / k.varighed);
    k.g.position.lerpVectors(k.start, k.maal, p);
    k.g.position.y += Math.sin(p * Math.PI) * Math.min(1.5, k.varighed * 1.2); // en lille bue
    k.g.rotation.z += dt * 8;
    if (p >= 1) {
      scene.remove(k.g);
      if (k.ramt) sprojtSlim(k.maal, k.normal, k.ramt);
      perleKast.splice(i, 1);
    }
  }
  // Slimet: dråber løber, klatter falder, og det hele forsvinder langsomt
  for (let i = slimKlatter.length - 1; i >= 0; i--) {
    const s = slimKlatter[i];
    s.tid += dt;
    const p = s.tid / s.levetid;
    if (s.type === "draabe") {
      const l = Math.min(s.laengde, s.tid * s.fart);
      s.m.scale.y = Math.max(0.01, l);
      s.m.position.copy(s.fra).addScaledVector(s.ned, l / 2);
    } else if (s.type === "sprojt") {
      s.v.y -= 14 * dt;
      s.m.position.addScaledVector(s.v, dt);
      s.m.scale.setScalar(Math.max(0.01, 1 - p));
    } else if (s.type === "lys") {
      s.m.intensity = 6 * (1 - p);
    }
    if (s.type === "plet" && p > 0.7) s.mat.opacity = 0.92 * (1 - (p - 0.7) / 0.3);
    if (p >= 1) {
      scene.remove(s.m);
      if (s.m.geometry) s.m.geometry.dispose();
      slimKlatter.splice(i, 1);
    }
  }
  // Slim i kanten af skærmen efter man har spist
  slimSkaermTid = Math.max(0, slimSkaermTid - dt * 0.6);
  slimSkaerm.style.opacity = slimSkaermTid;
});

// T: spis kuglen (kun når man har den lysende kugle i hånden)
addEventListener("keydown", (e) => {
  if (e.code === "KeyT" && vaabenNavn === "perle" && spiller && laast) KNIVE.perle.spisNu();
});

// ---------- Lyde ----------
const knivLyd = {
  sving: () => { stoej(0.12, 3200, 0.25); tone(1300, 0.1, 0.04, "sine", 500); },
  flip: () => { tone(4200, 0.03, 0.08, "square", 3800); stoej(0.03, 5000, 0.12); },
  perle: () => { tone(880, 0.5, 0.12, "sine", 1760); tone(1320, 0.6, 0.07, "sine", 2640, 0.05); },
  traek: () => { stoej(0.2, 4800, 0.2); tone(3400, 0.25, 0.05, "sine", 4200); }
};

// ---------- Angreb: klik ----------
// Katanaen hugger som før (katana.js). De andre knive har deres eget angreb.
const KNIV_ANGREB_TID = { karambit: 0.3, butterfly: 0.32, daggers: 0.22, perle: 0.5 };
let knivAngreb = 0, knivAngrebSide = 1, knivAngrebTjekket = true;
const katanaHug = hug;
hug = function () {
  if (!KNIVE[vaabenNavn]) return katanaHug();
  if (vaabenNavn === "perle" && (KNIVE.perle.vokse < 1 || KNIVE.perle.spis > 0)) return; // ingen kugle i hånden endnu
  nedkoeling = 1 / V.skudPrSekund;
  knivAngreb = KNIV_ANGREB_TID[vaabenNavn];
  knivAngrebSide *= -1;
  knivAngrebTjekket = vaabenNavn === "perle"; // kuglen rammer, når den lander, ikke med det samme
  knivInspicer = 0;
  if (vaabenNavn !== "perle") knivLyd.sving();
};

// ---------- Inspicér (F) og træk ----------
let knivInspicer = 0, knivTraek = 0, knivTid = 0;
document.addEventListener("mousedown", () => { knivInspicer = 0; });
VED_SKIFT.push((navn) => {
  knivInspicer = 0; knivAngreb = 0;
  if (KNIVE[navn]) { knivTraek = 1; if (spiller) knivLyd.traek(); }
});

OPDATERINGER.push((dt) => {
  const k = KNIVE[vaabenNavn];
  if (!k) return;
  knivTid += dt;
  // F i detaljer.js starter den almindelige inspektion. Knivene har deres egen, så den tager vi over.
  if (inspicer > 0) { knivInspicer = k.inspTid || KNIV_INSPICER_TID; inspicer = 0; knivAngreb = 0; }

  k.hvile(knivTid);
  if (knivAngreb > 0) {
    knivAngreb = Math.max(0, knivAngreb - dt);
    const p = 1 - knivAngreb / KNIV_ANGREB_TID[vaabenNavn];
    k.angreb(p, knivAngrebSide);
    if (!knivAngrebTjekket && p > 0.4) { knivAngrebTjekket = true; hugRamt(); }
  } else if (knivInspicer > 0) {
    knivInspicer = Math.max(0, knivInspicer - dt);
    const p = 1 - knivInspicer / (k.inspTid || KNIV_INSPICER_TID);
    k.inspicer(p);
  }
  if (knivTraek > 0) {
    knivTraek = Math.max(0, knivTraek - dt * 2.2);
    k.traek(1 - knivTraek);
  }
  // Armene følger med hånden, men drejer ikke med kniven
  k.model.updateMatrixWorld(true);
  for (const a of k.arme) a.opdater();
});

// ---------- 1: Katanaen får et pænere sværd og de rigtige hænder ----------
// Selve sværdet (katana.js) bestod af kasser. Her bygges det om med runde, slebne former,
// og de firkantede hænder skiftes ud med hænderne fra haender.js (højre øverst, venstre nedenunder).
{
  const kKniv = katanaModel.children[0].children[0]; // katanaModel -> sving -> kniv (bladet peger op ad y)
  katanaModel.position.y += 0.045; // lidt højere oppe, så grebet og hænderne kan ses
  for (const barn of [...kKniv.children]) kKniv.remove(barn);
  const katanaStaal = new THREE.MeshStandardMaterial({ color: 0xe6ebf0, metalness: 1, roughness: 0.12 });
  const jern = new THREE.MeshStandardMaterial({ color: 0x24262b, metalness: 0.85, roughness: 0.38 });
  const messing = new THREE.MeshStandardMaterial({ color: 0xd2a645, metalness: 1, roughness: 0.25 });

  // En flad form i x-y (bladet ligger fladt mod en), tykkelsen langs z
  const fladt = (form, tyk, flade, kant, fas) => {
    const g = new THREE.ExtrudeGeometry(form, { depth: tyk, bevelEnabled: true, bevelThickness: fas, bevelSize: fas * 0.9, bevelSegments: 3, curveSegments: 40 });
    g.translate(0, 0, -tyk / 2);
    return new THREE.Mesh(g, [flade, kant]);
  };

  // Bladet: let buet, ryggen til venstre og den skarpe æg til højre, med den skrå spids (kissaki)
  const blad = new THREE.Shape();
  blad.moveTo(-0.018, 0.165);
  blad.lineTo(0.018, 0.165);
  blad.quadraticCurveTo(0.017, 0.6, -0.043, 0.855);       // æggen
  blad.quadraticCurveTo(-0.05, 0.89, -0.071, 0.913);      // spidsen buer op
  blad.lineTo(-0.078, 0.858);                             // spidsens skrå linje
  blad.quadraticCurveTo(-0.023, 0.6, -0.018, 0.165);      // ryggen
  kKniv.add(fladt(blad, 0.0068, katanaStaal, kPoleret, 0.0016));
  // Blodrillen: en smal, mørk rille langs ryggen
  const rille = new THREE.Shape();
  rille.moveTo(-0.011, 0.19);
  rille.quadraticCurveTo(-0.016, 0.58, -0.062, 0.8);
  rille.lineTo(-0.058, 0.803);
  rille.quadraticCurveTo(-0.012, 0.58, -0.007, 0.19);
  rille.closePath();
  kKniv.add(fladt(rille, 0.0072, jern, jern, 0.0002));
  // Kraven (habaki) i messing
  const krave = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.015, 1, 1, 1), messing);
  krave.position.y = 0.152;
  kKniv.add(krave);
  // Parerpladen (tsuba): en rund jernplade med en guldkant
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.009, 48), jern);
  tsuba.position.y = 0.134;
  kKniv.add(tsuba);
  const tsubaKant = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.0035, 10, 48), messing);
  tsubaKant.rotation.x = Math.PI / 2;
  tsubaKant.position.y = 0.134;
  kKniv.add(tsubaKant);
  // Grebet (tsuka): sort snor viklet i et rudemønster over lys rokkeskind
  const flet = (() => {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#d9ccb0"; g.fillRect(0, 0, 64, 128);
    g.fillStyle = "#16131a";
    for (let y = -32; y < 160; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(32, y + 16); g.lineTo(64, y); g.lineTo(64, y + 12); g.lineTo(32, y + 28); g.lineTo(0, y + 12); g.fill();
      g.beginPath(); g.moveTo(0, y + 16); g.lineTo(32, y + 32); g.lineTo(64, y + 16); g.lineTo(64, y + 28); g.lineTo(32, y + 44); g.lineTo(0, y + 28); g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3.5);
    return t;
  })();
  const tsuka = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0175, 0.25, 28), new THREE.MeshStandardMaterial({ map: flet, roughness: 0.75, bumpMap: flet, bumpScale: 1.5 }));
  tsuka.scale.z = 0.82;
  kKniv.add(tsuka);
  // Endeknappen (kashira)
  const kashira = new THREE.Mesh(new THREE.SphereGeometry(0.019, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), messing);
  kashira.scale.set(1, 0.6, 0.82);
  kashira.position.y = -0.125;
  kKniv.add(kashira);

  // Hænderne: højre lige under parerpladen, venstre længere nede. Begge med pegefingeren op mod bladet.
  const hoejrePose = lavPose(kKniv, [0, 1, 0], [0.35, 0, 1]);
  hoejrePose.pose.position.y = 0.075;
  const hoejre = lavHaand(hoejrePose.basis);
  hoejre.grp.scale.multiplyScalar(1.35);
  const venstreSpejl = new THREE.Group();
  venstreSpejl.scale.x = -1;
  kKniv.add(venstreSpejl);
  const venstrePose = lavPose(venstreSpejl, [0, 1, 0], [0.35, 0, -1]);
  venstrePose.pose.position.y = -0.06;
  const venstre = lavHaand(venstrePose.basis);
  venstre.grp.scale.multiplyScalar(1.35);
  for (const h of [hoejre, venstre]) h.knyt();
  VENSTRE_HAENDER.push(venstreSpejl);
  const katanaArme = [lavArm(katanaModel, [0.24, -0.3, 0.42], hoejre), lavArm(katanaModel, [-0.26, -0.34, 0.4], venstre)];
  // Armenes ærmer følger hænderne. Venstre arm skjules sammen med venstre hånd (fx når man vinker med 7).
  OPDATERINGER.push(() => {
    if (!katanaModel.visible) return;
    katanaModel.updateMatrixWorld(true);
    for (const a of katanaArme) a.opdater();
    katanaArme[1].grp.visible = venstreSpejl.visible;
  });
}
