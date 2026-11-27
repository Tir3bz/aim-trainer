// Rigtige hænder og arme til knivene: håndflade, fire fingre med tre led, tommelfinger, håndled og en underarm med ærme.
// Fingrene kan bøjes (kroel), så hånden kan knuge om et greb, være åben eller holde en finger i karambittens ring.
// Bruger tingene fra spil.js (handskeMat, aermeMat), så den skal hentes efter spil.js og før knive.js.

// Hele handsker: mørke, og yderleddene har en lidt lysere nuance, så man kan se fingrene
const handskeMoerk = new THREE.MeshStandardMaterial({ color: 0x1d1f23, roughness: 0.8 });
const handskeKant = new THREE.MeshStandardMaterial({ color: 0x2e3238, roughness: 0.7 });
const aermeStof = new THREE.MeshStandardMaterial({ color: 0x35557d, roughness: 0.9 });
const aermeKant = new THREE.MeshStandardMaterial({ color: 0x24405f, roughness: 0.9 });

const kapselCache = {};
// En rund "pølse" der starter i 0 og går ud ad -x (fingerled)
function kapsel(r, l) {
  const k = r + "|" + l;
  if (!kapselCache[k]) {
    const g = new THREE.CapsuleGeometry(r, l, 4, 10);
    g.rotateZ(Math.PI / 2);      // ligger langs x
    g.translate(-l / 2, 0, 0);   // starter i 0 og går mod -x
    kapselCache[k] = g;
  }
  return kapselCache[k];
}

// Sætter en gruppes retning ud fra hvor dens x-, y- og z-akse skal pege hen
function saetAkser(grp, x, y, z) {
  grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
}

// En højre hånd. Set i hånden selv:
//   y = fra håndleddet op mod knoerne, x = håndryggen, -x = håndfladen, z = på tværs (pegefingeren i +z, lillefingeren i -z).
// Et greb, der går langs z gennem (0, 0, 0), bliver knuget af fingrene, når de er bøjet.
// side = -1 giver en venstre hånd (spejlvendt).
function lavHaand(foraelder, side = 1) {
  const grp = new THREE.Group();
  grp.scale.x = side;
  foraelder.add(grp);

  // Håndfladen: en flad, lidt rundet klods på højre side af grebet
  const flade = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.05, 4, 10), handskeMoerk);
  flade.scale.set(0.75, 1, 2.0);
  flade.position.set(0.03, -0.008, 0);
  grp.add(flade);
  const knoer = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.06, 4, 10), handskeKant); // rækken af knoer
  knoer.rotation.x = Math.PI / 2;
  knoer.position.set(0.03, 0.03, 0);
  grp.add(knoer);

  // Fingrene: pegefinger, langfinger, ringfinger, lillefinger
  const FINGRE = [
    { z: 0.031, l: [0.03, 0.021, 0.018], r: 0.0092 },
    { z: 0.0105, l: [0.033, 0.023, 0.019], r: 0.0095 },
    { z: -0.0095, l: [0.031, 0.022, 0.018], r: 0.0092 },
    { z: -0.028, l: [0.025, 0.017, 0.015], r: 0.0082 }
  ];
  const fingre = FINGRE.map((f) => {
    const led = [];
    let p = grp, x = 0.028, y = 0.032;
    for (let i = 0; i < 3; i++) {
      const j = new THREE.Group();
      j.position.set(i === 0 ? x : -f.l[i - 1], i === 0 ? y : 0, i === 0 ? f.z : 0);
      p.add(j);
      j.add(new THREE.Mesh(kapsel(f.r * (1 - i * 0.07), f.l[i]), i === 2 ? handskeKant : handskeMoerk));
      led.push(j);
      p = j;
    }
    return led;
  });

  // Tommelfingeren: sidder forneden ved pegefingeren og lægger sig hen over grebet
  const tommelRod = new THREE.Group();
  tommelRod.position.set(0.026, -0.018, 0.03);
  grp.add(tommelRod);
  const tommel = [tommelRod];
  {
    const a = new THREE.Group();
    tommelRod.add(a);
    a.add(new THREE.Mesh(kapsel(0.0105, 0.026), handskeMoerk));
    const b = new THREE.Group();
    b.position.x = -0.026;
    a.add(b);
    b.add(new THREE.Mesh(kapsel(0.0098, 0.022), handskeKant));
    tommel.push(a, b);
  }

  // Håndleddet: her starter underarmen
  const haandled = new THREE.Object3D();
  haandled.position.set(0.032, -0.05, 0);
  grp.add(haandled);
  const manchet = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.027, 0.03, 16), handskeKant); // handskens kant
  manchet.position.set(0.032, -0.048, 0);
  manchet.scale.z = 1.25;
  grp.add(manchet);

  const haand = {
    grp, fingre, tommel, haandled,
    // Bøj fingrene: [knoen, midterled, yderled] i radianer. 0 = strakt op ad hånden.
    kroel(finger, a, b, c) {
      const led = fingre[finger];
      led[0].rotation.z = -Math.PI / 2 + a;
      led[1].rotation.z = b;
      led[2].rotation.z = c;
    },
    // Alle fire fingre på én gang
    alle(a, b, c) { for (let i = 0; i < 4; i++) this.kroel(i, a, b, c); },
    // Tommelfingeren: hvor den peger hen (rundt om grebet) og hvor meget den bøjer
    tommelfinger(drej, loeft, boej) {
      tommelRod.rotation.set(0, loeft, -Math.PI / 2 + drej, "ZYX");
      tommel[2].rotation.z = boej;
    },
    // Knyttet om et greb langs z
    knyt() { this.alle(1.62, 1.5, 1.15); this.tommelfinger(1.05, -0.55, 0.55); },
    aaben() { this.alle(0.15, 0.12, 0.08); this.tommelfinger(0.6, 0.6, 0.1); }
  };
  haand.knyt();
  return haand;
}

// En underarm med ærme fra albuen (et fast punkt) hen til hånden. Den følger hånden hvert billede (opdater).
const cylinder1 = new THREE.CylinderGeometry(1, 1, 1, 18);
cylinder1.translate(0, 0.5, 0); // går fra 0 til 1 langs y
function lavArm(foraelder, albue, haand) {
  const grp = new THREE.Group();
  foraelder.add(grp);
  const hud = new THREE.Mesh(cylinder1, handskeMoerk); // handskens lange skaft over håndleddet
  const aerme = new THREE.Mesh(cylinder1, aermeStof);  // ærmet
  const kant = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.007, 8, 20), aermeKant); // opsmøget kant
  kant.rotation.x = Math.PI / 2;
  grp.add(hud, aerme, kant);
  const A = new THREE.Vector3(...albue), W = new THREE.Vector3(), d = new THREE.Vector3(), OP = new THREE.Vector3(0, 1, 0);
  return {
    grp,
    opdater() {
      haand.haandled.getWorldPosition(W);
      foraelder.worldToLocal(W);
      d.subVectors(W, A);
      const L = d.length();
      grp.position.copy(A);
      grp.quaternion.setFromUnitVectors(OP, d.divideScalar(L));
      // Ærmet går fra albuen og op til 7 cm fra håndleddet. Resten er hud op til handsken.
      hud.scale.set(0.026, L, 0.026);
      const aermeL = Math.max(0, L - 0.07);
      aerme.scale.set(0.042, aermeL, 0.042);
      kant.position.y = aermeL;
    }
  };
}
