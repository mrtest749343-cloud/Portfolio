// Main hero: refractive glass shape over blue/yellow forms, tilting toward the cursor.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export function create({ THREE, renderer, scene, camera, colors, mobile, shape }) {
  camera.position.set(0, 0, 7);
  scene.background = colors.bg; // opaque: the glass refracts what is rendered behind it, not the page
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

  const group = new THREE.Group();
  scene.add(group);

  // Glass. Blob vertices are displaced on the CPU each frame (indexed geometry so normals stay smooth).
  const blob = shape !== 'knot';
  let geo = blob
    ? new THREE.IcosahedronGeometry(1.25, mobile ? 18 : 36)
    : new THREE.TorusKnotGeometry(0.85, 0.3, mobile ? 140 : 260, mobile ? 20 : 36);
  if (blob) {
    geo.deleteAttribute('normal');
    geo.deleteAttribute('uv');
    geo = mergeVertices(geo);
    geo.computeVertexNormals();
  }
  const base = geo.attributes.position.array.slice();
  const glass = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 1, thickness: 1.4, roughness: 0.04, ior: 1.5,
    dispersion: mobile ? 0 : 3, iridescence: 0.35, iridescenceIOR: 1.3,
    attenuationColor: colors.primary.clone().lerp(new THREE.Color(1, 1, 1), 0.6), attenuationDistance: 3,
    clearcoat: 1, clearcoatRoughness: 0.05,
    envMapIntensity: 1.2,
  }));
  group.add(glass);

  // Opaque forms behind the glass give the refraction its colors.
  const back = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 24, 160), new THREE.MeshStandardMaterial({ color: colors.accent, roughness: 0.35, metalness: 0.1 }));
  ring.position.z = -1.6;
  back.add(ring);
  const blue = new THREE.MeshStandardMaterial({ color: colors.primary, roughness: 0.3, metalness: 0.2 });
  const orbs = [[-1.6, 1.0, -1.2, 0.34], [1.5, -1.1, -1.4, 0.26], [1.2, 1.3, -2.2, 0.16], [-1.1, -1.4, -0.8, 0.12]].map(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 32), blue);
    m.position.set(x, y, z);
    m.userData.y = y;
    back.add(m);
    return m;
  });
  group.add(back);

  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);

  const pos = geo.attributes.position;
  let homeY = 0;

  return {
    resize(aspect) {
      // Wide screens: shape on the right of the text. Narrow: centered, above the text.
      const wide = aspect > 1.1;
      homeY = wide ? 0 : 1.3;
      group.position.set(wide ? Math.min(2.6, aspect * 1.05) : 0, homeY, 0);
      group.scale.setScalar(wide ? 1 : Math.min(0.75, aspect * 1.1));
    },
    update(t, spin, scroll) {
      if (blob) {
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
          const n = 0.16 * Math.sin(x * 1.7 + t * 0.8) * Math.sin(y * 2.0 + t * 0.6) * Math.sin(z * 1.5 + t * 1.0)
                  + 0.06 * Math.sin(x * 3.6 + y * 2.3 - t * 1.2);
          const k = 1 + n;
          pos.setXYZ(i, x * k, y * k, z * k);
        }
        pos.needsUpdate = true;
        geo.computeVertexNormals();
      }
      glass.rotation.set(spin.x + t * 0.1, spin.y + t * 0.15 + scroll * 2, 0);
      ring.rotation.set(0.4 - spin.x * 0.6, -spin.y * 0.6, t * 0.2);
      back.rotation.y = spin.y * 0.25;
      orbs.forEach((o, i) => { o.position.y = o.userData.y + Math.sin(t * 0.7 + i * 1.7) * 0.12; });
      group.position.y += (homeY + scroll * 1.5 - group.position.y) * 0.1;
    },
  };
}
