// Engineering hero: PCB traces radiating from a chip, with signal pulses running along them.

// Seeded random: same board on every load.
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

export function create({ THREE, scene, camera, colors, mobile }) {
  camera.position.set(0, -6.2, 6.4);
  camera.lookAt(0, 0, 0);
  const rand = rng(7);
  const board = new THREE.Group();
  scene.add(board);

  // Traces: 45°-routed polylines from the chip edge outward.
  const count = mobile ? 40 : 72;
  const traces = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const side = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a));
    let p = new THREE.Vector3(side ? Math.sign(Math.cos(a)) * 0.75 : Math.cos(a) * 0.9, side ? Math.sin(a) * 0.9 : Math.sign(Math.sin(a)) * 0.75, 0);
    let dir = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
    const pts = [p.clone()];
    for (let s = 0, n = 3 + Math.floor(rand() * 4); s < n; s++) {
      if (s) dir += (rand() < 0.5 ? -1 : 1) * (Math.PI / 4) * (rand() < 0.6 ? 1 : 0);
      p = p.clone().add(new THREE.Vector3(Math.cos(dir), Math.sin(dir), 0).multiplyScalar(0.4 + rand() * 1.1));
      pts.push(p);
    }
    const lengths = [0];
    for (let k = 1; k < pts.length; k++) lengths.push(lengths[k - 1] + pts[k].distanceTo(pts[k - 1]));
    traces.push({ pts, lengths, speed: 0.5 + rand() * 0.9, offset: rand() * 10 });
  }

  const segs = traces.flatMap(({ pts }) => pts.slice(1).flatMap((q, k) => [pts[k], q]));
  board.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segs),
    new THREE.LineBasicMaterial({ color: colors.primary, transparent: true, opacity: 0.32 })));

  const disc = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.beginPath(); g.arc(32, 32, 28, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
    return new THREE.CanvasTexture(c);
  })();
  const points = (arr, color, size) => new THREE.Points(new THREE.BufferGeometry().setFromPoints(arr),
    new THREE.PointsMaterial({ color, size, map: disc, alphaTest: 0.5, sizeAttenuation: true }));
  board.add(points(traces.map((t) => t.pts.at(-1)), colors.primary, 0.12)); // pads

  const pulseGeo = new THREE.BufferGeometry().setFromPoints(traces.map((t) => t.pts[0]));
  const pulses = new THREE.Points(pulseGeo, new THREE.PointsMaterial({ color: colors.accent, size: 0.16, map: disc, alphaTest: 0.5 }));
  pulses.renderOrder = 2;
  board.add(pulses);

  // Chip with pins.
  const chip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 0.22), new THREE.MeshStandardMaterial({ color: colors.primary, roughness: 0.45, metalness: 0.3 }));
  chip.position.z = 0.11;
  board.add(chip);
  const core = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ color: colors.accent }));
  core.position.z = 0.225;
  board.add(core);
  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(2, -3, 5);
  scene.add(key);

  const pos = pulseGeo.attributes.position;
  const tmp = new THREE.Vector3();

  return {
    resize(aspect) {
      const wide = aspect > 1.1;
      board.position.set(wide ? Math.min(2.8, aspect * 1.1) : 0, wide ? 0.6 : 2.6, 0);
      board.scale.setScalar(wide ? 1 : Math.min(0.8, aspect * 1.3));
    },
    update(t, spin, scroll) {
      traces.forEach(({ pts, lengths, speed, offset }, i) => {
        const total = lengths.at(-1);
        const d = ((t * speed + offset) % (total + 1.5)); // +1.5: pause at the pad before restarting
        let k = 1;
        while (k < lengths.length - 1 && lengths[k] < d) k++;
        const f = Math.min(1, Math.max(0, (d - lengths[k - 1]) / (lengths[k] - lengths[k - 1])));
        tmp.lerpVectors(pts[k - 1], pts[k], f);
        pos.setXYZ(i, tmp.x, tmp.y, 0.02);
      });
      pos.needsUpdate = true;
      core.material.color.copy(colors.accent).multiplyScalar(0.8 + 0.2 * Math.sin(t * 3));
      // Horizontal motion turns the board in its plane; vertical speed tips it briefly.
      board.rotation.set(-scroll * 0.4 + spin.vy * 3, spin.vx * 3, t * 0.03 + spin.y);
    },
  };
}
