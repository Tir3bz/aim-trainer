// Zombie-mode: man står nede på gulvet i den store hal, og zombier kommer gående efter en i bølger.
// Skyd dem, før de når hen til dig. Hovedskud gør ekstra skade. Man har 100 liv.
// Bruger tingene fra spil.js, så den skal hentes efter spil.js.

(() => {
  // ---------- Tal: ret dem, som du vil ----------
  const ZOMBIE_LIV = 100;       // liv i bølge 1 (de får lidt mere for hver bølge)
  const SKADE_PAA_DIG = 12;     // hvor meget et slag fra en zombie tager
  const SLAG_HVER = 0.9;        // sekunder mellem slagene
  const MAKS_PAA_EN_GANG = 14;  // flere zombier end det er der ikke på én gang
  const HOVED_GANGE = 3;        // hovedskud gør så mange gange mere skade (AK: 1 hovedskud dræber i bølge 1)
  const BEN_GANGE = 0.75;

  const KANT = 1.6; // så tæt på væggene man kan gå
  const START = new THREE.Vector3(0, OEJE_HOEJDE, 10);
  const FARVER = { vaeg: 0x6c7766, gulv: 0x8a8676, loft: 0x161815, stribe: 0xff2a2a, gelaender: 0x8a8f80, lampe: 0xffc890, baggrund: 0x0b0d0b };

  let rekordBoelge = +localStorage.getItem("aimZombieRekord") || 0;
  const zombier = [];
  let boelge = 0, tilSpawn = 0, spawnUr = 0, pause = 0, liv = 100, drab = 0, hovedDrab = 0, stoenneUr = 2, hjerteUr = 0;
  let hudFoer = "";

  // ---------- Udseende ----------
  const hudMat = new THREE.MeshStandardMaterial({ color: 0x7f9a5c, roughness: 0.85 });
  const tojMat = new THREE.MeshStandardMaterial({ color: 0x4a4f3e, roughness: 0.95 });
  const bukseMat = new THREE.MeshStandardMaterial({ color: 0x2b3140, roughness: 0.95 });
  const oejeMat = new THREE.MeshBasicMaterial({ color: 0xff2020, toneMapped: false });
  const mundMat = new THREE.MeshBasicMaterial({ color: 0x1a0a08 });
  const blodMat = new THREE.MeshStandardMaterial({ color: 0x6a1010, roughness: 0.9 });
  const hvid = new THREE.Color(0xffffff);

  // Alle zombier deler de samme kasse-former (én pr. størrelse). Før fik hver zombie sine egne,
  // og øjne, mund og sår blev aldrig ryddet op igen.
  const former = {};
  const form = (b, h, d) => former[`${b}|${h}|${d}`] || (former[`${b}|${h}|${d}`] = new THREE.BoxGeometry(b, h, d));
  // Hjælpe-vektorer der genbruges hvert billede, i stedet for at lave nye
  const spillerPos = new THREE.Vector3(), mod = new THREE.Vector3(), fra = new THREE.Vector3();

  function lavZombie() {
    const z = new THREE.Group();
    const dele = [];
    // En kropsdel man kan skyde på. Den får sit eget materiale, så den kan blinke hvid, når den bliver ramt.
    const del = (foraelder, mat, b, h, d, x, y, zz, navn) => {
      const m = new THREE.Mesh(form(b, h, d), mat.clone());
      m.position.set(x, y, zz);
      m.castShadow = true;
      m.userData = { zombie: z, del: navn, farve: mat.color.clone() };
      foraelder.add(m);
      dele.push(m);
      return m;
    };
    // Ben med led i hoften, så de kan gå
    const ben = [-0.14, 0.14].map((x) => {
      const led = new THREE.Group();
      led.position.set(x, 0.9, 0);
      z.add(led);
      del(led, bukseMat, 0.21, 0.88, 0.23, 0, -0.44, 0, "ben");
      return led;
    });
    del(z, tojMat, 0.56, 0.72, 0.32, 0, 1.26, 0, "krop");
    const flaenge = new THREE.Mesh(form(0.2, 0.18, 0.02), blodMat); // et blodigt hul i trøjen
    flaenge.position.set(0.1, 1.2, 0.165);
    z.add(flaenge);
    // Armene strakt frem, som zombier gør
    const arme = [-0.37, 0.37].map((x) => {
      const led = new THREE.Group();
      led.position.set(x, 1.54, 0);
      led.rotation.x = -1.35;
      z.add(led);
      del(led, hudMat, 0.14, 0.64, 0.14, 0, -0.32, 0, "krop");
      return led;
    });
    del(z, hudMat, 0.31, 0.33, 0.31, 0, 1.8, 0, "hoved");
    for (const x of [-0.075, 0.075]) {
      const oeje = new THREE.Mesh(form(0.06, 0.04, 0.02), oejeMat);
      oeje.position.set(x, 1.84, 0.16);
      z.add(oeje);
    }
    const mund = new THREE.Mesh(form(0.14, 0.05, 0.02), mundMat);
    mund.position.set(0, 1.72, 0.16);
    z.add(mund);

    const fart = Math.min(1.3 + boelge * 0.18, 3.4) * (0.85 + Math.random() * 0.3);
    z.userData = { liv: ZOMBIE_LIV + (boelge - 1) * 10, dele, ben, arme, fart, fase: Math.random() * 6, doer: 0, slag: 0 };

    // Kommer ind fra forvæggen eller siderne, langt fra spilleren
    const halvB = RUM_BREDDE / 2;
    for (let forsoeg = 0; forsoeg < 30; forsoeg++) {
      const side = Math.random();
      const x = side < 0.5 ? (Math.random() - 0.5) * (RUM_BREDDE - 6) : Math.sign(side - 0.75) * (halvB - 2.5);
      const zz = side < 0.5 ? RUM_FORAN + 2.5 : RUM_FORAN + 3 + Math.random() * 18;
      z.position.set(x, 0, zz);
      if (z.position.distanceTo(new THREE.Vector3(kamera.position.x, 0, kamera.position.z)) > 14) break;
    }
    scene.add(z);
    zombier.push(z);
    skydbart.push(...dele);
  }

  function fjernZombie(z) {
    scene.remove(z);
    zombier.splice(zombier.indexOf(z), 1);
    for (const d of z.userData.dele) {
      const i = skydbart.indexOf(d);
      if (i >= 0) skydbart.splice(i, 1);
      d.material.dispose(); // formen deles af alle zombier, så den bliver
    }
  }

  // ---------- Lyde ----------
  const zLyd = {
    stoen: () => tone(70 + Math.random() * 40, 0.7, 0.12, "sawtooth", 50),
    slag: () => { stoej(0.12, 400, 0.6); tone(120, 0.15, 0.35, "square", 60); },
    doed: () => { tone(160, 0.4, 0.2, "sawtooth", 40); stoej(0.2, 500, 0.3); }
  };

  // ---------- HUD: liv og bølge ----------
  function opdaterZombieHud() {
    const nu = `${Math.ceil(liv)}|${boelge}|${drab}`;
    if (nu === hudFoer) return;
    hudFoer = nu;
    $("livFyld").style.width = Math.max(0, liv) + "%";
    $("livTal").textContent = Math.max(0, Math.ceil(liv));
    $("livBoks").classList.toggle("lav", liv <= 30);
    $("zombieInfo").textContent = `WAVE ${boelge}  ·  ${drab} KILLS`;
    tegnTavle(0, drab, praecision());
  }

  function bliverSlaaet() {
    liv -= SKADE_PAA_DIG;
    zLyd.slag();
    ryk += 0.04;
    const b = $("skadeBlink");
    b.classList.remove("vis");
    void b.offsetWidth;
    b.classList.add("vis");
    if (liv <= 0) slut();
  }

  // En zombie tager skade: blinker hvidt, bløder, viser skadetal, og dør måske
  function skadZombie(z, maengde, del, punkt, traeffet) {
    const u = z.userData;
    u.liv -= maengde;
    if (traeffet) traeffet.material.color.copy(hvid);
    else for (const d of u.dele) d.material.color.copy(hvid);
    streak++;
    bedsteStreak = Math.max(bedsteStreak, streak);
    visTraef();
    if (typeof blod === "function") blod(punkt);
    if (typeof visSkadeTal === "function") visSkadeTal(punkt, Math.round(maengde), del === "hoved");
    if (u.liv <= 0) {
      u.doer = 1.2;
      drab++;
      point = drab;
      if (del === "hoved") { hovedDrab++; visBesked("HEADSHOT"); }
      else visBesked("KILL");
      zLyd.doed();
      if (typeof killFeed === "function") killFeed(V.navn, del === "hoved");
      if (streak >= 3) visStreak();
    } else {
      lyd.ramt(0);
    }
  }

  // ---------- Selve tilstanden ----------
  TILSTANDE.zombie = {
    tavleFarve: "#ff2a2a",

    graenser: () => ({
      minX: -RUM_BREDDE / 2 + KANT, maxX: RUM_BREDDE / 2 - KANT,
      minZ: RUM_FORAN + KANT, maxZ: RUM_BAGVED - KANT, gulv: OEJE_HOEJDE
    }),

    start() {
      saetFarver(FARVER);
      skiftVaaben("ak");
      kamera.position.copy(START);
      kamera.rotation.set(0, 0, 0);
      boelge = 0; tilSpawn = 0; spawnUr = 0; pause = 0.5; liv = 100; drab = 0; hovedDrab = 0;
      hudFoer = "";
      opdaterZombieHud();
    },

    opdater(dt, klar) {
      if (!klar) return;
      spillerPos.set(kamera.position.x, 0, kamera.position.z);

      // Ny bølge, når alle er døde
      const levende = zombier.filter((z) => z.userData.doer === 0).length;
      if (tilSpawn === 0 && levende === 0) {
        if (pause <= 0) pause = boelge === 0 ? 0.5 : 3;
        pause -= dt;
        if (pause <= 0) {
          boelge++;
          tilSpawn = 4 + boelge * 3;
          visBesked(`WAVE ${boelge}`);
          lyd.taeller(true);
        }
      }
      // Zombierne kommer ind lidt efter lidt
      spawnUr -= dt;
      if (tilSpawn > 0 && spawnUr <= 0 && levende < MAKS_PAA_EN_GANG) {
        lavZombie();
        tilSpawn--;
        spawnUr = Math.max(0.35, 1 - boelge * 0.05);
      }

      // Hjertet banker, når man har lidt liv tilbage
      if (liv <= 30) {
        hjerteUr -= dt;
        if (hjerteUr <= 0) { tone(62, 0.12, 0.4, "sine", 45); tone(55, 0.1, 0.32, "sine", 40, 0.18); hjerteUr = 0.85; }
      }

      // Stønnen en gang imellem
      stoenneUr -= dt;
      if (stoenneUr <= 0 && levende > 0) { zLyd.stoen(); stoenneUr = 1.5 + Math.random() * 2.5; }

      for (const z of [...zombier]) {
        const u = z.userData;
        if (u.doer > 0) {
          // Falder bagover og synker ned i gulvet
          u.doer -= dt;
          z.rotation.x = Math.max(-Math.PI / 2, z.rotation.x - dt * 5);
          if (u.doer < 0.6) z.position.y -= dt * 0.8;
          if (u.doer <= 0) fjernZombie(z);
          continue;
        }
        // Gå hen mod spilleren
        mod.copy(spillerPos).sub(z.position);
        const afstand = mod.length();
        mod.normalize();
        // Skub lidt væk fra de andre, så de ikke går oven i hinanden
        for (const anden of zombier) {
          if (anden === z || anden.userData.doer > 0) continue;
          fra.copy(z.position).sub(anden.position);
          const l = fra.length();
          if (l < 0.9 && l > 0.001) mod.addScaledVector(fra.normalize(), (0.9 - l) * 2);
        }
        if (afstand > 1.05) {
          z.position.x += mod.x * u.fart * dt;
          z.position.z += mod.z * u.fart * dt;
        }
        z.lookAt(kamera.position.x, 0, kamera.position.z);

        // Gang: benene svinger, armene vipper, kroppen vugger
        u.fase += dt * u.fart * 3;
        u.ben[0].rotation.x = Math.sin(u.fase) * 0.6;
        u.ben[1].rotation.x = -Math.sin(u.fase) * 0.6;
        u.arme[0].rotation.x = -1.35 + Math.sin(u.fase * 0.5) * 0.15;
        u.arme[1].rotation.x = -1.35 - Math.sin(u.fase * 0.5) * 0.15;
        z.rotation.z = Math.sin(u.fase * 0.5) * 0.06;

        // Slår, når den er helt henne ved en
        u.slag -= dt;
        if (afstand < 1.25 && u.slag <= 0) { u.slag = SLAG_HVER; bliverSlaaet(); }

        // Den hvide blink-farve går væk igen
        for (const d of u.dele) d.material.color.lerp(d.userData.farve, Math.min(1, dt * 12));
      }
      opdaterZombieHud();
    },

    // Ramte skuddet en zombie?
    ramt(ramt) {
      const u = ramt.object.userData;
      if (!u.zombie) return false;
      const z = u.zombie;
      if (z.userData.doer > 0) return true;
      const gange = u.del === "hoved" ? HOVED_GANGE : u.del === "ben" ? BEN_GANGE : 1;
      skadZombie(z, V.skade * gange, u.del, ramt.point, ramt.object);
      return true;
    },

    // Katanaen: rammer alle zombier inden for rækkevidde foran en
    naerkamp(fra, retning, raekkevidde, minCos, skade) {
      let ramte = 0;
      for (const z of zombier) {
        if (z.userData.doer > 0) continue;
        const midt = z.position.clone();
        midt.y = 1.2;
        const til = midt.clone().sub(fra);
        til.y *= 0.3; // højden betyder ikke så meget for et hug
        if (til.length() <= raekkevidde + 0.4 && til.normalize().dot(retning) >= minCos - 0.15) {
          skadZombie(z, skade, "krop", midt, null);
          // Hugget skubber zombien lidt tilbage
          const skub = z.position.clone().sub(fra);
          skub.y = 0;
          z.position.addScaledVector(skub.normalize(), 0.8);
          ramte++;
        }
      }
      return ramte;
    },

    tavle(c) {
      c.textAlign = "center";
      c.font = "600 40px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#9aa4ae";
      c.fillText("ZOMBIES  ·  WAVE", 320, 78);
      c.fillText("KILLS", 822, 78);
      c.font = "700 230px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#ff4a4a";
      c.fillText(String(boelge), 320, 300);
      c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#9aa4ae";
      c.fillText(`BEST WAVE ${Math.max(rekordBoelge, boelge)}`, 320, 350);
      c.font = "700 190px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#ffffff";
      c.fillText(String(drab), 822, 280);
      c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = liv <= 30 ? "#ff5050" : "#ffcc33";
      c.fillText(`HP ${Math.max(0, Math.ceil(liv))}`, 822, 350);
    },

    resultat() {
      const nyRekord = boelge > rekordBoelge;
      if (nyRekord) { rekordBoelge = boelge; localStorage.setItem("aimZombieRekord", boelge); }
      return {
        titel: liv <= 0 ? "The zombies got you!" : "Round over",
        karakter: boelge >= 10 ? "S" : boelge >= 7 ? "A" : boelge >= 5 ? "B" : boelge >= 3 ? "C" : "D",
        nyRekord,
        raekker: [["Wave reached", boelge], ["Kills", drab], ["Headshot kills", hovedDrab], ["Accuracy", praecision() + "%"], ["Best streak", bedsteStreak], ["Best wave", rekordBoelge]]
      };
    },

    rydOp() {
      while (zombier.length) fjernZombie(zombier[0]);
    },

    visRekord() {
      $("zombieRekord").textContent = rekordBoelge;
    }
  };
})();

// Vis zombie-rekorden på startmenuen med det samme
TILSTANDE.zombie.visRekord();
