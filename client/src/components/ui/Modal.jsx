import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-2xl",
};

export function Modal({ isOpen, onClose, title, description, children, footer, size = "md" }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose?.();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[#241F21]/45 backdrop-blur-[3px] dark:bg-black/65"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={`relative z-10 w-full ${SIZE_CLASSES[size] || SIZE_CLASSES.md} overflow-hidden rounded-md border border-[#63595C]/15 bg-white shadow-[0_20px_50px_rgba(36,31,33,0.18)] dark:border-[#DECDF5]/15 dark:bg-[#1D1A1B]`}
          >
            <div className="flex items-start justify-between border-b border-[#63595C]/10 px-4 py-3.5 sm:px-5 sm:py-4 dark:border-[#DECDF5]/10">
              <div className="pr-4">
                <h3 className="text-base font-semibold tracking-[-0.01em] text-[#241F21] dark:text-[#F5F2EC]">
                  {title}
                </h3>
                {description && (
                  <p className="mt-0.5 text-xs text-[#63595C] dark:text-[#B0A6A9]">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-[4px] p-1.5 text-[#63595C] hover:bg-[#F3F0EA] hover:text-[#241F21] dark:text-[#B0A6A9] dark:hover:bg-[#242022] dark:hover:text-[#F5F2EC] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-y-auto px-4 py-4 sm:px-5">{children}</div>
            {footer && (
              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#63595C]/10 bg-[#FAF9F6] px-4 py-3 sm:px-5 dark:border-[#DECDF5]/10 dark:bg-[#191617]">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
