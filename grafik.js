// Flottere grafik: efterbehandling (glød, filmfarver, vignet), lyskegler under lamperne,
// blankt gulv med refleksioner og skarpere, blødere skygger.
// Hele spillet tegnes først ind i et "lærred" med ekstra lysstyrke (HDR). Bagefter laves gløden ud fra de lyseste
// steder (lamper, neonstriber, mundingsglimt), og så lægges det hele sammen på skærmen med farver og vignet.
// Under Settings kan man vælge "Low" grafik, så tegnes spillet som før (til langsomme computere).
// Bruger tingene fra spil.js, så den skal hentes efter spil.js.

if (indst.grafik === undefined) { indst.grafik = "hoej"; gemIndst(); }

// ---------- Skarpere, blødere skygger ----------
loftLys.shadow.mapSize.set(4096, 4096);
loftLys.shadow.radius = 4;
loftLys.shadow.blurSamples = 16;
loftLys.shadow.normalBias = 0.02;
if (loftLys.shadow.map) { loftLys.shadow.map.dispose(); loftLys.shadow.map = null; }

// ---------- Efterbehandling ----------
const efter = (() => {
  const halv = THREE.HalfFloatType;
  const fuld = new THREE.Vector2();
  // Hovedlærredet: HDR, med kantudjævning (4x MSAA)
  const hdr = new THREE.WebGLRenderTarget(1, 1, { type: halv, samples: +(new URLSearchParams(location.search).get("ms") ?? 4) });
  // Gløden laves i 5 trin, hver halvt så stor som den forrige (så den kan brede sig langt uden at koste meget)
  const TRIN = 5;
  const glodA = [], glodB = [];
  for (let i = 0; i < TRIN; i++) {
    glodA.push(new THREE.WebGLRenderTarget(1, 1, { type: halv, depthBuffer: false }));
    glodB.push(new THREE.WebGLRenderTarget(1, 1, { type: halv, depthBuffer: false }));
  }

  // Én trekant der dækker hele skærmen
  const kamera2D = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const trekant = new THREE.BufferGeometry();
  trekant.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  trekant.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(trekant);
  quad.frustumCulled = false;
  const scene2D = new THREE.Scene();
  scene2D.add(quad);
  const VERT = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

  // 1) De lyse steder: alt over en tærskel slipper igennem (blødt, så der ikke er en hård kant)
  const lysPass = new THREE.ShaderMaterial({
    uniforms: { tKilde: { value: null }, taerskel: { value: 0.97 }, blod: { value: 0.5 } },
    vertexShader: VERT,
    fragmentShader: `
      uniform sampler2D tKilde; uniform float taerskel; uniform float blod; varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tKilde, vUv).rgb;
        float l = max(c.r, max(c.g, c.b));
        float k = clamp(l - taerskel + blod, 0.0, 2.0 * blod);
        k = k * k / (4.0 * blod + 1e-4);
        float v = max(k, l - taerskel) / max(l, 1e-4);
        gl_FragColor = vec4(min(c * v, vec3(30.0)), 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  // 2) Sløring: 9 punkter i én retning ad gangen (først vandret, så lodret)
  const slorPass = new THREE.ShaderMaterial({
    uniforms: { tKilde: { value: null }, retning: { value: new THREE.Vector2() } },
    vertexShader: VERT,
    fragmentShader: `
      uniform sampler2D tKilde; uniform vec2 retning; varying vec2 vUv;
      void main() {
        vec3 s = texture2D(tKilde, vUv).rgb * 0.2270270;
        s += texture2D(tKilde, vUv + retning * 1.3846154).rgb * 0.3162162;
        s += texture2D(tKilde, vUv - retning * 1.3846154).rgb * 0.3162162;
        s += texture2D(tKilde, vUv + retning * 3.2307692).rgb * 0.0702703;
        s += texture2D(tKilde, vUv - retning * 3.2307692).rgb * 0.0702703;
        gl_FragColor = vec4(s, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  // 3) Det hele sættes sammen: billede + glød, filmfarver (ACES), lidt farvetone, vignet, farvekant ude i hjørnerne og fin filmkorn
  const slutPass = new THREE.ShaderMaterial({
    uniforms: {
      tKilde: { value: null }, tGlod: { value: glodA.map((r) => r.texture) },
      glodStyrke: { value: 0.75 }, eksponering: { value: 1.12 }, tid: { value: 0 },
      vignet: { value: 0.32 }, ekstra: { value: new THREE.Vector3(0, 0, 0) }, oploes: { value: new THREE.Vector2(1, 1) }
    },
    vertexShader: VERT,
    fragmentShader: `
      uniform sampler2D tKilde; uniform sampler2D tGlod[${TRIN}];
      uniform float glodStyrke; uniform float eksponering; uniform float tid; uniform float vignet;
      uniform vec3 ekstra; uniform vec2 oploes; varying vec2 vUv;
      vec3 acesKurve(vec3 v) { vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
      vec3 aces(vec3 c) {
        const mat3 ind = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 ud = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        c *= eksponering / 0.6;
        c = ind * c; c = acesKurve(c); c = ud * c;
        return clamp(c, 0.0, 1.0);
      }
      vec3 tilSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec2 fraMidt = vUv - 0.5;
        float r2 = dot(fraMidt, fraMidt);
        // Farvekant (kromatisk aberration): kun ude ved kanten, og mere når man bliver ramt
        vec2 skub = fraMidt * (0.0025 + ekstra.y * 0.012) * r2 * 4.0;
        vec3 c;
        c.r = texture2D(tKilde, vUv + skub).r;
        c.g = texture2D(tKilde, vUv).g;
        c.b = texture2D(tKilde, vUv - skub).b;
        vec3 g = texture2D(tGlod[0], vUv).rgb * 1.0 + texture2D(tGlod[1], vUv).rgb * 0.9 + texture2D(tGlod[2], vUv).rgb * 0.75
               + texture2D(tGlod[3], vUv).rgb * 0.6 + texture2D(tGlod[4], vUv).rgb * 0.5;
        c += g * glodStyrke * 0.3;
        c = aces(c);
        // Farvetone: lidt varmere lys, lidt køligere skygger, og en smule mere mætning
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = mix(vec3(l), c, 1.1);
        c *= mix(vec3(0.96, 0.99, 1.05), vec3(1.04, 1.0, 0.95), smoothstep(0.1, 0.7, l));
        // Vignet: hjørnerne bliver lidt mørkere, så blikket trækkes ind mod midten
        c *= 1.0 - smoothstep(0.18, 0.95, r2 * 2.2) * vignet;
        // Rødt skær i kanten, når man bliver ramt (ekstra.x)
        c = mix(c, vec3(0.75, 0.05, 0.04), smoothstep(0.1, 0.6, r2 * 2.0) * ekstra.x * 0.6);
        c = tilSRGB(clamp(c, 0.0, 1.0));
        // Filmkorn og lidt "dither", så farveovergangene ikke får striber
        c += (hash(vUv * oploes + fract(tid) * 61.0) - 0.5) * (1.0 / 90.0);
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false, depthWrite: false, toneMapped: false
  });

  function tegnQuad(mat, maal) {
    quad.material = mat;
    renderer.setRenderTarget(maal);
    renderer.render(scene2D, kamera2D);
  }

  let bredde = 0, hoejde = 0;
  function tilpas() {
    renderer.getDrawingBufferSize(fuld);
    if (fuld.x === bredde && fuld.y === hoejde) return;
    bredde = fuld.x; hoejde = fuld.y;
    hdr.setSize(bredde, hoejde);
    let w = Math.max(1, bredde >> 1), h = Math.max(1, hoejde >> 1);
    for (let i = 0; i < TRIN; i++) {
      glodA[i].setSize(w, h);
      glodB[i].setSize(w, h);
      w = Math.max(1, w >> 1); h = Math.max(1, h >> 1);
    }
    slutPass.uniforms.oploes.value.set(bredde, hoejde);
  }

  return {
    slutPass,
    tegn() {
      tilpas();
      const tm = renderer.toneMapping;
      // Verdenen og våbnet ind i HDR-lærredet (tonerne laves først til sidst)
      renderer.setRenderTarget(hdr);
      renderer.clear();
      renderer.render(scene, kamera);
      renderer.clearDepth();
      renderer.render(vaabenScene, kamera);
      // Gløden
      lysPass.uniforms.tKilde.value = hdr.texture;
      tegnQuad(lysPass, glodA[0]);
      let kilde = glodA[0].texture;
      for (let i = 0; i < TRIN; i++) {
        if (i > 0) { // skaler ned fra det forrige trin
          slorPass.uniforms.tKilde.value = glodA[i - 1].texture;
          slorPass.uniforms.retning.value.set(0, 0);
          tegnQuad(slorPass, glodA[i]);
        }
        const r = glodA[i];
        slorPass.uniforms.tKilde.value = r.texture;
        slorPass.uniforms.retning.value.set(1 / r.width, 0);
        tegnQuad(slorPass, glodB[i]);
        slorPass.uniforms.tKilde.value = glodB[i].texture;
        slorPass.uniforms.retning.value.set(0, 1 / r.height);
        tegnQuad(slorPass, glodA[i]);
      }
      // På skærmen
      slutPass.uniforms.tKilde.value = hdr.texture;
      slutPass.uniforms.tid.value = performance.now() / 1000;
      tegnQuad(slutPass, null);
      renderer.toneMapping = tm;
    }
  };
})();

// Skærmen tegnes nu gennem efterbehandlingen (hvis grafikken står på High)
const tegnVerdenGammel = tegnVerden;
tegnVerden = () => {
  if (indst.grafik === "lav") return tegnVerdenGammel();
  try { efter.tegn(); }
  catch (fejl) { console.warn("Efterbehandling slået fra:", fejl); indst.grafik = "lav"; tegnVerdenGammel(); }
};

// Rødt skær i kanten af skærmen, når man bliver ramt (zombier), og farvekanten der ryster lidt
let grafikSkade = 0;
function grafikRamt(styrke = 1) { grafikSkade = Math.min(1.2, grafikSkade + styrke); }
OPDATERINGER.push((dt) => {
  grafikSkade *= Math.exp(-dt * 3);
  efter.slutPass.uniforms.ekstra.value.set(grafikSkade, grafikSkade, 0);
});

// ---------- Lyskegler under lamperne ----------
// En svag kegle af lys ned fra hver lampe i loftet. Den lyser mest øverst og forsvinder ned mod gulvet,
// og kanterne er bløde (de er tyndest, når man ser dem fra siden).
const keglerMat = new THREE.ShaderMaterial({
  uniforms: { farve: { value: new THREE.Color(0xfff0d0) }, styrke: { value: 0.065 } },
  vertexShader: `
    varying float vH; varying vec3 vN; varying vec3 vV;
    void main() {
      vH = uv.y;
      vec4 v = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = normalize(-v.xyz);
      gl_Position = projectionMatrix * v;
    }`,
  fragmentShader: `
    uniform vec3 farve; uniform float styrke; varying float vH; varying vec3 vN; varying vec3 vV;
    void main() {
      float kant = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
      float a = pow(vH, 2.2) * kant * styrke;
      gl_FragColor = vec4(farve * a, 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
});
{
  const hoejde = LOFT * 0.85;
  const geo = new THREE.CylinderGeometry(1.7, 6.5, hoejde, 32, 1, true);
  for (let x = -24; x <= 24; x += 12) {
    for (let z = RUM_FORAN + 8; z <= RUM_BAGVED - 6; z += 12) {
      const k = new THREE.Mesh(geo, keglerMat);
      k.position.set(x, LOFT - 0.15 - hoejde / 2, z);
      k.renderOrder = 2;
      scene.add(k);
    }
  }
}

// ---------- Blankt gulv og ru vægge ----------
// Gulvet og væggene får et rigtigt materiale (som metal og våben har), så de genspejler lamperne lidt,
// og en "bump"-tekstur, så betonen ser ujævn ud, når lyset falder skråt på den.
const GRAFIK_MAT = [];
function opgraderMat(gammel, ruhed, spejl) {
  const ny = new THREE.MeshStandardMaterial({
    map: gammel.map, color: gammel.color.clone(), roughness: ruhed, metalness: 0,
    bumpMap: gammel.map, bumpScale: 1.2, envMapIntensity: spejl
  });
  GRAFIK_MAT.push([gammel, ny]);
  scene.traverse((o) => { if (o.isMesh && o.material === gammel) o.material = ny; });
  return ny;
}
opgraderMat(gulvMat, 0.55, 0.6);
opgraderMat(vaegMat, 0.92, 0.25);
opgraderMat(soejleMat, 0.85, 0.25);
opgraderMat(broMat, 0.45, 0.6).metalness = 0.35;
OPDATERINGER.push(() => {
  // Når et level skifter farver (saetFarver), følger de nye materialer med
  for (const [gammel, ny] of GRAFIK_MAT) if (!ny.color.equals(gammel.color)) ny.color.copy(gammel.color);
  // Lyskeglerne får lampernes farve
  keglerMat.uniforms.farve.value.copy(lampeMat.color);
  // Gelænderet lyser en lille smule af sig selv i sin egen farve
  gelaenderMat.emissive.copy(gelaenderMat.color).multiplyScalar(0.12);
});

// Spillet har også en vignet i CSS. Med den nye grafik står vignetten i efterbehandlingen, så CSS-udgaven slås fra.
function visGrafikKlasse() { document.body.classList.toggle("grafik-hoej", indst.grafik !== "lav"); }
visGrafikKlasse();
