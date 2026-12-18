import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type SacredModelKind = 'rudraksha' | 'yantra' | 'gemstone' | 'crystal';

interface ThreeArtifactViewerProps {
  kind: SacredModelKind;
  accentColor?: string;
  heightClass?: string;
  interactive?: boolean;
  onUnavailable?: () => void;
  fallback: React.ReactNode;
}

const isSoftwareGlRenderer = (): boolean => {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

function createRudrakshTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#5c3419';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle organic pores & seed striations along longitude (5 Mukhi seams)
  for (let i = 0; i < 5; i++) {
    const x = (i / 5) * size + size * 0.1;
    const grad = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
    grad.addColorStop(0, 'rgba(35, 16, 6, 0)');
    grad.addColorStop(0.5, 'rgba(26, 11, 4, 0.88)');
    grad.addColorStop(1, 'rgba(35, 16, 6, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 16, 0, 32, size);

    const bGrad = bCtx.createLinearGradient(x - 14, 0, x + 14, 0);
    bGrad.addColorStop(0, 'rgba(128,128,128,0)');
    bGrad.addColorStop(0.5, 'rgba(15,15,15,0.95)');
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.fillRect(x - 14, 0, 28, size);
  }

  for (let n = 0; n < 1400; n++) {
    const px = ((n * 137.5) % 1) * size;
    const py = ((n * 293.3) % 1) * size;
    const rx = 2 + (n % 5);
    const ry = 2 + ((n * 3) % 6);
    ctx.fillStyle = n % 3 === 0 ? 'rgba(124, 74, 38, 0.42)' : 'rgba(42, 21, 9, 0.48)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (n % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = n % 2 === 0 ? 'rgba(225,225,225,0.38)' : 'rgba(45,45,45,0.45)';
    bCtx.beginPath();
    bCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  map.wrapS = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.wrapS = THREE.RepeatWrapping;

  return { map, bumpMap };
}

function createBrushedMetalRoughness(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shade = 45 + ((y * 19) % 35);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export const ThreeArtifactViewer: React.FC<ThreeArtifactViewerProps> = ({
  kind,
  accentColor = '#FFD66B',
  heightClass = 'h-72 md:h-96',
  interactive = true,
  onUnavailable,
  fallback,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [canRender3D, setCanRender3D] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return false;
    return hasWebGLSupport();
  });

  useEffect(() => {
    if (!canRender3D || !containerRef.current) {
      onUnavailable?.();
      return;
    }

    const mount = containerRef.current;
    const width = Math.max(240, mount.clientWidth || 420);
    const height = Math.max(220, mount.clientHeight || 320);

    const isSoftwareGl = isSoftwareGlRenderer();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setCanRender3D(false);
      onUnavailable?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.4, 3.9);

    const hemi = new THREE.HemisphereLight(0xeafbfc, 0x161c26, 0.95);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d0, 2.3);
    keyLight.position.set(3.2, 4.8, 3.5);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x00c9d8, 1.55);
    rimLight.position.set(-3.4, 1.4, -2.5);
    scene.add(rimLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const metalRoughTex = createBrushedMetalRoughness(maxAniso);

    const rootGroup = new THREE.Group();
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DEB85B'),
      metalness: 0.94,
      roughness: 0.22,
      roughnessMap: metalRoughTex,
      anisotropy: 0.65,
      clearcoat: 0.25,
    });

    const brushedCopperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#B56D43'),
      metalness: 0.88,
      roughness: 0.28,
      roughnessMap: metalRoughTex,
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(accentColor),
      metalness: 0.08,
      roughness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      ior: 1.77,
      reflectivity: 0.9,
      transmission: isSoftwareGl ? 0 : 0.35,
      thickness: 1.2,
    });

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [goldMat, brushedCopperMat, accentMat];
    const textures: THREE.Texture[] = [metalRoughTex];

    // Two-step Sacred Altar Pedestal (grounded)
    const plinthGeo = new THREE.CylinderGeometry(1.22, 1.36, 0.14, 48);
    geometries.push(plinthGeo);
    const plinth = new THREE.Mesh(plinthGeo, goldMat);
    plinth.position.y = -0.96;
    plinth.receiveShadow = !isSoftwareGl;
    rootGroup.add(plinth);

    const stepGeo = new THREE.CylinderGeometry(1.02, 1.15, 0.08, 48);
    geometries.push(stepGeo);
    const step = new THREE.Mesh(stepGeo, brushedCopperMat);
    step.position.y = -0.85;
    rootGroup.add(step);

    const ringGeo = new THREE.TorusGeometry(1.42, 0.022, 16, 72);
    geometries.push(ringGeo);
    const orbitRing = new THREE.Mesh(ringGeo, goldMat);
    orbitRing.rotation.x = Math.PI / 2.4;
    rootGroup.add(orbitRing);

    if (kind === 'yantra') {
      // 12-petal sacred lotus base + 3 stepped Meru Yantra terraces + pyramidal apex + Bindu crystal
      for (let p = 0; p < 12; p++) {
        const angle = (p / 12) * Math.PI * 2;
        const petalGeo = new THREE.SphereGeometry(0.18, 12, 10);
        geometries.push(petalGeo);
        const petal = new THREE.Mesh(petalGeo, brushedCopperMat);
        petal.scale.set(1.2, 0.28, 0.72);
        petal.position.set(Math.cos(angle) * 0.96, -0.76, Math.sin(angle) * 0.96);
        petal.rotation.y = -angle;
        rootGroup.add(petal);
      }

      [0, 1, 2].forEach((tier) => {
        const radius = 0.88 - tier * 0.22;
        const tierGeo = new THREE.BoxGeometry(radius * 1.45, 0.16, radius * 1.45);
        geometries.push(tierGeo);
        const mesh = new THREE.Mesh(tierGeo, tier % 2 === 0 ? goldMat : brushedCopperMat);
        mesh.position.y = -0.64 + tier * 0.2;
        mesh.rotation.y = (tier * Math.PI) / 4;
        mesh.castShadow = !isSoftwareGl;
        rootGroup.add(mesh);
      });

      const apexGeo = new THREE.ConeGeometry(0.34, 0.62, 4);
      geometries.push(apexGeo);
      const apex = new THREE.Mesh(apexGeo, goldMat);
      apex.position.y = 0.26;
      apex.rotation.y = Math.PI / 4;
      rootGroup.add(apex);

      const binduGeo = new THREE.OctahedronGeometry(0.12, 1);
      geometries.push(binduGeo);
      const bindu = new THREE.Mesh(binduGeo, accentMat);
      bindu.position.y = 0.66;
      rootGroup.add(bindu);
    } else if (kind === 'crystal') {
      // Cluster of 7 hexagonal quartz prism columns rising from gilded mineral bed
      const crystalConfigs = [
        { x: 0, z: 0, h: 1.25, r: 0.22, rx: 0.04, rz: -0.05 },
        { x: 0.34, z: 0.18, h: 0.92, r: 0.16, rx: 0.18, rz: -0.24 },
        { x: -0.32, z: 0.22, h: 0.86, r: 0.15, rx: 0.22, rz: 0.22 },
        { x: 0.16, z: -0.34, h: 0.78, r: 0.14, rx: -0.25, rz: -0.14 },
        { x: -0.25, z: -0.28, h: 0.68, r: 0.13, rx: -0.22, rz: 0.25 },
        { x: 0.44, z: -0.14, h: 0.54, r: 0.11, rx: -0.08, rz: -0.36 },
        { x: -0.45, z: -0.05, h: 0.5, r: 0.11, rx: 0.08, rz: 0.38 },
      ];
      crystalConfigs.forEach((cfg) => {
        const group = new THREE.Group();
        const shaftGeo = new THREE.CylinderGeometry(cfg.r, cfg.r * 1.06, cfg.h, 6);
        const tipGeo = new THREE.ConeGeometry(cfg.r, cfg.r * 1.7, 6);
        geometries.push(shaftGeo, tipGeo);
        const shaft = new THREE.Mesh(shaftGeo, accentMat);
        const tip = new THREE.Mesh(tipGeo, accentMat);
        tip.position.y = cfg.h / 2 + (cfg.r * 1.7) / 2;
        group.add(shaft, tip);
        group.position.set(cfg.x, -0.78 + cfg.h / 2, cfg.z);
        group.rotation.set(cfg.rx, cfg.x * 2, cfg.rz);
        rootGroup.add(group);
      });
    } else if (kind === 'gemstone') {
      // Faceted Octagonal Jyotish Ratna + Bezel + 4 Prongs
      const crownGeo = new THREE.CylinderGeometry(0.46, 0.74, 0.24, 8);
      const pavilionGeo = new THREE.ConeGeometry(0.74, 0.56, 8);
      geometries.push(crownGeo, pavilionGeo);

      const crown = new THREE.Mesh(crownGeo, accentMat);
      crown.position.y = 0.22;
      const pavilion = new THREE.Mesh(pavilionGeo, accentMat);
      pavilion.rotation.x = Math.PI;
      pavilion.position.y = -0.18;
      rootGroup.add(crown, pavilion);

      const colletGeo = new THREE.TorusGeometry(0.72, 0.045, 14, 36);
      geometries.push(colletGeo);
      const collet = new THREE.Mesh(colletGeo, goldMat);
      collet.rotation.x = Math.PI / 2;
      collet.position.y = 0.06;
      rootGroup.add(collet);

      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        const prongGeo = new THREE.CylinderGeometry(0.036, 0.052, 0.62, 12);
        geometries.push(prongGeo);
        const prong = new THREE.Mesh(prongGeo, goldMat);
        prong.position.set(Math.cos(angle) * 0.66, -0.18, Math.sin(angle) * 0.66);
        rootGroup.add(prong);
      }
    } else {
      // Tactile 5-Cleft Nepalese Rudraksha Bead + Procedural Organic Map + 22K Gold Caps & Bail
      const { map, bumpMap } = createRudrakshTexture(maxAniso);
      textures.push(map, bumpMap);
      const beadMat = new THREE.MeshStandardMaterial({
        map,
        bumpMap,
        bumpScale: 0.055,
        roughness: 0.78,
        metalness: 0.05,
      });
      materials.push(beadMat);

      const beadGeo = new THREE.SphereGeometry(0.68, 48, 36);
      const posAttr = beadGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const x = posAttr.getX(i);
        const y = posAttr.getY(i);
        const z = posAttr.getZ(i);
        const angle = Math.atan2(z, x);
        const radial = Math.sqrt(x * x + z * z);
        const cleft = Math.abs(Math.sin(angle * 2.5));
        const scale = 1 - 0.1 * Math.pow(1 - cleft, 3) * (radial / 0.68);
        posAttr.setXYZ(i, x * scale, y * 0.92, z * scale);
      }
      beadGeo.computeVertexNormals();
      geometries.push(beadGeo);

      const bead = new THREE.Mesh(beadGeo, beadMat);
      bead.castShadow = !isSoftwareGl;
      rootGroup.add(bead);

      // Lotus Crown Caps
      const capGeo = new THREE.ConeGeometry(0.32, 0.24, 24);
      geometries.push(capGeo);
      const topCap = new THREE.Mesh(capGeo, goldMat);
      topCap.position.y = 0.66;
      const botCap = new THREE.Mesh(capGeo, goldMat);
      botCap.rotation.x = Math.PI;
      botCap.position.y = -0.66;
      rootGroup.add(topCap, botCap);

      const bailGeo = new THREE.TorusGeometry(0.14, 0.032, 14, 28);
      geometries.push(bailGeo);
      const bail = new THREE.Mesh(bailGeo, goldMat);
      bail.position.y = 0.88;
      rootGroup.add(bail);
    }

    scene.add(rootGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = interactive;
    controls.minDistance = 2.6;
    controls.maxDistance = 6.2;
    controls.enableRotate = interactive;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.2;

    let frameId = 0;
    let isDisposed = false;
    let isVisible = true;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (isDisposed) return;
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (isDisposed) return;
      if (!isVisible) {
        frameId = window.setTimeout(tick, 250);
        return;
      }
      const delta = Math.min(clock.getDelta(), 0.1);
      orbitRing.rotation.z += delta * 0.35;
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            isVisible = entries[0]?.isIntersecting ?? true;
          })
        : null;
    observer?.observe(mount);

    const handleResize = () => {
      if (!mount || isDisposed) return;
      const w = Math.max(240, mount.clientWidth);
      const h = Math.max(220, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(mount);
    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  }, [accentColor, canRender3D, interactive, kind, onUnavailable]);

  if (!canRender3D || contextLost) {
    return <>{fallback}</>;
  }

  return (
    <div
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden bg-space-black border border-white/15 shadow-[0_22px_50px_-14px_rgba(3,3,10,0.65)]`}
    >
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label={`Interactive 3D view of ${kind} sacred artifact`}
      />
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono text-dark-on-surface-variant bg-midnight-navy/90 px-3 py-1.5 rounded-xl border border-white/15">
        <span className="truncate">Interactive 3D Inspection · Drag to rotate</span>
        <span className="shrink-0 text-solar-gold">WebGL Studio</span>
      </div>
    </div>
  );
};

export default ThreeArtifactViewer;
