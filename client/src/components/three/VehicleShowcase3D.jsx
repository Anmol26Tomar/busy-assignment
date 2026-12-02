import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ShieldCheck, Truck } from "lucide-react";
import { useTheme } from "../../hooks/useTheme";

function createWheel(isDark) {
  const wheelGroup = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.85,
    metalness: 0.08,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xd4d4d8 : 0xe4e4e7,
    roughness: 0.25,
    metalness: 0.85,
  });
  const hubMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x27272a : 0x13342e,
    roughness: 0.35,
    metalness: 0.6,
  });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 28), tireMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  wheelGroup.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.295, 20), rimMat);
  rim.rotation.x = Math.PI / 2;
  wheelGroup.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.31, 16), hubMat);
  hub.rotation.x = Math.PI / 2;
  wheelGroup.add(hub);

  // Subtle spoke accent bar so wheel rotation reads clearly
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.045, 0.305), hubMat);
  wheelGroup.add(spoke);
  const spokeCross = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.305), hubMat);
  wheelGroup.add(spokeCross);

  return wheelGroup;
}

function buildRealisticTruck(isDark) {
  const truck = new THREE.Group();
  const wheels = [];

  const bodyPrimary = new THREE.MeshStandardMaterial({
    color: isDark ? 0xf4f4f5 : 0x13342e,
    roughness: 0.32,
    metalness: 0.28,
  });
  const cargoMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0xd4d4d8 : 0xfafaf9,
    roughness: 0.38,
    metalness: 0.14,
  });
  const trimAccent = new THREE.MeshStandardMaterial({
    color: isDark ? 0x52525b : 0x1e4d44,
    roughness: 0.4,
    metalness: 0.45,
  });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x27272a,
    roughness: 0.65,
    metalness: 0.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: isDark ? 0x09090b : 0x182524,
    roughness: 0.08,
    metalness: 0.85,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe4e4e7,
    roughness: 0.18,
    metalness: 0.9,
  });
  const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const indicatorMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const taillightMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });

  // Steel ladder chassis frame
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.16, 1.32), chassisMat);
  chassis.position.set(-0.05, 0.48, 0);
  chassis.castShadow = true;
  truck.add(chassis);

  // Side fuel tank
  const fuelTank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.72, 16),
    chassisMat
  );
  fuelTank.rotation.z = Math.PI / 2;
  fuelTank.position.set(0.15, 0.42, 0.72);
  fuelTank.castShadow = true;
  truck.add(fuelTank);

  // Sculpted cab lower + upper + nose hood
  const cabLower = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.72, 1.54), bodyPrimary);
  cabLower.position.set(1.48, 0.92, 0);
  cabLower.castShadow = true;
  cabLower.receiveShadow = true;
  truck.add(cabLower);

  const cabUpper = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.68, 1.48), bodyPrimary);
  cabUpper.position.set(1.3, 1.58, 0);
  cabUpper.castShadow = true;
  cabUpper.receiveShadow = true;
  truck.add(cabUpper);

  // Sloped windshield visor
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 1.32), glassMat);
  windshield.position.set(1.81, 1.54, 0);
  windshield.rotation.z = -0.18;
  truck.add(windshield);

  // Side cab windows
  for (const side of [-1, 1]) {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.04), glassMat);
    sideWin.position.set(1.34, 1.56, side * 0.74);
    truck.add(sideWin);

    // Side wing mirrors
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), chassisMat);
    mirror.position.set(1.75, 1.44, side * 0.87);
    mirror.castShadow = true;
    truck.add(mirror);
  }

  // Aero roof deflector fairing
  const deflector = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 1.38), trimAccent);
  deflector.position.set(1.16, 1.98, 0);
  deflector.rotation.z = 0.22;
  deflector.castShadow = true;
  truck.add(deflector);

  // Front bumper, chrome grille, headlights, indicators
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.6), chassisMat);
  bumper.position.set(2.2, 0.62, 0);
  bumper.castShadow = true;
  truck.add(bumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.88), chromeMat);
  grille.position.set(2.17, 0.96, 0);
  truck.add(grille);

  for (const side of [-1, 1]) {
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.22), headlightMat);
    headlight.position.set(2.17, 0.92, side * 0.58);
    truck.add(headlight);

    const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.1), indicatorMat);
    indicator.position.set(2.17, 0.92, side * 0.73);
    truck.add(indicator);
  }

  // Insulated commercial cargo container + accent stripe + vertical ribs
  const cargoBody = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.72, 1.66), cargoMat);
  cargoBody.position.set(-0.88, 1.44, 0);
  cargoBody.castShadow = true;
  cargoBody.receiveShadow = true;
  truck.add(cargoBody);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(3.18, 0.08, 1.68), trimAccent);
  roofCap.position.set(-0.88, 2.31, 0);
  roofCap.castShadow = true;
  truck.add(roofCap);

  for (const side of [-1, 1]) {
    const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.14, 0.03), bodyPrimary);
    sideStripe.position.set(-0.88, 1.06, side * 0.835);
    truck.add(sideStripe);

    for (let x = -2.15; x <= 0.35; x += 0.62) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.6, 0.025), chromeMat);
      rib.position.set(x, 1.44, side * 0.835);
      truck.add(rib);
    }

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.22), taillightMat);
    taillight.position.set(-2.46, 0.66, side * 0.64);
    truck.add(taillight);
  }

  // 4 detailed wheels with rotation hooks
  const wheelCoords = [
    [1.46, 0.42, 0.78],
    [1.46, 0.42, -0.78],
    [-1.42, 0.42, 0.78],
    [-1.42, 0.42, -0.78],
  ];
  for (const [x, y, z] of wheelCoords) {
    const wheel = createWheel(isDark);
    wheel.position.set(x, y, z);
    wheels.push(wheel);
    truck.add(wheel);
  }

  return { truck, wheels };
}

