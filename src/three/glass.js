// Main site background: a refractive glass shape with a field of glass pebbles, blue orbs and yellow rings.
// The camera travels down through the field as the page scrolls; mouse motion spins everything.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const DEPTH = 26; // world units travelled from top to bottom of the page
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

export function create({ THREE, renderer, scene, camera, colors, mobile, shape }) {
  camera.position.set(0, 0, 7);
  scene.background = colors.bg; // opaque: the glass refracts what is rendered behind it, not the page
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 1, thickness: 1.4, roughness: 0.04, ior: 1.5,
    dispersion: mobile ? 0 : 3, iridescence: 0.35, iridescenceIOR: 1.3,
    attenuationColor: colors.primary.clone().lerp(new THREE.Color(1, 1, 1), 0.6), attenuationDistance: 3,
    clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2,
  });
  // Pebbles fake the glass (no transmission pass): one real refractive object per frame is enough.
  const pebbleMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.05, metalness: 0, clearcoat: 1, iridescence: 0.4, envMapIntensity: 1.6,
    transparent: true, opacity: 0.45, depthWrite: false,
  });
  const blue = new THREE.MeshStandardMaterial({ color: colors.primary, roughness: 0.3, metalness: 0.2 });
  const yellow = new THREE.MeshStandardMaterial({ color: colors.accent, roughness: 0.35, metalness: 0.1 });

  // Hero composition: glass shape, ring and orbs.
  const group = new THREE.Group();
  scene.add(group);
  const blob = shape !== 'knot';
  const geo = blob
    ? new THREE.IcosahedronGeometry(1.25, mobile ? 18 : 36)
    : new THREE.TorusKnotGeometry(0.85, 0.3, mobile ? 140 : 260, mobile ? 20 : 36);
  // The blob wobbles on the GPU: vertices are pushed along the sphere normal, and the new normal is
  // rebuilt from two nearby displaced points, so the CPU does no per-vertex work.
  const uTime = { value: 0 };
  if (blob) {
    glassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
          uniform float uTime;
          vec3 wobble(vec3 p) {
            float k = 1.0 + 0.16 * sin(p.x * 1.7 + uTime * 0.8) * sin(p.y * 2.0 + uTime * 0.6) * sin(p.z * 1.5 + uTime)
                          + 0.06 * sin(p.x * 3.6 + p.y * 2.3 - uTime * 1.2);
            return p * k;
          }`)
        .replace('#include <beginnormal_vertex>', `
          float r = length(position);
          vec3 n0 = position / r;
          vec3 tg = normalize(cross(n0, abs(n0.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
          vec3 bt = cross(n0, tg);
          vec3 p0 = wobble(position);
          vec3 objectNormal = normalize(cross(wobble(normalize(position + tg * 0.01) * r) - p0, wobble(normalize(position + bt * 0.01) * r) - p0));
          #ifdef USE_TANGENT
            vec3 objectTangent = vec3(tangent.xyz);
          #endif`)
        .replace('#include <begin_vertex>', 'vec3 transformed = p0;');
    };
    glassMat.customProgramCacheKey = () => 'wobble';
  }
  const glass = new THREE.Mesh(geo, glassMat);
  glass.frustumCulled = false; // the wobble grows it past its stored bounds
  group.add(glass);
  const back = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 24, 160), yellow);
  ring.position.z = -1.6;
  back.add(ring);
  const orbs = [[1.7, 1.1, -1.2, 0.34], [1.4, -1.3, -1.4, 0.26], [-0.5, 1.6, -2.2, 0.16], [-1.1, -1.4, -0.8, 0.12]].map(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 32), blue);
    m.position.set(x, y, z);
    m.userData.y = y;
    back.add(m);
    return m;
  });
  group.add(back);

  // Field along the whole page, kept to the sides so the reading column stays clear.
  const rand = rng(11);
  const field = new THREE.Group();
  scene.add(field);
  const kinds = [
    [mobile ? 3 : 7, () => new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rand() * 0.35, 3), pebbleMat)],
    [mobile ? 5 : 11, () => new THREE.Mesh(new THREE.SphereGeometry(0.08 + rand() * 0.22, 24, 24), blue)],
    [mobile ? 3 : 6, () => new THREE.Mesh(new THREE.TorusGeometry(0.25 + rand() * 0.35, 0.035, 12, 80), yellow)],
  ];
  const items = [];
  let side = 1;
  for (const [n, make] of kinds) {
    for (let i = 0; i < n; i++) {
      const m = make();
      side = -side;
      const y = 1.5 - rand() * (DEPTH + 5);
      // near the hero, only on the far right: the title owns the left half
      m.position.set(y > -4 ? 4.6 + rand() * 2.5 : side * (2.2 + rand() * 3.4), y, -1 - rand() * 5);
      m.rotation.set(rand() * 6, rand() * 6, 0);
      m.userData = { y: m.position.y, speed: 0.1 + rand() * 0.3, phase: rand() * 6 };
      field.add(m);
      items.push(m);
    }
  }

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, -2); // relative to the camera, which carries the light down the page
  key.target.position.set(0, 0, -7);
  camera.add(key, key.target);
  scene.add(camera);

  let wideX = 0, homeY = 0, small = 1;

  return {
    resize(aspect) {
      const wide = aspect > 1.1;
      wideX = wide ? Math.min(2.8, aspect * 1.4) : 0;
      homeY = wide ? 0 : 1.3;
      small = wide ? 0.9 : Math.min(0.75, aspect * 1.1);
      field.scale.setScalar(wide ? 1 : 0.7);
    },
    update(t, spin, scroll) {
      uTime.value = t;
      const camY = -scroll.page * DEPTH;
      camera.position.y += (camY - camera.position.y) * 0.12;

      // Hero: big, on the right. Further down: smaller, drifting from side to side with the camera.
      const tx = (wideX || 1.6) * Math.cos(scroll.page * Math.PI * 3) * scroll.hero + wideX * (1 - scroll.hero);
      group.position.x += (tx - group.position.x) * 0.06;
      group.position.y += (camera.position.y + homeY * (1 - scroll.hero) - group.position.y) * 0.12;
      group.scale.setScalar(small * (1 - scroll.hero * 0.45));

      glass.rotation.set(spin.x + t * 0.1, spin.y + t * 0.15, 0);
      ring.rotation.set(0.4 - spin.x * 0.6, -spin.y * 0.6, t * 0.2);
      back.rotation.y = spin.y * 0.25;
      orbs.forEach((o, i) => { o.position.y = o.userData.y + Math.sin(t * 0.7 + i * 1.7) * 0.12; });

      field.rotation.y = spin.y * 0.12;
      field.rotation.x = spin.x * 0.08;
      for (const m of items) {
        const { y, speed, phase } = m.userData;
        m.position.y = y + Math.sin(t * speed * 2 + phase) * 0.2;
        m.rotation.x += 0.002 + speed * 0.004 + spin.vy * 0.5;
        m.rotation.y += 0.003 + spin.vx * 0.5;
      }
    },
  };
}
