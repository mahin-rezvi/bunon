"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  DoubleSide,
  HemisphereLight,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  TextureLoader,
  WebGLRenderer,
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

export type FabricViewerProps = {
  textureUrl: string;
  /** "silk" adds a soft sheen; "matte" for cotton/linen */
  finish: "silk" | "matte" | "sheer";
  label: string;
  help: string;
  controls: { rotateLeft: string; rotateRight: string; zoomIn: string; zoomOut: string };
};

const CONTROLS = [
  { action: "left", label: "rotateLeft", glyph: "↺" },
  { action: "right", label: "rotateRight", glyph: "↻" },
  { action: "in", label: "zoomIn", glyph: "+" },
  { action: "out", label: "zoomOut", glyph: "−" },
] as const;

/**
 * Interactive fabric-texture preview. The fabric image is mapped onto a gently folded
 * virtual panel — honest about being a texture preview, not a garment simulation.
 * Render-on-demand (no continuous loop), capped DPR, full GPU cleanup on unmount.
 */
export default function FabricViewer3D({ textureUrl, finish, label, help, controls: c }: FabricViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ rotate: (d: number) => void; zoom: (f: number) => void } | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;

    const renderer = new WebGLRenderer({ antialias: !lowEnd, alpha: true, powerPreference: "low-power" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowEnd ? 1 : 1.75));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    mount.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-hidden", "true");

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0.1, 5.2);

    scene.add(new HemisphereLight(new Color("#f8fafc"), new Color("#30343a"), 1.2));
    const key = new DirectionalLight(new Color("#ffffff"), 2.2);
    key.position.set(2.5, 3, 4);
    scene.add(key);
    const rim = new DirectionalLight(new Color("#C49B65"), 0.8);
    rim.position.set(-3, -1, -2);
    scene.add(rim);

    // A cloth panel with soft pleats and a gentle drape curve (computed once, static).
    const geometry = new PlaneGeometry(2.2, 3.0, lowEnd ? 60 : 120, lowEnd ? 80 : 160);
    const pos = geometry.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const pleat = Math.sin(x * 7.5) * 0.06 * (0.6 + 0.4 * Math.cos(y * 1.3));
      const drape = -0.18 * Math.pow((y + 1.5) / 3, 2) + 0.12 * Math.sin(x * 1.6 + y * 0.8);
      pos.setZ(i, pleat + drape);
    }
    geometry.computeVertexNormals();

    const material = new MeshPhysicalMaterial({
      side: DoubleSide,
      roughness: finish === "silk" ? 0.42 : 0.88,
      sheen: finish === "matte" ? 0.3 : 1,
      sheenRoughness: finish === "silk" ? 0.35 : 0.8,
      sheenColor: new Color(finish === "silk" ? "#f3d9a8" : "#ffffff"),
      transparent: finish === "sheer",
      opacity: finish === "sheer" ? 0.88 : 1,
    });
    const mesh = new Mesh(geometry, material);
    mesh.rotation.set(-0.08, -0.35, 0.02);
    scene.add(mesh);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enablePan = false;
    orbit.enableDamping = false;
    orbit.minDistance = 2.2;
    orbit.maxDistance = 7;

    let frame = 0;
    const render = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        renderer.render(scene, camera);
      });
    };
    orbit.addEventListener("change", render);

    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    let disposed = false;
    const loader = new TextureLoader();
    const texture = loader.load(textureUrl, (tex) => {
      if (disposed) return;
      tex.colorSpace = SRGBColorSpace;
      tex.wrapS = tex.wrapT = RepeatWrapping;
      tex.repeat.set(1.6, 2.2);
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      material.map = tex;
      material.needsUpdate = true;
      setLoaded(true);
      render();
    });

    api.current = {
      rotate: (d) => {
        mesh.rotation.y += d;
        render();
      },
      zoom: (f) => {
        camera.position.multiplyScalar(f);
        camera.position.clampLength(orbit.minDistance, orbit.maxDistance);
        orbit.update();
        render();
      },
    };

    return () => {
      disposed = true;
      api.current = null;
      cancelAnimationFrame(frame);
      ro.disconnect();
      orbit.removeEventListener("change", render);
      orbit.dispose();
      geometry.dispose();
      material.dispose();
      texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [textureUrl, finish]);

  const onControl = (e: React.MouseEvent<HTMLButtonElement>) => {
    const a = api.current;
    if (!a) return;
    const action = e.currentTarget.dataset.action;
    if (action === "left") a.rotate(-0.3);
    else if (action === "right") a.rotate(0.3);
    else if (action === "in") a.zoom(0.85);
    else if (action === "out") a.zoom(1.15);
  };

  return (
    <div className="relative">
      <div
        ref={mountRef}
        role="img"
        aria-label={label}
        className="relative aspect-square w-full touch-none overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#ffffff,#e8edf2)] sm:aspect-[4/3]"
      >
        {!loaded ? <div className="absolute inset-0 m-auto size-10 animate-spin rounded-full border-2 border-line-strong border-t-burgundy" aria-hidden /> : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-ink-soft">{help}</p>
        <div className="flex gap-1">
          {CONTROLS.map((b) => (
            <button key={b.action} type="button" data-action={b.action} onClick={onControl} aria-label={c[b.label]} className="grid size-11 place-items-center border border-line-strong text-lg hover:bg-ink/5">
              {b.glyph}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
