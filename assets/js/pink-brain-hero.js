/* 3D: Anatomically Accurate Luminous Pink Human Brain & Neurons */
(function() {
  const canvas = document.querySelector('#gl');
  const hero = document.querySelector('header.h');
  if (!canvas || !hero || !window.THREE) return;

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Responsive particle counts: 50,000 desktop, 25,000 tablet, 12,000 mobile
  const isMobile = window.innerWidth < 600;
  const isTablet = window.innerWidth >= 600 && window.innerWidth <= 1024;
  const NODE_COUNT = isMobile ? 12000 : (isTablet ? 25000 : 50000);

  const T = THREE;
  const renderer = new T.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 50);
  camera.position.set(0, 0, 7.2);

  const worldGroup = new T.Group();
  scene.add(worldGroup);

  const brainGroup = new T.Group();
  worldGroup.add(brainGroup);

  // Glowing Soft Pink Sprite Texture
  function createPinkGlowTexture() {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');   // Pure white-hot core
    grad.addColorStop(0.20, 'rgba(255, 42, 122, 0.95)');  // Electric hot pink #FF2A7A
    grad.addColorStop(0.55, 'rgba(224, 69, 123, 0.65)');  // Radiant rose pink #E0457B
    grad.addColorStop(0.82, 'rgba(244, 143, 177, 0.22)'); // Soft blush halo
    grad.addColorStop(1.0, 'rgba(244, 143, 177, 0.0)');  // Transparent edge
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(cv);
  }
  const pinkGlowTex = createPinkGlowTexture();

  // Pink Color Palette
  const colWhite     = new T.Color('#FFFFFF'); // White-hot synaptic flash
  const colHotPink   = new T.Color('#FF2A7A'); // Electric hot pink
  const colNeonPink  = new T.Color('#FF4081'); // Vibrant neon pink
  const colRosePink  = new T.Color('#E0457B'); // Rich rose pink
  const colDeepPink  = new T.Color('#880E4F'); // Deep sulci shadow pink
  const colBlushPink = new T.Color('#F8BBD0'); // Ethereal outer mist blush

  const positions = new Float32Array(NODE_COUNT * 3);
  const colors = new Float32Array(NODE_COUNT * 3);
  const sizes = new Float32Array(NODE_COUNT);
  const baseCoords = [];
  const driftPhases = [];
  const partTypes = []; // 0=cerebrum, 1=cerebellum, 2=stem, 3=neural_strands, 4=mist

  const nCerebrum = Math.floor(NODE_COUNT * 0.74);
  const nCerebellum = Math.floor(NODE_COUNT * 0.14);
  const nStem = Math.floor(NODE_COUNT * 0.04);
  const nStrands = Math.floor(NODE_COUNT * 0.05);
  const nMist = NODE_COUNT - nCerebrum - nCerebellum - nStem - nStrands;

  let pIdx = 0;

  // 1. CEREBRUM: Two Distinct Symmetrical Hemispheres with Longitudinal Fissure & Cortical Gyri
  for (let i = 0; i < nCerebrum; i++) {
    const side = (i % 2 === 0) ? -1.0 : 1.0;
    const u = (Math.floor(i / 2)) / (nCerebrum / 2);
    const theta = Math.acos(Math.max(-1.0, Math.min(1.0, 1.0 - 2.0 * u)));
    const phi = Math.sqrt((nCerebrum / 2) * Math.PI) * theta;

    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const sinP = Math.sin(phi);
    const cosP = Math.abs(Math.cos(phi));

    // Base hemisphere dimensions:
    // X = lateral width, Y = superior height, Z = anterior-posterior length
    let bx = 0.14 + 0.82 * sinT * cosP;
    let by = cosT * 0.94;
    let bz = sinT * sinP * 1.30;

    // Anatomical lobar shaping:
    // Frontal lobe (Z > 0.25): rounded, elevated anterior pole
    if (bz > 0.25) {
      bx *= (1.0 + 0.08 * Math.sin((bz - 0.25) * 1.5));
      by *= (1.0 + 0.12 * (bz - 0.25));
    }
    // Occipital lobe (Z < -0.30): tapers towards back, slopes down
    if (bz < -0.30) {
      bx *= (1.0 + 0.18 * (bz + 0.30));
      by *= (1.0 + 0.15 * (bz + 0.30));
    }
    // Temporal lobe (side, lower middle: Y < 0.05, |Z| < 0.55): downward lateral bulge
    if (by < 0.05 && Math.abs(bz) < 0.55) {
      bx *= 1.22;
      by -= 0.14 * Math.cos(bz * 2.8);
    }

    // Longitudinal fissure: distinct gap between hemispheres
    const fissureGap = 0.075;
    let x = side * (bx + fissureGap);
    let y = by + 0.16;
    let z = bz;

    // Cortical gyri convolutions (realistic brain surface folding)
    const gyri = (
      Math.sin(x * 9.5) * Math.cos(y * 8.5) * 0.065 +
      Math.sin(y * 11.5) * Math.cos(z * 10.0) * 0.055 +
      Math.sin(z * 13.0 + x * 7.0) * 0.045
    );

    const mag = Math.hypot(x, y, z) || 1.0;
    x += (x / mag) * gyri;
    y += (y / mag) * gyri;
    z += (z / mag) * gyri;

    // Internal depth volume: 20% of particles sit slightly beneath surface
    if (Math.random() < 0.22) {
      const depth = 1.0 - (0.04 + Math.random() * 0.12);
      x *= depth;
      y *= depth;
      z *= depth;
    }

    baseCoords.push({ x, y, z });
    driftPhases.push(Math.random() * Math.PI * 2.0);
    partTypes.push(0);

    positions[pIdx * 3]     = x;
    positions[pIdx * 3 + 1] = y;
    positions[pIdx * 3 + 2] = z;

    // Color: gyri ridges are electric hot pink with white highlights; sulci grooves are deep ruby
    const c = new T.Color();
    if (gyri > 0.04) {
      c.lerpColors(colHotPink, colWhite, Math.min(1.0, (gyri - 0.04) * 8.0));
    } else if (gyri < -0.03) {
      c.lerpColors(colRosePink, colDeepPink, Math.min(1.0, Math.abs(gyri) * 8.0));
    } else {
      c.lerpColors(colRosePink, colNeonPink, Math.random() * 0.5);
    }

    // Longitudinal fissure deep cleft color
    if (Math.abs(x) < 0.18) {
      c.lerp(colDeepPink, 0.65);
    }

    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;

    sizes[pIdx] = 3.6 + Math.random() * 2.2;
    pIdx++;
  }

  // 2. CEREBELLUM: Two smaller rounded posterior-inferior lobes with horizontal folia
  for (let i = 0; i < nCerebellum; i++) {
    const side = (i % 2 === 0) ? -1.0 : 1.0;
    const u = Math.random();
    const v = Math.random();
    const th = u * Math.PI * 2.0;
    const ph = Math.acos(2.0 * v - 1.0);

    const cb_x = side * (0.42 + 0.36 * Math.sin(ph) * Math.cos(th));
    const cb_y = -0.66 + 0.32 * Math.cos(ph);
    // Striated horizontal folia
    const striation = 0.026 * Math.sin(cb_y * 45.0);
    const cb_z = -0.74 + 0.42 * Math.sin(ph) * Math.sin(th);

    const x = cb_x;
    const y = cb_y + striation;
    const z = cb_z;

    baseCoords.push({ x, y, z });
    driftPhases.push(Math.random() * Math.PI * 2.0);
    partTypes.push(1);

    positions[pIdx * 3]     = x;
    positions[pIdx * 3 + 1] = y;
    positions[pIdx * 3 + 2] = z;

    const c = new T.Color().lerpColors(colNeonPink, colRosePink, Math.random() * 0.6);
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;

    sizes[pIdx] = 3.2 + Math.random() * 1.8;
    pIdx++;
  }

  // 3. BRAINSTEM: Pons & Medulla emerging downwards
  for (let i = 0; i < nStem; i++) {
    const t = Math.random();
    const ang = Math.random() * Math.PI * 2.0;
    const r = (0.22 * (1.0 - t * 0.45)) * Math.sqrt(Math.random());
    const x = Math.cos(ang) * r;
    const y = -0.55 - t * 0.85;
    const z = -0.22 - t * 0.15 + Math.sin(ang) * r;

    baseCoords.push({ x, y, z });
    driftPhases.push(Math.random() * Math.PI * 2.0);
    partTypes.push(2);

    positions[pIdx * 3]     = x;
    positions[pIdx * 3 + 1] = y;
    positions[pIdx * 3 + 2] = z;

    const c = new T.Color().lerpColors(colRosePink, colHotPink, 0.4);
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;

    sizes[pIdx] = 3.0 + Math.random() * 1.8;
    pIdx++;
  }

  // 4. RADIATING NEURAL SYNAPSE STRANDS
  for (let i = 0; i < nStrands; i++) {
    const baseI = Math.floor(Math.random() * nCerebrum);
    const bp = baseCoords[baseI];
    const dist = Math.hypot(bp.x, bp.y, bp.z) || 1.0;
    const ext = 0.08 + Math.random() * 0.38;

    const x = bp.x + (bp.x / dist) * ext + (Math.random() - 0.5) * 0.08;
    const y = bp.y + (bp.y / dist) * ext + (Math.random() - 0.5) * 0.08;
    const z = bp.z + (bp.z / dist) * ext + (Math.random() - 0.5) * 0.08;

    baseCoords.push({ x, y, z });
    driftPhases.push(Math.random() * Math.PI * 2.0);
    partTypes.push(3);

    positions[pIdx * 3]     = x;
    positions[pIdx * 3 + 1] = y;
    positions[pIdx * 3 + 2] = z;

    const c = new T.Color().lerpColors(colHotPink, colWhite, 0.4);
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;

    sizes[pIdx] = 2.8 + Math.random() * 2.2;
    pIdx++;
  }

  // 5. AMBIENT BIOLUMINESCENT PINK MIST
  for (let i = 0; i < nMist; i++) {
    const baseI = Math.floor(Math.random() * nCerebrum);
    const bp = baseCoords[baseI];
    const dist = Math.hypot(bp.x, bp.y, bp.z) || 1.0;
    const halo = 0.15 + Math.random() * 0.45;

    const x = bp.x + (bp.x / dist) * halo + (Math.random() - 0.5) * 0.14;
    const y = bp.y + (bp.y / dist) * halo + (Math.random() - 0.5) * 0.14;
    const z = bp.z + (bp.z / dist) * halo + (Math.random() - 0.5) * 0.14;

    baseCoords.push({ x, y, z });
    driftPhases.push(Math.random() * Math.PI * 2.0);
    partTypes.push(4);

    positions[pIdx * 3]     = x;
    positions[pIdx * 3 + 1] = y;
    positions[pIdx * 3 + 2] = z;

    const c = new T.Color().lerpColors(colBlushPink, colNeonPink, Math.random() * 0.35);
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;

    sizes[pIdx] = 2.0 + Math.random() * 1.8;
    pIdx++;
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new T.BufferAttribute(sizes, 1));

  const pMaterial = new T.PointsMaterial({
    size: 0.045,
    map: pinkGlowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: T.NormalBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  const brainPoints = new T.Points(geometry, pMaterial);
  brainGroup.add(brainPoints);

  // Synaptic Action Potentials: Firing electric pulses traveling across pathways
  const PULSE_COUNT = 70;
  const pulsePositions = new Float32Array(PULSE_COUNT * 3);
  const pulseColors = new Float32Array(PULSE_COUNT * 3);
  const pulseData = [];

  for (let i = 0; i < PULSE_COUNT; i++) {
    const idx1 = Math.floor(Math.random() * nCerebrum);
    const idx2 = Math.floor(Math.random() * nCerebrum);
    pulseData.push({
      idx1: idx1,
      idx2: idx2,
      progress: Math.random(),
      speed: 0.009 + Math.random() * 0.018
    });
    pulseColors[i * 3]     = 1.0;
    pulseColors[i * 3 + 1] = 0.88; // White-hot pink spark
    pulseColors[i * 3 + 2] = 0.96;
  }

  const pulseGeometry = new T.BufferGeometry();
  pulseGeometry.setAttribute('position', new T.BufferAttribute(pulsePositions, 3));
  pulseGeometry.setAttribute('color', new T.BufferAttribute(pulseColors, 3));

  const pulseMaterial = new T.PointsMaterial({
    size: 0.09,
    map: pinkGlowTex,
    vertexColors: true,
    transparent: true,
    opacity: 1.0,
    blending: T.NormalBlending,
    depthWrite: false
  });
  const pulsePoints = new T.Points(pulseGeometry, pulseMaterial);
  brainGroup.add(pulsePoints);

  // Position: Placed prominently on the right side of the hero (X ~ 70% viewport)
  function updateLayout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    if (w < 600) {
      worldGroup.position.set(0.20, -0.70, 0);
      worldGroup.scale.setScalar(0.82);
    } else if (w < 1024) {
      worldGroup.position.set(1.35, -0.12, 0);
      worldGroup.scale.setScalar(1.20);
    } else {
      const viewWidth = 2.0 * Math.tan((42 * Math.PI / 180) / 2.0) * camera.position.z * (w / h);
      const posX = (0.74 - 0.50) * viewWidth;
      worldGroup.position.set(posX, -0.05, 0);
      worldGroup.scale.setScalar(1.40);
    }
  }
  window.addEventListener('resize', updateLayout, { passive: true });
  updateLayout();

  canvas.style.opacity = (window.innerWidth < 600) ? '0.38' : '1';

  // Interactive mouse/touch tracking
  let mouseX = 0, mouseY = 0;
  let targetRotY = 0.65, targetRotX = 0.22;
  let isDragging = false, prevMouseX = 0, prevMouseY = 0;
  let shockwaveRadius = -1.0;

  function onPointerMove(e) {
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
    mouseX = (clientX / window.innerWidth) * 2 - 1;
    mouseY = -(clientY / window.innerHeight) * 2 + 1;

    if (isDragging) {
      const dx = clientX - prevMouseX;
      const dy = clientY - prevMouseY;
      targetRotY += dx * 0.006;
      targetRotX += dy * 0.006;
      prevMouseX = clientX;
      prevMouseY = clientY;
    }
  }

  function onPointerDown(e) {
    isDragging = true;
    prevMouseX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    prevMouseY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
    shockwaveRadius = 0.0; // Interactive energy shockwave ripple
  }

  function onPointerUp() {
    isDragging = false;
  }

  hero.addEventListener('pointermove', onPointerMove, { passive: true });
  hero.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  hero.addEventListener('touchmove', onPointerMove, { passive: true });
  hero.addEventListener('touchstart', onPointerDown, { passive: true });
  window.addEventListener('touchend', onPointerUp, { passive: true });

  // IntersectionObserver to pause rendering when offscreen
  let isVisible = true, isTabVisible = !document.hidden;
  let animId = null;

  const io = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting;
    if (isVisible && isTabVisible && !animId && !RM) {
      animId = requestAnimationFrame(renderLoop);
    }
  }, { threshold: 0.05 });
  io.observe(hero);

  document.addEventListener('visibilitychange', () => {
    isTabVisible = !document.hidden;
    if (isVisible && isTabVisible && !animId && !RM) {
      animId = requestAnimationFrame(renderLoop);
    }
  });

  let clock = 0;
  function renderLoop() {
    animId = null;
    if (!isVisible || !isTabVisible) return;

    clock += 0.016;

    if (!RM) {
      // 1. Continuous Majestic 3D Rotation (shows the brain from all angles)
      if (!isDragging) {
        targetRotY += 0.0042; // Continuous smooth rotation
      }
      const tiltX = targetRotX - (mouseY * 0.18);
      const tiltY = targetRotY + (mouseX * 0.22);
      brainGroup.rotation.x += (tiltX - brainGroup.rotation.x) * 0.06;
      brainGroup.rotation.y += (tiltY - brainGroup.rotation.y) * 0.06;
      brainGroup.rotation.z = Math.sin(clock * 0.35) * 0.035;

      // 2. Organic Breathing Rhythm (1 +/- 0.015 at 0.2 Hz)
      const breathe = 1.0 + 0.015 * Math.sin(clock * 1.35);
      brainGroup.scale.setScalar(breathe);
    }

    // 3. Shockwave ripple
    if (shockwaveRadius >= 0.0) {
      shockwaveRadius += 0.07;
      if (shockwaveRadius > 4.5) shockwaveRadius = -1.0;
    }

    // 4. Volumetric Particle Dynamics (subtle drift & ripple)
    const posArr = geometry.attributes.position.array;
    const count = baseCoords.length;

    for (let i = 0; i < count; i++) {
      const base = baseCoords[i];
      const phase = driftPhases[i];
      const type = partTypes[i];

      let tx = base.x;
      let ty = base.y;
      let tz = base.z;

      // Outer mist & neural strands gentle biological respiration
      if (type === 4 || type === 3) {
        const drift = Math.sin(clock * 0.9 + phase) * 0.07;
        const drift2 = Math.cos(clock * 0.7 + phase * 1.4) * 0.07;
        tx += drift;
        ty += drift2;
      }

      // Shockwave displacement
      if (shockwaveRadius >= 0.0) {
        const distFromCenter = Math.hypot(tx, ty, tz);
        const diff = Math.abs(distFromCenter - shockwaveRadius);
        if (diff < 0.6) {
          const force = (0.6 - diff) * 0.35;
          tx += (tx / (distFromCenter || 1)) * force;
          ty += (ty / (distFromCenter || 1)) * force;
          tz += (tz / (distFromCenter || 1)) * force;
        }
      }

      posArr[i * 3]     = tx;
      posArr[i * 3 + 1] = ty;
      posArr[i * 3 + 2] = tz;
    }
    geometry.attributes.position.needsUpdate = true;

    // 5. Electric Synaptic Impulses Firing Across Pathways
    const pPos = pulseGeometry.attributes.position.array;
    for (let i = 0; i < PULSE_COUNT; i++) {
      const p = pulseData[i];
      p.progress += p.speed;
      if (p.progress >= 1.0) {
        p.progress = 0;
        p.idx1 = Math.floor(Math.random() * nCerebrum);
        p.idx2 = Math.floor(Math.random() * nCerebrum);
      }
      const b1 = baseCoords[p.idx1];
      const b2 = baseCoords[p.idx2];
      if (!b1 || !b2) continue;

      const pr = p.progress;
      pPos[i * 3]     = b1.x + (b2.x - b1.x) * pr;
      pPos[i * 3 + 1] = b1.y + (b2.y - b1.y) * pr;
      pPos[i * 3 + 2] = b1.z + (b2.z - b1.z) * pr;
    }
    pulseGeometry.attributes.position.needsUpdate = true;

    // Parallax scroll drift
    const scrollDrift = (window.scrollY || 0) * 0.0006;
    worldGroup.position.y = -0.10 - scrollDrift;

    renderer.render(scene, camera);

    if (!RM) {
      animId = requestAnimationFrame(renderLoop);
    }
  }

  if (RM) {
    renderer.render(scene, camera);
  } else {
    animId = requestAnimationFrame(renderLoop);
  }
})();
