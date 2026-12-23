import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type SceneMode = 'discover' | 'vault' | 'oracle' | 'scheduler' | 'news' | 'compare';
export type RenderQuality = 'ultra' | 'balanced' | 'minimal';

interface ParadoxSceneProps {
  mode: SceneMode;
  quality: RenderQuality;
}

const MODE_COLORS: Record<
  SceneMode,
  { primary: number; secondary: number; ring: number; cssPrimary: string; cssSecondary: string }
> = {
  discover: {
    primary: 0xf97316,
    secondary: 0xfbbf24,
    ring: 0xfb923c,
    cssPrimary: 'rgba(249, 115, 22, 0.38)',
    cssSecondary: 'rgba(251, 191, 36, 0.3)',
  },
  vault: {
    primary: 0xfb923c,
    secondary: 0xf43f5e,
    ring: 0xf59e0b,
    cssPrimary: 'rgba(251, 146, 60, 0.38)',
    cssSecondary: 'rgba(244, 63, 94, 0.3)',
  },
  oracle: {
    primary: 0xff5500,
    secondary: 0xf43f5e,
    ring: 0xfbbf24,
    cssPrimary: 'rgba(255, 85, 0, 0.4)',
    cssSecondary: 'rgba(244, 63, 94, 0.32)',
  },
  scheduler: {
    primary: 0xf59e0b,
    secondary: 0x10b981,
    ring: 0xfb923c,
    cssPrimary: 'rgba(245, 158, 11, 0.38)',
    cssSecondary: 'rgba(16, 185, 129, 0.3)',
  },
  news: {
    primary: 0xff3d00,
    secondary: 0xfbbf24,
    ring: 0xf97316,
    cssPrimary: 'rgba(255, 61, 0, 0.4)',
    cssSecondary: 'rgba(251, 191, 36, 0.32)',
  },
  compare: {
    primary: 0xfb923c,
    secondary: 0x38bdf8,
    ring: 0xf97316,
    cssPrimary: 'rgba(251, 146, 60, 0.38)',
    cssSecondary: 'rgba(56, 189, 248, 0.3)',
  },
};

