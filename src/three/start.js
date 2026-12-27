// Boots the fixed background scene. The plain page background shows instead when WebGL is missing,
// or when the visitor saves data / is on a very slow connection.
const scenes = { glass: () => import('./glass.js'), circuit: () => import('./circuit.js') };

const hasWebGL = () => {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};
const lowData = () => {
  const c = navigator.connection;
  return !!c && (c.saveData || /(^|-)2g$/.test(c.effectiveType ?? ''));
};

export async function start(canvas) {
  const load = scenes[canvas.dataset.scene];
  if (!load || lowData() || !hasWebGL()) return canvas.remove();

  const [THREE, mod] = await Promise.all([import('three'), load()]);
  const css = getComputedStyle(document.documentElement);
  const color = (name) => new THREE.Color(css.getPropertyValue(name).trim());
  const colors = { primary: color('--primary'), accent: color('--accent'), bg: color('--bg') };
  const mobile = matchMedia('(max-width: 760px), (pointer: coarse)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return canvas.remove();
  }
  // Sharpness cap: above 1.5x the extra pixels cost more than they show on a background.
  const maxRatio = Math.min(devicePixelRatio, mobile ? 1.25 : 1.5);
  let ratio = maxRatio;
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const s = mod.create({ THREE, renderer, scene, camera, colors, mobile, shape: canvas.dataset.shape });

  let maxScroll = 1;
  const measure = () => { maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight); };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    s.resize?.(camera.aspect);
    measure();
  };
  new ResizeObserver(resize).observe(canvas);
  new ResizeObserver(measure).observe(document.body);
  resize();

  // Mouse motion drives rotation: movement adds angular velocity, friction lets it coast to a stop.
  const spin = { x: 0, y: 0, vx: 0, vy: 0 };
  const scroll = { hero: 0, page: 0 };
  const step = (seconds) => {
    spin.x += spin.vy; spin.y += spin.vx;
    spin.vx *= 0.94; spin.vy *= 0.94;
    scroll.hero = Math.min(1, scrollY / innerHeight);
    scroll.page = Math.min(1, scrollY / maxScroll);
    s.update(seconds, spin, scroll);
  };

  // Reduced motion: one still frame (scenes ease toward their targets, so settle them first), redrawn on resize.
  if (still) {
    const settle = () => { for (let i = 0; i < 90; i++) step(2); renderer.render(scene, camera); };
    settle();
    new ResizeObserver(settle).observe(canvas);
    canvas.classList.add('ready');
    return;
  }

  let last = null;
  addEventListener('pointermove', (e) => {
    if (last) {
      spin.vx = Math.max(-0.12, Math.min(0.12, spin.vx + (e.clientX - last.x) * 0.0008));
      spin.vy = Math.max(-0.12, Math.min(0.12, spin.vy + (e.clientY - last.y) * 0.0008));
    }
    last = { x: e.clientX, y: e.clientY };
  }, { passive: true });
  document.addEventListener('pointerleave', () => { last = null; });

  // Adaptive quality: if frames run slow for a second, render fewer pixels; recover when there is headroom.
  let prev = 0, lastDraw = 0, slow = 0, fast = 0; // ms spent in slow / fast frames
  const frame = (time) => {
    const dt = prev ? time - prev : 16;
    prev = time;
    // Once the hero is gone the scene is dimmed: 30 frames per second is enough there.
    if (scroll.hero >= 1 && time - lastDraw < 32) return;
    lastDraw = time;
    step(time / 1000);
    renderer.render(scene, camera);

    if (dt > 24) { slow += dt; fast = 0; } else if (dt < 15) { fast += dt; slow = 0; }
    if (slow > 1000 && ratio > 0.75) { ratio = Math.max(0.75, ratio - 0.25); slow = 0; renderer.setPixelRatio(ratio); resize(); }
    if (fast > 4000 && ratio < maxRatio) { ratio = Math.min(maxRatio, ratio + 0.25); fast = 0; renderer.setPixelRatio(ratio); resize(); }
  };
  renderer.setAnimationLoop(frame); // browsers pause it in background tabs
  canvas.classList.add('ready');
}
