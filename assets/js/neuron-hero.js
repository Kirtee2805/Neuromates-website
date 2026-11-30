/* Premium WebGL Particle-Neuron Hero */
(function() {
  const canvas = document.querySelector('#gl');
  const hero = document.querySelector('header.h');
  if (!canvas || !hero || !window.THREE) return;

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Responsive particle counts: 60k desktop (>1024), 25k tablet (600-1024), 12k mobile (<600)
  const isMobile = window.innerWidth < 600;
  const isTablet = window.innerWidth >= 600 && window.innerWidth <= 1024;
  const PARTICLE_COUNT = isMobile ? 12000 : (isTablet ? 25000 : 60000);

  let renderer, scene, camera, pointsMesh, material;
  let isVisible = true, isTabVisible = !document.hidden;
  let animId = null;

  // Setup Photo Trail container
  let trailContainer = document.querySelector('#nm-photo-trail');
  if (!trailContainer) {
    trailContainer = document.createElement('div');
    trailContainer.id = 'nm-photo-trail';
    hero.appendChild(trailContainer);
  }

  const TRAIL_IMAGES = [
    'assets/images/parkinsons-wearable.jpg',
    'assets/images/alzheimers-wearable.jpg',
    'assets/images/epilepsy-headband.jpg',
    'assets/images/rehab-leg.jpg',
    'assets/images/rehab-hand.jpg',
    'assets/images/rehab-face.jpg'
  ];
  let trailIdx = 0;
  let lastTrailX = -999, lastTrailY = -999;
  const activeTrailCards = [];

  function spawnTrailCard(x, y) {
    if (isMobile || isTablet || RM || window.innerWidth < 960) return;
    const img = document.createElement('img');
    img.src = TRAIL_IMAGES[trailIdx % TRAIL_IMAGES.length];
    trailIdx++;
    img.className = 'nm-trail-photo';
    img.style.left = x + 'px';
    img.style.top = y + 'px';
    trailContainer.appendChild(img);
    activeTrailCards.push(img);

    if (activeTrailCards.length > 6) {
      const old = activeTrailCards.shift();
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }

    requestAnimationFrame(() => {
      img.classList.add('vanish');
    });

    setTimeout(() => {
      const idx = activeTrailCards.indexOf(img);
      if (idx !== -1) activeTrailCards.splice(idx, 1);
      if (img.parentNode) img.parentNode.removeChild(img);
    }, 900);
  }

  // Pointer smoothing & scene unprojection
  const targetPointer = new THREE.Vector2(-999, -999);
  const smoothedPointer = new THREE.Vector2(-999, -999);
  const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const raycaster = new THREE.Raycaster();
  const mouseVec = new THREE.Vector2();

  function onPointerMove(e) {
    const rect = hero.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

    // Photo trail distance check
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    if (Math.hypot(localX - lastTrailX, localY - lastTrailY) >= 140) {
      lastTrailX = localX;
      lastTrailY = localY;
      spawnTrailCard(localX, localY);
    }

    if (camera) {
      mouseVec.x = (clientX / window.innerWidth) * 2 - 1;
      mouseVec.y = -(clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(mouseVec, camera);
      const intersect = new THREE.Vector3();
      raycaster.ray.intersectPlane(planeZ, intersect);
      if (intersect) {
        targetPointer.x = intersect.x;
        targetPointer.y = intersect.y;
      }
    }
  }

  function onPointerLeave() {
    targetPointer.set(-999, -999);
  }

  hero.addEventListener('pointermove', onPointerMove, { passive: true });
  hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
  hero.addEventListener('touchmove', onPointerMove, { passive: true });
  hero.addEventListener('touchend', onPointerLeave, { passive: true });

  // Condition Pills Hover Tints
  const condPills = hero.querySelectorAll('.chips span');
  const condColors = [
    new THREE.Color('#B0E6E7'), // Parkinson's sky
    new THREE.Color('#EED2F1'), // Alzheimer's lavender
    new THREE.Color('#BDEFD6'), // Epilepsy mint
    new THREE.Color('#FACFA2')  // Paralysis peach
  ];
  let currentCondColor = new THREE.Color('#000000');
  let targetCondColor = new THREE.Color('#000000');
  let currentCondStrength = 0.0;
  let targetCondStrength = 0.0;

  condPills.forEach((pill, idx) => {
    pill.addEventListener('pointerenter', () => {
      targetCondColor.copy(condColors[idx % condColors.length]);
      targetCondStrength = 1.0;
    });
    pill.addEventListener('pointerleave', () => {
      targetCondStrength = 0.0;
    });
  });

  // GLSL Shaders for Particle Neuron
  const vertexShader = `
    uniform float uTime;
    uniform float uAssemble;
    uniform float uPulsePos;
    uniform vec2 uPointer;
    uniform float uRepelRadius;
    uniform float uRepelStrength;
    uniform float uDisperse;
    uniform float uPixelRatio;

    attribute float aBranchT;
    attribute float aType;
    attribute vec3 aSeed;
    attribute float aPhase;
    attribute float aRing;
    attribute vec3 aScatter;

    varying float vType;
    varying float vBranchT;
    varying float vPulseActive;
    varying float vLife;
    varying float vRing;

    // Simplex 3D Noise implementation
    vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
    vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

    float snoise(vec3 v){
      const vec2 C = vec2(1.0/6.0, 1.0/3.0);
      const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
      vec3 i  = floor(v + dot(v, C.yyy));
      vec3 x0 = v - i + dot(i, C.xxx);
      vec3 g = step(x0.yzx, x0.xyz);
      vec3 l = 1.0 - g;
      vec3 i1 = min(g.xyz, l.zxy);
      vec3 i2 = max(g.xyz, l.zxy);
      vec3 x1 = x0 - i1 + 1.0 * C.xxx;
      vec3 x2 = x0 - i2 + 2.0 * C.xxx;
      vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
      i = mod(i, 289.0);
      vec4 p = permute(permute(permute(
                 i.z + vec4(0.0, i1.z, i2.z, 1.0))
               + i.y + vec4(0.0, i1.y, i2.y, 1.0))
               + i.x + vec4(0.0, i1.x, i2.x, 1.0));
      float n_ = 0.142857142857;
      vec3 ns = n_ * D.wyz - D.xzx;
      vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
      vec4 x_ = floor(j * ns.z);
      vec4 y_ = floor(j - 7.0 * x_);
      vec4 x = x_ * ns.x + ns.yyyy;
      vec4 y = y_ * ns.x + ns.yyyy;
      vec4 h = 1.0 - abs(x) - abs(y);
      vec4 b0 = vec4(x.xy, y.xy);
      vec4 b1 = vec4(x.zw, y.zw);
      vec4 s0 = floor(b0)*2.0 + 1.0;
      vec4 s1 = floor(b1)*2.0 + 1.0;
      vec4 sh = -step(h, vec4(0.0));
      vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
      vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
      vec3 p0 = a0.xyz; vec3 p1 = a0.yzw; vec3 p2 = a1.xyz; vec3 p3 = a1.yzw;
      vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
      p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
      vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
      m = m * m;
      return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
    }

    vec3 curlNoise(vec3 p) {
      const float e = 0.1;
      float n1 = snoise(vec3(p.x, p.y + e, p.z));
      float n2 = snoise(vec3(p.x, p.y - e, p.z));
      float n3 = snoise(vec3(p.x, p.y, p.z + e));
      float n4 = snoise(vec3(p.x, p.y, p.z - e));
      float n5 = snoise(vec3(p.x + e, p.y, p.z));
      float n6 = snoise(vec3(p.x - e, p.y, p.z));
      float x = (n3 - n4) - (n1 - n2);
      float y = (n5 - n6) - (n3 - n4);
      float z = (n1 - n2) - (n5 - n6);
      return vec3(x, y, z);
    }

    void main() {
      vec3 pos = position;

      // 1. Idle rotation (about 0.05 rad/s) & breathing
      float angle = uTime * 0.045;
      float ca = cos(angle);
      float sa = sin(angle);
      // Center rotation around soma (x ~ 1.4)
      vec3 pivot = vec3(1.4, -0.3, 0.0);
      vec3 relPos = pos - pivot;
      relPos.xz = mat2(ca, -sa, sa, ca) * relPos.xz;
      pos = relPos + pivot;

      float breathe = 1.0 + 0.024 * sin(uTime * 0.85);
      pos = pivot + (pos - pivot) * breathe;

      // 2. Plume shedding: continuous curl-noise drift outward, fade and respawn
      float life = fract(aPhase + uTime * 0.055);
      vec3 cOffset = curlNoise(pos * 0.6 + uTime * 0.15 + aSeed);
      float plumeScale = (aType == 3.0 ? 0.42 : (aType == 0.0 ? 0.09 : 0.22));
      pos += cOffset * life * plumeScale;

      // 3. Assemble load-in (0.0 to 1.0)
      pos = mix(aScatter, pos, uAssemble);

      // 4. Cursor repulsion: visibly parts around pointer within ~140px (~1.3 world units)
      if (uPointer.x > -900.0) {
        vec2 diff = pos.xy - uPointer;
        float d = length(diff);
        if (d < uRepelRadius && d > 0.001) {
          float force = (1.0 - smoothstep(0.0, uRepelRadius, d)) * uRepelStrength;
          pos.xy += (diff / d) * force;
        }
      }

      // 5. Scroll dispersion (uDisperse 0 to 1)
      if (uDisperse > 0.001) {
        pos.y += uDisperse * 2.8;
        vec3 disp = curlNoise(pos * 0.45 + aSeed * 2.0);
        pos += disp * uDisperse * 2.2;
      }

      // 6. Signal pulse calculation
      float pulseDist = abs(aBranchT - uPulsePos);
      float pulseActive = 1.0 - smoothstep(0.0, 0.075, pulseDist);

      // Size calculation with depth attenuation
      float baseSize = 4.0;
      if (aType == 0.0) baseSize = 4.8;       // soma
      else if (aType == 3.0) baseSize = 3.0;  // fine tips & plumes
      else if (aType == 6.0 || aType == 7.0) baseSize = 5.2; // sparkles
      else if (aType == 5.0) baseSize = 4.5;  // terminal bulbs

      if (pulseActive > 0.0) {
        baseSize *= (1.0 + 0.8 * pulseActive); // 1.8x growth
      }

      vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
      gl_PointSize = baseSize * (280.0 / -mvPosition.z) * (uPixelRatio / 2.0);
      gl_PointSize = clamp(gl_PointSize, 1.5, 38.0);

      gl_Position = projectionMatrix * mvPosition;

      vType = aType;
      vBranchT = aBranchT;
      vPulseActive = pulseActive;
      vLife = life;
      vRing = aRing;
    }
  `;

  const fragmentShader = `
    uniform vec3 uConditionTint;
    uniform float uConditionStrength;

    varying float vType;
    varying float vBranchT;
    varying float vPulseActive;
    varying float vLife;
    varying float vRing;

    void main() {
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if (dist > 0.5) discard;

      // Soft round particle with Gaussian falloff
      float alpha = smoothstep(0.5, 0.06, dist);

      // Faint ring accent on ~10% of particles
      if (vRing > 0.5) {
        float ring = smoothstep(0.48, 0.38, dist) * smoothstep(0.26, 0.38, dist);
        alpha = mix(alpha, alpha + ring * 0.45, 0.6);
      }

      // Exact palette from specification:
      // Soma & thick branches: teal #0F7B7C to #0B5F63
      // Mid dendrites: cyan #2CC7D1
      // Fine tips and shed plumes: lavender #B9A5E8 and soft pink #E58AB4 at low opacity
      // 3% bright pink #E0457B
      // 2% mint green #2DBE8E sparkle
      vec3 colTealPrimary = vec3(15.0, 123.0, 124.0) / 255.0; // #0F7B7C
      vec3 colTealDark    = vec3(11.0, 95.0, 99.0) / 255.0;   // #0B5F63
      vec3 colCyan        = vec3(44.0, 199.0, 209.0) / 255.0; // #2CC7D1
      vec3 colLavender    = vec3(185.0, 165.0, 232.0) / 255.0; // #B9A5E8
      vec3 colSoftPink    = vec3(229.0, 138.0, 180.0) / 255.0; // #E58AB4
      vec3 colBrightPink  = vec3(224.0, 69.0, 123.0) / 255.0; // #E0457B
      vec3 colMint        = vec3(45.0, 190.0, 142.0) / 255.0; // #2DBE8E
      vec3 colWhite       = vec3(1.0, 1.0, 1.0);

      vec3 color;
      float opacity = 0.88;

      if (vType == 6.0) {
        color = colBrightPink;
        opacity = 0.95;
      } else if (vType == 7.0) {
        color = colMint;
        opacity = 0.95;
      } else if (vType == 0.0) {
        color = mix(colTealDark, colTealPrimary, 0.5 + 0.5 * sin(vBranchT * 8.0));
        opacity = 0.92;
      } else if (vType == 1.0 || vType == 4.0 || vType == 5.0) {
        color = mix(colTealPrimary, colCyan, vBranchT);
        opacity = 0.86;
      } else if (vType == 2.0) {
        color = colCyan;
        opacity = 0.82;
      } else {
        // Fine tips and shed plumes: lavender & soft pink at low opacity
        color = mix(colLavender, colSoftPink, vLife);
        opacity = 0.45 * (1.0 - vLife * 0.65);
      }

      // Condition pill hover tint
      if (uConditionStrength > 0.001) {
        if (vType == 3.0 || vType == 2.0) {
          color = mix(color, uConditionTint, uConditionStrength * 0.82);
          opacity = mix(opacity, 0.78, uConditionStrength * 0.45);
        }
      }

      // Signal pulse: pink #E0457B core with a white-hot centre and soft cyan halo ring
      if (vPulseActive > 0.0) {
        float core = smoothstep(0.24, 0.0, dist);
        vec3 pulseCol = mix(colCyan, colBrightPink, smoothstep(0.45, 0.18, dist));
        pulseCol = mix(pulseCol, colWhite, core);
        color = mix(color, pulseCol, vPulseActive);
        opacity = mix(opacity, 1.0, vPulseActive * 0.65);
      }

      gl_FragColor = vec4(color, alpha * opacity);
    }
  `;

  // Initialize Three.js scene
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 50);
    camera.position.set(0, 0, 7.2);

    // Procedural Neuron Geometry Generation
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const branchT = new Float32Array(PARTICLE_COUNT);
    const pType = new Float32Array(PARTICLE_COUNT);
    const seed = new Float32Array(PARTICLE_COUNT * 3);
    const phase = new Float32Array(PARTICLE_COUNT);
    const ring = new Float32Array(PARTICLE_COUNT);
    const scatter = new Float32Array(PARTICLE_COUNT * 3);

    const nSoma = Math.floor(PARTICLE_COUNT * 0.22);
    const nAxon = Math.floor(PARTICLE_COUNT * 0.24);
    const nBoutons = Math.floor(PARTICLE_COUNT * 0.06);
    const nDend = PARTICLE_COUNT - nSoma - nAxon - nBoutons;

    const somaCenter = new THREE.Vector3(1.38, -0.32, 0.0);
    const somaRadius = 0.54;

    // 1. Soma particles (dense core, high density)
    for (let i = 0; i < nSoma; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2.0;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = somaRadius * Math.pow(Math.random(), 0.58);
      const nx = Math.sin(phi) * Math.cos(theta) * 1.15;
      const ny = Math.sin(phi) * Math.sin(theta) * 0.95;
      const nz = Math.cos(phi) * 0.85;

      const px = somaCenter.x + nx * r;
      const py = somaCenter.y + ny * r;
      const pz = somaCenter.z + nz * r;

      pos[i * 3] = px; pos[i * 3 + 1] = py; pos[i * 3 + 2] = pz;
      branchT[i] = 0.32 + 0.08 * (r / somaRadius);
      pType[i] = 0.0;
    }

    // 2. Axon particles (long diagonal sweeping projection to upper right)
    const axonStart = nSoma;
    const aP0 = new THREE.Vector3(somaCenter.x - 0.25, somaCenter.y - 0.15, 0.0);
    const aP1 = new THREE.Vector3(1.85, 0.38, 0.15);
    const aP2 = new THREE.Vector3(2.75, 1.28, 0.05);
    const aP3 = new THREE.Vector3(3.75, 2.18, 0.20);

    function getCubicBezier(t, p0, p1, p2, p3) {
      const mt = 1.0 - t;
      return new THREE.Vector3(
        mt*mt*mt*p0.x + 3.0*mt*mt*t*p1.x + 3.0*mt*t*t*p2.x + t*t*t*p3.x,
        mt*mt*mt*p0.y + 3.0*mt*mt*t*p1.y + 3.0*mt*t*t*p2.y + t*t*t*p3.y,
        mt*mt*mt*p0.z + 3.0*mt*mt*t*p1.z + 3.0*mt*t*t*p2.z + t*t*t*p3.z
      );
    }

    for (let i = 0; i < nAxon; i++) {
      const idx = axonStart + i;
      const t = Math.random();
      const pt = getCubicBezier(t, aP0, aP1, aP2, aP3);
      const rad = 0.088 * (1.0 - 0.52 * t);
      const ang = Math.random() * Math.PI * 2.0;
      const rDist = rad * Math.sqrt(Math.random());

      pos[idx * 3]     = pt.x - Math.sin(ang) * 0.6 * rDist;
      pos[idx * 3 + 1] = pt.y + Math.cos(ang) * 0.6 * rDist;
      pos[idx * 3 + 2] = pt.z + (Math.random() - 0.5) * 0.8 * rDist;

      branchT[idx] = 0.40 + 0.50 * t;
      pType[idx] = 4.0;
    }

    // 3. Boutons (Terminal Bulbs) at end of axon
    const boutonStart = axonStart + nAxon;
    const boutonCenters = [
      new THREE.Vector3(aP3.x + 0.28, aP3.y + 0.16, aP3.z - 0.1),
      new THREE.Vector3(aP3.x + 0.38, aP3.y - 0.06, aP3.z + 0.15),
      new THREE.Vector3(aP3.x + 0.16, aP3.y + 0.32, aP3.z + 0.05),
      new THREE.Vector3(aP3.x + 0.48, aP3.y + 0.22, aP3.z - 0.06),
      new THREE.Vector3(aP3.x + 0.22, aP3.y - 0.22, aP3.z + 0.12)
    ];

    for (let i = 0; i < nBoutons; i++) {
      const idx = boutonStart + i;
      const bc = boutonCenters[i % boutonCenters.length];
      const u = Math.random();
      const v = Math.random();
      const th = u * Math.PI * 2.0;
      const ph = Math.acos(2.0 * v - 1.0);
      const br = 0.13 * Math.pow(Math.random(), 0.6);

      pos[idx * 3]     = bc.x + br * Math.sin(ph) * Math.cos(th);
      pos[idx * 3 + 1] = bc.y + br * Math.sin(ph) * Math.sin(th);
      pos[idx * 3 + 2] = bc.z + br * Math.cos(ph);

      branchT[idx] = 0.90 + 0.10 * (i / nBoutons);
      pType[idx] = 5.0;
    }

    // 4. Dendrites (7 branching trunks)
    const dendStart = boutonStart + nBoutons;
    const numDends = 7;
    const dendPerBranch = Math.floor(nDend / numDends);

    const dendConfigs = [
      { dir: new THREE.Vector3(-0.85, 0.45, 0.1),  len: 1.65, curve: new THREE.Vector3(-0.35, 0.62, 0.2) },
      { dir: new THREE.Vector3(-0.65, -0.75, -0.1), len: 1.55, curve: new THREE.Vector3(-0.25, -0.42, 0.1) },
      { dir: new THREE.Vector3(-0.20, 0.95, -0.2),  len: 1.85, curve: new THREE.Vector3(0.22, 0.52, -0.1) },
      { dir: new THREE.Vector3(0.35, -0.92, 0.15),  len: 1.75, curve: new THREE.Vector3(0.42, -0.62, 0.2) },
      { dir: new THREE.Vector3(0.90, -0.40, -0.2),  len: 1.95, curve: new THREE.Vector3(0.62, -0.22, -0.3) },
      { dir: new THREE.Vector3(0.75, 0.65, 0.25),   len: 1.85, curve: new THREE.Vector3(0.52, 0.42, 0.1) },
      { dir: new THREE.Vector3(-0.40, -0.30, 0.4),  len: 1.35, curve: new THREE.Vector3(-0.32, -0.12, 0.5) }
    ];

    for (let d = 0; d < numDends; d++) {
      const bStart = dendStart + d * dendPerBranch;
      const bCount = (d < numDends - 1) ? dendPerBranch : (PARTICLE_COUNT - bStart);
      const cfg = dendConfigs[d];
      const root = somaCenter.clone().add(cfg.dir.clone().multiplyScalar(somaRadius * 0.8));
      const tip = somaCenter.clone().add(cfg.dir.clone().multiplyScalar(cfg.len)).add(cfg.curve);
      const mid = root.clone().add(tip).multiplyScalar(0.5).add(new THREE.Vector3(
        (Math.random() - 0.5) * 0.25,
        (Math.random() - 0.5) * 0.25,
        (Math.random() - 0.5) * 0.25
      ));

      for (let j = 0; j < bCount; j++) {
        const idx = bStart + j;
        const t = Math.random();
        const mt = 1.0 - t;
        const pt = new THREE.Vector3(
          mt*mt*root.x + 2.0*mt*t*mid.x + t*t*tip.x,
          mt*mt*root.y + 2.0*mt*t*mid.y + t*t*tip.y,
          mt*mt*root.z + 2.0*mt*t*mid.z + t*t*tip.z
        );

        if (t > 0.52 && Math.random() < 0.45) {
          const subT = (t - 0.52) / 0.48;
          pt.x += (Math.random() - 0.5) * subT * 0.55;
          pt.y += (Math.random() - 0.5) * subT * 0.55;
          pt.z += (Math.random() - 0.5) * subT * 0.35;
        }

        const rad = 0.12 * (1.0 - 0.75 * t);
        const ang = Math.random() * Math.PI * 2.0;
        const rDist = rad * Math.sqrt(Math.random());
        pt.x += Math.cos(ang) * rDist;
        pt.y += Math.sin(ang) * rDist;
        pt.z += (Math.random() - 0.5) * rDist;

        pos[idx * 3]     = pt.x;
        pos[idx * 3 + 1] = pt.y;
        pos[idx * 3 + 2] = pt.z;

        branchT[idx] = (1.0 - t) * 0.32;
        pType[idx] = (t < 0.35) ? 1.0 : ((t < 0.75) ? 2.0 : 3.0);
      }
    }

    // Assign sparkles, rings, phases, seeds, and scatter positions
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      seed[i * 3]     = (Math.random() - 0.5) * 10.0;
      seed[i * 3 + 1] = (Math.random() - 0.5) * 10.0;
      seed[i * 3 + 2] = (Math.random() - 0.5) * 10.0;

      phase[i] = Math.random();
      ring[i] = (Math.random() < 0.10) ? 1.0 : 0.0;

      const rSp = Math.random();
      if (rSp < 0.03) {
        pType[i] = 6.0; // 3% bright pink #E0457B
      } else if (rSp < 0.05) {
        pType[i] = 7.0; // 2% mint green #2DBE8E sparkle
      }

      // Initial scattered noise positions for 1.8s load-in
      const sTh = Math.random() * Math.PI * 2.0;
      const sPh = Math.acos(2.0 * Math.random() - 1.0);
      const sDist = 4.8 * Math.sqrt(Math.random()) + 0.8;
      scatter[i * 3]     = sDist * Math.sin(sPh) * Math.cos(sTh) + 1.2;
      scatter[i * 3 + 1] = sDist * Math.sin(sPh) * Math.sin(sTh);
      scatter[i * 3 + 2] = sDist * Math.cos(sPh);
    }

    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('aBranchT', new THREE.BufferAttribute(branchT, 1));
    geom.setAttribute('aType', new THREE.BufferAttribute(pType, 1));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geom.setAttribute('aRing', new THREE.BufferAttribute(ring, 1));
    geom.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));

    material = new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      uniforms: {
        uTime: { value: 0.0 },
        uAssemble: { value: RM ? 1.0 : 0.0 },
        uPulsePos: { value: -1.0 },
        uPointer: { value: new THREE.Vector2(-999, -999) },
        uRepelRadius: { value: 1.35 },
        uRepelStrength: { value: 0.62 },
        uDisperse: { value: 0.0 },
        uConditionTint: { value: new THREE.Color('#000000') },
        uConditionStrength: { value: 0.0 },
        uPixelRatio: { value: dpr }
      },
      transparent: true,
      blending: THREE.NormalBlending,
      depthWrite: false
    });

    pointsMesh = new THREE.Points(geom, material);
    scene.add(pointsMesh);

    // Responsive position & scaling
    function updateResponsiveLayout() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);

      if (w < 600) {
        // Mobile layout: position neuron slightly to right and scale down
        pointsMesh.position.set(0.4, 0.2, 0);
        pointsMesh.scale.setScalar(0.78);
      } else if (w < 1024) {
        // Tablet layout
        pointsMesh.position.set(0.7, 0.1, 0);
        pointsMesh.scale.setScalar(0.9);
      } else {
        // Desktop layout
        pointsMesh.position.set(0.1, 0.0, 0);
        pointsMesh.scale.setScalar(1.0);
      }
    }
    window.addEventListener('resize', updateResponsiveLayout, { passive: true });
    updateResponsiveLayout();

    // Fade in canvas
    canvas.style.opacity = '1';

    // 1.8s Load-in Assemble Cubic-Bezier: cubic-bezier(.22,1,.36,1)
    const assembleStartTime = performance.now();
    const ASSEMBLE_DURATION = 1800; // ms

    function cubicBezier(t, p1x, p1y, p2x, p2y) {
      // Numerical approximation of cubic bezier progress
      const cx = 3.0 * p1x;
      const bx = 3.0 * (p2x - p1x) - cx;
      const ax = 1.0 - cx - bx;
      const cy = 3.0 * p1y;
      const by = 3.0 * (p2y - p1y) - cy;
      const ay = 1.0 - cy - by;

      function sampleCurveX(tVal) { return ((ax * tVal + bx) * tVal + cx) * tVal; }
      function sampleCurveY(tVal) { return ((ay * tVal + by) * tVal + cy) * tVal; }

      let t2 = t;
      for (let i = 0; i < 8; i++) {
        const x2 = sampleCurveX(t2) - t;
        if (Math.abs(x2) < 1e-4) return sampleCurveY(t2);
        const d2 = (3.0 * ax * t2 + 2.0 * bx) * t2 + cx;
        if (Math.abs(d2) < 1e-4) break;
        t2 -= x2 / d2;
      }
      return sampleCurveY(t2);
    }

    let headlineRevealed = false;
    function triggerHeadlineReveal() {
      if (headlineRevealed) return;
      headlineRevealed = true;
      hero.classList.add('nm-hero-revealed');
    }

    if (RM) {
      triggerHeadlineReveal();
    }

    // Signal Pulse timing (every 3.2s)
    const PULSE_INTERVAL = 3.2;

    // IntersectionObserver to pause rendering when off screen
    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (isVisible && isTabVisible && !animId && !RM) {
        lastTime = performance.now();
        animId = requestAnimationFrame(renderLoop);
      }
    }, { threshold: 0.05 });
    io.observe(hero);

    document.addEventListener('visibilitychange', () => {
      isTabVisible = !document.hidden;
      if (isVisible && isTabVisible && !animId && !RM) {
        lastTime = performance.now();
        animId = requestAnimationFrame(renderLoop);
      }
    });

    let lastTime = performance.now();
    let totalTime = 0;

    function renderLoop(now) {
      animId = null;
      if (!isVisible || !isTabVisible) return;

      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      totalTime += delta;

      // Assemble progress
      if (!RM && material.uniforms.uAssemble.value < 1.0) {
        const elapsed = now - assembleStartTime;
        const progress = Math.min(1.0, elapsed / ASSEMBLE_DURATION);
        const eased = cubicBezier(progress, 0.22, 1.0, 0.36, 1.0);
        material.uniforms.uAssemble.value = eased;
        if (progress >= 1.0) {
          material.uniforms.uAssemble.value = 1.0;
          triggerHeadlineReveal();
        }
      }

      material.uniforms.uTime.value = totalTime;

      // Signal pulse progress (travels along neuron 0.0 to 1.0 every 3.2s)
      if (!RM) {
        const pulseCycle = (totalTime % PULSE_INTERVAL) / (PULSE_INTERVAL * 0.72);
        material.uniforms.uPulsePos.value = (pulseCycle <= 1.0) ? pulseCycle : -1.0;
      }

      // Smooth cursor repulsion
      if (targetPointer.x > -900.0) {
        smoothedPointer.x += (targetPointer.x - smoothedPointer.x) * 0.12;
        smoothedPointer.y += (targetPointer.y - smoothedPointer.y) * 0.12;
        material.uniforms.uPointer.value.copy(smoothedPointer);
      } else {
        smoothedPointer.set(-999, -999);
        material.uniforms.uPointer.value.copy(smoothedPointer);
      }

      // Smooth condition tint transitions
      currentCondStrength += (targetCondStrength - currentCondStrength) * 0.1;
      currentCondColor.lerp(targetCondColor, 0.1);
      material.uniforms.uConditionStrength.value = currentCondStrength;
      material.uniforms.uConditionTint.value.copy(currentCondColor);

      // Scroll dispersion (uDisperse uniform)
      if (!RM) {
        const scrollProgress = Math.max(0, Math.min(1, window.scrollY / (window.innerHeight * 0.85)));
        material.uniforms.uDisperse.value = scrollProgress;
      }

      renderer.render(scene, camera);

      if (!RM) {
        animId = requestAnimationFrame(renderLoop);
      }
    }

    if (RM) {
      // Single static frame for prefers-reduced-motion
      material.uniforms.uAssemble.value = 1.0;
      material.uniforms.uTime.value = 1.0;
      renderer.render(scene, camera);
    } else {
      animId = requestAnimationFrame(renderLoop);
    }

  } catch (err) {
    console.warn('WebGL Particle Neuron Error:', err);
    // WebGL Fallback: render static SVG/WebP neuron
    canvas.style.display = 'none';
    const fallback = document.createElement('div');
    fallback.className = 'nm-hero-fallback-neuron';
    hero.appendChild(fallback);
  }
})();
