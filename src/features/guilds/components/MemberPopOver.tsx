"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export function MemberPopover({
  count,
  max,
  children,
}: {
  count: number;
  max: number;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const toggle = () => {
    if (!open && btnRef.current) {
      const r = btnRef.current.getBoundingClientRect();
      const popH = 260;
      const openUp = r.bottom + popH > window.innerHeight;

      setPos({
        left: r.left,
        top: openUp ? r.top - popH - 8 : r.bottom + 8,
      });
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    const close = (e: MouseEvent) => {
      if (
        !popRef.current?.contains(e.target as Node) &&
        !btnRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onScroll = () => setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);

    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="inline-flex items-center gap-1.5 rounded-lg bg-paper px-3 py-1.5 font-bold tabular-nums hover:bg-brand-100"
      >
        {count}/{max}
        <ChevronDown
          size={14}
          className={`transition ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
      {open &&
        createPortal(
          <div
            ref={popRef}
            style={{ position: "fixed", top: pos.top, left: pos.left }}
            className="z-50 w-60 rounded-2xl border border-ink/10 bg-white p-3 shadow-soft"
          >
            {children}
          </div>,
          document.body,
        )}
    </>
  );
}
