import { useRef } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { useTheme } from "../../hooks/useTheme";

function AlloyWheel({ cx, cy, r = 21, isDark, shouldAnimate }) {
  const rimStroke = isDark ? "#DECDF5" : "#EAE6DF";
  const hubFill = isDark ? "#4C8577" : "#4C8577";

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Rubber tire */}
      <circle cx="0" cy="0" r={r} fill="#241F21" stroke="#63595C" strokeWidth="2" />
      <circle
        cx="0"
        cy="0"
        r={r - 4.5}
        fill="none"
        stroke="#C6AE82"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      {/* Rotating alloy rim & spokes */}
      <motion.g
        animate={shouldAnimate ? { rotate: 360 } : undefined}
        transition={
          shouldAnimate
            ? { repeat: Infinity, duration: 1.35, ease: "linear" }
            : undefined
        }
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
      >
        <circle cx="0" cy="0" r={r - 7} fill={rimStroke} />
        <circle cx="0" cy="0" r={r - 10} fill={isDark ? "#191617" : "#FAF9F6"} />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <line
            key={angle}
            x1="0"
            y1="0"
            x2={Math.cos((angle * Math.PI) / 180) * (r - 8)}
            y2={Math.sin((angle * Math.PI) / 180) * (r - 8)}
            stroke={hubFill}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ))}
        <circle cx="0" cy="0" r="4.5" fill={hubFill} />
        <circle cx="0" cy="0" r="1.8" fill={rimStroke} />
      </motion.g>
    </g>
  );
}

