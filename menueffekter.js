// Små ting der gør menuerne og skærmen mere levende:
// svævende lys-partikler bag menuerne, farvet spor på skyderne og et rødt skær i grafikken, når man bliver slået.

// ---------- Lys-partikler bag menuerne ----------
const menuLaerred = document.createElement("canvas");
menuLaerred.id = "menuPartikler";
document.body.appendChild(menuLaerred);
const menuG = menuLaerred.getContext("2d");
const MENU_FARVER = ["62,232,255", "255,122,26", "255,204,51", "57,255,136"];
const prikker = [];
function nyPrik(tilfaeldigY) {
  return {
    x: Math.random() * innerWidth,
    y: tilfaeldigY ? Math.random() * innerHeight : innerHeight + 10,
    r: 0.6 + Math.random() * 2.2,
    fart: 8 + Math.random() * 26,
    svaj: Math.random() * Math.PI * 2,
    farve: MENU_FARVER[Math.random() < 0.7 ? 0 : 1 + Math.floor(Math.random() * 3)],
    alfa: 0.15 + Math.random() * 0.5
  };
}
for (let i = 0; i < 70; i++) prikker.push(nyPrik(true));

function tilpasMenuLaerred() {
  const s = Math.min(devicePixelRatio || 1, 2);
  menuLaerred.width = innerWidth * s;
  menuLaerred.height = innerHeight * s;
  menuG.setTransform(s, 0, 0, s, 0, 0);
}
tilpasMenuLaerred();
addEventListener("resize", tilpasMenuLaerred);

let menuTid = performance.now();
function tegnMenuPartikler() {
  requestAnimationFrame(tegnMenuPartikler);
  const nu = performance.now();
  const dt = Math.min(0.05, (nu - menuTid) / 1000);
  menuTid = nu;
  // Kun når en menu er fremme (ikke mens man spiller)
  const menuFremme = [...document.querySelectorAll(".skaerm")].some((s) => !s.hidden);
  menuLaerred.classList.toggle("vis", menuFremme);
  if (!menuFremme) return;
  menuG.clearRect(0, 0, innerWidth, innerHeight);
  menuG.globalCompositeOperation = "lighter";
  for (let i = 0; i < prikker.length; i++) {
    const p = prikker[i];
    p.y -= p.fart * dt;
    p.svaj += dt * 0.8;
    p.x += Math.sin(p.svaj) * 8 * dt;
    if (p.y < -10) prikker[i] = nyPrik(false);
    const blink = 0.7 + Math.sin(p.svaj * 2.3) * 0.3;
    const grad = menuG.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
    grad.addColorStop(0, `rgba(${p.farve},${p.alfa * blink})`);
    grad.addColorStop(1, `rgba(${p.farve},0)`);
    menuG.fillStyle = grad;
    menuG.fillRect(p.x - p.r * 5, p.y - p.r * 5, p.r * 10, p.r * 10);
  }
  menuG.globalCompositeOperation = "source-over";
}
tegnMenuPartikler();

// ---------- Skyderne viser, hvor langt de er skruet op ----------
function fyldSkyder(input) {
  const min = +input.min || 0, max = +input.max || 100;
  input.style.setProperty("--fyld", ((input.value - min) / (max - min)) * 100 + "%");
}
document.querySelectorAll('.indst input[type="range"]').forEach((input) => {
  fyldSkyder(input);
  input.addEventListener("input", () => fyldSkyder(input));
});

// ---------- Rødt skær i kanten af billedet, når en zombie slår en ----------
const skadeEl = $("skadeBlink");
if (skadeEl) new MutationObserver(() => {
  if (skadeEl.classList.contains("vis") && typeof grafikRamt === "function") grafikRamt(1);
}).observe(skadeEl, { attributes: true, attributeFilter: ["class"] });
