/* 3D: Anatomically Authentic Luminous Pink Human Brain & Neural Network */
(function() {
  const canvas = document.querySelector('#gl');
  const hero = document.querySelector('header.h');
  if (!canvas || !hero || !window.THREE) return;

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Responsive particle counts: 45,000 desktop, 22,000 tablet, 10,000 mobile
  const isMobile = window.innerWidth < 640;
  const isTablet = window.innerWidth >= 640 && window.innerWidth < 1024;
  const NODE_COUNT = isMobile ? 10000 : (isTablet ? 22000 : 45000);

  const T = THREE;
  const renderer = new T.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: !isMobile,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 50);
  camera.position.set(0, 0, 7.5);

  const worldGroup = new T.Group();
  scene.add(worldGroup);

  const brainGroup = new T.Group();
  worldGroup.add(brainGroup);

  // Soft Radial Point Texture with luminous glow
  function createPinkGlowTexture() {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const ctx = cv.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');   // Luminous white core
    grad.addColorStop(0.20, 'rgba(255, 120, 160, 0.95)'); // Bright soft rose
    grad.addColorStop(0.55, 'rgba(235, 75, 135, 0.60)');  // Signature pink #E0457B
    grad.addColorStop(0.85, 'rgba(255, 160, 200, 0.25)'); // Ethereal halo
    grad.addColorStop(1.0, 'rgba(255, 180, 210, 0.0)');   // Smooth edge fade
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(32, 32, 32, 0, Math.PI * 2);
    ctx.fill();
    return new T.CanvasTexture(cv);
  }
  const pinkGlowTex = createPinkGlowTexture();

  // 1. Bright, Luminous Palette (harmonious with site #F6F4EE, teal #0B7A7C, mint #2BB58A, lavender #9B8CFF)
  // Bright, radiant colors — NO dark maroon or muddy shadows!
  const colWhiteHot    = new T.Color('#FFFFFF'); // White-hot synaptic flash
  const colBrightPink  = new T.Color('#FF688E'); // Luminous vibrant rose-pink
  const colSignature   = new T.Color('#E0457B'); // Site signature pink
  const colSoftBlush   = new T.Color('#FFA8C5'); // Soft glowing blush pink
  const colLightBlush  = new T.Color('#FFD6E5'); // Light ethereal pastel mist
  const colLilacAccent = new T.Color('#C4B5FD'); // Soft lilac-pink (bridges with site lavender #9B8CFF)
  const colCyanSparkle = new T.Color('#2CC7D1'); // Delicate cyan sparkle (bridges with site teal/cyan)
  const colSulciDepth  = new T.Color('#D81B60'); // Vibrant raspberry sulci (bright contour, NOT dark!)

  const positions = new Float32Array(NODE_COUNT * 3);
  const colors = new Float32Array(NODE_COUNT * 3);
  const baseCoords = [];
  const partTypes = []; // 0=cerebrum, 1=cerebellum, 2=stem, 3=strands, 4=mist

  let pIdx = 0;

  // Proportions
  const nCerebrum = Math.floor(NODE_COUNT * 0.70);
  const nCerebellum = Math.floor(NODE_COUNT * 0.12);
  const nStem = Math.floor(NODE_COUNT * 0.06);
  const nStrands = Math.floor(NODE_COUNT * 0.06);
  const nMist = NODE_COUNT - (nCerebrum + nCerebellum + nStem + nStrands);

  // 1. CEREBRUM: Two Distinct Hemispheres with Longitudinal Fissure & Gyri Folds
  const fissureGap = 0.085;
  for (let i = 0; i < nCerebrum; i++) {
    const isLeft = (i % 2 === 0);
    const hemiSign = isLeft ? -1.0 : 1.0;

    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);

    const rVol = Math.pow(Math.random(), 0.35);

    let bx = Math.sin(phi) * Math.cos(theta);
    let by = Math.sin(phi) * Math.sin(theta);
    let bz = Math.cos(phi);

    let a = 1.30;
    let b = 1.15;
    let c_dim = 1.55;

    // Anatomical Lobar Shaping
    if (bz > 0.1) {
      a *= (1.0 + 0.10 * bz);
      b *= (1.0 + 0.08 * bz);
    } else {
      a *= (1.0 - 0.15 * Math.abs(bz));
      b *= (1.0 - 0.12 * Math.abs(bz));
    }

    // Temporal lobe hook
    if (by < -0.15 && bz > -0.3 && bz < 0.4) {
      a *= 1.16;
      b *= 1.12;
    }

    // Cortical Gyri & Sulci folds
    const gyriFreq = 7.5;
    const gyri = Math.sin(bx * gyriFreq) * Math.cos(by * gyriFreq) * Math.sin(bz * gyriFreq) * 0.09;
    const gyri2 = Math.cos(bx * 13.0 + bz * 9.0) * 0.035;

    const rad = rVol * (1.0 + gyri + gyri2);

    let x = (bx * a * rad * 0.90) + (hemiSign * (fissureGap + 0.03));
    let y = by * b * rad * 0.95 + 0.28;
    let z = bz * c_dim * rad * 0.92;

    positions[pIdx * 3]     = x;
    positions[pIdx * 3 + 1] = y;
    positions[pIdx * 3 + 2] = z;

    baseCoords.push({ x, y, z });
    partTypes.push(0);

    // Color gradient across lobes:
    // Frontal: warm radiant rose-pink
    // Occipital: soft lilac-pink
    // Sulci: vibrant raspberry (bright & clean)
    // Random 3% cyan sparkles echoing site branding
    const c = new T.Color();
    const zNorm = (z + 1.4) / 2.8;

    if (Math.random() < 0.035) {
      c.copy(colCyanSparkle);
    } else if (Math.random() < 0.04) {
      c.copy(colWhiteHot);
    } else {
      if (z > 0.2) {
        c.lerpColors(colBrightPink, colSignature, 0.45);
      } else {
        c.lerpColors(colBrightPink, colLilacAccent, Math.min(1.0, Math.abs(z) * 0.65));
      }

      // Sulci contour: bright raspberry, NOT dark maroon!
      if (gyri < -0.02) {
        c.lerp(colSulciDepth, Math.min(0.65, Math.abs(gyri) * 5.0));
      } else {
        c.lerp(colSoftBlush, Math.random() * 0.4);
      }
    }

    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;
    pIdx++;
  }

  // 2. CEREBELLUM: Two posterior-inferior lobes with folia
  for (let i = 0; i < nCerebellum; i++) {
    const isLeft = (i % 2 === 0);
    const hemiSign = isLeft ? -1.0 : 1.0;

    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const rVol = Math.pow(Math.random(), 0.45);

    let cx = Math.sin(phi) * Math.cos(theta) * 0.58;
    let cy = Math.sin(phi) * Math.sin(theta) * 0.42;
    let cz = Math.cos(phi) * 0.52;

    const folia = Math.sin(cy * 38.0) * 0.03;

    let x = (cx + folia) + (hemiSign * 0.38);
    let y = cy + folia - 0.70;
    let z = cz + folia - 0.78;

    positions[pIdx * 3]     = x;
    positions[pIdx * 3 + 1] = y;
    positions[pIdx * 3 + 2] = z;

    baseCoords.push({ x, y, z });
    partTypes.push(1);

    const c = new T.Color().lerpColors(colSignature, colLilacAccent, Math.random() * 0.55);
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;
    pIdx++;
  }

  // 3. BRAINSTEM: Pons & Medulla emerging downwards
  for (let i = 0; i < nStem; i++) {
    const t = Math.random();
    const angle = Math.random() * Math.PI * 2.0;
    const rTube = (0.24 * (1.0 - t * 0.45)) * Math.sqrt(Math.random());

    let sx = Math.cos(angle) * rTube;
    let sy = -0.55 - (t * 0.85);
    let sz = Math.sin(angle) * rTube - 0.32 + (t * 0.18);

    positions[pIdx * 3]     = sx;
    positions[pIdx * 3 + 1] = sy;
    positions[pIdx * 3 + 2] = sz;

    baseCoords.push({ x: sx, y: sy, z: sz });
    partTypes.push(2);

    const c = new T.Color().lerpColors(colBrightPink, colSoftBlush, 0.45);
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;
    pIdx++;
  }

  // 4. RADIATING NEURAL SYNAPSE STRANDS
  for (let i = 0; i < nStrands; i++) {
    const baseI = Math.floor(Math.random() * nCerebrum);
    const b = baseCoords[baseI];
    const len = 0.10 + Math.random() * 0.38;

    const norm = Math.hypot(b.x, b.y, b.z) || 1;
    let nx = b.x + (b.x / norm) * len + (Math.random() - 0.5) * 0.12;
    let ny = b.y + (b.y / norm) * len + (Math.random() - 0.5) * 0.12;
    let nz = b.z + (b.z / norm) * len + (Math.random() - 0.5) * 0.12;

    positions[pIdx * 3]     = nx;
    positions[pIdx * 3 + 1] = ny;
    positions[pIdx * 3 + 2] = nz;

    baseCoords.push({ x: nx, y: ny, z: nz });
    partTypes.push(3);

    const c = (Math.random() < 0.25) ? colWhiteHot : colBrightPink;
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;
    pIdx++;
  }

  // 5. AMBIENT BIOLUMINESCENT MIST
  for (let i = 0; i < nMist; i++) {
    const baseI = Math.floor(Math.random() * nCerebrum);
    const b = baseCoords[baseI];
    const spread = 0.20 + Math.random() * 0.50;

    let mx = b.x + (Math.random() - 0.5) * spread;
    let my = b.y + (Math.random() - 0.5) * spread;
    let mz = b.z + (Math.random() - 0.5) * spread;

    positions[pIdx * 3]     = mx;
    positions[pIdx * 3 + 1] = my;
    positions[pIdx * 3 + 2] = mz;

    baseCoords.push({ x: mx, y: my, z: mz });
    partTypes.push(4);

    const c = (Math.random() < 0.3) ? colLightBlush : colSoftBlush;
    colors[pIdx * 3]     = c.r;
    colors[pIdx * 3 + 1] = c.g;
    colors[pIdx * 3 + 2] = c.b;
    pIdx++;
  }

  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3));

  // Points material with luminous blending and calibrated particle size
  const pMaterial = new T.PointsMaterial({
    size: 0.040,
    map: pinkGlowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    blending: T.NormalBlending,
    depthWrite: false,
    sizeAttenuation: true
  });

  const brainPoints = new T.Points(geometry, pMaterial);
  brainGroup.add(brainPoints);

  // Synaptic Action Potentials: 60 energetic pulses traveling along neural pathways
  const PULSE_COUNT = 60;
  const pulsePositions = new Float32Array(PULSE_COUNT * 3);
  const pulseColors = new Float32Array(PULSE_COUNT * 3);
  const pulseData = [];

  for (let i = 0; i < PULSE_COUNT; i++) {
    const idx1 = Math.floor(Math.random() * nCerebrum);
    const idx2 = Math.min(nCerebrum - 1, idx1 + 15 + Math.floor(Math.random() * 60));
    pulseData.push({
      idx1,
      idx2,
      progress: Math.random(),
      speed: 0.012 + Math.random() * 0.018
    });
    pulseColors[i * 3]     = 1.0;
    pulseColors[i * 3 + 1] = 0.95;
    pulseColors[i * 3 + 2] = 0.98;
  }

  const pulseGeometry = new T.BufferGeometry();
  pulseGeometry.setAttribute('position', new T.BufferAttribute(pulsePositions, 3));
  pulseGeometry.setAttribute('color', new T.BufferAttribute(pulseColors, 3));

  const pulseMaterial = new T.PointsMaterial({
    size: 0.080,
    map: pinkGlowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
    blending: T.NormalBlending,
    depthWrite: false,
    sizeAttenuation: true
  });
  const pulsePoints = new T.Points(pulseGeometry, pulseMaterial);
  brainGroup.add(pulsePoints);

  // Viewport layout: Brain sits on the right side of the hero (X ~ 74% viewport)
  function updateLayout() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    if (w < 600) {
      worldGroup.position.set(0.20, -0.65, 0);
      worldGroup.scale.setScalar(0.85);
      canvas.style.opacity = '0.38';
    } else if (w < 1024) {
      worldGroup.position.set(1.25, -0.10, 0);
      worldGroup.scale.setScalar(1.15);
      canvas.style.opacity = '0.85';
    } else {
      const viewWidth = 2.0 * Math.tan((40 * Math.PI / 180) / 2.0) * camera.position.z * (w / h);
      const posX = (0.74 - 0.50) * viewWidth;
      worldGroup.position.set(posX, -0.05, 0);
      worldGroup.scale.setScalar(1.36);
      canvas.style.opacity = '1.0';
    }
  }
  window.addEventListener('resize', updateLayout, { passive: true });
  updateLayout();

  // Pointer Interaction: Soft elastic tilt & parallax
  let mouseX = 0, mouseY = 0;
  let targetMouseX = 0, targetMouseY = 0;

  function onPointerMove(e) {
    const cx = (e.clientX || (e.touches && e.touches[0].clientX) || 0) / window.innerWidth;
    const cy = (e.clientY || (e.touches && e.touches[0].clientY) || 0) / window.innerHeight;
    targetMouseX = (cx - 0.5) * 2.0;
    targetMouseY = (cy - 0.5) * 2.0;
  }
  window.addEventListener('mousemove', onPointerMove, { passive: true });
  window.addEventListener('touchmove', onPointerMove, { passive: true });

  // Animation Loop: Calm, Majestic 3D Orbit Sway
  let animId = null;
  let isVisible = true;
  let isTabVisible = true;

  const io = new IntersectionObserver((entries) => {
    isVisible = entries[0].isIntersecting;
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
  let curRotY = 0.40;
  let curRotX = 0.08;

  function renderLoop() {
    animId = null;
    if (!isVisible || !isTabVisible) return;

    clock += 0.016;

    if (!RM) {
      // Smooth pointer lerp
      mouseX += (targetMouseX - mouseX) * 0.06;
      mouseY += (targetMouseY - mouseY) * 0.06;

      // 1. CALM 3/4 SIDE PROFILE ORBIT SWAY (+/- 14 degrees)
      // Maintains the unmistakable human brain profile at all times!
      const targetSwayY = 0.38 + Math.sin(clock * 0.22) * 0.22 + (mouseX * 0.16);
      const targetPitchX = 0.08 + Math.cos(clock * 0.18) * 0.05 - (mouseY * 0.12);

      curRotY += (targetSwayY - curRotY) * 0.05;
      curRotX += (targetPitchX - curRotX) * 0.05;

      brainGroup.rotation.y = curRotY;
      brainGroup.rotation.x = curRotX;
      brainGroup.rotation.z = Math.sin(clock * 0.16) * 0.02;

      // 2. Organic Breathing Rhythm (1 +/- 0.008 at 0.18 Hz)
      const breathe = 1.0 + 0.008 * Math.sin(clock * 1.15);
      brainGroup.scale.setScalar(breathe);
    }

    // 3. Electric Synaptic Impulses Firing Across Neural Pathways
    const pPos = pulseGeometry.attributes.position.array;
    for (let i = 0; i < PULSE_COUNT; i++) {
      const p = pulseData[i];
      p.progress += p.speed;
      if (p.progress >= 1.0) {
        p.progress = 0;
        p.idx1 = Math.floor(Math.random() * nCerebrum);
        p.idx2 = Math.min(nCerebrum - 1, p.idx1 + 10 + Math.floor(Math.random() * 50));
      }
      const b1 = baseCoords[p.idx1];
      const b2 = baseCoords[p.idx2];
      if (b1 && b2) {
        const prg = p.progress;
        pPos[i * 3]     = b1.x + (b2.x - b1.x) * prg;
        pPos[i * 3 + 1] = b1.y + (b2.y - b1.y) * prg;
        pPos[i * 3 + 2] = b1.z + (b2.z - b1.z) * prg;
      }
    }
    pulseGeometry.attributes.position.needsUpdate = true;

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
