/* =========================================================================
   DARESHYA — Procedural Kyoto Mountain Temple Night Scene (Three.js)
   Charred cypress hall, warm shoji glow, vermilion moon, stone torii gate,
   worn stone steps, glowing stone lanterns, rain, maple leaves, embers,
   swaying grass, cursor wisps, giant DARESHYA 3D wordmark, scroll camera path
   ========================================================================= */
(function () {
  'use strict';

  const canvas = document.getElementById('gl');
  if (!canvas || typeof THREE === 'undefined') return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    console.warn('WebGL unavailable:', err);
    return;
  }

  const DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x05070a, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070a, 0.032);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(0, 3.2, 22);

  // Lighting: subtle cool moonlit key + warm shoji/lantern practicals
  const hemiLight = new THREE.HemisphereLight(0x283344, 0x05070a, 0.85);
  scene.add(hemiLight);

  const moonLight = new THREE.DirectionalLight(0xe0231c, 0.72);
  moonLight.position.set(8, 14, -18);
  scene.add(moonLight);

  const shojiLight = new THREE.PointLight(0xff8c42, 3.2, 24, 1.6);
  shojiLight.position.set(0, 4.6, -5.2);
  scene.add(shojiLight);

  // Ground plane (dark mossy mountain stone)
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x080c10,
    roughness: 0.92,
    metalness: 0.08
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  scene.add(ground);

  // Vermilion Moon behind temple eaves
  const moonGeo = new THREE.CircleGeometry(6.8, 64);
  const moonMat = new THREE.MeshBasicMaterial({
    color: 0xe0231c,
    fog: false
  });
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.position.set(3.4, 9.6, -28);
  scene.add(moon);

  // Soft moon glow halo sprite
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hctx = haloCanvas.getContext('2d');
  const hgrad = hctx.createRadialGradient(128, 128, 22, 128, 128, 128);
  hgrad.addColorStop(0, 'rgba(224,35,28,0.52)');
  hgrad.addColorStop(0.45, 'rgba(255,90,60,0.16)');
  hgrad.addColorStop(1, 'rgba(5,7,10,0)');
  hctx.fillStyle = hgrad;
  hctx.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false
  }));
  moonHalo.scale.set(28, 28, 1);
  moonHalo.position.set(3.4, 9.6, -28.5);
  scene.add(moonHalo);

  // Giant 3D Wordmark: DARESHYA (behind foreground grass)
  function createWordmarkSprite(text) {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 420;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = '600 248px Onest, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(223, 231, 224, 0.14)';
    ctx.fillText(text, c.width / 2, c.height / 2 + 10);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      fog: true
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.9), mat);
    mesh.position.set(0, 2.55, 8.8);
    return mesh;
  }
  const wordmark = createWordmarkSprite('DARESHYA');
  scene.add(wordmark);

  // Materials for temple & stone
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x101316,
    roughness: 0.85,
    metalness: 0.15
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f13,
    roughness: 0.78,
    metalness: 0.22
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1b2126,
    roughness: 0.94,
    metalness: 0.05
  });
  const shojiMat = new THREE.MeshBasicMaterial({
    color: 0xffb36b,
    transparent: true,
    opacity: 0.82
  });
  const lanternGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff9248
  });

  // Charred Cypress Temple Hall
  const temple = new THREE.Group();
  temple.position.set(0, 1.4, -10);

  // Stone foundation platform
  const base = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.6, 8.6), stoneMat);
  base.position.y = -0.6;
  temple.add(base);

  // Raised wooden deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.35, 8.0), woodMat);
  deck.position.y = 0.35;
  temple.add(deck);

  // Main sanctuary body
  const hallBody = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.1, 5.4), woodMat);
  hallBody.position.y = 2.5;
  temple.add(hallBody);

  // Warm Shoji Screens
  for (let i = -2; i <= 2; i++) {
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.7), shojiMat);
    screen.position.set(i * 2.1, 2.2, 2.73);
    temple.add(screen);

    // Thin vertical kumiko wood bars
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.74, 0.06), woodMat);
    bar.position.set(i * 2.1, 2.2, 2.76);
    temple.add(bar);
  }

  // Pillars
  for (let i = -3; i <= 3; i++) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 4.2, 8), woodMat);
    pillar.position.set(i * 2.1, 2.5, 3.2);
    temple.add(pillar);
  }

  // Tiered Roof Eaves (Lower + Upper)
  const lowerRoof = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.55, 8.8), roofMat);
  lowerRoof.position.y = 4.65;
  temple.add(lowerRoof);

  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.1, 4.2), woodMat);
  upperBody.position.y = 5.95;
  temple.add(upperBody);

  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 3.1, 4), roofMat);
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.scale.set(1.25, 1, 0.72);
  upperRoof.position.y = 8.45;
  temple.add(upperRoof);

  // Vermilion accent ridge bar
  const ridge = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.16, 0.22),
    new THREE.MeshBasicMaterial({ color: 0x8f1a15 })
  );
  ridge.position.y = 9.95;
  temple.add(ridge);

  scene.add(temple);

  // Stone Torii Gate
  const torii = new THREE.Group();
  torii.position.set(0, 0, 2.2);
  const tPillarGeo = new THREE.CylinderGeometry(0.24, 0.30, 5.8, 12);
  const tLeft = new THREE.Mesh(tPillarGeo, stoneMat);
  tLeft.position.set(-2.6, 2.9, 0);
  const tRight = new THREE.Mesh(tPillarGeo, stoneMat);
  tRight.position.set(2.6, 2.9, 0);
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.42, 0.72), roofMat);
  kasagi.position.y = 5.85;
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.28, 0.36), stoneMat);
  nuki.position.y = 4.75;
  const tablet = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.92, 0.18),
    new THREE.MeshBasicMaterial({ color: 0x5c110e })
  );
  tablet.position.y = 5.3;
  torii.add(tLeft, tRight, kasagi, nuki, tablet);
  scene.add(torii);

  // Worn Stone Steps leading up to the temple
  for (let i = 0; i < 11; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.8 + i * 0.12, 0.16, 0.95), stoneMat);
    step.position.set(0, 0.08 + i * 0.12, 7.2 - i * 1.15);
    scene.add(step);
  }

  // Glowing Stone Lanterns (Tōrō)
  const lanternLights = [];
  function createLantern(x, z, yOffset) {
    const g = new THREE.Group();
    g.position.set(x, yOffset, z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.1, 6), stoneMat);
    ped.position.y = 0.55;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), lanternGlowMat);
    box.position.y = 1.28;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.34, 6), stoneMat);
    cap.position.y = 1.62;
    g.add(ped, box, cap);
    scene.add(g);

    const light = new THREE.PointLight(0xff7a33, 1.2, 8.5, 2);
    light.position.set(x, yOffset + 1.35, z);
    scene.add(light);
    lanternLights.push({ light, base: 1.15, phase: Math.random() * Math.PI * 2 });
  }
  createLantern(-3.9, 6.2, 0);
  createLantern(3.9, 6.2, 0);
  createLantern(-4.2, -0.4, 0.4);
  createLantern(4.2, -0.4, 0.4);

  // Foreground Swaying Grass Blades
  const grassCount = 220;
  const grassGroup = new THREE.Group();
  const bladeGeo = new THREE.PlaneGeometry(0.08, 1.1);
  bladeGeo.translate(0, 0.55, 0);
  const bladeMat = new THREE.MeshBasicMaterial({
    color: 0x111716,
    side: THREE.DoubleSide
  });
  const grassBlades = [];
  for (let i = 0; i < grassCount; i++) {
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    const spreadX = (Math.random() - 0.5) * 30;
    const spreadZ = 9.5 + Math.random() * 8.5;
    const s = 0.55 + Math.random() * 0.95;
    blade.position.set(spreadX, 0, spreadZ);
    blade.scale.set(0.8 + Math.random() * 0.6, s, 1);
    blade.rotation.y = (Math.random() - 0.5) * 0.8;
    grassGroup.add(blade);
    grassBlades.push({ mesh: blade, phase: Math.random() * Math.PI * 2, amp: 0.06 + Math.random() * 0.08 });
  }
  scene.add(grassGroup);

  // Light Rain Streaks
  const rainCount = 340;
  const rainPos = new Float32Array(rainCount * 6);
  const rainVel = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    const x = (Math.random() - 0.5) * 44;
    const y = Math.random() * 26;
    const z = -12 + Math.random() * 34;
    const len = 0.55 + Math.random() * 0.45;
    rainPos[i * 6 + 0] = x;
    rainPos[i * 6 + 1] = y;
    rainPos[i * 6 + 2] = z;
    rainPos[i * 6 + 3] = x - 0.06;
    rainPos[i * 6 + 4] = y - len;
    rainPos[i * 6 + 5] = z;
    rainVel[i] = 14 + Math.random() * 10;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0x9aa8a0,
    transparent: true,
    opacity: 0.14
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  scene.add(rainLines);

  // Floating Embers
  const emberCount = 72;
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpeed = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    emberPos[i * 3 + 0] = (Math.random() - 0.5) * 26;
    emberPos[i * 3 + 1] = Math.random() * 12;
    emberPos[i * 3 + 2] = -14 + Math.random() * 26;
    emberSpeed[i] = 0.35 + Math.random() * 0.7;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
  const emberMat = new THREE.PointsMaterial({
    color: 0xff5a3c,
    size: 0.11,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  scene.add(embers);

  // Falling Maple Leaves
  const leafCount = 32;
  const leafGeo = new THREE.PlaneGeometry(0.18, 0.12);
  const leafMat = new THREE.MeshBasicMaterial({
    color: 0xb8241d,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75
  });
  const leaves = [];
  for (let i = 0; i < leafCount; i++) {
    const m = new THREE.Mesh(leafGeo, leafMat);
    m.position.set((Math.random() - 0.5) * 28, Math.random() * 18, -6 + Math.random() * 22);
    scene.add(m);
    leaves.push({
      mesh: m,
      vy: 0.75 + Math.random() * 0.65,
      sway: 0.5 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2
    });
  }

  // Subtle Pointer Parallax & Scroll Tracking
  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;
  let targetScroll = 0;
  let currentScroll = 0;

  function updateScrollTarget() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }
  window.addEventListener('scroll', updateScrollTarget, { passive: true });
  updateScrollTarget();

  window.addEventListener('pointermove', (e) => {
    targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });

  const clock = new THREE.Clock();

  function renderFrame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();

    currentScroll += (targetScroll - currentScroll) * (prefersReduced ? 1 : 0.06);
    mouseX += (targetMouseX - mouseX) * 0.04;
    mouseY += (targetMouseY - mouseY) * 0.04;

    // Scroll-driven Kyoto sanctuary camera path
    const camX = Math.sin(currentScroll * Math.PI * 1.1) * 3.1 + mouseX * 0.55;
    const camY = 2.8 + currentScroll * 4.4 - mouseY * 0.35;
    const camZ = 21.5 - currentScroll * 13.0;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, 3.2 + currentScroll * 0.8, -8);

    // Subtle moon drift
    moon.position.y = 9.4 + currentScroll * 1.8;
    moonHalo.position.y = moon.position.y;

    // Flicker stone lanterns
    for (let i = 0; i < lanternLights.length; i++) {
      const l = lanternLights[i];
      l.light.intensity = l.base + Math.sin(t * 4.2 + l.phase) * 0.14 + Math.cos(t * 9.1 + l.phase) * 0.06;
    }

    if (!prefersReduced) {
      // Sway grass
      for (let i = 0; i < grassBlades.length; i++) {
        const g = grassBlades[i];
        g.mesh.rotation.z = Math.sin(t * 1.4 + g.phase) * g.amp;
      }

      // Rain
      const rp = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        const idx = i * 6;
        const vy = rainVel[i] * dt;
        rp[idx + 1] -= vy;
        rp[idx + 4] -= vy;
        if (rp[idx + 1] < -0.5) {
          const resetY = 24 + Math.random() * 4;
          const len = 0.55 + Math.random() * 0.45;
          rp[idx + 1] = resetY;
          rp[idx + 4] = resetY - len;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;

      // Floating embers
      const ep = emberGeo.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        const idx = i * 3;
        ep[idx + 1] += emberSpeed[i] * dt;
        ep[idx + 0] += Math.sin(t * 0.9 + i) * 0.18 * dt;
        if (ep[idx + 1] > 14) {
          ep[idx + 1] = 0.2;
          ep[idx + 0] = (Math.random() - 0.5) * 26;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;

      // Falling maple leaves
      for (let i = 0; i < leaves.length; i++) {
        const lf = leaves[i];
        lf.mesh.position.y -= lf.vy * dt;
        lf.mesh.position.x += Math.sin(t * lf.sway + lf.phase) * 0.45 * dt;
        lf.mesh.rotation.x += 0.9 * dt;
        lf.mesh.rotation.z += 0.6 * dt;
        if (lf.mesh.position.y < -0.4) {
          lf.mesh.position.y = 18;
          lf.mesh.position.x = (Math.random() - 0.5) * 28;
        }
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(renderFrame);
  }

  requestAnimationFrame(renderFrame);
})();
