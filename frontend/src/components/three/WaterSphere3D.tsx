import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { WaterSphereFallback } from './WaterSphereFallback';

interface WaterSphere3DProps {
  className?: string;
}

const VERTEX_SHADER = `
  uniform float uTime;
  uniform vec2 uPointer;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vWave;
  varying vec3 vPos;

  // Smooth multi-harmonic liquid surface wave displacement
  float liquidWave(vec3 p, float t) {
    float w1 = sin(p.x * 2.8 + t * 1.15) * cos(p.y * 2.4 - t * 0.9);
    float w2 = sin((p.y + p.z) * 3.6 - t * 1.45) * 0.55;
    float w3 = cos((p.x - p.z) * 5.2 + t * 1.8) * 0.25;
    return (w1 + w2 + w3) * 0.055;
  }

  void main() {
    vec3 pos = position;
    float pointerInfluence = dot(normalize(pos.xy + 0.0001), uPointer) * 0.035;
    float disp = liquidWave(pos, uTime) + pointerInfluence * sin(uTime * 2.0 + pos.z * 3.0);
    pos += normal * disp;

    vWave = disp;
    vPos = pos;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);

    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uColorDeep;
  uniform vec3 uColorBlue;
  uniform vec3 uColorAqua;
  uniform vec3 uColorCyan;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  varying float vWave;
  varying vec3 vPos;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewDir);

    // Fresnel rim lighting for realistic glowing water glass refraction
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.65);

    // Dual directional specular highlights
    vec3 L1 = normalize(vec3(0.6, 0.85, 0.9));
    vec3 L2 = normalize(vec3(-0.7, -0.4, 0.6));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);

    float spec1 = pow(max(dot(N, H1), 0.0), 56.0);
    float spec2 = pow(max(dot(N, H2), 0.0), 28.0) * 0.45;

    // Animated caustic shimmer across the liquid surface
    float caustic = sin(vPos.x * 6.0 + uTime * 1.4) * cos(vPos.y * 6.0 - uTime * 1.1) * 0.5 + 0.5;
    float waveMix = clamp((vWave + 0.08) * 6.5, 0.0, 1.0);

    vec3 baseColor = mix(uColorDeep, uColorBlue, 0.48 + waveMix * 0.45);
    baseColor = mix(baseColor, uColorAqua, caustic * 0.28 + waveMix * 0.25);

    // Luminous rim + specular reflection
    vec3 rimColor = mix(uColorAqua, uColorCyan, 0.55 + 0.45 * sin(uTime * 0.8 + vPos.y * 2.0));
    vec3 finalColor = baseColor + rimColor * fresnel * 1.15 + vec3(0.88, 0.98, 1.0) * (spec1 + spec2);

    // Translucent liquid glass alpha (denser on rim, translucent in center)
    float alpha = clamp(0.66 + fresnel * 0.34 + spec1 * 0.25, 0.0, 0.98);

    gl_FragColor = vec4(finalColor, alpha);
  }
`;

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export const WaterSphere3D: React.FC<WaterSphere3DProps> = ({ className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !detectWebGL()) {
      setWebglUnavailable(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 460;
    const height = container.clientHeight || 460;
    const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.05, 5.2);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Primary Translucent Liquid Water Sphere (Custom Shader)
    const sphereDetail = isMobile ? 36 : 64;
    const sphereGeo = new THREE.SphereGeometry(1.42, sphereDetail, sphereDetail);
    const sphereMat = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uColorDeep: { value: new THREE.Color('#071A2B') },
        uColorBlue: { value: new THREE.Color('#1479D5') },
        uColorAqua: { value: new THREE.Color('#00D6C9') },
        uColorCyan: { value: new THREE.Color('#29C9FF') }
      }
    });
    const waterSphere = new THREE.Mesh(sphereGeo, sphereMat);
    rootGroup.add(waterSphere);

    // 2. Inner Glowing Telemetry Core Lattice
    const innerGeo = new THREE.IcosahedronGeometry(1.06, 1);
    const innerWireMat = new THREE.MeshBasicMaterial({
      color: 0x29c9ff,
      wireframe: true,
      transparent: true,
      opacity: 0.16
    });
    const innerLattice = new THREE.Mesh(innerGeo, innerWireMat);
    rootGroup.add(innerLattice);

    // 3. Glowing Orbital Data Rings
    const ringGeo1 = new THREE.TorusGeometry(2.05, 0.008, 12, isMobile ? 64 : 110);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x00d6c9,
      transparent: true,
      opacity: 0.42
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(Math.PI / 2.6, 0.35, 0);
    rootGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.28, 0.006, 12, isMobile ? 64 : 110);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x29c9ff,
      transparent: true,
      opacity: 0.25
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-Math.PI / 3.1, -0.45, 0.2);
    rootGroup.add(ring2);

    // 4. Connected Water Telemetry Nodes around the Sphere
    const nodeCount = isMobile ? 10 : 18;
    const nodePositions: THREE.Vector3[] = [];
    const nodeMeshes: THREE.Mesh[] = [];
    const nodeGeo = new THREE.SphereGeometry(0.042, 10, 10);
    const nodeMatAqua = new THREE.MeshBasicMaterial({ color: 0x00d6c9 });
    const nodeMatCyan = new THREE.MeshBasicMaterial({ color: 0x7ce8ff });

    const networkGroup = new THREE.Group();
    rootGroup.add(networkGroup);

    // Fibonacci sphere distribution for evenly spaced civic network points
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / (nodeCount - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const r = 1.66 + (i % 3) * 0.08;
      const pos = new THREE.Vector3(
        Math.cos(theta) * radiusAtY * r,
        y * r,
        Math.sin(theta) * radiusAtY * r
      );
      nodePositions.push(pos);

      const mesh = new THREE.Mesh(nodeGeo, i % 2 === 0 ? nodeMatAqua : nodeMatCyan);
      mesh.position.copy(pos);
      networkGroup.add(mesh);
      nodeMeshes.push(mesh);
    }

    // Connect nearby telemetry nodes with glowing filaments
    const lineVertices: number[] = [];
    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 1.85) {
          lineVertices.push(
            nodePositions[i].x, nodePositions[i].y, nodePositions[i].z,
            nodePositions[j].x, nodePositions[j].y, nodePositions[j].z
          );
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVertices, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x00d6c9,
      transparent: true,
      opacity: 0.28
    });
    const connectionLines = new THREE.LineSegments(lineGeo, lineMat);
    networkGroup.add(connectionLines);

    // 5. Floating Ambient Water Droplets & Micro-Particles
    const particleCount = isMobile ? 45 : 110;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const cAqua = new THREE.Color('#00D6C9');
    const cCyan = new THREE.Color('#29C9FF');
    const cWhite = new THREE.Color('#F7FBFF');

    for (let i = 0; i < particleCount; i++) {
      const r = 1.9 + Math.random() * 1.6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pPositions[i * 3 + 1] = r * Math.cos(phi);
      pPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const chosen = i % 3 === 0 ? cAqua : i % 3 === 1 ? cCyan : cWhite;
      pColors[i * 3] = chosen.r;
      pColors[i * 3 + 1] = chosen.g;
      pColors[i * 3 + 2] = chosen.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: isMobile ? 0.045 : 0.055,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(particles);

    // Interactive Pointer State (smooth damped target)
    const targetPointer = new THREE.Vector2(0, 0);
    const currentPointer = new THREE.Vector2(0, 0);

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetPointer.set(
        Math.max(-1, Math.min(1, nx)),
        Math.max(-1, Math.min(1, ny))
      );
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Resize Observer for crisp responsiveness
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Pause when scrolled offscreen or tab inactive
    let isInView = true;
    let isTabVisible = !document.hidden;
    let rafId: number | null = null;
    const clock = new THREE.Clock();

    const intersectionObs = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView && isTabVisible && rafId === null) {
          clock.getDelta(); // reset delta jump
          animateLoop();
        }
      },
      { threshold: 0.05 }
    );
    intersectionObs.observe(container);

    const handleVisibility = () => {
      isTabVisible = !document.hidden;
      if (isInView && isTabVisible && rafId === null) {
        clock.getDelta();
        animateLoop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let elapsed = 0;

    const animateLoop = () => {
      if (!isInView || !isTabVisible) {
        rafId = null;
        return;
      }

      rafId = requestAnimationFrame(animateLoop);
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      // Damped pointer follow
      currentPointer.lerp(targetPointer, 0.06);
      sphereMat.uniforms.uTime.value = elapsed;
      sphereMat.uniforms.uPointer.value.copy(currentPointer);

      // Smooth organic rotations
      waterSphere.rotation.y = elapsed * 0.16 + currentPointer.x * 0.35;
      waterSphere.rotation.x = Math.sin(elapsed * 0.25) * 0.12 - currentPointer.y * 0.22;

      innerLattice.rotation.y = -elapsed * 0.22;
      innerLattice.rotation.z = elapsed * 0.1;

      networkGroup.rotation.y = elapsed * 0.12 + currentPointer.x * 0.25;
      networkGroup.rotation.x = -currentPointer.y * 0.18;

      ring1.rotation.z = elapsed * 0.18;
      ring2.rotation.z = -elapsed * 0.14;

      particles.rotation.y = -elapsed * 0.07 + currentPointer.x * 0.12;
      particles.rotation.x = Math.sin(elapsed * 0.15) * 0.08;

      // Gentle breathing float
      rootGroup.position.y = Math.sin(elapsed * 0.9) * 0.08;

      // Subtle pulsing scale on civic network nodes
      for (let i = 0; i < nodeMeshes.length; i++) {
        const s = 0.85 + 0.35 * Math.sin(elapsed * 2.4 + i * 0.9);
        nodeMeshes[i].scale.setScalar(s);
      }

      renderer.render(scene, camera);
    };

    animateLoop();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObs.disconnect();
      intersectionObs.disconnect();

      sphereGeo.dispose();
      sphereMat.dispose();
      innerGeo.dispose();
      innerWireMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMatAqua.dispose();
      nodeMatCyan.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return <WaterSphereFallback className={className} />;
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[340px] sm:min-h-[420px] ${className}`}
      aria-label="Interactive 3D Water Telemetry Sphere"
    />
  );
};

export default WaterSphere3D;
