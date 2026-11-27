// Orb'en i story mode: den ligger på tast 5 (M4'eren på 1), og hvert klik med venstre museknap
// skifter billedet i kuglen til det næste af alle projektets billeder. I story mode bliver kuglen i hånden (den kastes ikke).
// Man har den IKKE fra starten: vennen kaster den til en i gyden, når han falder (story.js), og så samler man den op.
// Bruger spil.js, knive.js og billeder/*.js, og skal hentes FØR story.js: story.js stopper alle tal-taster
// i story mode, så vores tast-lytter skal være registreret før dens.
(() => {
  if (typeof KNIVE === "undefined" || !KNIVE.perle) return;

  // Alle billederne i projektet (de der findes): perle-billederne er der i forvejen, resten kommer med her
  KNIVE.perle.tilfoejBilleder([
    typeof TIGER_BILLEDE !== "undefined" && TIGER_BILLEDE,
    typeof FYREN_BILLEDE !== "undefined" && FYREN_BILLEDE,
    typeof TIGEREN_BILLEDE !== "undefined" && TIGEREN_BILLEDE,
    typeof STAERK_BILLEDE !== "undefined" && STAERK_BILLEDE
  ]);

  const iStory = () => tilstand === "story" && spiller;

  // ---------- Tip, når man samler den op ----------
  const stil = document.createElement("style");
  stil.textContent = `
    .orb-tip { position: fixed; left: 50%; top: 62%; z-index: 6; translate: -50% 0; pointer-events: none; text-align: center;
      padding: 12px 22px; border-radius: 12px; background: rgba(14,20,27,0.72); border: 1px solid rgba(255,154,224,0.45);
      box-shadow: 0 0 30px rgba(255,120,220,0.25); backdrop-filter: blur(6px);
      font: 600 0.95rem Bahnschrift, "Segoe UI", sans-serif; letter-spacing: 0.06em; color: #e8eef2;
      opacity: 0; scale: 0.9; transition: opacity 0.35s, scale 0.35s cubic-bezier(.2,1.4,.4,1); }
    .orb-tip.vis { opacity: 1; scale: 1; }
    .orb-tip b { display: block; font-size: 1.35rem; letter-spacing: 0.14em; color: #ffb3ec; text-shadow: 0 0 14px rgba(255,120,220,0.7); margin-bottom: 4px; }
    .orb-tip kbd { font-size: 0.8rem; }
  `;
  document.head.appendChild(stil);
  const tip = document.createElement("div");
  tip.className = "orb-tip";
  tip.innerHTML = "<b>ORB PICKED UP</b>Hold it to run faster · <kbd>Click</kbd> to see the pictures · <kbd>5</kbd> Orb, <kbd>1</kbd> M4";
  document.body.appendChild(tip);
  let tipUr = 0;

  function opdaterSlot() {
    const el = document.querySelector('.story-vaaben [data-v="perle"]');
    if (el) el.style.display = storyOrb.har ? "" : "none";
  }

  // story.js bruger den her: mist() når story starter, giv() når man samler den op (eller springer et kapitel frem)
  window.storyOrb = {
    har: false,
    mist() {
      this.har = false;
      if (vaabenNavn === "perle") skiftVaaben("m4");
      tip.classList.remove("vis");
      opdaterSlot();
    },
    giv(visTip) {
      this.har = true;
      opdaterSlot();
      if (!visTip) return;
      skiftVaaben("perle");
      KNIVE.perle.puls = 1;
      tip.classList.add("vis");
      clearTimeout(tipUr);
      tipUr = setTimeout(() => tip.classList.remove("vis"), 5000);
    },
    // Kuglen, som den ser ud på jorden: billedet inde i et skinnende glas med en glød om
    lavKugle() {
      const g = new THREE.Group();
      const billede = new THREE.Sprite(new THREE.SpriteMaterial({ map: KNIVE.perle.tex, transparent: true, toneMapped: false }));
      billede.scale.setScalar(0.42);
      const glas = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff4fb, roughness: 0.05, transparent: true, opacity: 0.3, emissive: 0xff9ae0, emissiveIntensity: 0.8, depthWrite: false }));
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const gloed = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: 0xff8ae0, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      gloed.scale.setScalar(1.6);
      g.add(billede, glas, gloed);
      g.userData.gloed = gloed;
      return g;
    }
  };

  // 1 = M4, 5 = Orb (kun når man har samlet den op). story.js blokerer bagefter alle tal-taster i story mode, så vi skifter selv her.
  addEventListener("keydown", (e) => {
    if (!iStory()) return;
    if ((e.code === "Digit5" || e.code === "Numpad5") && storyOrb.har) skiftVaaben("perle");
    else if (e.code === "Digit1" || e.code === "Numpad1") skiftVaaben("m4");
  }, true);

  // I story mode kastes kuglen ikke: klikket skifter billede i stedet
  const gammelHug = hug;
  hug = function () {
    if (iStory() && vaabenNavn === "perle") { nedkoeling = 0.1; return; }
    return gammelHug();
  };

  // Hvert tryk på venstre museknap = næste billede
  document.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || !laast || !iStory() || vaabenNavn !== "perle") return;
    KNIVE.perle.naesteBillede();
    tone(880 + Math.random() * 220, 0.18, 0.06, "sine", 1760);
  });

  // Står man i en anden mode, bliver slotten vist igen næste gang story starter (mist() skjuler den)
  addEventListener("load", opdaterSlot);
})();
