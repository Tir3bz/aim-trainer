// Menuen (tryk M mens man spiller): hop til et challenge-level, eller skift til zombie, free aim eller parkour.
// Bruger tingene fra spil.js (level, tilstand, nyRunde, gaaIgennemPortal, fangMus, visSkaerm osv.), så den skal hentes efter spil.js.

// ---------- Kortene: navn, tekst og farve ----------
const LEVELS = [
  { n: 1, navn: "Orange orbs", tekst: "AK-47", farve: "#ff7a1a" },
  { n: 2, navn: "Purple faces", tekst: "Pistol", farve: "#c06bff" },
  { n: 3, navn: "Flying tigers", tekst: "Banana gun", farve: "#ffd21f" },
  { n: 4, navn: "Slime wall", tekst: "M4", farve: "#ff7ad9" }
];
// Rekorden hentes fra kortet på startskærmen, så den altid er den samme
const MODES = [
  { tilstand: "zombie", navn: "Zombie", tekst: "Survive the waves", farve: "#ff2a2a", rekord: "zombieRekord", foer: "Best: wave " },
  { tilstand: "fri", navn: "Free Aim", tekst: "All 7 weapons, no timer", farve: "#3ee8ff" },
  { tilstand: "parkour", navn: "Parkour", tekst: "Reach the gold gate", farve: "#39ff88", rekord: "parkourRekord", foer: "Best: " },
  { tilstand: "story", navn: "Story", tekst: "The Tiger Man", farve: "#ff9a1f" }
];
const MODE_NAVNE = { challenge: "Challenge", zombie: "Zombie", fri: "Free Aim", parkour: "Parkour", story: "Story" };

skaerme.levelMenu = $("levelMenu");

function lavKort(liste, stor, tekst, farve, klik) {
  const knap = document.createElement("button");
  knap.className = "level-kort";
  knap.style.setProperty("--lf", farve);
  knap.innerHTML = "<b></b><span class='level-navn'></span><span class='level-vaaben'></span>";
  knap.children[0].textContent = stor;
  knap.children[1].textContent = tekst;
  knap.onclick = klik;
  liste.appendChild(knap);
  return knap;
}

const levelKort = $("levelKort");
for (const l of LEVELS) {
  const k = lavKort(levelKort, l.n, l.navn, l.farve, () => hopTilLevel(l.n));
  k.dataset.level = l.n;
  k.children[2].textContent = l.tekst;
}
const modeKort = $("modeKort");
for (const m of MODES) {
  const k = lavKort(modeKort, m.navn.slice(0, 1), m.navn, m.farve, () => skiftMode(m.tilstand));
  k.dataset.tilstandKort = m.tilstand;
  k.classList.add("mode-kort");
}

// Teksten på kortene og "now"-mærket opdateres, hver gang menuen åbnes
function opdaterMenu() {
  for (const k of levelKort.children) k.classList.toggle("valgt", tilstand === "challenge" && Number(k.dataset.level) === level);
  for (const k of modeKort.children) {
    const m = MODES.find((x) => x.tilstand === k.dataset.tilstandKort);
    k.classList.toggle("valgt", tilstand === m.tilstand);
    const r = m.rekord && $(m.rekord);
    k.children[2].textContent = r ? m.foer + r.textContent : m.tekst;
  }
  $("menuNu").textContent = MODE_NAVNE[tilstand] + (tilstand === "challenge" ? " · Level " + level : "");
}

let levelMenuAaben = false;

function aabnLevelMenu() {
  opdaterMenu();
  levelMenuAaben = true;
  if (laast) document.exitPointerLock(); // når musen slippes, viser vi menuen (se nedenfor)
  else visSkaerm("levelMenu");
}

// Spil.js viser pause-skærmen, når musen slippes. Er det M, der slap den, viser vi menuen i stedet.
document.addEventListener("pointerlockchange", () => {
  if (laast) { levelMenuAaben = false; return; }
  if (levelMenuAaben && spiller) visSkaerm("levelMenu");
});

// Hop til et challenge-level: det virker ligesom at gå gennem en portal (ny tid, nye mål, levelets våben)
function hopTilLevel(n) {
  if (tilstand !== "challenge") { tilstand = "challenge"; nyRunde(); } // fra en anden mode: start challenge først
  level = n - 1;      // gaaIgennemPortal går ét level frem
  gaaIgennemPortal();
  fangMus();          // og så er man inde i spillet igen
}

// Skift til en anden mode: en helt ny runde (ligesom at vælge den på startskærmen)
function skiftMode(navn) {
  tilstand = navn;
  nyRunde();
}

addEventListener("keydown", (e) => {
  if (e.code !== "KeyM" || e.repeat || !spiller) return;
  if (levelMenuAaben && !laast) fangMus(); // M igen lukker menuen
  else aabnLevelMenu();
});

$("levelTilbageKnap").onclick = fangMus;
$("menuSlutKnap").onclick = slut;
