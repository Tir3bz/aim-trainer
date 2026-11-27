// Sigt ned ad løbet med M4'en i story mode: hold højre museknap nede.
// Våbnet glider ind i midten, så man kigger gennem rødpunktsigtet, kameraet zoomer lidt ind,
// musen bliver lidt langsommere, og våbnet vugger mindre. Slip knappen, så glider det tilbage.
// Bruger tingene fra spil.js, vaaben.js og m4.js, så den skal hentes efter dem.

const M4_ZOOM = 1.8;                                   // hvor meget der zoomes ind
const M4_PRIK = new THREE.Vector3(0, 0.073, -0.05);    // rødpunktsigtets prik på M4-modellen
const M4_SIGTE_Z = -0.45;                              // hvor langt fremme våbnet er, når man sigter
let m4Sigte = 0;          // 0 = hofte, 1 = sigter helt
let m4SigteHold = false;  // holder man højre knap nede?
let m4SigteVar = false;

// M4 har nu et rigtigt sniper-scope (zoom i m4.js), så dette sigte bruges kun, hvis M4 ikke har zoom
const kanSigteM4 = () => tilstand === "story" && VAABEN.m4 && V === VAABEN.m4 && !V.zoom;

document.addEventListener("mousedown", (e) => { if (e.button === 2 && laast && kanSigteM4()) m4SigteHold = true; });
document.addEventListener("mouseup", (e) => { if (e.button === 2) m4SigteHold = false; });
document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement) m4SigteHold = false; });
VED_SKIFT.push(() => { m4SigteHold = false; });

OPDATERINGER.push((dt, iGang) => {
  const maal = m4SigteHold && iGang && kanSigteM4() && genlader === 0 ? 1 : 0;
  m4Sigte += (maal - m4Sigte) * Math.min(1, dt * 14);
  if (m4Sigte < 0.002 && maal === 0) {
    m4Sigte = 0;
    if (m4SigteVar) { // lige holdt op med at sigte: alt tilbage til normalt
      m4SigteVar = false;
      if (!zoomet) { kamera.fov = 75; kamera.updateProjectionMatrix(); sensFaktor = 1; }
      document.body.classList.remove("m4sigte");
    }
    return;
  }
  m4SigteVar = true;
  const e = m4Sigte * m4Sigte * (3 - 2 * m4Sigte);
  const z = 1 + (M4_ZOOM - 1) * e;
  kamera.fov = 75 / z;
  kamera.updateProjectionMatrix();
  sensFaktor = 1 / (1 + (M4_ZOOM - 1) * 0.6 * e);
  // Våbnet ind i midten, så prikken i sigtet ligger lige på sigtekornet
  vaaben.position.x += (-M4_PRIK.x - vaaben.position.x) * e;
  vaaben.position.y += (-M4_PRIK.y - vaaben.position.y) * e;
  vaaben.position.z += (M4_SIGTE_Z - vaaben.position.z) * e;
  vaaben.rotation.x *= 1 - e * 0.85;
  vaaben.rotation.y *= 1 - e * 0.85;
  vaaben.rotation.z *= 1 - e;
  document.body.classList.toggle("m4sigte", e > 0.6);
});