export function VehicleShowcase3D({
  className = "h-[300px] w-full sm:h-[360px]",
  compact = false,
  ariaLabel = "Interactive 3D commercial fleet vehicle animation",
}) {
  const containerRef = useRef(null);
  const { isDark } = useTheme();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const smoothX = useSpring(pointerX, { stiffness: 120, damping: 18, mass: 0.5 });
  const smoothY = useSpring(pointerY, { stiffness: 120, damping: 18, mass: 0.5 });

  const rotateY = useTransform(smoothX, [-1, 1], [-12, 12]);
  const rotateX = useTransform(smoothY, [-1, 1], [6, -6]);

  function handlePointerMove(e) {
    if (compact || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    pointerX.set(nx);
    pointerY.set(ny);
  }

  function handlePointerLeave() {
    pointerX.set(0);
    pointerY.set(0);
  }

  // Brand palette studio colors: Jungle Teal, Taupe Grey, Soft Fawn, Thistle
  const cabBody = "#4C8577";
  const cabShade = "#3B6A5E";
  const deflectorFill = "#5E9889";
  const cargoBody = isDark ? "#242022" : "#FFFFFF";
  const cargoStroke = isDark ? "rgba(222, 205, 245, 0.2)" : "rgba(99, 89, 92, 0.25)";
  const ribStroke = isDark ? "rgba(222, 205, 245, 0.1)" : "#EFECE6";
  const accentStripe = "#C6AE82";
  const glassFill = isDark ? "#151314" : "#2D2729";
  const chassisFill = isDark ? "#191617" : "#63595C";
  const roadColor = isDark ? "rgba(222, 205, 245, 0.25)" : "rgba(99, 89, 92, 0.3)";

  if (compact) {
    return (
      <div
        role="img"
        aria-label={ariaLabel}
        className={`relative flex items-center justify-center overflow-hidden rounded-lg border border-[#C6AE82]/35 bg-[#F3F0EA] dark:border-[#DECDF5]/15 dark:bg-[#151314] ${className}`}
      >
        <svg viewBox="0 0 120 64" className="h-full w-full" aria-hidden="true">
          <line x1="8" y1="53" x2="112" y2="53" stroke={roadColor} strokeWidth="1.5" />
          <motion.g
            animate={shouldAnimate ? { y: [0, -1.2, 0] } : undefined}
            transition={
              shouldAnimate
                ? { repeat: Infinity, duration: 1.8, ease: "easeInOut" }
                : undefined
            }
          >
            <rect
              x="16"
              y="16"
              width="56"
              height="27"
              rx="3"
              fill={cargoBody}
              stroke={cargoStroke}
              strokeWidth="1.5"
            />
            <rect x="16" y="31" width="56" height="3.5" fill={accentStripe} />
            <path
              d="M73 21 H92 L101 32 V43 H73 Z"
              fill={cabBody}
              stroke={cabShade}
              strokeWidth="1.2"
            />
            <path d="M77 24 H89 L95 32 H77 Z" fill={glassFill} />
            <circle cx="99.5" cy="37" r="2" fill="#fef3c7" />
          </motion.g>
          <AlloyWheel cx={34} cy={46} r={7.5} isDark={isDark} shouldAnimate={shouldAnimate} />
          <AlloyWheel cx={87} cy={46} r={7.5} isDark={isDark} shouldAnimate={shouldAnimate} />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative flex items-center justify-center overflow-hidden select-none ${className}`}
    >
      {/* Subtle architectural spotlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${
          isDark
            ? "bg-[radial-gradient(ellipse_at_50%_46%,rgba(255,255,255,0.07),transparent_68%)]"
            : "bg-[radial-gradient(ellipse_at_50%_46%,rgba(19,52,46,0.08),transparent_68%)]"
        }`}
      />

      {/* Calibrated architectural grid backdrop (feathered out with no box edges) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: `radial-gradient(${
            isDark ? "rgba(255,255,255,0.14)" : "rgba(19,52,46,0.16)"
          } 1px, transparent 1px)`,
          backgroundSize: "24px 24px",
          maskImage: "radial-gradient(ellipse at 50% 50%, black 32%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 50%, black 32%, transparent 72%)",
        }}
      />

      {/* 3D Perspective Studio Stage */}
      <div
        className="relative flex h-full w-full items-center justify-center px-4"
        style={{ perspective: "1000px" }}
      >
        <motion.div
          style={{
            rotateX: shouldAnimate ? rotateX : 0,
            rotateY: shouldAnimate ? rotateY : 0,
            transformStyle: "preserve-3d",
          }}
          className="relative flex w-full max-w-[460px] flex-col items-center justify-center"
        >
          {/* 3D tilted turntable rings underneath vehicle */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-5 h-32 w-[92%] max-w-[420px]"
            style={{
              transform: "rotateX(70deg)",
              transformStyle: "preserve-3d",
            }}
          >
            <motion.div
              animate={shouldAnimate ? { rotate: 360 } : undefined}
              transition={
                shouldAnimate
                  ? { repeat: Infinity, duration: 28, ease: "linear" }
                  : undefined
              }
              className="h-full w-full rounded-full border border-dashed border-stone-300/90 dark:border-zinc-700/80"
            />
            <div className="absolute inset-4 rounded-full border border-stone-300/60 dark:border-zinc-800" />
          </div>

          {/* Grounded SVG vehicle scene */}
          <svg
            viewBox="0 0 480 250"
            className="relative z-10 w-full drop-shadow-sm"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="beamGlow" x1="0" y1="0" x2="1" y2="0">
                <stop
                  offset="0%"
                  stopColor={isDark ? "#fef3c7" : "#fde68a"}
                  stopOpacity={isDark ? "0.35" : "0.45"}
                />
                <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="cabShine" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.1" />
              </linearGradient>
              <radialGradient id="floorShadow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#000000" stopOpacity={isDark ? "0.65" : "0.24"} />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Studio ground plane line */}
            <line
              x1="28"
              y1="202"
              x2="452"
              y2="202"
              stroke={roadColor}
              strokeWidth="1.5"
              strokeOpacity="0.7"
            />

            {/* Animated scrolling road lane dashes */}
            <g clipPath="url(#roadClip)">
              <defs>
                <clipPath id="roadClip">
                  <rect x="34" y="204" width="412" height="14" />
                </clipPath>
              </defs>
              <motion.g
                animate={shouldAnimate ? { x: [0, -72] } : undefined}
                transition={
                  shouldAnimate
                    ? { repeat: Infinity, duration: 1.15, ease: "linear" }
                    : undefined
                }
              >
                {Array.from({ length: 10 }, (_, idx) => (
                  <rect
                    key={idx}
                    x={20 + idx * 72}
                    y="209"
                    width="34"
                    height="3"
                    rx="1.5"
                    fill={isDark ? "#52525b" : "#a8a29e"}
                    fillOpacity="0.65"
                  />
                ))}
              </motion.g>
            </g>

            {/* Soft ground contact shadow synced to suspension */}
            <motion.ellipse
              cx="235"
              cy="201"
              rx="168"
              ry="11"
              fill="url(#floorShadow)"
              animate={shouldAnimate ? { rx: [168, 163, 168], opacity: [0.9, 0.78, 0.9] } : undefined}
              transition={
                shouldAnimate
                  ? { repeat: Infinity, duration: 2.4, ease: "easeInOut" }
                  : undefined
              }
            />

            {/* Sprung Chassis + Cab + Insulated Cargo Body */}
            <motion.g
              animate={shouldAnimate ? { y: [0, -2.5, 0] } : undefined}
              transition={
                shouldAnimate
                  ? { repeat: Infinity, duration: 2.4, ease: "easeInOut" }
                  : undefined
              }
            >
              {/* Headlight beam projection */}
              <polygon points="401,148 470,136 470,174 401,160" fill="url(#beamGlow)" />

              {/* Ladder frame & fuel tank */}
              <rect x="64" y="160" width="324" height="13" rx="3" fill={chassisFill} />
              <rect
                x="184"
                y="158"
                width="44"
                height="18"
                rx="4"
                fill={isDark ? "#3f3f46" : "#3f3f46"}
                stroke="#52525b"
                strokeWidth="1"
              />

              {/* Rear fender & mudflap */}
              <path
                d="M95 173 A 32 32 0 0 1 159 173"
                fill={chassisFill}
                stroke={cargoStroke}
                strokeWidth="1.5"
              />
              {/* Front fender arch */}
              <path
                d="M312 173 A 32 32 0 0 1 376 173"
                fill={chassisFill}
                stroke={cabShade}
                strokeWidth="1.5"
              />

              {/* Cargo container box */}
              <rect
                x="66"
                y="64"
                width="224"
                height="98"
                rx="6"
                fill={cargoBody}
                stroke={cargoStroke}
                strokeWidth="1.6"
              />
              {/* Roof cap trim */}
              <rect
                x="64"
                y="60"
                width="228"
                height="8"
                rx="3"
                fill={deflectorFill}
              />
              {/* Accent band */}
              <rect x="67" y="124" width="222" height="11" fill={accentStripe} />
              {/* Vertical cargo ribs */}
              {[104, 142, 180, 218, 256].map((x) => (
                <line
                  key={x}
                  x1={x}
                  y1="72"
                  x2={x}
                  y2="156"
                  stroke={ribStroke}
                  strokeWidth="1.4"
                />
              ))}
              {/* Rear taillight */}
              <rect x="63" y="146" width="5" height="11" rx="1.5" fill="#e11d48" />

              {/* Aero cab deflector */}
              <path
                d="M292 64 L334 78 H292 Z"
                fill={deflectorFill}
              />

              {/* Sculpted cab body */}
              <path
                d="M294 78 H366 C378 78 386 85 391 98 L400 124 C403 131 404 139 404 147 V165 C404 168 401 171 397 171 H294 Z"
                fill={cabBody}
                stroke={cabShade}
                strokeWidth="1.5"
              />
              <path
                d="M294 78 H366 C378 78 386 85 391 98 L400 124 C403 131 404 139 404 147 V165 C404 168 401 171 397 171 H294 Z"
                fill="url(#cabShine)"
              />

              {/* Windshield & side window */}
              <path
                d="M362 85 L383 88 C388 97 392 108 395 120 H362 Z"
                fill={glassFill}
              />
              <path
                d="M306 86 H354 V120 H306 Z"
                rx="3"
                fill={glassFill}
              />
              {/* Side wing mirror */}
              <rect
                x="352"
                y="95"
                width="8"
                height="20"
                rx="2"
                fill={chassisFill}
                stroke="#52525b"
                strokeWidth="1"
              />
              {/* Door seam & handle */}
              <line
                x1="358"
                y1="126"
                x2="358"
                y2="164"
                stroke={isDark ? "#d4d4d8" : "#0e2722"}
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <rect
                x="342"
                y="134"
                width="10"
                height="3"
                rx="1.5"
                fill={isDark ? "#27272a" : "#e4e4e7"}
              />

              {/* Front grille & bumper */}
              <rect x="398" y="128" width="6" height="16" rx="1.5" fill="#d4d4d8" />
              <rect x="388" y="160" width="18" height="11" rx="3" fill={chassisFill} />

              {/* Headlight & amber indicator */}
              <motion.rect
                x="398"
                y="147"
                width="7"
                height="9"
                rx="2"
                fill="#fef3c7"
                animate={shouldAnimate ? { opacity: [0.85, 1, 0.85] } : undefined}
                transition={
                  shouldAnimate
                    ? { repeat: Infinity, duration: 2, ease: "easeInOut" }
                    : undefined
                }
              />
              <rect x="391" y="148" width="5" height="6" rx="1" fill="#f59e0b" />
            </motion.g>

            {/* Spinning Alloy Wheels grounded on track */}
            <AlloyWheel cx={127} cy={176} r={24} isDark={isDark} shouldAnimate={shouldAnimate} />
            <AlloyWheel cx={344} cy={176} r={24} isDark={isDark} shouldAnimate={shouldAnimate} />
          </svg>
        </motion.div>
      </div>
    </div>
  );
}
