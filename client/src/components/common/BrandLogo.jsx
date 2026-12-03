import fleetOpsLogo from "../../assets/fleetops-logo.png";

export function BrandLogo({ size = "md" }) {
  const sizes = {
    sm: "h-8 w-8 rounded-[4px]",
    md: "h-10 w-10 rounded-[5px]",
    lg: "h-12 w-12 rounded-[5px]",
  };

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-white ring-1 ring-[#63595C]/18 shadow-xs dark:ring-[#C6AE82]/40 ${sizes[size] || sizes.md}`}
    >
      <img
        src={fleetOpsLogo}
        alt="FleetOps logo"
        className="h-full w-full object-contain"
      />
    </div>
  );
}
