"use client";

import { useState } from "react";
import { ELEMENT_META, ElementName, formatCardNumber } from "../cards.meta";

type Props = {
  src: string;
  alt: string;
  number: number;
  element: ElementName;
  fit?:"contain"|"cover"
};

export function CardArt({ src, alt, number, element, fit="contain" }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-label={alt}
        role="img"
        className="font-display text-7xl font-extrabold leading-none"
        style={{
          color: "transparent",
          WebkitTextStroke: `2px ${ELEMENT_META[element].numeral}`,
        }}
      >
        {formatCardNumber(number)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`h-full w-full ${fit === "cover" ? "object-cover" : "object-contain"}`}
    />
  );
}
