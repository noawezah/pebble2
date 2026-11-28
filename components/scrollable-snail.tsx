"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import styles from "./scrollable-snail.module.css";

const wideScreen = "(min-width: 900px) and (min-height: 460px) and (orientation: landscape)";
const turn = 2 * Math.PI;
const restingAngle = [0.08, -0.18, -0.07] as const;

const partMotion = {
  body: {
    travel: [39, 53, 27],
    drift: [12, 16, -24],
    tilt: [0.73, -0.57, 0.37],
    timing: [0.05, 0.92],
    arc: 1,
  },
  shell: {
    travel: [-77, 22, 36],
    drift: [-16, 22, 27],
    tilt: [-0.96, 0.85, -0.58],
    timing: [0.035, 0.91],
    arc: -1,
  },
  pebble: {
    travel: [15, -46, -22],
    drift: [-23, -4, 25],
    tilt: [-0.60, 0.73, 0.40],
    timing: [0.11, 0.98],
    arc: -1,
  },
} as const;

// Every turn starts and ends at the same front-facing pose. The poses in between
// use different axes, leading pieces and reversals so the cycles do not read alike.
const choreography = [
  {
    poses: [
      restingAngle,
      [-0.11, 0.37, 0.13],
      [0.54, -0.94, -0.29],
      [-0.33, -2.48, 0.25],
      [-0.48, -3.57, 0.42],
      [0.37, -3.11, -0.31],
      [0.25, -5.81, 0.17],
      [0.08, -0.18 - turn, -0.07],
    ],
    stagger: { body: 0.03, shell: -0.02, pebble: 0.01 },
    direction: -1,
  },
  {
    poses: [
      restingAngle,
      [0.23, -0.4, -0.32],
      [-0.65, 0.92, 0.46],
      [0.25, 2.38, -0.43],
      [0.60, 3.55, 0.1],
      [-0.25, 3.10, 0.37],
      [-0.27, 5.76, -0.16],
      [0.08, -0.18 + turn, -0.07],
    ],
    stagger: { body: -0.025, shell: 0.055, pebble: -0.04 },
    direction: 1,
  },
  {
    poses: [
      restingAngle,
      [0.55, -0.37, 0.22],
      [0.18, -1.35, -0.55],
      [-0.70, -2.53, 0.14],
      [-0.20, -3.58, -0.33],
      [0.38, -4.95, 0.29],
      [0.16, -4.55, -0.28],
      [0.08, -0.18 - turn, -0.07],
    ],
    stagger: { body: 0.05, shell: 0.02, pebble: -0.065 },
    direction: -1,
  },
] as const;