function startProjectedCanvasFallback(
  container: HTMLDivElement,
  modeRef: React.MutableRefObject<SceneMode>,
  quality: RenderQuality,
  staticOnly: boolean
): () => void {
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  container.innerHTML = '';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const resize = () => {
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
  };
  resize();
  window.addEventListener('resize', resize);

  const starCount = quality === 'ultra' ? 420 : 210;
  const stars = Array.from({ length: starCount }, (_, idx) => ({
    x: (Math.random() - 0.5) * 40,
    y: (Math.random() - 0.5) * 28,
    z: Math.random() * 26 + 2,
    hue: idx % 3 === 0 ? '#f97316' : idx % 3 === 1 ? '#fbbf24' : '#f43f5e',
  }));

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const onPointerMove = (e: PointerEvent) => {
    pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  const knotSamples = 150;
  const knotBase: Array<[number, number, number]> = [];
  for (let i = 0; i <= knotSamples; i++) {
    const u = (i / knotSamples) * Math.PI * 2;
    const r = 2.6 + Math.cos(3 * u) * 0.95;
    knotBase.push([r * Math.cos(2 * u), r * Math.sin(2 * u), Math.sin(3 * u) * 1.35]);
  }

  let rafId = 0;
  const start = performance.now();

  const project = (x: number, y: number, z: number, cx: number, cy: number, fov: number) => {
    const depth = z + 12;
    if (depth <= 0.5) return null;
    const scale = fov / depth;
    return { sx: cx + x * scale, sy: cy - y * scale, scale };
  };

  const rotatePoint = (x: number, y: number, z: number, ax: number, ay: number) => {
    const cosY = Math.cos(ay);
    const sinY = Math.sin(ay);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    const cosX = Math.cos(ax);
    const sinX = Math.sin(ax);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;
    return [x1, y2, z2] as const;
  };

  const frame = (now: number) => {
    if (!staticOnly) {
      rafId = requestAnimationFrame(frame);
    }
    const t = (now - start) * 0.001;
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const palette = MODE_COLORS[modeRef.current];
    const cx = w * 0.68 + pointer.x * 45 * dpr;
    const cy = h * 0.44 - pointer.y * 30 * dpr;
    const fov = Math.min(w, h) * 0.72;

    for (const s of stars) {
      if (!staticOnly) {
        s.z -= 0.025;
        if (s.z < 1) s.z = 27;
      }
      const p = project(s.x - pointer.x * 2, s.y - pointer.y * 1.2, s.z - 8, w * 0.5, h * 0.5, fov);
      if (!p) continue;
      const radius = Math.max(0.8, Math.min(2.8, p.scale * 0.05));
      ctx.globalAlpha = Math.min(0.85, Math.max(0.2, 1 - s.z / 28));
      ctx.fillStyle = s.hue;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const ax = t * 0.25 + pointer.y * 0.35;
    const ay = t * 0.32 + pointer.x * 0.4;
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = palette.cssPrimary;
    ctx.lineWidth = 1.6 * dpr;
    ctx.beginPath();
    let started = false;
    for (const [bx, by, bz] of knotBase) {
      const [rx, ry, rz] = rotatePoint(bx, by, bz, ax, ay);
      const p = project(rx, ry, rz, cx, cy, fov);
      if (!p) continue;
      if (!started) {
        ctx.moveTo(p.sx, p.sy);
        started = true;
      } else {
        ctx.lineTo(p.sx, p.sy);
      }
    }
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = palette.cssSecondary;
    ctx.lineWidth = 1.15 * dpr;
    ctx.beginPath();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      const [rx, ry, rz] = rotatePoint(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 0, ax + 0.8, -ay * 0.7);
      const p = project(rx, ry, rz, cx, cy, fov);
      if (!p) continue;
      if (i === 0) ctx.moveTo(p.sx, p.sy);
      else ctx.lineTo(p.sx, p.sy);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  rafId = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointerMove);
    if (canvas.parentNode === container) container.removeChild(canvas);
  };
}

export function ParadoxScene({ mode, quality }: ParadoxSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<SceneMode>(mode);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    if (quality === 'minimal') {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const container = containerRef.current;
    if (!container) return;

    let cleanupInner: (() => void) | null = null;
    let cancelled = false;

    const boot = () => {
      if (cancelled) return;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: quality === 'ultra',
          alpha: true,
          powerPreference: 'default',
        });
      } catch {
        cleanupInner = startProjectedCanvasFallback(
          container,
          modeRef,
          quality,
          Boolean(prefersReduced)
        );
        return;
      }

      const pixelRatio = quality === 'ultra' ? Math.min(window.devicePixelRatio, 1.75) : 1;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setClearColor(0x07050a, 0);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0x07050a, 0.028);

      const camera = new THREE.PerspectiveCamera(
        52,
        window.innerWidth / window.innerHeight,
        0.1,
        150
      );
      camera.position.set(0, 0, 18);

      const group = new THREE.Group();
      scene.add(group);

      const knotGeo = new THREE.TorusKnotGeometry(
        3.4,
        0.85,
        quality === 'ultra' ? 140 : 88,
        18,
        2,
        3
      );
      const knotMat = new THREE.MeshBasicMaterial({
        color: MODE_COLORS[modeRef.current].primary,
        wireframe: true,
        transparent: true,
        opacity: 0.28,
      });
      const knotMesh = new THREE.Mesh(knotGeo, knotMat);
      knotMesh.position.set(4.5, 0.6, -4);
      knotMesh.rotation.set(0.4, 0.6, 0.1);
      group.add(knotMesh);

      const coreGeo = new THREE.IcosahedronGeometry(1.7, 1);
      const coreMat = new THREE.MeshBasicMaterial({
        color: MODE_COLORS[modeRef.current].secondary,
        wireframe: true,
        transparent: true,
        opacity: 0.4,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.copy(knotMesh.position);
      group.add(coreMesh);

      const ringGeo1 = new THREE.TorusGeometry(6.2, 0.032, 8, 110);
      const ringMat1 = new THREE.MeshBasicMaterial({
        color: MODE_COLORS[modeRef.current].ring,
        transparent: true,
        opacity: 0.34,
      });
      const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
      ring1.position.copy(knotMesh.position);
      ring1.rotation.set(Math.PI / 3, 0.3, 0);
      group.add(ring1);

      const ringGeo2 = new THREE.TorusGeometry(8.1, 0.024, 8, 120);
      const ringMat2 = new THREE.MeshBasicMaterial({
        color: MODE_COLORS[modeRef.current].secondary,
        transparent: true,
        opacity: 0.26,
      });
      const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
      ring2.position.copy(knotMesh.position);
      ring2.rotation.set(-Math.PI / 4, -0.5, 0.2);
      group.add(ring2);

      const particleCount = quality === 'ultra' ? 1600 : 800;
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const c1 = new THREE.Color(0xf97316);
      const c2 = new THREE.Color(0xfbbf24);
      const c3 = new THREE.Color(0xf43f5e);

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        positions[i3] = (Math.random() - 0.5) * 56;
        positions[i3 + 1] = (Math.random() - 0.5) * 38;
        positions[i3 + 2] = (Math.random() - 0.5) * 44 - 6;

        const pick = i % 7 === 0 ? c3 : i % 2 === 0 ? c1 : c2;
        colors[i3] = pick.r;
        colors[i3 + 1] = pick.g;
        colors[i3 + 2] = pick.b;
      }

      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const starMat = new THREE.PointsMaterial({
        size: 0.12,
        vertexColors: true,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const stars = new THREE.Points(starGeo, starMat);
      scene.add(stars);

      const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
      const onPointerMove = (e: PointerEvent) => {
        pointer.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.targetY = -(e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      const onResize = () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        if (prefersReduced) {
          renderer.render(scene, camera);
        }
      };
      window.addEventListener('resize', onResize);

      let rafId = 0;
      const clock = new THREE.Clock();
      const targetPrimary = new THREE.Color();
      const targetSecondary = new THREE.Color();
      const targetRing = new THREE.Color();

      if (prefersReduced) {
        camera.lookAt(0, 0, -3);
        renderer.render(scene, camera);
      } else {
        const animate = () => {
          rafId = requestAnimationFrame(animate);
          const t = clock.getElapsedTime();
          const scrollRatio = Math.min(1.5, window.scrollY / 1600);

          pointer.x += (pointer.targetX - pointer.x) * 0.045;
          pointer.y += (pointer.targetY - pointer.y) * 0.045;

          const palette = MODE_COLORS[modeRef.current];
          targetPrimary.setHex(palette.primary);
          targetSecondary.setHex(palette.secondary);
          targetRing.setHex(palette.ring);

          knotMat.color.lerp(targetPrimary, 0.035);
          coreMat.color.lerp(targetSecondary, 0.035);
          ringMat1.color.lerp(targetRing, 0.035);
          ringMat2.color.lerp(targetSecondary, 0.035);

          knotMesh.rotation.x = t * 0.14 + scrollRatio * 0.9;
          knotMesh.rotation.y = t * 0.19;
          coreMesh.rotation.x = -t * 0.25;
          coreMesh.rotation.y = t * 0.31;

          ring1.rotation.z = t * 0.18;
          ring2.rotation.z = -t * 0.12;

          stars.rotation.y = t * 0.018 + pointer.x * 0.08;
          stars.rotation.x = pointer.y * 0.05 + scrollRatio * 0.12;

          group.position.x = pointer.x * 0.85 - scrollRatio * 1.4;
          group.position.y = pointer.y * 0.55 - scrollRatio * 0.8;

          camera.position.z = 18 - Math.sin(t * 0.25) * 0.45 + scrollRatio * 2.2;
          camera.lookAt(0, 0, -3);

          renderer.render(scene, camera);
        };

        animate();
      }

      cleanupInner = () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        knotGeo.dispose();
        knotMat.dispose();
        coreGeo.dispose();
        coreMat.dispose();
        ringGeo1.dispose();
        ringMat1.dispose();
        ringGeo2.dispose();
        ringMat2.dispose();
        starGeo.dispose();
        starMat.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    };

    const timer = window.setTimeout(boot, 45);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      cleanupInner?.();
    };
  }, [quality]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#07050a]">
      <div
        className="absolute -top-44 -left-36 h-[560px] w-[560px] rounded-full blur-[150px] transition-colors duration-1000"
        style={{
          background:
            mode === 'news'
              ? 'radial-gradient(circle, rgba(255,61,0,0.22), transparent 70%)'
              : mode === 'scheduler'
                ? 'radial-gradient(circle, rgba(245,158,11,0.20), transparent 70%)'
                : mode === 'oracle'
                  ? 'radial-gradient(circle, rgba(249,115,22,0.24), transparent 70%)'
                  : 'radial-gradient(circle, rgba(249,115,22,0.20), transparent 70%)',
        }}
      />
      <div
        className="absolute bottom-[-180px] right-[-120px] h-[540px] w-[540px] rounded-full blur-[160px]"
        style={{
          background: 'radial-gradient(circle, rgba(251,146,60,0.18), transparent 70%)',
        }}
      />
      <div className="absolute inset-0 hud-grid opacity-55" />
      {quality !== 'minimal' && (
        <div ref={containerRef} className="absolute inset-0 w-full h-full" />
      )}
      <div className="absolute inset-0 scanline-overlay opacity-40" />
    </div>
  );
}
