"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { IconClose } from "./Icons";

/**
 * Accessible drawer built on the native <dialog> element: focus trapping, Escape,
 * inert background and scroll locking come from the browser, with no dependency.
 */
export function Drawer({
  open,
  onClose,
  title,
  side = "right",
  closeLabel,
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  side?: "left" | "right";
  closeLabel: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      document.documentElement.style.overflow = "hidden";
    } else if (!open && el.open) {
      el.close();
    }
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={() => {
        document.documentElement.style.overflow = "";
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop click
      }}
      className={cn(
        "m-0 h-dvh max-h-dvh w-[min(100vw,26rem)] max-w-none bg-ivory p-0 text-ink shadow-2xl open:flex open:flex-col",
        side === "right" ? "ml-auto open:animate-drawer-in" : "mr-auto",
        className,
      )}
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="font-display text-2xl">{title}</h2>
        <button type="button" onClick={onClose} className="btn-ghost -mr-2 min-h-11 px-2" aria-label={closeLabel}>
          <IconClose className="size-6" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      {footer ? <div className="border-t border-line bg-paper px-5 py-4">{footer}</div> : null}
    </dialog>
  );
}
