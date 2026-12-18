import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type SolarBodyId =
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune';

export interface SolarBodySpec {
  id: SolarBodyId;
  name: string;
  grahaKey: string;
  category: 'Star' | 'Terrestrial' | 'Gas Giant' | 'Ice Giant';
  distanceAu: string;
  orbitalPeriod: string;
  equatorialRadiusKm: string;
  moonsCount: number;
  axialTiltDeg: string;
  orbitRadius: number;
  radius: number;
  orbitSpeed: number;
  rotationSpeed: number;
  tiltRad: number;
  color: string;
  secondaryColor: string;
  hasRing?: boolean;
  hasMoon?: boolean;
}

export const SOLAR_SYSTEM_BODIES: SolarBodySpec[] = [
  {
    id: 'sun',
    name: 'Sun',
    grahaKey: 'surya',
    category: 'Star',
    distanceAu: '0.00 AU',
    orbitalPeriod: 'Galactic ~230M yrs',
    equatorialRadiusKm: '696,340 km',
    moonsCount: 0,
    axialTiltDeg: '7.25°',
    orbitRadius: 0,
    radius: 3.1,
    orbitSpeed: 0,
    rotationSpeed: 0.14,
    tiltRad: 0.12,
    color: '#FFAA33',
    secondaryColor: '#FFD66B',
  },
  {
    id: 'mercury',
    name: 'Mercury',
    grahaKey: 'budha',
    category: 'Terrestrial',
    distanceAu: '0.39 AU',
    orbitalPeriod: '88.0 days',
    equatorialRadiusKm: '2,439 km',
    moonsCount: 0,
    axialTiltDeg: '0.03°',
    orbitRadius: 5.8,
    radius: 0.44,
    orbitSpeed: 0.92,
    rotationSpeed: 0.12,
    tiltRad: 0.01,
    color: '#A69F98',
    secondaryColor: '#69625C',
  },
  {
    id: 'venus',
    name: 'Venus',
    grahaKey: 'shukra',
    category: 'Terrestrial',
    distanceAu: '0.72 AU',
    orbitalPeriod: '224.7 days',
    equatorialRadiusKm: '6,051 km',
    moonsCount: 0,
    axialTiltDeg: '177.4°',
    orbitRadius: 8.2,
    radius: 0.72,
    orbitSpeed: 0.68,
    rotationSpeed: -0.08,
    tiltRad: 0.05,
    color: '#E6C285',
    secondaryColor: '#B88446',
  },
  {
    id: 'earth',
    name: 'Earth & Moon',
    grahaKey: 'chandra',
    category: 'Terrestrial',
    distanceAu: '1.00 AU',
    orbitalPeriod: '365.25 days',
    equatorialRadiusKm: '6,371 km',
    moonsCount: 1,
    axialTiltDeg: '23.44°',
    orbitRadius: 11.2,
    radius: 0.8,
    orbitSpeed: 0.52,
    rotationSpeed: 0.55,
    tiltRad: 0.41,
    color: '#2A78D9',
    secondaryColor: '#3EA36B',
    hasMoon: true,
  },
  {
    id: 'mars',
    name: 'Mars',
    grahaKey: 'mangal',
    category: 'Terrestrial',
    distanceAu: '1.52 AU',
    orbitalPeriod: '687.0 days',
    equatorialRadiusKm: '3,389 km',
    moonsCount: 2,
    axialTiltDeg: '25.19°',
    orbitRadius: 14.3,
    radius: 0.56,
    orbitSpeed: 0.4,
    rotationSpeed: 0.52,
    tiltRad: 0.44,
    color: '#CF5A38',
    secondaryColor: '#8B301B',
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    grahaKey: 'brihaspati',
    category: 'Gas Giant',
    distanceAu: '5.20 AU',
    orbitalPeriod: '11.86 years',
    equatorialRadiusKm: '69,911 km',
    moonsCount: 95,
    axialTiltDeg: '3.13°',
    orbitRadius: 20.6,
    radius: 1.75,
    orbitSpeed: 0.24,
    rotationSpeed: 1.15,
    tiltRad: 0.05,
    color: '#D8A878',
    secondaryColor: '#A66C44',
  },
  {
    id: 'saturn',
    name: 'Saturn',
    grahaKey: 'shani',
    category: 'Gas Giant',
    distanceAu: '9.58 AU',
    orbitalPeriod: '29.45 years',
    equatorialRadiusKm: '58,232 km',
    moonsCount: 146,
    axialTiltDeg: '26.73°',
    orbitRadius: 26.8,
    radius: 1.44,
    orbitSpeed: 0.17,
    rotationSpeed: 1.0,
    tiltRad: 0.46,
    color: '#E7CF94',
    secondaryColor: '#AE8E55',
    hasRing: true,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    grahaKey: 'rahu',
    category: 'Ice Giant',
    distanceAu: '19.22 AU',
    orbitalPeriod: '84.0 years',
    equatorialRadiusKm: '25,362 km',
    moonsCount: 28,
    axialTiltDeg: '97.77°',
    orbitRadius: 32.5,
    radius: 1.06,
    orbitSpeed: 0.12,
    rotationSpeed: -0.7,
    tiltRad: 1.68,
    color: '#76DCE6',
    secondaryColor: '#45A3B5',
    hasRing: true,
  },
  {
    id: 'neptune',
    name: 'Neptune',
    grahaKey: 'ketu',
    category: 'Ice Giant',
    distanceAu: '30.05 AU',
    orbitalPeriod: '164.8 years',
    equatorialRadiusKm: '24,622 km',
    moonsCount: 16,
    axialTiltDeg: '28.32°',
    orbitRadius: 37.8,
    radius: 1.02,
    orbitSpeed: 0.09,
    rotationSpeed: 0.72,
    tiltRad: 0.49,
    color: '#3E6CF0',
    secondaryColor: '#2240A8',
  },
];

