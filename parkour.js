// Parkour: hop fra broen ud over platforme i hallen og nå hen til målet så hurtigt som muligt.
// Falder man ned, starter man igen ved det sidste checkpoint. R sender en tilbage til checkpointet.
// Man har 5 knive (1-5 eller musehjulet), og F inspicerer dem (knive.js).
// Bruger tingene fra spil.js, vaaben.js og knive.js, så den skal hentes efter dem.

(() => {
  // ---------- Tal: ret dem, som du vil ----------
  const FALD_GRAENSE = 6;     // kommer øjnene længere ned end det (meter), er man faldet
  const TRIN = 0.4;           // så højt kan man gå op uden at hoppe
  const STAA_KANT = 0.25;     // så langt ude over kanten kan man stå, før man falder
  const FARVER = { vaeg: 0x3a4658, gulv: 0x20262e, loft: 0x10141a, stribe: 0x39ff88, gelaender: 0x39ff88, lampe: 0xd8fff0, baggrund: 0x070a0e };

  // Banen. x og z er midten, b og d er bredde (x) og dybde (z), top er hvor højt oppe man står.
  // type: "cp" = checkpoint, "maal" = målet, "flyt" = platformen kører frem og tilbage (akse, fra, til, fart)
  const BANE = [
    { x: 0, z: 24, b: BRO_BREDDE, d: RUM_BAGVED - BRO_START, top: BRO_HOEJDE, bro: true }, // broen man starter på
    // Del 1: ud fra broen og hen til første checkpoint
    { x: 0, z: 14.5, b: 3, d: 3, top: 9.5 },
    { x: 0, z: 10, b: 2.5, d: 2.5, top: 9.5 },
    { x: 3, z: 6, b: 2.5, d: 2.5, top: 10.2 },
    { x: 7, z: 2.5, b: 2.5, d: 2.5, top: 10.8 },
    { x: 7, z: -2.5, b: 0.6, d: 6, top: 10.8 },                 // smal bjælke
    { x: 7, z: -8, b: 4, d: 4, top: 10.8, type: "cp" },
    // Del 2: trappe op ad små søjler og over på en platform, der kører
    { x: 11.5, z: -8, b: 1.6, d: 1.6, top: 11.6 },
    { x: 14.5, z: -10, b: 1.6, d: 1.6, top: 12.4 },
    { x: 17.5, z: -8, b: 1.6, d: 1.6, top: 13.2 },
    { x: 20.5, z: -10, b: 1.6, d: 1.6, top: 14 },
    { x: 24, z: -2, b: 3, d: 3, top: 14, type: "flyt", akse: "z", fra: -9, til: 5, fart: 0.45 },
    { x: 24, z: 10, b: 4, d: 4, top: 14, type: "cp" },
    // Del 3: tilbage hen over hallen, højt oppe
    { x: 17, z: 10, b: 6, d: 0.6, top: 13.5 },                  // smal bjælke
    { x: 11.5, z: 10, b: 2, d: 2, top: 13 },
    { x: 8, z: 12.5, b: 1.4, d: 1.4, top: 13 },
    { x: 4.5, z: 10, b: 1.4, d: 1.4, top: 13 },
    { x: 1, z: 12.5, b: 1.4, d: 1.4, top: 13 },
    { x: -2.5, z: 10, b: 1.4, d: 1.4, top: 13 },
    { x: -10, z: 10, b: 2.5, d: 2.5, top: 12.5, type: "flyt", akse: "x", fra: -14, til: -6, fart: 0.55 },
    { x: -18, z: 10, b: 4, d: 4, top: 12, type: "cp" },
    // Del 4: ned mod målet foran tavlen
    { x: -18, z: 4, b: 2.5, d: 2.5, top: 11.2 },
    { x: -14, z: 0, b: 2.5, d: 2.5, top: 10.4 },
    { x: -16.5, z: -4.5, b: 2.5, d: 2.5, top: 11.2 },
    { x: -16.5, z: -11, b: 0.6, d: 9, top: 11.2 },              // lang smal bjælke
    { x: -15, z: -20, b: 6, d: 5, top: 11.2, type: "maal" }
  ];
  // Gelænderet på broens sider: man kan ikke gå igennem det (men man kan hoppe ud foran)
  const GELAENDER = [-1, 1].map((s) => ({ x: s * (BRO_BREDDE / 2 - 0.05), z: 24, b: 0.12, d: RUM_BAGVED - BRO_START, top: BRO_HOEJDE + 1.1, hoejde: 1.1, usynlig: true }));
  const ALLE = [...BANE, ...GELAENDER];
  const CHECKPOINTS = BANE.filter((b) => b.type === "cp");

  let rekord = +localStorage.getItem("aimParkourRekord") || 0; // bedste tid i sekunder (0 = ingen endnu)
  let tid = 0, fald = 0, cpNr = 0, faerdig = false, nyRekord = false, tavleUr = 0;
  let valgt = "katana";
  let under = null;          // platformen man står på
  const genstart = new THREE.Vector3();
  let gemteTaster = null, gemtRaekke = null;

  // ---------- Platformene ----------
  const gruppe = new THREE.Group();
  gruppe.visible = false;
  scene.add(gruppe);
  const pladeMat = new THREE.MeshLambertMaterial({ color: 0x2c3440 });
  const soejleMat = new THREE.MeshLambertMaterial({ color: 0x1b2028 });
  const kantMat = {
    normal: new THREE.MeshBasicMaterial({ color: 0x39ff88, toneMapped: false }),
    cp: new THREE.MeshBasicMaterial({ color: 0x3ee8ff, toneMapped: false }),
    maal: new THREE.MeshBasicMaterial({ color: 0xffcc33, toneMapped: false }),
    flyt: new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false })
  };
  const TYK = 0.5; // pladernes tykkelse

  function boks(foraelder, mat, b, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(b, h, d), mat);
    m.position.set(x, y, z);
    foraelder.add(m);
    return m;
  }

  for (const p of ALLE) {
    if (p.bro || p.usynlig) continue; // broen og gelænderet findes allerede i hallen
    const g = new THREE.Group();
    g.position.set(p.x, p.top, p.z);
    gruppe.add(g);
    p.g = g;
    p.start = { x: p.x, z: p.z };
    boks(g, pladeMat, p.b, TYK, p.d, 0, -TYK / 2, 0);
    // Lysende kanter rundt om toppen
    const km = kantMat[p.type || "normal"];
    const t = 0.06;
    boks(g, km, p.b + t, t, t, 0, 0, p.d / 2);
    boks(g, km, p.b + t, t, t, 0, 0, -p.d / 2);
    boks(g, km, t, t, p.d + t, p.b / 2, 0, 0);
    boks(g, km, t, t, p.d + t, -p.b / 2, 0, 0);
    // Faste platforme står på en søjle ned til gulvet
    if (p.type !== "flyt") {
      const s = Math.min(0.5, p.b * 0.5, p.d * 0.5);
      boks(g, soejleMat, s, p.top - TYK, s, 0, -TYK - (p.top - TYK) / 2, 0);
    }
    // Checkpoint: en lysende ring, der står på platformen
    if (p.type === "cp") {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 8, 40), kantMat.cp);
      ring.position.y = 1.3;
      g.add(ring);
      p.ring = ring;
    }
    // Målet: en port i guld
    if (p.type === "maal") {
      boks(g, kantMat.maal, 0.25, 3.2, 0.25, -2.2, 1.6, 0);
      boks(g, kantMat.maal, 0.25, 3.2, 0.25, 2.2, 1.6, 0);
      boks(g, kantMat.maal, 4.65, 0.25, 0.25, 0, 3.2, 0);
      const lys = new THREE.PointLight(0xffcc33, 6, 12, 2);
      lys.position.y = 2;
      g.add(lys);
    }
  }

  // ---------- Hjælpere ----------
  const tidTekst = (s) => {
    const min = Math.floor(s / 60);
    const sek = s - min * 60;
    return `${min}:${sek.toFixed(1).padStart(4, "0")}`;
  };

  function tilCheckpoint() {
    const cp = cpNr > 0 ? CHECKPOINTS[cpNr - 1] : null;
    if (cp) genstart.set(cp.x, cp.top + OEJE_HOEJDE, cp.z);
    else genstart.set(0, BRO_HOEJDE + OEJE_HOEJDE, RUM_BAGVED - 3);
    kamera.position.copy(genstart);
    fart.set(0, 0);
    fartY = 0;
    under = null;
  }

  // Knivene på tasterne 1-5 i stedet for våbnene (sættes tilbage, når man spiller noget andet)
  function brugKnive() {
    if (gemteTaster) return;
    gemteTaster = VAABEN_TASTER.splice(0, VAABEN_TASTER.length, ...KNIV_RAEKKE.map((n, i) => [String(i + 1), n]));
    gemtRaekke = VAABEN_RAEKKE.splice(0, VAABEN_RAEKKE.length, ...KNIV_RAEKKE);
    $("vaabenBar").innerHTML = "";
  }
  function brugVaaben() {
    if (!gemteTaster) return;
    VAABEN_TASTER.splice(0, VAABEN_TASTER.length, ...gemteTaster);
    VAABEN_RAEKKE.splice(0, VAABEN_RAEKKE.length, ...gemtRaekke);
    gemteTaster = gemtRaekke = null;
    $("vaabenBar").innerHTML = "";
  }

  // R: tilbage til checkpointet (hvis man sidder fast eller vil prøve igen)
  addEventListener("keydown", (e) => {
    if (e.code === "KeyR" && tilstand === "parkour" && spiller && laast && !faerdig) { fald++; tilCheckpoint(); }
  });

  TILSTANDE.parkour = {
    tavleFarve: "#39ff88",

    // Hvor man må være, og hvor gulvet er lige under en. Platforme, man går ind i fra siden, skubber en ud igen.
    graenser() {
      const p = kamera.position;
      const fod = p.y - OEJE_HOEJDE;
      let gulv = -100;
      under = null;
      for (const b of ALLE) {
        const top = b.top, bund = b.top - (b.hoejde || TYK);
        const dx = Math.abs(p.x - b.x) - b.b / 2;
        const dz = Math.abs(p.z - b.z) - b.d / 2;
        if (top <= fod + TRIN) {
          // Man står på den, hvis fødderne er over pladen (lidt ud over kanten er ok)
          if (dx < STAA_KANT && dz < STAA_KANT && top + OEJE_HOEJDE > gulv) { gulv = top + OEJE_HOEJDE; under = b; }
        } else if (dx < RADIUS && dz < RADIUS && bund < p.y + 0.15) {
          // Man går ind i siden af den: skub ud ad den korteste vej
          if (dx > dz) p.x = b.x + Math.sign(p.x - b.x || 1) * (b.b / 2 + RADIUS);
          else p.z = b.z + Math.sign(p.z - b.z || 1) * (b.d / 2 + RADIUS);
        }
      }
      return { minX: -RUM_BREDDE / 2 + 1.5, maxX: RUM_BREDDE / 2 - 1.5, minZ: RUM_FORAN + 1.5, maxZ: RUM_BAGVED - RADIUS, gulv };
    },

    start() {
      saetFarver(FARVER);
      gruppe.visible = true;
      brugKnive();
      skiftVaaben(valgt);
      tid = 0; fald = 0; cpNr = 0; faerdig = false; nyRekord = false; tavleUr = 0;
      for (const p of BANE) if (p.ring) p.ring.material = kantMat.cp;
      tilCheckpoint();
      $("parkourTid").textContent = tidTekst(0);
      $("parkourInfo").textContent = `CHECKPOINT 0/${CHECKPOINTS.length}`;
    },

    opdater(dt, klar) {
      valgt = vaabenNavn;
      const nu = performance.now() / 1000;

      // Platformene der kører frem og tilbage. Står man på en, kører man med.
      for (const p of BANE) {
        if (p.type !== "flyt") continue;
        const t = (Math.sin(nu * p.fart * 2) + 1) / 2;
        const ny = p.fra + (p.til - p.fra) * t;
        const flyttet = ny - p[p.akse];
        p[p.akse] = ny;
        p.g.position[p.akse] = ny;
        if (under === p && paaJorden) kamera.position[p.akse] += flyttet;
      }
      for (const p of CHECKPOINTS) p.ring.rotation.y += dt * 0.8;

      if (!klar || faerdig) return;
      tid += dt;

      // Faldet ned?
      if (kamera.position.y < FALD_GRAENSE) {
        fald++;
        tilCheckpoint();
        visBesked("Try again!");
        tone(180, 0.3, 0.2, "sawtooth", 90);
      }

      // Checkpoint og mål
      if (under && paaJorden) {
        const i = CHECKPOINTS.indexOf(under);
        if (i >= 0 && i + 1 > cpNr) {
          cpNr = i + 1;
          under.ring.material = kantMat.maal;
          visBesked(`Checkpoint ${cpNr}/${CHECKPOINTS.length}`);
          tone(660, 0.12, 0.15, "triangle"); tone(990, 0.2, 0.15, "triangle", 990, 0.1);
          $("parkourInfo").textContent = `CHECKPOINT ${cpNr}/${CHECKPOINTS.length}`;
        }
        if (under.type === "maal") {
          faerdig = true;
          nyRekord = !rekord || tid < rekord;
          if (nyRekord) { rekord = tid; localStorage.setItem("aimParkourRekord", tid.toFixed(2)); }
          tone(523, 0.15, 0.2, "triangle"); tone(659, 0.15, 0.2, "triangle", 659, 0.12); tone(784, 0.4, 0.2, "triangle", 784, 0.24);
          tegnTavle(0, 0, 0);
          setTimeout(slut, 900);
          return;
        }
      }

      $("parkourTid").textContent = tidTekst(tid);
      tavleUr -= dt;
      if (tavleUr <= 0) { tavleUr = 0.1; tegnTavle(0, 0, 0); }
    },

    tavle(c) {
      c.textAlign = "center";
      c.font = "600 40px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#9aa4ae";
      c.fillText("PARKOUR  ·  TIME", 320, 78);
      c.fillText("CHECKPOINT", 822, 78);
      c.font = "700 190px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = faerdig ? "#ffcc33" : "#ffffff";
      c.fillText(tidTekst(tid), 320, 280);
      c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#9aa4ae";
      c.fillText(rekord ? `BEST ${tidTekst(rekord)}  ·  FALLS ${fald}` : `FALLS ${fald}`, 320, 350);
      c.font = "700 190px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#39ff88";
      c.fillText(`${cpNr}/${CHECKPOINTS.length}`, 822, 280);
      c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#ffcc33";
      c.fillText(V.navn.toUpperCase(), 822, 350);
    },

    resultat() {
      const k = !faerdig ? null : tid < 45 ? "S" : tid < 60 ? "A" : tid < 80 ? "B" : tid < 110 ? "C" : "D";
      return {
        titel: faerdig ? "You made it!" : "Parkour",
        karakter: k,
        nyRekord,
        raekker: [
          ["Time", faerdig ? tidTekst(tid) : "Not finished"],
          ["Checkpoints", `${cpNr}/${CHECKPOINTS.length}`],
          ["Falls", fald],
          ["Your best", rekord ? tidTekst(rekord) : "–"]
        ]
      };
    },

    rydOp() {
      gruppe.visible = false;
      brugVaaben();
      for (const p of BANE) if (p.type === "flyt") { p.x = p.start.x; p.z = p.start.z; p.g.position.set(p.x, p.top, p.z); }
    },

    visRekord() {
      $("parkourRekord").textContent = rekord ? tidTekst(rekord) : "–";
    }
  };
})();
