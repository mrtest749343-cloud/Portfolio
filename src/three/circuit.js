// Engineering background: one long circuit board. Chips sit down its length, joined by buses;
// signal pulses run along every trace. Scrolling moves the camera along the board, mouse motion orbits it.

const DEPTH = 27; // board length travelled from top to bottom of the page
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

export function create({ THREE, scene, camera, colors, mobile }) {
  const rand = rng(7);
  const V = (x, y) => new THREE.Vector3(x, y, 0);
  const board = new THREE.Group();
  scene.add(board);

  const traces = [];
  const addTrace = (pts) => {
    const lengths = [0];
    for (let k = 1; k < pts.length; k++) lengths.push(lengths[k - 1] + pts[k].distanceTo(pts[k - 1]));
    traces.push({ pts, lengths, speed: 0.5 + rand() * 0.9, offset: rand() * 10 });
  };

  // 45°-routed traces leaving a chip's edges.
  const fanOut = (cx, cy, half, count, reach) => {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const side = Math.abs(Math.cos(a)) > Math.abs(Math.sin(a));
      let p = V(cx + (side ? Math.sign(Math.cos(a)) * half : Math.cos(a) * half * 1.2), cy + (side ? Math.sin(a) * half * 1.2 : Math.sign(Math.sin(a)) * half));
      let dir = Math.round(a / (Math.PI / 4)) * (Math.PI / 4);
      const pts = [p];
      for (let s = 0, n = 3 + Math.floor(rand() * 4); s < n; s++) {
        if (s && rand() < 0.6) dir += (rand() < 0.5 ? -1 : 1) * (Math.PI / 4);
        p = p.clone().add(V(Math.cos(dir), Math.sin(dir)).multiplyScalar(0.4 + rand() * reach));
        pts.push(p);
      }
      addTrace(pts);
    }
  };

  // Chips down the board: the big one for the hero, smaller ones alternating left and right.
  const chipMat = new THREE.MeshStandardMaterial({ color: colors.primary, roughness: 0.45, metalness: 0.3 });
  const coreMat = new THREE.MeshBasicMaterial({ color: colors.accent });
  const chips = [[0, 0, 0.75], [-3.2, -9, 0.45], [3.2, -18, 0.45], [-2.4, -27, 0.55]];
  chips.forEach(([x, y, half], i) => {
    fanOut(x, y, half, i ? (mobile ? 16 : 30) : (mobile ? 40 : 72), i ? 0.9 : 1.1);
    const chip = new THREE.Mesh(new THREE.BoxGeometry(half * 2, half * 2, 0.22), chipMat);
    chip.position.set(x, y, 0.11);
    const core = new THREE.Mesh(new THREE.PlaneGeometry(half * 0.66, half * 0.66), coreMat);
    core.position.set(x, y, 0.225);
    board.add(chip, core);
    // Bus to the next chip: parallel lines, down, diagonal, down.
    const next = chips[i + 1];
    if (!next) return;
    for (let b = -2; b <= 2; b++) {
      const o = b * 0.14;
      const midY = (y + next[1]) / 2;
      const dx = next[0] - x;
      addTrace([V(x + o, y - half), V(x + o, midY + Math.abs(dx) / 2), V(next[0] + o, midY - Math.abs(dx) / 2), V(next[0] + o, next[1] + next[2])]);
    }
  });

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
  board.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(traces.map((t) => t.pts.at(-1))),
    new THREE.PointsMaterial({ color: colors.primary, size: 0.12, map: disc, alphaTest: 0.5 })));
  const pulseGeo = new THREE.BufferGeometry().setFromPoints(traces.map((t) => t.pts[0]));
  const pulses = new THREE.Points(pulseGeo, new THREE.PointsMaterial({ color: colors.accent, size: 0.16, map: disc, alphaTest: 0.5 }));
  pulses.renderOrder = 2;
  board.add(pulses);

  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(2, -3, 5);
  scene.add(key);

  const pos = pulseGeo.attributes.position;
  const tmp = new THREE.Vector3();
  const focus = new THREE.Vector3();
  const offset = new THREE.Vector3();
  const up = new THREE.Vector3(0, 0, 1);
  let wideX = 0, heroY = 0, dist = 1;
  camera.up.set(0, 0, 1);

  return {
    resize(aspect) {
      const wide = aspect > 1.1;
      wideX = wide ? Math.min(2.8, aspect * 1.1) : 0;
      heroY = wide ? -0.6 : -2.4;
      dist = wide ? 1 : 1.35;
    },
    update(t, spin, scroll) {
      traces.forEach(({ pts, lengths, speed, offset: o }, i) => {
        const d = (t * speed + o) % (lengths.at(-1) + 1.5); // +1.5: pause at the pad before restarting
        let k = 1;
        while (k < lengths.length - 1 && lengths[k] < d) k++;
        const f = Math.min(1, Math.max(0, (d - lengths[k - 1]) / (lengths[k] - lengths[k - 1])));
        tmp.lerpVectors(pts[k - 1], pts[k], f);
        pos.setXYZ(i, tmp.x, tmp.y, 0.02);
      });
      pos.needsUpdate = true;
      coreMat.color.copy(colors.accent).multiplyScalar(0.8 + 0.2 * Math.sin(t * 3));

      // Board sits right of the hero text, then centers while the camera follows it down.
      board.position.x += (wideX * (1 - scroll.hero) - board.position.x) * 0.08;
      focus.set(0, heroY * (1 - scroll.hero) - scroll.page * DEPTH, 0);
      // Horizontal mouse motion orbits the camera around the board's normal; vertical speed tips it.
      offset.set(0, -6.2 * dist, 6.4 * dist).applyAxisAngle(up, spin.y * 0.6);
      offset.z += spin.vy * 20;
      camera.position.lerp(tmp.copy(focus).add(offset), 0.12);
      camera.lookAt(focus.x, focus.y, 0);
    },
  };
}