interface SolarSystem3DProps {
  selectedId: SolarBodyId;
  onSelectBody: (id: SolarBodyId) => void;
  paused: boolean;
  speedMultiplier: number;
  showOrbits: boolean;
  resetSignal: number;
  onWebGLUnavailable: () => void;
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

function makePlanetTexture(spec: SolarBodySpec, maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, spec.secondaryColor);
  baseGrad.addColorStop(0.5, spec.color);
  baseGrad.addColorStop(1, spec.secondaryColor);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  if (spec.id === 'sun') {
    for (let i = 0; i < 420; i++) {
      const px = ((i * 73.1) % 1) * w;
      const py = ((i * 41.7) % 1) * h;
      const r = 4 + (i % 14);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 244, 175, 0.35)' : 'rgba(235, 92, 12, 0.28)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.id === 'earth') {
    ctx.fillStyle = '#2D8A56';
    for (let i = 0; i < 24; i++) {
      const cx = ((i * 89.3) % 1) * w;
      const cy = 40 + ((i * 53.7) % 1) * (h - 80);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 18 + (i % 28), 10 + (i % 16), i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillRect(0, 0, w, 16);
    ctx.fillRect(0, h - 16, w, 16);
    for (let c = 0; c < 36; c++) {
      const cx = ((c * 131.7) % 1) * w;
      const cy = 22 + ((c * 61.3) % 1) * (h - 44);
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 24 + (c % 22), 5 + (c % 5), 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.id === 'jupiter' || spec.id === 'saturn' || spec.id === 'venus' || spec.id === 'neptune' || spec.id === 'uranus') {
    for (let y = 0; y < h; y += 8) {
      const alpha = ((y * 13) % 25) / 100 + 0.08;
      ctx.fillStyle = (y / 8) % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(20,16,32,${alpha * 0.7})`;
      ctx.fillRect(0, y, w, 5 + (y % 4));
    }
    if (spec.id === 'jupiter') {
      ctx.fillStyle = 'rgba(186, 68, 42, 0.85)';
      ctx.beginPath();
      ctx.ellipse(w * 0.62, h * 0.64, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 160; i++) {
      const px = ((i * 97.3) % 1) * w;
      const py = ((i * 59.1) % 1) * h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(px, py, 3 + (i % 9), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function makeSaturnRingTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, 'rgba(0,0,0,0)');
  grad.addColorStop(0.18, innerHex);
  grad.addColorStop(0.45, outerHex);
  grad.addColorStop(0.55, 'rgba(18,16,24,0.15)');
  grad.addColorStop(0.62, innerHex);
  grad.addColorStop(0.88, outerHex);
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _focusVec = new THREE.Vector3();
const _targetCameraPos = new THREE.Vector3();
const _offsetVec = new THREE.Vector3();

export const SolarSystem3D: React.FC<SolarSystem3DProps> = ({
  selectedId,
  onSelectBody,
  paused,
  speedMultiplier,
  showOrbits,
  resetSignal,
  onWebGLUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    selectedId,
    paused,
    speedMultiplier,
    showOrbits,
    onSelectBody,
    cameraFlyingToBody: false,
    cameraResetting: false,
  });

  useEffect(() => {
    stateRef.current.selectedId = selectedId;
    stateRef.current.cameraFlyingToBody = true;
    stateRef.current.cameraResetting = false;
  }, [selectedId]);

  useEffect(() => {
    stateRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    stateRef.current.speedMultiplier = speedMultiplier;
  }, [speedMultiplier]);

  useEffect(() => {
    stateRef.current.showOrbits = showOrbits;
  }, [showOrbits]);

  useEffect(() => {
    stateRef.current.onSelectBody = onSelectBody;
  }, [onSelectBody]);

  useEffect(() => {
    if (resetSignal > 0) {
      stateRef.current.cameraResetting = true;
      stateRef.current.cameraFlyingToBody = false;
    }
  }, [resetSignal]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const isSoftwareGl = isSoftwareGlRenderer();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLUnavailable();
      return;
    }

    const width = Math.max(280, mount.clientWidth || 720);
    const height = Math.max(360, mount.clientHeight || 520);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLUnavailable();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x03040e);
    scene.fog = new THREE.FogExp2(0x03040e, 0.0048);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 360);
    const overviewCamPos = new THREE.Vector3(0, 26, 48);
    camera.position.copy(overviewCamPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4;
    controls.maxDistance = 95;
    controls.maxPolarAngle = Math.PI * 0.85;
    controls.addEventListener('start', () => {
      stateRef.current.cameraFlyingToBody = false;
      stateRef.current.cameraResetting = false;
    });

    // Warm Sun light + subtle deep space ambient fill
    const hemi = new THREE.HemisphereLight(0x88b4ff, 0x0a0d1c, 0.42);
    scene.add(hemi);
    const sunLight = new THREE.PointLight(0xffe4aa, 2.8, 160, 0.35);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // 2,200 Spectral Stars
    const starCount = 2200;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 85 + ((i * 37.7) % 1) * 110;
      const theta = ((i * 19.3) % 1) * Math.PI * 2;
      const phi = Math.acos(2 * ((i * 43.1) % 1) - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const tint = i % 5 === 0 ? [0.7, 0.86, 1] : i % 7 === 0 ? [1, 0.88, 0.65] : [0.95, 0.98, 1];
      starCol[i * 3] = tint[0];
      starCol[i * 3 + 1] = tint[1];
      starCol[i * 3 + 2] = tint[2];
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.42,
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      sizeAttenuation: true,
    });
    geometries.push(starGeo);
    materials.push(starMat);
    scene.add(new THREE.Points(starGeo, starMat));

    // Asteroid Belt (InstancedMesh between Mars and Jupiter)
    const beltCount = 240;
    const asteroidGeo = new THREE.DodecahedronGeometry(0.11, 0);
    const asteroidMat = new THREE.MeshStandardMaterial({
      color: 0x8e8378,
      roughness: 0.9,
      metalness: 0.08,
    });
    geometries.push(asteroidGeo);
    materials.push(asteroidMat);
    const asteroidBelt = new THREE.InstancedMesh(asteroidGeo, asteroidMat, beltCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < beltCount; i++) {
      const angle = (i / beltCount) * Math.PI * 2;
      const dist = 16.5 + ((i * 29.1) % 1) * 2.1;
      dummy.position.set(
        Math.cos(angle) * dist,
        (((i * 11.7) % 1) - 0.5) * 0.65,
        Math.sin(angle) * dist,
      );
      dummy.rotation.set(i * 0.5, i * 0.9, i * 0.3);
      const sc = 0.65 + ((i * 17.3) % 1) * 0.7;
      dummy.scale.set(sc, sc * 0.85, sc);
      dummy.updateMatrix();
      asteroidBelt.setMatrixAt(i, dummy.matrix);
      color.setHSL(0.08, 0.14, 0.4 + ((i * 7) % 10) * 0.02);
      asteroidBelt.setColorAt(i, color);
    }
    asteroidBelt.instanceMatrix.needsUpdate = true;
    asteroidBelt.computeBoundingSphere();
    scene.add(asteroidBelt);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Animated Solar Corona Shader shell
    const coronaShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#FFB84D') },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vPos;
        uniform float uTime;
        uniform vec3 uColor;
        void main() {
          float rim = pow(1.0 - abs(vNormal.z), 2.2);
          float pulse = 0.85 + 0.15 * sin(uTime * 2.2 + vPos.y * 1.4 + vPos.x * 1.4);
          gl_FragColor = vec4(uColor * pulse, rim * 0.55);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    materials.push(coronaShaderMat);

    // Planetary Systems & Orbital Paths
    const bodyNodes = new Map<
      SolarBodyId,
      {
        spec: SolarBodySpec;
        orbitGroup: THREE.Group;
        spinGroup: THREE.Group;
        hitMesh: THREE.Mesh;
        ringLine?: THREE.LineLoop;
        selectionHalo: THREE.Mesh;
        moonGroup?: THREE.Group;
        angle: number;
      }
    >();

    const hitTargets: THREE.Mesh[] = [];
    const orbitGroupMaster = new THREE.Group();
    scene.add(orbitGroupMaster);

    SOLAR_SYSTEM_BODIES.forEach((spec, idx) => {
      const orbitGroup = new THREE.Group();
      scene.add(orbitGroup);

      const spinGroup = new THREE.Group();
      spinGroup.position.set(spec.orbitRadius, 0, 0);
      spinGroup.rotation.z = spec.tiltRad;
      orbitGroup.add(spinGroup);

      const tex = makePlanetTexture(spec, maxAniso);
      textures.push(tex);

      const sphereGeo = new THREE.SphereGeometry(spec.radius, 36, 28);
      geometries.push(sphereGeo);

      const planetMat =
        spec.id === 'sun'
          ? new THREE.MeshBasicMaterial({ map: tex })
          : new THREE.MeshStandardMaterial({
              map: tex,
              roughness: spec.category === 'Terrestrial' ? 0.78 : 0.62,
              metalness: 0.04,
            });
      materials.push(planetMat);

      const planetMesh = new THREE.Mesh(sphereGeo, planetMat);
      spinGroup.add(planetMesh);

      if (spec.id === 'sun') {
        const coronaGeo = new THREE.SphereGeometry(spec.radius * 1.24, 32, 24);
        geometries.push(coronaGeo);
        spinGroup.add(new THREE.Mesh(coronaGeo, coronaShaderMat));
      }

      if (spec.hasRing) {
        const innerR = spec.radius * 1.38;
        const outerR = spec.id === 'saturn' ? spec.radius * 2.38 : spec.radius * 1.72;
        const ringGeo = new THREE.RingGeometry(innerR, outerR, 64);
        // Remap UV radially so ring texture spans smoothly inner->outer
        const pos = ringGeo.attributes.position;
        const uv = ringGeo.attributes.uv;
        for (let i = 0; i < pos.count; i++) {
          const vx = pos.getX(i);
          const vy = pos.getY(i);
          const rDist = Math.sqrt(vx * vx + vy * vy);
          const t = (rDist - innerR) / (outerR - innerR);
          uv.setXY(i, t, 0.5);
        }
        geometries.push(ringGeo);

        const ringTex = makeSaturnRingTexture(
          spec.id === 'saturn' ? 'rgba(232,210,165,0.88)' : 'rgba(130,225,240,0.45)',
          spec.id === 'saturn' ? 'rgba(182,155,112,0.55)' : 'rgba(90,190,210,0.22)',
        );
        textures.push(ringTex);

        const ringMat = new THREE.MeshStandardMaterial({
          map: ringTex,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.75,
          depthWrite: false,
        });
        materials.push(ringMat);
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        spinGroup.add(ringMesh);
      }

      let moonGroup: THREE.Group | undefined;
      if (spec.hasMoon) {
        moonGroup = new THREE.Group();
        const moonGeo = new THREE.SphereGeometry(0.21, 16, 12);
        const moonMat = new THREE.MeshStandardMaterial({
          color: 0xd0d4dc,
          roughness: 0.9,
        });
        geometries.push(moonGeo);
        materials.push(moonMat);
        const moon = new THREE.Mesh(moonGeo, moonMat);
        moon.position.set(1.55, 0.14, 0);
        moonGroup.add(moon);
        spinGroup.add(moonGroup);
      }

      // Selection indicator halo
      const haloGeo = new THREE.RingGeometry(spec.radius * 1.32, spec.radius * 1.44, 48);
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xffd66b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      geometries.push(haloGeo);
      materials.push(haloMat);
      const selectionHalo = new THREE.Mesh(haloGeo, haloMat);
      selectionHalo.rotation.x = Math.PI / 2;
      selectionHalo.visible = spec.id === stateRef.current.selectedId;
      spinGroup.add(selectionHalo);

      // Generous invisible pointer hit sphere
      const hitGeo = new THREE.SphereGeometry(Math.max(spec.radius * 1.65, 1.35), 14, 12);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      geometries.push(hitGeo);
      materials.push(hitMat);
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { bodyId: spec.id };
      spinGroup.add(hitMesh);
      hitTargets.push(hitMesh);

      // Circular orbit ring
      let ringLine: THREE.LineLoop | undefined;
      if (spec.orbitRadius > 0) {
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s < 96; s++) {
          const a = (s / 96) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * spec.orbitRadius, 0, Math.sin(a) * spec.orbitRadius));
        }
        const orbitLineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const orbitLineMat = new THREE.LineBasicMaterial({
          color: 0x3b4d78,
          transparent: true,
          opacity: 0.45,
        });
        geometries.push(orbitLineGeo);
        materials.push(orbitLineMat);
        ringLine = new THREE.LineLoop(orbitLineGeo, orbitLineMat);
        orbitGroupMaster.add(ringLine);
      }

      const startAngle = idx * 0.85;
      if (spec.orbitRadius > 0) {
        spinGroup.position.set(
          Math.cos(startAngle) * spec.orbitRadius,
          0,
          Math.sin(startAngle) * spec.orbitRadius,
        );
      }

      bodyNodes.set(spec.id, {
        spec,
        orbitGroup,
        spinGroup,
        hitMesh,
        ringLine,
        selectionHalo,
        moonGroup,
        angle: startAngle,
      });
    });

    // Pointer Selection & Hover Feedback
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getPointerHits = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects(hitTargets, false);
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 8) return; // Ignore drags
      const hits = getPointerHits(e.clientX, e.clientY);
      const hitId = hits[0]?.object?.userData?.bodyId as SolarBodyId | undefined;
      if (hitId) {
        stateRef.current.onSelectBody(hitId);
      }
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;
      const hits = getPointerHits(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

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

      const rawDelta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;
      coronaShaderMat.uniforms.uTime.value = elapsed;

      const { paused: isPaused, speedMultiplier: speed, selectedId: curSel, showOrbits: orbitsVis } =
        stateRef.current;

      orbitGroupMaster.visible = orbitsVis;

      const motionStep = isPaused ? 0 : rawDelta * speed;
      asteroidBelt.rotation.y += motionStep * 0.035;

      bodyNodes.forEach((node, id) => {
        if (node.spec.orbitRadius > 0 && motionStep > 0) {
          node.angle += motionStep * node.spec.orbitSpeed * 0.35;
          node.spinGroup.position.set(
            Math.cos(node.angle) * node.spec.orbitRadius,
            0,
            Math.sin(node.angle) * node.spec.orbitRadius,
          );
        }
        node.spinGroup.rotation.y += rawDelta * node.spec.rotationSpeed * (isPaused ? 0.15 : 1);
        if (node.moonGroup && motionStep > 0) {
          node.moonGroup.rotation.y += motionStep * 1.6;
        }
        const isSel = id === curSel;
        node.selectionHalo.visible = isSel;
        if (node.ringLine) {
          const lineMat = node.ringLine.material as THREE.LineBasicMaterial;
          lineMat.color.setHex(isSel ? 0xffd66b : 0x3b4d78);
          lineMat.opacity = isSel ? 0.85 : 0.42;
        }
      });

      // Smooth damped camera focus when selecting a planet or resetting overview
      if (stateRef.current.cameraResetting) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 5, rawDelta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 0, 5, rawDelta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 5, rawDelta);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, overviewCamPos.x, 4.5, rawDelta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, overviewCamPos.y, 4.5, rawDelta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, overviewCamPos.z, 4.5, rawDelta);
        if (camera.position.distanceTo(overviewCamPos) < 0.35) {
          stateRef.current.cameraResetting = false;
        }
      } else if (stateRef.current.cameraFlyingToBody) {
        const targetNode = bodyNodes.get(curSel);
        if (targetNode) {
          targetNode.spinGroup.getWorldPosition(_focusVec);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _focusVec.x, 6, rawDelta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _focusVec.y, 6, rawDelta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _focusVec.z, 6, rawDelta);

          const distFactor = Math.max(targetNode.spec.radius * 4.6, 5.5);
          _offsetVec.set(distFactor * 0.85, distFactor * 0.55, distFactor * 0.95);
          _targetCameraPos.copy(_focusVec).add(_offsetVec);

          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCameraPos.x, 4.5, rawDelta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCameraPos.y, 4.5, rawDelta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCameraPos.z, 4.5, rawDelta);

          if (camera.position.distanceTo(_targetCameraPos) < 0.25) {
            stateRef.current.cameraFlyingToBody = false;
          }
        }
      }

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
      const w = Math.max(280, mount.clientWidth);
      const h = Math.max(360, mount.clientHeight);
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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  }, [onWebGLUnavailable]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-h-[380px] sm:min-h-[480px] lg:min-h-[560px]"
      aria-label="Interactive 3D Solar System Explorer"
    />
  );
};

export default SolarSystem3D;
