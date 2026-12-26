// Boots the hero scene. Falls back to the CSS hero background when WebGL is unavailable.
const scenes = { glass: () => import('./glass.js'), circuit: () => import('./circuit.js') };

const hasWebGL = () => {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
};

export async function start(canvas) {
  const load = scenes[canvas.dataset.scene];
  if (!load || !hasWebGL()) return canvas.remove();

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
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  const s = mod.create({ THREE, renderer, scene, camera, colors, mobile, shape: canvas.dataset.shape });

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    s.resize?.(camera.aspect);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  canvas.parentElement.classList.add('webgl');

  // Mouse motion drives rotation: movement adds angular velocity, friction lets it coast to a stop.
  const spin = { x: 0, y: 0, vx: 0, vy: 0 };
  const frame = (time) => {
    spin.x += spin.vy; spin.y += spin.vx;
    spin.vx *= 0.94; spin.vy *= 0.94;
    s.update(time / 1000, spin, Math.min(1, scrollY / innerHeight));
    renderer.render(scene, camera);
  };

  // Reduced motion: one still frame, re-rendered only on resize.
  if (still) {
    frame(2000);
    new ResizeObserver(() => frame(2000)).observe(canvas);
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

  // Render only while the hero is on screen.
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? frame : null)).observe(canvas);
}
