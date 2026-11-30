/* 3D: Premium Volumetric WebGL Particle Brain & Neurons in Luminous Pink */
(()=>{
  if (!window.THREE) return;
  try {
    const T = THREE, canvas = document.querySelector('#gl');
    const hero = document.querySelector('header.h');
    if (!canvas || !hero) return;

    const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Responsive particle count: 65k desktop, 30k tablet, 15k mobile
    const isMobile = window.innerWidth < 600;
    const isTablet = window.innerWidth >= 600 && window.innerWidth <= 1024;
    const NODE_COUNT = isMobile ? 16000 : (isTablet ? 32000 : 65000);

    const renderer = new T.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 50);
    camera.position.set(0, 0, 7.2);

    const worldGroup = new T.Group();
    scene.add(worldGroup);

    // Glowing Soft Pink Sprite Texture
    function createPinkGlowTexture() {
      const cv = document.createElement('canvas');
      cv.width = 64; cv.height = 64;
      const ctx = cv.getContext('2d');
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');    // pure white-hot center
      grad.addColorStop(0.18, 'rgba(255, 64, 129, 0.95)');   // electric hot pink
      grad.addColorStop(0.52, 'rgba(224, 69, 123, 0.70)');   // radiant rose pink
      grad.addColorStop(0.80, 'rgba(244, 143, 177, 0.25)');  // soft blush halo
      grad.addColorStop(1.0, 'rgba(244, 143, 177, 0.0)');   // transparent edge
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      return new T.CanvasTexture(cv);
    }
    const pinkGlowTex = createPinkGlowTexture();

    // Color definitions (all shades of pink matching user request)
    const colWhite     = new T.Color('#FFFFFF'); // White-hot core
    const colHotPink   = new T.Color('#FF2A7A'); // Electric hot pink
    const colNeonPink  = new T.Color('#FF4081'); // Vibrant neon pink
    const colRosePink  = new T.Color('#E0457B'); // Rich rose pink
    const colDeepPink  = new T.Color('#9C1D54'); // Deep shadow pink
    const colBlushPink = new T.Color('#F8BBD0'); // Outer mist blush

    // Geometry buffers
    const positions = new Float32Array(NODE_COUNT * 3);
    const colors = new Float32Array(NODE_COUNT * 3);
    const sizes = new Float32Array(NODE_COUNT);
    const baseCoords = [];
    const driftPhases = [];
    const nodeTypes = []; // 0=cerebrum, 1=cerebellum, 2=stem, 3=neural_strand, 4=mist

    const nCerebrum = Math.floor(NODE_COUNT * 0.70);
    const nCerebellum = Math.floor(NODE_COUNT * 0.12);
    const nStem = Math.floor(NODE_COUNT * 0.05);
    const nStrands = Math.floor(NODE_COUNT * 0.08);
    const nMist = NODE_COUNT - nCerebrum - nCerebellum - nStem - nStrands;

    let pIdx = 0;

    // 1. Cerebrum (Left & Right Hemispheres with longitudinal fissure & gyri convolutions)
    for (let i = 0; i < nCerebrum; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2.0;
      const phi = Math.acos(2.0 * v - 1.0);

      const ex = Math.cos(theta) * Math.sin(phi);
      const ey = Math.cos(phi);
      const ez = Math.sin(theta) * Math.sin(phi);

      // Separate left and right hemispheres (longitudinal fissure)
      const hemiSign = (ez >= 0) ? 1.0 : -1.0;
      const zGap = hemiSign * 0.055;

      // Anatomical dimensions (length X=1.75, height Y=1.25, width Z=1.0)
      const rx = 1.74;
      const ry = 1.25;
      const rz = 0.98;

      // 3D gyri and sulci convolutions
      const freq = 7.5;
      const fold1 = Math.sin(ex * freq * 1.2 + ey * freq * 0.6);
      const fold2 = Math.cos(ey * freq * 1.4 + ez * freq * 0.8);
      const fold3 = Math.sin(ez * freq * 1.5 + ex * freq * 0.9);
      const gyri = fold1 * fold2 * fold3;

      const displacement = 0.12 * gyri + 0.04 * Math.sin(theta * 12.0) * Math.cos(phi * 8.0);
      const depthFactor = 1.0 - 0.06 * Math.pow(Math.random(), 1.5);

      let px = (ex * rx + displacement * ex) * depthFactor;
      let py = (ey * ry + displacement * ey) * depthFactor + 0.16;
      let pz = (ez * rz + displacement * ez) * depthFactor + zGap;

      // Temporal lobe dip
      if (px < 0.2 && px > -1.0 && py < 0.0) {
        py -= 0.15 * Math.cos(px * 2.5);
      }

      baseCoords.push({ x: px, y: py, z: pz });
      driftPhases.push(Math.random() * Math.PI * 2.0);
      nodeTypes.push(0);

      positions[pIdx * 3]     = px;
      positions[pIdx * 3 + 1] = py;
      positions[pIdx * 3 + 2] = pz;

      // Color: Gyri ridges are bright hot pink, sulci grooves are deep ruby pink
      const c = new T.Color();
      if (gyri > 0.2) {
        c.lerpColors(colHotPink, colWhite, (gyri - 0.2) * 0.6);
      } else if (gyri < -0.1) {
        c.lerpColors(colRosePink, colDeepPink, Math.abs(gyri));
      } else {
        c.lerpColors(colRosePink, colHotPink, Math.random() * 0.5);
      }
      colors[pIdx * 3]     = c.r;
      colors[pIdx * 3 + 1] = c.g;
      colors[pIdx * 3 + 2] = c.b;

      sizes[pIdx] = 3.6 + Math.random() * 2.4;
      pIdx++;
    }

    // 2. Cerebellum (Striated horizontal folia tucked under occipital lobe)
    for (let i = 0; i < nCerebellum; i++) {
      const u = Math.random();
      const v = Math.random();
      const th = u * Math.PI * 2.0;
      const ph = Math.acos(2.0 * v - 1.0);

      const cx = 1.05 + 0.48 * Math.cos(th) * Math.sin(ph);
      const cy = -0.74 + 0.38 * Math.cos(ph);
      const striation = 0.03 * Math.sin(cy * 46.0);
      const cz = 0.65 * Math.sin(th) * Math.sin(ph) + (Math.sin(th) >= 0 ? 0.04 : -0.04);

      const px = cx;
      const py = cy + striation;
      const pz = cz;

      baseCoords.push({ x: px, y: py, z: pz });
      driftPhases.push(Math.random() * Math.PI * 2.0);
      nodeTypes.push(1);

      positions[pIdx * 3]     = px;
      positions[pIdx * 3 + 1] = py;
      positions[pIdx * 3 + 2] = pz;

      const c = new T.Color().lerpColors(colNeonPink, colRosePink, Math.random() * 0.7);
      colors[pIdx * 3]     = c.r;
      colors[pIdx * 3 + 1] = c.g;
      colors[pIdx * 3 + 2] = c.b;

      sizes[pIdx] = 3.2 + Math.random() * 2.0;
      pIdx++;
    }

    // 3. Brainstem (Pons & Medulla)
    for (let i = 0; i < nStem; i++) {
      const t = Math.random();
      const angle = Math.random() * Math.PI * 2.0;
      const r = 0.24 * (1.0 - t * 0.45) * Math.sqrt(Math.random());
      const sx = 0.35 - t * 0.12 + Math.cos(angle) * r;
      const sy = -0.65 - t * 0.95;
      const sz = Math.sin(angle) * r;

      baseCoords.push({ x: sx, y: sy, z: sz });
      driftPhases.push(Math.random() * Math.PI * 2.0);
      nodeTypes.push(2);

      positions[pIdx * 3]     = sx;
      positions[pIdx * 3 + 1] = sy;
      positions[pIdx * 3 + 2] = sz;

      const c = new T.Color().lerpColors(colRosePink, colHotPink, 0.4);
      colors[pIdx * 3]     = c.r;
      colors[pIdx * 3 + 1] = c.g;
      colors[pIdx * 3 + 2] = c.b;

      sizes[pIdx] = 3.0 + Math.random() * 2.0;
      pIdx++;
    }

    // 4. Radiating Neural Strands & Synaptic Pathways
    const numBranches = 12;
    for (let b = 0; b < numBranches; b++) {
      const bTheta = (b / numBranches) * Math.PI * 2.0;
      const bPhi = (Math.random() - 0.5) * 1.2;
      const bDir = new T.Vector3(
        Math.cos(bTheta) * Math.cos(bPhi),
        Math.sin(bPhi),
        Math.sin(bTheta) * Math.cos(bPhi)
      );
      const pointsPerBranch = Math.floor(nStrands / numBranches);

      for (let j = 0; j < pointsPerBranch; j++) {
        const t = j / pointsPerBranch;
        const dist = 1.6 + t * 1.4;
        const curX = bDir.x * dist + Math.sin(t * 10.0 + b) * 0.15;
        const curY = bDir.y * dist + Math.cos(t * 8.0 + b) * 0.15 + 0.1;
        const curZ = bDir.z * dist + Math.sin(t * 6.0) * 0.12;

        baseCoords.push({ x: curX, y: curY, z: curZ });
        driftPhases.push(Math.random() * Math.PI * 2.0);
        nodeTypes.push(3);

        positions[pIdx * 3]     = curX;
        positions[pIdx * 3 + 1] = curY;
        positions[pIdx * 3 + 2] = curZ;

        // Strands glow brightly in hot pink
        const c = new T.Color().lerpColors(colHotPink, colWhite, t * 0.5);
        colors[pIdx * 3]     = c.r;
        colors[pIdx * 3 + 1] = c.g;
        colors[pIdx * 3 + 2] = c.b;

        sizes[pIdx] = 2.8 + (1.0 - t) * 2.5;
        pIdx++;
      }
    }

    // 5. Outer Ethereal Pink Mist (continuous soft diffusion)
    for (let i = 0; i < nMist; i++) {
      const baseI = Math.floor(Math.random() * nCerebrum);
      const bp = baseCoords[baseI];
      const dist = Math.hypot(bp.x, bp.y, bp.z) || 1;
      const haloDist = 0.12 + Math.random() * 0.35;

      const mx = bp.x + (bp.x / dist) * haloDist + (Math.random() - 0.5) * 0.12;
      const my = bp.y + (bp.y / dist) * haloDist + (Math.random() - 0.5) * 0.12;
      const mz = bp.z + (bp.z / dist) * haloDist + (Math.random() - 0.5) * 0.12;

      baseCoords.push({ x: mx, y: my, z: mz });
      driftPhases.push(Math.random() * Math.PI * 2.0);
      nodeTypes.push(4);

      positions[pIdx * 3]     = mx;
      positions[pIdx * 3 + 1] = my;
      positions[pIdx * 3 + 2] = mz;

      const c = new T.Color().lerpColors(colBlushPink, colNeonPink, Math.random() * 0.4);
      colors[pIdx * 3]     = c.r;
      colors[pIdx * 3 + 1] = c.g;
      colors[pIdx * 3 + 2] = c.b;

      sizes[pIdx] = 2.2 + Math.random() * 2.0;
      pIdx++;
    }

    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new T.BufferAttribute(sizes, 1));

    // Custom Particle Material with depth attenuation, pink tint & soft blending
    const pMaterial = new T.PointsMaterial({
      size: 4.2,
      map: pinkGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.90,
      blending: T.NormalBlending,
      depthWrite: false,
      sizeAttenuation: true
    });

    const brainParticles = new T.Points(geometry, pMaterial);
    worldGroup.add(brainParticles);

    // Neural Synapse Action Potentials (electric impulses traveling across neural pathways)
    const PULSE_COUNT = 80;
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
        speed: 0.008 + Math.random() * 0.016
      });
      pulseColors[i * 3]     = 1.0;
      pulseColors[i * 3 + 1] = 0.85; // white-hot pink
      pulseColors[i * 3 + 2] = 0.95;
    }

    const pulseGeometry = new T.BufferGeometry();
    pulseGeometry.setAttribute('position', new T.BufferAttribute(pulsePositions, 3));
    pulseGeometry.setAttribute('color', new T.BufferAttribute(pulseColors, 3));

    const pulseMaterial = new T.PointsMaterial({
      size: 7.5,
      map: pinkGlowTex,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      blending: T.NormalBlending,
      depthWrite: false
    });
    const pulsePoints = new T.Points(pulseGeometry, pulseMaterial);
    worldGroup.add(pulsePoints);

    // Responsive position: fills right 55-60%, leaves left side text 100% clean
    function updateLayout() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      if (w < 600) {
        worldGroup.position.set(0.65, -0.15, 0);
        worldGroup.scale.setScalar(0.95);
      } else if (w < 1024) {
        worldGroup.position.set(1.15, -0.10, 0);
        worldGroup.scale.setScalar(1.25);
      } else {
        const viewWidth = 2.0 * Math.tan((44 * Math.PI / 180) / 2.0) * camera.position.z * (w / h);
        const posX = (0.70 - 0.50) * viewWidth;
        worldGroup.position.set(posX, -0.10, 0);
        worldGroup.scale.setScalar(1.48);
      }
    }
    window.addEventListener('resize', updateLayout, { passive: true });
    updateLayout();

    canvas.style.opacity = '1';

    // Interactive pointer repulsion & spring dynamics
    let mouseX = 0, mouseY = 0;
    let targetRotY = 0.55, targetRotX = 0.0;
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
        targetRotY += dx * 0.005;
        targetRotX += dy * 0.005;
        prevMouseX = clientX;
        prevMouseY = clientY;
      }
    }

    function onPointerDown(e) {
      isDragging = true;
      prevMouseX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
      prevMouseY = e.clientY || (e.touches && e.touches[0].clientY) || 0;
      shockwaveRadius = 0.0; // Trigger interactive pink ripple shockwave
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

    // IntersectionObserver to pause rendering when off screen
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

      // 1. Smooth 3D Rotation (yaw + pitch sway like the DNA video)
      if (!RM) {
        if (!isDragging) {
          targetRotY += 0.0035; // gentle continuous 3D orbit
        }
        const tiltX = targetRotX - (mouseY * 0.18);
        const tiltY = targetRotY + (mouseX * 0.22);
        worldGroup.rotation.x += (tiltX - worldGroup.rotation.x) * 0.06;
        worldGroup.rotation.y += (tiltY - worldGroup.rotation.y) * 0.06;
        worldGroup.rotation.z = Math.sin(clock * 0.3) * 0.03;

        // Breathing pulse (1 +/- 0.014 at 0.2 Hz)
        const breathe = 1.0 + 0.014 * Math.sin(clock * 1.25);
        worldGroup.scale.setScalar(1.48 * breathe);
      }

      // 2. Shockwave ripple
      if (shockwaveRadius >= 0.0) {
        shockwaveRadius += 0.065;
        if (shockwaveRadius > 4.5) shockwaveRadius = -1.0;
      }

      // 3. Volumetric Particle Dynamics (peeling plumes & wave ripples)
      const posArr = geometry.attributes.position.array;
      const count = baseCoords.length;

      for (let i = 0; i < count; i++) {
        const base = baseCoords[i];
        const phase = driftPhases[i];
        const type = nodeTypes[i];

        let tx = base.x;
        let ty = base.y;
        let tz = base.z;

        // Plume peeling & curl drift
        if (type === 4 || (type === 0 && i % 4 === 0)) {
          const drift = Math.sin(clock * 0.9 + phase) * 0.08;
          const drift2 = Math.cos(clock * 0.7 + phase * 1.5) * 0.08;
          tx += drift;
          ty += drift2;
        }

        // Shockwave ripple displacement
        if (shockwaveRadius >= 0.0) {
          const distFromCenter = Math.hypot(tx, ty, tz);
          const diff = Math.abs(distFromCenter - shockwaveRadius);
          if (diff < 0.6) {
            const force = (0.6 - diff) * 0.32;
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

      // 4. Action Potential Synapses (electric impulses firing along pathways)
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
  } catch (err) {
    console.warn('3D Pink Brain initialization error:', err);
  }
})();
