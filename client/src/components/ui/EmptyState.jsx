export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-md border border-dashed border-[#C6AE82]/55 bg-[#FAF9F6]/80 px-6 py-10 text-center dark:border-[#C6AE82]/25 dark:bg-[#191617]/70">
      {Icon && (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#DECDF5]/45 text-[#63595C] dark:bg-[#DECDF5]/10 dark:text-[#DECDF5]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#241F21] dark:text-[#F5F2EC]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs text-[#63595C] dark:text-[#B0A6A9]">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
