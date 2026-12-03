import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Truck } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

function buildTruckScene(scene, isDark) {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xe4e4e7 : 0x13342e,
    roughness: 0.4,
    metalness: 0.15,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xa1a1aa : 0x1e4d44,
    roughness: 0.4,
    metalness: 0.2,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x52525b : 0x18181b,
    roughness: 0.7,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0x71717a : 0x57534e,
    wireframe: true,
    transparent: true,
    opacity: 0.28,
  });

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.95, 0.95), bodyMat);
  cargo.position.set(-0.32, 0.25, 0);
  group.add(cargo);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.68, 0.9), cabMat);
  cab.position.set(0.9, 0.12, 0);
  group.add(cab);

  const wheelGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.18, 16);
  wheelGeo.rotateX(Math.PI / 2);
  const wheelPositions = [
    [-0.8, -0.28, 0.48],
    [-0.8, -0.28, -0.48],
    [0.85, -0.28, 0.48],
    [0.85, -0.28, -0.48],
  ];
  for (const [x, y, z] of wheelPositions) {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(x, y, z);
    group.add(wheel);
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.025, 8, 36), ringMat);
  ring.rotation.x = Math.PI / 2.3;
  group.add(ring);

  group.rotation.y = -0.45;
  group.rotation.x = 0.12;
  scene.add(group);
  return { group, secondary: ring };
}

export function FleetTelemetry3D({
  className = "h-16 w-28",
  ariaLabel = "Decorative 3D fleet visual",
}) {
  const mountRef = useRef(null);
  const { isDark } = useTheme();
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const prefersReducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    let renderer;
    let frameId;
    let resizeObserver;

    try {
      const width = container.clientWidth || 120;
      const height = container.clientHeight || 64;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      camera.position.set(0, 0.4, 4.4);

      const ambient = new THREE.AmbientLight(0xffffff, 1.15);
      const directional = new THREE.DirectionalLight(0xffffff, 1.35);
      directional.position.set(3, 5, 4);
      scene.add(ambient, directional);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const { group, secondary } = buildTruckScene(scene, isDark);

      const renderFrame = () => {
        renderer.render(scene, camera);
      };

      renderFrame();

      if (!prefersReducedMotion) {
        let t = 0;
        const animate = () => {
          t += 0.012;
          group.rotation.y = -0.45 + Math.sin(t * 0.7) * 0.35;
          group.position.y = Math.sin(t * 1.4) * 0.05;
          if (secondary) secondary.rotation.z = t * 0.35;
          renderFrame();
          frameId = requestAnimationFrame(animate);
        };
        frameId = requestAnimationFrame(animate);
      }

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
            const w = entry.contentRect.width;
            const h = entry.contentRect.height;
            if (w > 0 && h > 0) {
              camera.aspect = w / h;
              camera.updateProjectionMatrix();
              renderer.setSize(w, h);
              renderFrame();
            }
          }
        });
        resizeObserver.observe(container);
      }

      return () => {
        if (frameId) cancelAnimationFrame(frameId);
        resizeObserver?.disconnect();
        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose());
            } else {
              obj.material.dispose();
            }
          }
        });
        renderer?.dispose();
        if (renderer?.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      };
    } catch {
      setWebglFailed(true);
      return undefined;
    }
  }, [isDark]);

  if (webglFailed) {
    return (
      <div
        role="img"
        className={`flex items-center justify-center rounded-md border border-[#63595C]/12 bg-[#F3F0EA] text-[#4C8577] dark:border-[#DECDF5]/12 dark:bg-[#191617] dark:text-[#7BB5A7] ${className}`}
        aria-label={ariaLabel}
      >
        <Truck className="h-6 w-6" />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={className}
      role="img"
      aria-label={ariaLabel}
    />
  );
}
