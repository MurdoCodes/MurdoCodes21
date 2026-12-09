"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";

export type LightboxItem = { src: string; title: string; caption?: string; href?: string };

/** Full-screen image viewer. Esc closes; ← and → step through items. */
export default function Lightbox({
  items,
  index,
  onClose,
  onIndex,
}: {
  items: LightboxItem[];
  index: number | null;
  onClose: () => void;
  onIndex: (index: number) => void;
}) {
  const open = index !== null && items[index] !== undefined;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && index! < items.length - 1) onIndex(index! + 1);
      if (event.key === "ArrowLeft" && index! > 0) onIndex(index! - 1);
    };
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, index, items.length, onClose, onIndex]);

  if (!open || typeof document === "undefined") return null;
  const item = items[index!];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-[100] flex flex-col bg-bg/95 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4" onClick={(e) => e.stopPropagation()}>
        <div className="min-w-0">
          <p className="truncate font-display text-lg">{item.title}</p>
          {item.caption && <p className="truncate font-mono text-[11px] text-muted">{item.caption}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-5">
          {items.length > 1 && (
            <span className="font-mono text-[11px] text-muted">
              {index! + 1} / {items.length}
            </span>
          )}
          {item.href && (
            <a href={item.href} target="_blank" rel="noreferrer" className="font-mono text-xs text-ember hover:underline">
              Verify ↗
            </a>
          )}
          <button type="button" onClick={onClose} className="font-mono text-xs text-muted hover:text-text">
            Close ✕
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6 sm:px-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.src}
          alt={item.title}
          onClick={(e) => e.stopPropagation()}
          className="max-h-full max-w-full rounded-sm object-contain shadow-2xl"
        />
        {index! > 0 && (
          <NavButton side="left" label="Previous" onClick={() => onIndex(index! - 1)} />
        )}
        {index! < items.length - 1 && (
          <NavButton side="right" label="Next" onClick={() => onIndex(index! + 1)} />
        )}
      </div>
    </div>,
    document.body,
  );
}

function NavButton({ side, label, onClick }: { side: "left" | "right"; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={`absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-card/80 text-lg text-text hover:border-ember sm:grid ${
        side === "left" ? "left-3" : "right-3"
      }`}
    >
      {side === "left" ? "←" : "→"}
    </button>
  );
}
