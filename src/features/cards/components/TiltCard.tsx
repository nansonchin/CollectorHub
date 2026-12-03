
"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  finish: string; 
  className?: string;
};

export function TiltCard({ children, finish, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width; // 0..1
    const y = (e.clientY - r.top) / r.height; // 0..1
    el.dataset.live = "1";
    el.style.setProperty("--rx", String((0.5 - y) * 20));
    el.style.setProperty("--ry", String((x - 0.5) * 20));
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };

  const leave = () => {
    const el = ref.current;
    if (!el) return;
    delete el.dataset.live;
    ["--rx", "--ry", "--mx", "--my"].forEach((p) => el.style.removeProperty(p));
  };

  return (
    <div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={leave}
      data-finish={finish.toLowerCase()}
      className={`tilt relative ${className}`}
    >
      {children}
      <i className="foil" aria-hidden />
      <i className="glare" aria-hidden />
    </div>
  );
}
