/* Premium WebGL Particle BRAIN Hero — Neuro Mates */
(function() {
  const canvas = document.querySelector('#gl');
  const hero = document.querySelector('header.h');
  if (!canvas || !hero || !window.THREE) return;

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Responsive particle counts: 150k desktop (>1024), 60k tablet (600-1024), 30k mobile (<600)
  const isMobile = window.innerWidth < 600;
  const isTablet = window.innerWidth >= 600 && window.innerWidth <= 1024;
  const PARTICLE_COUNT = isMobile ? 30000 : (isTablet ? 60000 : 150000);

  let renderer, scene, camera, pointsMesh, material;
  let isVisible = true, isTabVisible = !document.hidden;
  let animId = null;

  // Setup Photo Trail container (desktop only)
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

  // Pointer smoothing & scene unprojection for cursor parting & tangential swirl
  const targetPointer = new THREE.Vector2(-999, -999);
  const smoothedPointer = new THREE.Vector2(-999, -999);
  const planeZ = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const raycaster = new THREE.Raycaster();
  const mouseVec = new THREE.Vector2();

  function onPointerMove(e) {
    const rect = hero.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0].clientY) || 0;

    // Photo trail distance check (~140px)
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

  // GLSL Shaders for Volumetric Brain with Depth Shading, Curl-Noise Plumes & Pulse
  const vertexShader = `
    uniform float uTime;
    uniform float uAssemble;
    uniform float uPulsePos;
    uniform vec2 uPointer;
    uniform float uRepelRadius;
    uniform float uRepelStrength;
    uniform float uDisperse;
    uniform float uPixelRatio;
    uniform float uYaw;
    uniform float uPitch;
    uniform float uBreathe;

    attribute float aDensity;
    attribute float aType;
    attribute vec3 aSeed;
    attribute float aPhase;
    attribute vec3 aScatter;

    varying float vType;
    varying float vDensity;
    varying float vPulseActive;
    varying float vLife;
    varying float vBaseX;
    varying float vDepthNorm;

    // Simplex 3D Noise for Curl Noise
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
      const float e = 0.08;
      float n1 = snoise(vec3(p.x, p.y + e, p.z));
      float n2 = snoise(vec3(p.x, p.y - e, p.z));
      float n3 = snoise(vec3(p.x, p.y, p.z + e));
      float n4 = snoise(vec3(p.x, p.y, p.z - e));
      float n5 = snoise(vec3(p.x + e, p.y, p.z));
      float n6 = snoise(vec3(p.x - e, p.y, p.z));
      float x = (n3 - n4) - (n1 - n2);
      float y = (n5 - n6) - (n3 - n4);
      float z = (n1 - n2) - (n5 - n6);
      return normalize(vec3(x, y, z));
    }

    void main() {
      vec3 pos = position;
      vBaseX = pos.x;

      // 1. Plumes: 30-35% shed along 3D curl-noise flow (freq 1.2, speed 0.12), travel up to 18% radius
      float life = fract(aPhase + uTime * 0.045);
      if (aSeed.x > 0.35) { // ~33% of particles shed
        vec3 cFlow = curlNoise(pos * 1.2 + uTime * 0.12 + aSeed);
        float envelope = sin(life * 3.14159265);
        float plumeDist = 0.38 * envelope; // ~18% of brain radius
        pos += cFlow * plumeDist;
      }

      // 2. Breathing: scale 1 +/- 0.012 at 0.2 Hz
      pos *= uBreathe;

      // 3. 3D Orbit: yaw sways +/-40 deg around side profile, pitch 0.08 rad sine
      float cp = cos(uPitch), sp = sin(uPitch);
      pos.yz = mat2(cp, -sp, sp, cp) * pos.yz;
      float cy = cos(uYaw), sy = sin(uYaw);
      pos.xz = mat2(cy, sy, -sy, cy) * pos.xz;

      // 4. Assemble load-in (2.0s cubic-bezier)
      pos = mix(aScatter, pos, uAssemble);

      // 5. Cursor repulsion: visibly parts with smooth falloff plus slight tangential swirl
      if (uPointer.x > -900.0) {
        vec2 diff = pos.xy - uPointer;
        float d = length(diff);
        if (d < uRepelRadius && d > 0.001) {
          float falloff = (1.0 - smoothstep(0.0, uRepelRadius, d)) * uRepelStrength;
          vec2 radial = (diff / d) * falloff;
          vec2 swirl = vec2(-diff.y, diff.x) / d * falloff * 0.35;
          pos.xy += radial + swirl;
        }
      }

      // 6. Scroll dispersion (uDisperse 0 to 1)
      if (uDisperse > 0.001) {
        pos.y += uDisperse * 3.2;
        vec3 disp = curlNoise(pos * 0.5 + aSeed * 2.0);
        pos += disp * uDisperse * 2.6;
      }

      // 7. Signal pulse: sweeps front to back every 4.5s
      float normX = clamp((vBaseX + 1.85) / 3.7, 0.0, 1.0);
      float pulseDist = abs(normX - uPulsePos);
      float pulseActive = 1.0 - smoothstep(0.0, 0.08, pulseDist);

      vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
      float depth = -mvPos.z;
      vDepthNorm = clamp((depth - 4.6) / 3.2, 0.0, 1.0);

      // Point size by depth (near larger and sharper)
      float pSize = mix(3.6, 2.3, vDepthNorm);
      if (aType == 3.0) pSize *= 0.8;
      if (aType == 4.0 || aType == 5.0) pSize *= 1.35;
      if (pulseActive > 0.0) pSize *= (1.0 + 0.6 * pulseActive);

      gl_PointSize = pSize * (310.0 / depth) * (uPixelRatio / 1.5);
      gl_PointSize = clamp(gl_PointSize, 1.0, 22.0);

      gl_Position = projectionMatrix * mvPos;

      vType = aType;
      vDensity = aDensity;
      vPulseActive = pulseActive;
      vLife = life;
    }
  `;

  const fragmentShader = `
    uniform vec3 uConditionTint;
    uniform float uConditionStrength;

    varying float vType;
    varying float vDensity;
    varying float vPulseActive;
    varying float vLife;
    varying float vBaseX;
    varying float vDepthNorm;

    void main() {
      vec2 coord = gl_PointCoord - vec2(0.5);
      float dist = length(coord);
      if (dist > 0.5) discard;

      // Soft Gaussian point sprite (about 3-4 px sprites, alpha about 0.12 each)
      float gaussian = exp(-dist * dist * 9.0);

      // Colors from prompt and site theme:
      // Frontal lobe teal: #0F7B7C
      // Middle cyan: #2CC7D1
      // Occipital lobe & cerebellum lavender: #B98CE6
      // Crevices / dense overlapping: #0B4F55
      // Background cream: #F5F4ED
      // Sparkles: pink #E0457B, mint #2DBE8E
      vec3 colTeal     = vec3(15.0, 123.0, 124.0) / 255.0; // #0F7B7C
      vec3 colCyan     = vec3(44.0, 199.0, 209.0) / 255.0; // #2CC7D1
      vec3 colLavender = vec3(185.0, 140.0, 230.0) / 255.0;// #B98CE6
      vec3 colDeepTeal = vec3(11.0, 79.0, 85.0) / 255.0;   // #0B4F55
      vec3 colCream    = vec3(245.0, 244.0, 237.0) / 255.0;// #F5F4ED
      vec3 colPink     = vec3(224.0, 69.0, 123.0) / 255.0; // #E0457B
      vec3 colMint     = vec3(45.0, 190.0, 142.0) / 255.0; // #2DBE8E
      vec3 colWhite    = vec3(1.0, 1.0, 1.0);

      // Front-to-back gradient based on anatomical position
      float ftb = clamp((vBaseX + 1.85) / 3.7, 0.0, 1.0);
      vec3 baseCol;
      if (ftb < 0.5) {
        baseCol = mix(colTeal, colCyan, ftb * 2.0);
      } else {
        baseCol = mix(colCyan, colLavender, (ftb - 0.5) * 2.0);
      }

      // Dense or overlapping areas: darken toward deep teal #0B4F55
      baseCol = mix(colDeepTeal, baseCol, 0.42 + 0.58 * vDensity);

      // Depth shading:
      // Near particles: full saturation, alpha 0.7-0.9
      // Far particles: mix 60% toward cream, alpha 0.15-0.3
      vec3 finalCol = mix(baseCol, colCream, vDepthNorm * 0.60);
      float depthAlpha = mix(0.88, 0.22, vDepthNorm);

      // Normal alpha blending: sprite alpha ~ 0.12 so overlap accumulates smoothly into solid form
      float spriteAlpha = 0.13 * depthAlpha;
      if (vType == 3.0) spriteAlpha *= 0.45; // outer mist

      // Condition pill hover tint
      if (uConditionStrength > 0.001) {
        finalCol = mix(finalCol, uConditionTint, uConditionStrength * 0.65);
      }

      // Sparkles: 3% pink, 2% mint
      if (vType == 4.0) {
        finalCol = colPink;
        spriteAlpha = 0.85;
      } else if (vType == 5.0) {
        finalCol = colMint;
        spriteAlpha = 0.85;
      }

      // Signal pulse: brighten by 60%, pink #E0457B core with white-hot centre
      if (vPulseActive > 0.0) {
        vec3 pulseCol = mix(colPink, colWhite, smoothstep(0.35, 0.0, dist));
        finalCol = mix(finalCol * 1.6, pulseCol, vPulseActive * 0.85);
        spriteAlpha = mix(spriteAlpha, 0.80, vPulseActive * 0.75);
      }

      gl_FragColor = vec4(finalCol, gaussian * spriteAlpha);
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
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 50);
    camera.position.set(0, 0, 6.4);

    // Procedural Anatomical 3D Human Brain Generation
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(PARTICLE_COUNT * 3);
    const density = new Float32Array(PARTICLE_COUNT);
    const pType = new Float32Array(PARTICLE_COUNT);
    const seed = new Float32Array(PARTICLE_COUNT * 3);
    const phase = new Float32Array(PARTICLE_COUNT);
    const scatter = new Float32Array(PARTICLE_COUNT * 3);

    const nCerebrum = Math.floor(PARTICLE_COUNT * 0.74);
    const nCerebellum = Math.floor(PARTICLE_COUNT * 0.15);
    const nStem = Math.floor(PARTICLE_COUNT * 0.04);
    const nMist = PARTICLE_COUNT - nCerebrum - nCerebellum - nStem;

    let pIdx = 0;

    // 1. Cerebrum (Left & Right Hemispheres with longitudinal fissure & gyri folds)
    for (let i = 0; i < nCerebrum; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2.0;
      const phi = Math.acos(2.0 * v - 1.0);

      const ex = Math.cos(theta) * Math.sin(phi);
      const ey = Math.cos(phi);
      const ez = Math.sin(theta) * Math.sin(phi);

      const hemiSign = (ez >= 0) ? 1.0 : -1.0;
      const zGap = hemiSign * 0.055;

      const rx = 1.74;
      const ry = 1.24;
      const rz = 0.98;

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

      if (px < 0.2 && px > -1.0 && py < 0.0) {
        py -= 0.15 * Math.cos(px * 2.5);
      }

      pos[pIdx * 3]     = px;
      pos[pIdx * 3 + 1] = py;
      pos[pIdx * 3 + 2] = pz;

      density[pIdx] = 0.5 + 0.5 * gyri;
      pType[pIdx] = 0.0;
      pIdx++;
    }

    // 2. Cerebellum (Posterior-inferior, striated horizontal folia)
    for (let i = 0; i < nCerebellum; i++) {
      const u = Math.random();
      const v = Math.random();
      const th = u * Math.PI * 2.0;
      const ph = Math.acos(2.0 * v - 1.0);

      const cx = 1.05 + 0.48 * Math.cos(th) * Math.sin(ph);
      const cy = -0.74 + 0.38 * Math.cos(ph);
      const striation = 0.03 * Math.sin(cy * 46.0);
      const cz = 0.65 * Math.sin(th) * Math.sin(ph) + (Math.sin(th) >= 0 ? 0.04 : -0.04);

      pos[pIdx * 3]     = cx;
      pos[pIdx * 3 + 1] = cy + striation;
      pos[pIdx * 3 + 2] = cz;

      density[pIdx] = 0.72;
      pType[pIdx] = 1.0;
      pIdx++;
    }

    // 3. Brainstem (Pons & Medulla extending downwards)
    for (let i = 0; i < nStem; i++) {
      const t = Math.random();
      const angle = Math.random() * Math.PI * 2.0;
      const r = 0.24 * (1.0 - t * 0.45) * Math.sqrt(Math.random());
      const sx = 0.35 - t * 0.12 + Math.cos(angle) * r;
      const sy = -0.65 - t * 0.95;
      const sz = Math.sin(angle) * r;

      pos[pIdx * 3]     = sx;
      pos[pIdx * 3 + 1] = sy;
      pos[pIdx * 3 + 2] = sz;

      density[pIdx] = 0.65;
      pType[pIdx] = 2.0;
      pIdx++;
    }

    // 4. Outer Mist & Halo (Faint halo of tiny low-opacity particles)
    for (let i = 0; i < nMist; i++) {
      const baseI = Math.floor(Math.random() * nCerebrum);
      const bx = pos[baseI * 3];
      const by = pos[baseI * 3 + 1];
      const bz = pos[baseI * 3 + 2];
      const len = Math.hypot(bx, by, bz) || 1;
      const haloDist = 0.10 + Math.random() * 0.24;

      pos[pIdx * 3]     = bx + (bx / len) * haloDist + (Math.random() - 0.5) * 0.08;
      pos[pIdx * 3 + 1] = by + (by / len) * haloDist + (Math.random() - 0.5) * 0.08;
      pos[pIdx * 3 + 2] = bz + (bz / len) * haloDist + (Math.random() - 0.5) * 0.08;

      density[pIdx] = 0.15;
      pType[pIdx] = 3.0;
      pIdx++;
    }

    // Assign sparkles, seeds, phases, and scatter positions
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      seed[i * 3]     = (Math.random() - 0.5) * 10.0;
      seed[i * 3 + 1] = (Math.random() - 0.5) * 10.0;
      seed[i * 3 + 2] = (Math.random() - 0.5) * 10.0;

      phase[i] = Math.random();

      const rSp = Math.random();
      if (rSp < 0.03) {
        pType[i] = 4.0;
      } else if (rSp < 0.05) {
        pType[i] = 5.0;
      }

      const sTh = Math.random() * Math.PI * 2.0;
      const sPh = Math.acos(2.0 * Math.random() - 1.0);
      const sDist = 5.2 * Math.sqrt(Math.random()) + 0.6;
      scatter[i * 3]     = sDist * Math.sin(sPh) * Math.cos(sTh) + 1.6;
      scatter[i * 3 + 1] = sDist * Math.sin(sPh) * Math.sin(sTh);
      scatter[i * 3 + 2] = sDist * Math.cos(sPh);
    }

    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('aDensity', new THREE.BufferAttribute(density, 1));
    geom.setAttribute('aType', new THREE.BufferAttribute(pType, 1));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    geom.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));

    material = new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      uniforms: {
        uTime: { value: 0.0 },
        uAssemble: { value: RM ? 1.0 : 0.0 },
        uPulsePos: { value: -1.0 },
        uPointer: { value: new THREE.Vector2(-999, -999) },
        uRepelRadius: { value: 1.4 },
        uRepelStrength: { value: 0.65 },
        uDisperse: { value: 0.0 },
        uConditionTint: { value: new THREE.Color('#000000') },
        uConditionStrength: { value: 0.0 },
        uPixelRatio: { value: dpr },
        uYaw: { value: 0.61 },
        uPitch: { value: 0.0 },
        uBreathe: { value: 1.0 }
      },
      transparent: true,
      blending: THREE.NormalBlending,
      depthWrite: false
    });

    pointsMesh = new THREE.Points(geom, material);
    scene.add(pointsMesh);

    function updateResponsiveLayout() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      material.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.5);

      if (w < 600) {
        pointsMesh.position.set(0.65, -0.15, 0);
        pointsMesh.scale.setScalar(1.08);
      } else if (w < 1024) {
        pointsMesh.position.set(1.15, -0.1, 0);
        pointsMesh.scale.setScalar(1.32);
      } else {
        const viewWidth = 2.0 * Math.tan((44 * Math.PI / 180) / 2.0) * camera.position.z * (w / h);
        const posX = (0.70 - 0.50) * viewWidth;
        pointsMesh.position.set(posX, -0.12, 0);
        pointsMesh.scale.setScalar(1.56);
      }
    }
    window.addEventListener('resize', updateResponsiveLayout, { passive: true });
    updateResponsiveLayout();

    canvas.style.opacity = '1';

    const assembleStartTime = performance.now();
    const ASSEMBLE_DURATION = 2000;

    function cubicBezier(t, p1x, p1y, p2x, p2y) {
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

    const PULSE_INTERVAL = 4.5;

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

      if (!RM) {
        const yawBase = 0.58;
        const yawSway = 0.698;
        const yaw = yawBase + yawSway * Math.sin(totalTime * (Math.PI * 2.0 / 40.0));
        const pitch = 0.08 * Math.sin(totalTime * 0.4);
        material.uniforms.uYaw.value = yaw;
        material.uniforms.uPitch.value = pitch;

        const breathe = 1.0 + 0.012 * Math.sin(totalTime * (Math.PI * 2.0 * 0.2));
        material.uniforms.uBreathe.value = breathe;
      }

      if (!RM) {
        const pulseCycle = (totalTime % PULSE_INTERVAL) / (PULSE_INTERVAL * 0.65);
        material.uniforms.uPulsePos.value = (pulseCycle <= 1.0) ? pulseCycle : -1.0;
      }

      if (targetPointer.x > -900.0) {
        smoothedPointer.x += (targetPointer.x - smoothedPointer.x) * 0.12;
        smoothedPointer.y += (targetPointer.y - smoothedPointer.y) * 0.12;
        material.uniforms.uPointer.value.copy(smoothedPointer);
      } else {
        smoothedPointer.set(-999, -999);
        material.uniforms.uPointer.value.copy(smoothedPointer);
      }

      currentCondStrength += (targetCondStrength - currentCondStrength) * 0.1;
      currentCondColor.lerp(targetCondColor, 0.1);
      material.uniforms.uConditionStrength.value = currentCondStrength;
      material.uniforms.uConditionTint.value.copy(currentCondColor);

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
      material.uniforms.uAssemble.value = 1.0;
      material.uniforms.uTime.value = 1.0;
      renderer.render(scene, camera);
    } else {
      animId = requestAnimationFrame(renderLoop);
    }

  } catch (err) {
    console.warn('WebGL Particle Brain Error:', err);
    canvas.style.display = 'none';
    const fallback = document.createElement('div');
    fallback.className = 'nm-hero-fallback-neuron';
    hero.appendChild(fallback);
  }
})();