export function VehicleShowcase3D({
  className = "h-[300px] w-full sm:h-[360px]",
  compact = false,
  ariaLabel = "Interactive 3D commercial fleet vehicle animation",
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
      const width = container.clientWidth || (compact ? 112 : 520);
      const height = container.clientHeight || (compact ? 64 : 340);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(compact ? 34 : 35, width / height, 0.1, 100);
      camera.position.set(compact ? 3.8 : 4.6, compact ? 1.9 : 2.35, compact ? 4.8 : 5.75);
      camera.lookAt(0, compact ? 0.95 : 1.05, 0);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !compact;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Studio lighting + soft shadows
      const hemi = new THREE.HemisphereLight(
        0xffffff,
        isDark ? 0x18181b : 0xd6d3d1,
        isDark ? 1.15 : 1.35
      );
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, isDark ? 1.6 : 1.75);
      keyLight.position.set(5, 8, 5);
      if (!compact) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 22;
        keyLight.shadow.camera.left = -4.5;
        keyLight.shadow.camera.right = 4.5;
        keyLight.shadow.camera.top = 4.5;
        keyLight.shadow.camera.bottom = -4.5;
        keyLight.shadow.bias = -0.0005;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(
        isDark ? 0xe4e4e7 : 0x13342e,
        isDark ? 0.75 : 0.65
      );
      rimLight.position.set(-5, 3, -4);
      scene.add(rimLight);

      const stage = new THREE.Group();
      scene.add(stage);

      const { truck, wheels } = buildRealisticTruck(isDark);
      stage.add(truck);

      const laneMarkers = [];
      if (!compact) {
        // Architectural studio turntable plinth
        const plinthMat = new THREE.MeshStandardMaterial({
          color: isDark ? 0x18181b : 0xeeeeea,
          roughness: 0.75,
          metalness: 0.08,
        });
        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(3.45, 3.55, 0.14, 64),
          plinthMat
        );
        plinth.position.y = -0.07;
        plinth.receiveShadow = true;
        stage.add(plinth);

        const rimAccent = new THREE.Mesh(
          new THREE.TorusGeometry(3.45, 0.018, 12, 96),
          new THREE.MeshBasicMaterial({
            color: isDark ? 0x3f3f46 : 0x13342e,
            transparent: true,
            opacity: isDark ? 0.8 : 0.3,
          })
        );
        rimAccent.rotation.x = Math.PI / 2;
        rimAccent.position.y = 0.01;
        stage.add(rimAccent);

        // Moving subtle road lane stripes beneath truck
        const stripeMat = new THREE.MeshBasicMaterial({
          color: isDark ? 0x52525b : 0x13342e,
          transparent: true,
          opacity: isDark ? 0.55 : 0.25,
        });
        const stripeGeo = new THREE.BoxGeometry(0.55, 0.008, 0.08);
        for (let i = -2; i <= 2; i += 1) {
          const stripe = new THREE.Mesh(stripeGeo, stripeMat);
          stripe.position.set(i * 1.15, 0.005, 0);
          laneMarkers.push(stripe);
          stage.add(stripe);
        }
      }

      const initialYaw = compact ? -0.45 : -0.35;
      stage.rotation.y = initialYaw;

      const handlePointerMove = (e) => {
        if (compact) return;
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

      renderer.render(scene, camera);

      if (!prefersReducedMotion) {
        let t = 0;
        const animate = () => {
          t += 0.016;
          for (const wheel of wheels) {
            wheel.rotation.z -= compact ? 0.035 : 0.045;
          }
          for (const stripe of laneMarkers) {
            stripe.position.x -= 0.028;
            if (stripe.position.x < -2.6) {
              stripe.position.x = 2.6;
            }
          }
          truck.position.y = Math.sin(t * 2.2) * 0.012;

          const targetYaw = compact
            ? initialYaw + Math.sin(t * 0.65) * 0.28
            : initialYaw + Math.sin(t * 0.35) * 0.22 + pointer.x * 0.38;
          const targetPitch = compact ? 0 : pointer.y * 0.08;

          stage.rotation.y += (targetYaw - stage.rotation.y) * 0.06;
          stage.rotation.x += (targetPitch - stage.rotation.x) * 0.06;

          renderer.render(scene, camera);
          frameId = requestAnimationFrame(animate);
        };
        frameId = requestAnimationFrame(animate);
      }

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry || !renderer) return;
          const nextW = Math.max(entry.contentRect.width, compact ? 64 : 180);
          const nextH = Math.max(entry.contentRect.height, compact ? 40 : 160);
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
  }, [isDark, compact]);

  if (webglFailed) {
    if (compact) {
      return (
        <div
          role="img"
          aria-label={ariaLabel}
          className={`flex items-center justify-center rounded-lg border border-stone-200 bg-stone-50 text-[#13342e] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 ${className}`}
        >
          <Truck className="h-5 w-5" />
        </div>
      );
    }

    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-stone-200 bg-stone-100/70 p-6 text-center text-[#13342e] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 ${className}`}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#13342e] text-white shadow-xs dark:bg-zinc-100 dark:text-zinc-950">
          <Truck className="h-7 w-7" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Commercial Fleet Bay Model
          </p>
          <p className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            WebGL preview unavailable on this device
          </p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} role="img" aria-label={ariaLabel} className={className} />;
}
