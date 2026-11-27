// Free aim: ingen tid, ingen portal. Stå på broen og skyd kugler med det våben, du har lyst til.
// Skift våben med tasterne 1-8 eller musehjulet. Tryk Esc og "End round", når du vil stoppe.
// Bruger tingene fra spil.js og vaaben.js, så den skal hentes efter dem.

(() => {
  const ANTAL = 5;      // kugler på én gang
  let tid = 0;          // hvor længe man har spillet
  let sidsteSekund = -1;
  let valgt = "ak";     // det våben man havde sidst (huskes til næste runde)

  TILSTANDE.fri = {
    tavleFarve: "#3ee8ff",

    start() {
      saetFarver(LEVEL_FARVER[1]);
      skiftVaaben(valgt);
      tid = 0;
      sidsteSekund = -1;
      for (let i = 0; i < ANTAL; i++) lavKugle();
    },

    opdater(dt, klar) {
      valgt = vaabenNavn;
      if (!klar) return;
      tid += dt;
      // Tavlen tegnes om hvert sekund (tiden), og når man rammer (det sker af sig selv)
      if (Math.floor(tid) !== sidsteSekund) {
        sidsteSekund = Math.floor(tid);
        tegnTavle(0, point, praecision());
      }
    },

    tavle(c) {
      c.textAlign = "center";
      c.font = "600 40px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#9aa4ae";
      c.fillText("FREE AIM  ·  WEAPON", 320, 78);
      c.fillText("HITS", 822, 78);
      // Våbnets navn: skriften bliver mindre, hvis navnet er langt, så det ikke går ind over stregen i midten
      const navn = V.navn.toUpperCase();
      let str = 130;
      c.font = `700 ${str}px Bahnschrift, 'Segoe UI', sans-serif`;
      while (c.measureText(navn).width > 540 && str > 60) {
        str -= 6;
        c.font = `700 ${str}px Bahnschrift, 'Segoe UI', sans-serif`;
      }
      c.fillStyle = "#ffffff";
      c.fillText(navn, 320, 210 + str * 0.35);
      c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#9aa4ae";
      const min = Math.floor(tid / 60), sek = Math.floor(tid % 60);
      c.fillText(`KEYS 1-8 OR WHEEL  ·  ${min}:${String(sek).padStart(2, "0")}`, 320, 350);
      c.font = "700 190px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#3ee8ff";
      c.fillText(String(point), 822, 280);
      c.font = "600 38px Bahnschrift, 'Segoe UI', sans-serif";
      c.fillStyle = "#ffcc33";
      c.fillText(`ACC ${praecision()}%`, 822, 350);
    },

    resultat() {
      const snit = reaktioner.length ? Math.round(reaktioner.reduce((a, b) => a + b, 0) / reaktioner.length) : 0;
      const min = Math.floor(tid / 60), sek = Math.floor(tid % 60);
      return {
        titel: "Free aim",
        karakter: null,
        nyRekord: false,
        raekker: [["Hits", point], ["Accuracy", praecision() + "%"], ["Best streak", bedsteStreak], ["Reaction time", snit + " ms"], ["Time played", `${min}:${String(sek).padStart(2, "0")}`]]
      };
    }
  };
})();
