import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { Truck } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

function createConvoyUnit(bodyColor, cabColor, wheelColor, scale = 1) {
  const unit = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.35,
    metalness: 0.2,
  });
  const cabMat = new THREE.MeshStandardMaterial({
    color: cabColor,
    roughness: 0.4,
    metalness: 0.25,
  });
  const wheelMat = new THREE.MeshStandardMaterial({
    color: wheelColor,
    roughness: 0.75,
    metalness: 0.1,
  });

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.78, 0.78), bodyMat);
  cargo.position.set(-0.25, 0.22, 0);
  unit.add(cargo);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.74), cabMat);
  cab.position.set(0.78, 0.11, 0);
  unit.add(cab);

  const wheelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.15, 16);
  wheelGeo.rotateX(Math.PI / 2);

  for (const [x, y, z] of [
    [-0.68, -0.22, 0.4],
    [-0.68, -0.22, -0.4],
    [0.72, -0.22, 0.4],
    [0.72, -0.22, -0.4],
  ]) {
    const wheel = new THREE.Mesh(wheelGeo, wheelMat);
    wheel.position.set(x, y, z);
    unit.add(wheel);
  }

  unit.scale.setScalar(scale);
  return unit;
}

export function HeroFleetCanvas({
  className = "h-[320px] w-full sm:h-[380px]",
  ariaLabel = "Interactive 3D fleet telemetry diorama",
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
    const pointer = { x: 0, y: 0 };

    try {
      const width = container.clientWidth || 480;
      const height = container.clientHeight || 340;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
      camera.position.set(0, 2.25, 7.6);
      camera.lookAt(0, 0.1, 0);

      const ambient = new THREE.AmbientLight(0xffffff, isDark ? 1.0 : 1.25);
      const keyLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.45 : 1.6);
      keyLight.position.set(5, 8, 6);
      const rimLight = new THREE.DirectionalLight(isDark ? 0xe4e4e7 : 0x13342e, 0.65);
      rimLight.position.set(-5, 3, -4);
      scene.add(ambient, keyLight, rimLight);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const root = new THREE.Group();
      scene.add(root);

      // Architectural calibrated rings
      const outerRingMat = new THREE.MeshBasicMaterial({
        color: isDark ? 0x3f3f46 : 0xd6d3d1,
        transparent: true,
        opacity: 0.7,
      });
      const outerRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.65, 0.014, 12, 96),
        outerRingMat
      );
      outerRing.rotation.x = Math.PI / 2;
      root.add(outerRing);

      const innerRingMat = new THREE.MeshBasicMaterial({
        color: isDark ? 0x71717a : 0x13342e,
        wireframe: true,
        transparent: true,
        opacity: isDark ? 0.25 : 0.2,
      });
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.92, 0.025, 8, 64),
        innerRingMat
      );
      innerRing.rotation.x = Math.PI / 2;
      root.add(innerRing);

      // Subtle beacon nodes around the orbital ring
      const nodeGeo = new THREE.SphereGeometry(0.05, 12, 12);
      const nodeMat = new THREE.MeshBasicMaterial({
        color: isDark ? 0xfafafa : 0x13342e,
      });
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2;
        const node = new THREE.Mesh(nodeGeo, nodeMat);
        node.position.set(Math.cos(angle) * 2.65, 0, Math.sin(angle) * 2.65);
        root.add(node);
      }

      // Subtle architectural ground grid
      const grid = new THREE.GridHelper(
        8.5,
        14,
        isDark ? 0x27272a : 0xd6d3d1,
        isDark ? 0x18181b : 0xe7e5e4
      );
      grid.position.y = -0.34;
      root.add(grid);

      // 3-vehicle convoy circling the telemetry ring
      const bodyPrimary = isDark ? 0xfafafa : 0x13342e;
      const cabPrimary = isDark ? 0xd4d4d8 : 0x1e4d44;
      const wheelColor = isDark ? 0x52525b : 0x18181b;

      const convoy = [
        {
          mesh: createConvoyUnit(bodyPrimary, cabPrimary, wheelColor, 0.62),
          offset: 0,
          radius: 1.92,
        },
        {
          mesh: createConvoyUnit(
            isDark ? 0xa1a1aa : 0x2a5c52,
            isDark ? 0x71717a : 0x3b7266,
            wheelColor,
            0.5
          ),
          offset: (Math.PI * 2) / 3,
          radius: 1.92,
        },
        {
          mesh: createConvoyUnit(
            isDark ? 0xd4d4d8 : 0x1b463e,
            isDark ? 0x71717a : 0x2e6459,
            wheelColor,
            0.54
          ),
          offset: ((Math.PI * 2) / 3) * 2,
          radius: 1.92,
        },
      ];

      for (const item of convoy) {
        root.add(item.mesh);
      }

      const updateScene = (t) => {
        for (const item of convoy) {
          const theta = t * 0.42 + item.offset;
          item.mesh.position.set(
            Math.cos(theta) * item.radius,
            Math.sin(t * 2 + item.offset) * 0.02,
            Math.sin(theta) * item.radius
          );
          item.mesh.rotation.y = -theta + Math.PI / 2;
        }
        innerRing.rotation.z = t * 0.12;
        root.rotation.y += (pointer.x * 0.28 - root.rotation.y) * 0.04;
        root.rotation.x += (pointer.y * 0.12 - root.rotation.x) * 0.04;
      };

      updateScene(0.8);
      renderer.render(scene, camera);

      const handlePointerMove = (e) => {
        const rect = container.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };

      const handlePointerLeave = () => {
        pointer.x = 0;
        pointer.y = 0;
      };

      container.addEventListener("pointermove", handlePointerMove);
      container.addEventListener("pointerleave", handlePointerLeave);

      if (!prefersReducedMotion) {
        let t = 0.8;
        const animate = () => {
          t += 0.012;
          updateScene(t);
          renderer.render(scene, camera);
          frameId = requestAnimationFrame(animate);
        };
        frameId = requestAnimationFrame(animate);
      }

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry || !renderer) return;
          const nextW = Math.max(entry.contentRect.width, 160);
          const nextH = Math.max(entry.contentRect.height, 140);
          camera.aspect = nextW / nextH;
          camera.updateProjectionMatrix();
          renderer.setSize(nextW, nextH);
          renderer.render(scene, camera);
        });
        resizeObserver.observe(container);
      }

      return () => {
        if (frameId) cancelAnimationFrame(frameId);
        container.removeEventListener("pointermove", handlePointerMove);
        container.removeEventListener("pointerleave", handlePointerLeave);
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
        aria-label={ariaLabel}
        className={`flex flex-col items-center justify-center gap-3 rounded-md border border-[#63595C]/14 bg-[#F3F0EA]/80 text-[#4C8577] dark:border-[#DECDF5]/12 dark:bg-[#191617] dark:text-[#7BB5A7] ${className}`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-md bg-[#4C8577] text-white dark:bg-[#4C8577] dark:text-white">
          <Truck className="h-7 w-7" />
        </div>
        <span className="font-mono text-xs uppercase tracking-wider text-[#63595C] dark:text-[#B0A6A9]">
          Live Fleet Telemetry Active
        </span>
      </div>
    );
  }

  return <div ref={mountRef} role="img" aria-label={ariaLabel} className={className} />;
}