export default function ScrollableSnail() {
  const gutter = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gutterNode = gutter.current;
    const stageNode = stage.current;
    const menuIsland = gutterNode?.closest("[data-snail-preview]")
      ?.querySelector<HTMLElement>("[data-menu-island]");
    if (!gutterNode || !stageNode || !menuIsland) return;
    const sidebar = gutterNode;
    const host = stageNode;
    const islandSection = menuIsland.parentElement ?? menuIsland;

    const screen = window.matchMedia(wideScreen);
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let controller: AbortController | undefined;
    let disposeScene: (() => void) | undefined;

    function stop() {
      controller?.abort();
      controller = undefined;
      disposeScene?.();
      disposeScene = undefined;
    }

    function alignGutter() {
      if (screen.matches) {
        sidebar.style.setProperty("--menu-edge", `${islandSection.getBoundingClientRect().right}px`);
      }
    }

    async function start(signal: AbortSignal) {
      const [THREE, { SVGLoader }, { mergeVertices }, source] = await Promise.all([
        import("three"),
        import("three/addons/loaders/SVGLoader.js"),
        import("three/addons/utils/BufferGeometryUtils.js"),
        fetch("/images/snail-sculpture.svg", { signal }).then((response) => {
          if (!response.ok) throw new Error("Snail unavailable");
          return response.text();
        }),
      ]);
      if (signal.aborted) return;

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      const canvas = renderer.domElement;
      const cleanups: (() => void)[] = [];
      disposeScene = () => {
        cleanups.forEach((cleanup) => cleanup());
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
        delete host.dataset.previewReady;
      };
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 1, 1500);
      camera.position.z = 750;

      const stone = document.createElement("canvas");
      stone.width = stone.height = 256;
      const context = stone.getContext("2d");
      if (!context) throw new Error("Stone texture unavailable");
      const pixels = context.createImageData(stone.width, stone.height);
      // Match the loader's continuous onyx banding across the three parts.
      for (let y = 0; y < stone.height; y++) {
        for (let x = 0; x < stone.width; x++) {
          const band = y * 0.116 + Math.sin(x * 0.022) * 3 + Math.sin(x * 0.052 + y * 0.016) * 1.2;
          const vein = Math.pow((Math.sin(band) + 1) / 2, 16);
          const tone = 18 + Math.sin(band * 0.4) * 5 + vein * 28;
          const pixel = (y * stone.width + x) * 4;
          pixels.data[pixel] = tone + 5;
          pixels.data[pixel + 1] = tone + 7;
          pixels.data[pixel + 2] = tone;
          pixels.data[pixel + 3] = 255;
        }
      }
      context.putImageData(pixels, 0, 0);
      const texture = new THREE.CanvasTexture(stone);
      texture.colorSpace = THREE.SRGBColorSpace;
      cleanups.push(() => texture.dispose());
      const material = new THREE.MeshPhysicalMaterial({
        map: texture,
        color: 0x62635f,
        roughness: 0.38,
        clearcoat: 0.12,
        clearcoatRoughness: 0.2,
      });
      cleanups.push(() => material.dispose());

      const logo = new THREE.Group();
      const parts = new SVGLoader().parse(source).paths.flatMap((path) => {
        const id = (path.userData?.node as Element | undefined)?.id as keyof typeof partMotion;
        const name = partMotion[id] ? id : "body";
        return path.toShapes().map((shape) => {
          const raw = new THREE.ExtrudeGeometry(shape, {
            depth: 22,
            bevelThickness: 6,
            bevelSize: 2,
            bevelSegments: 12,
            curveSegments: 40,
          });
          raw.deleteAttribute("normal");
          raw.deleteAttribute("uv");
          const geometry = mergeVertices(raw, 0.0001);
          raw.dispose();
          cleanups.push(() => geometry.dispose());
          const positions = geometry.getAttribute("position");
          const uv = new Float32Array(positions.count * 2);
          for (let index = 0; index < positions.count; index++) {
            uv[index * 2] = positions.getX(index) / 250;
            uv[index * 2 + 1] = positions.getY(index) / 312;
          }
          geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
          geometry.translate(-125, -156, -11);
          geometry.scale(1, -1, -1);
          geometry.computeVertexNormals();
          geometry.computeBoundingBox();
          const home = geometry.boundingBox!.getCenter(new THREE.Vector3());
          geometry.translate(-home.x, -home.y, -home.z);
          const mesh = new THREE.Mesh(geometry, material);
          logo.add(mesh);
          return { mesh, home, name, motion: partMotion[name] };
        });
      });
      if (!parts.length) throw new Error("Snail parts unavailable");

      const key = new THREE.DirectionalLight(0xfff7ed, 3.3);
      key.position.set(-300, 450, 650);
      const rim = new THREE.DirectionalLight(0xffffff, 1.7);
      rim.position.set(350, 100, -400);
      scene.add(logo, key, rim, new THREE.HemisphereLight(0xffffff, 0x76766e, 2));
      host.append(canvas);

      const tracks = choreography.map(({ poses, stagger, direction }) => ({
        rotationPath: new THREE.CatmullRomCurve3(poses.map(([x, y, z]) => new THREE.Vector3(x, y, z))),
        stagger,
        direction,
      }));
      const angle = new THREE.Vector3();
      let frame = 0;
      let lastDraw = 0;
      let contextLost = false;
      let currentTurn: number | undefined;
      function draw(now: number) {
        frame = 0;
        if (signal.aborted || document.hidden || contextLost) return;
        const range = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const cycleLength = Math.max(540, window.innerHeight);
        const cycles = Math.max(1, Math.round(range / cycleLength));
        const targetTurn = THREE.MathUtils.clamp(window.scrollY / range, 0, 1) * cycles;
        const previousTurn = currentTurn ?? targetTurn;
        const isSettled = Math.abs(targetTurn - previousTurn) < 0.001;
        const elapsed = lastDraw ? now - lastDraw : 1000 / 60;
        const catchUp = 1 - Math.exp(-elapsed / 48);
        currentTurn = isSettled ? targetTurn : THREE.MathUtils.lerp(previousTurn, targetTurn, catchUp);
        lastDraw = isSettled ? 0 : now;
        const revolution = Math.floor(currentTurn);
        const progress = currentTurn - revolution;
        const track = tracks[revolution % tracks.length];
        const eased = progress * progress * (3 - 2 * progress);
        const float = Math.sin(Math.PI * progress) ** 2;
        track.rotationPath.getPoint(eased, angle);
        logo.rotation.set(angle.x, angle.y, angle.z, "YXZ");
        logo.position.set(float * track.direction * 7, float * 11, 0);
        logo.scale.setScalar(1 - 0.16 * float);
        parts.forEach(({ mesh, home, name, motion: { timing, travel, drift, tilt, arc } }) => {
          const partProgress = THREE.MathUtils.clamp(
            (progress - timing[0] - track.stagger[name]) / (timing[1] - timing[0]),
            0,
            1,
          );
          const separation = Math.sin(Math.PI * partProgress) ** 2;
          const swing = separation * Math.sin(turn * partProgress) * arc * track.direction;
          mesh.position.set(
            home.x + travel[0] * separation + drift[0] * swing,
            home.y + travel[1] * separation + drift[1] * swing,
            home.z + travel[2] * separation + drift[2] * swing,
          );
          mesh.rotation.set(
            tilt[0] * separation + 0.35 * swing,
            tilt[1] * separation + 0.68 * swing,
            tilt[2] * separation - 0.44 * swing,
          );
        });
        renderer.render(scene, camera);
        host.dataset.previewReady = "";
        if (!isSettled) schedule();
      }

      function schedule() {
        if (!frame) frame = window.requestAnimationFrame(draw);
      }

      function resize() {
        const width = host.clientWidth;
        const height = host.clientHeight;
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        schedule();
      }

      function showFallback() {
        contextLost = true;
        delete host.dataset.previewReady;
      }

      function restore() {
        contextLost = false;
        resize();
      }

      const sizes = new ResizeObserver(resize);
      sizes.observe(host);
      window.addEventListener("scroll", schedule, { passive: true });
      document.addEventListener("visibilitychange", schedule);
      canvas.addEventListener("webglcontextlost", showFallback);
      canvas.addEventListener("webglcontextrestored", restore);
      cleanups.push(() => {
        cancelAnimationFrame(frame);
        sizes.disconnect();
        window.removeEventListener("scroll", schedule);
        document.removeEventListener("visibilitychange", schedule);
        canvas.removeEventListener("webglcontextlost", showFallback);
        canvas.removeEventListener("webglcontextrestored", restore);
      });
      resize();
    }

    function sync() {
      alignGutter();
      if (!screen.matches || reducedMotion.matches) {
        stop();
      } else if (!controller) {
        const active = new AbortController();
        controller = active;
        void start(active.signal).catch(() => {
          if (!active.signal.aborted) stop();
        });
      }
    }

    const layout = new ResizeObserver(alignGutter);
    layout.observe(islandSection);
    window.addEventListener("resize", alignGutter);
    screen.addEventListener("change", sync);
    reducedMotion.addEventListener("change", sync);
    sync();

    return () => {
      stop();
      layout.disconnect();
      window.removeEventListener("resize", alignGutter);
      screen.removeEventListener("change", sync);
      reducedMotion.removeEventListener("change", sync);
    };
  }, []);

  return (
    <div ref={gutter} className={styles.gutter} aria-hidden="true">
      <div ref={stage} className={styles.stage}>
        <Image src="/images/snail.svg" alt="" width={250} height={312} className={styles.fallback} unoptimized />
      </div>
      <span className={styles.caption}>Derulează pentru a mișca melcul</span>
    </div>
  );
}
