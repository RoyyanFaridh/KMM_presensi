
"use client";

import React, { useState } from "react";

export interface AvatarProps {
  name: string;
  src?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_STYLES: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-[8px]",
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-[11px]",
  lg: "h-12 w-12 text-sm",
};

const COLORS = [
  "bg-teal-100 text-teal-700",
  "bg-blue-100 text-blue-700",
  "bg-purple-100 text-purple-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
];

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);

  if (words.length === 0) return "?";

  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function getColor(name: string) {
  const normalizedName = name.trim();
  const firstCharacter = normalizedName.charCodeAt(0) || 0;
  const index = firstCharacter % COLORS.length;

  return COLORS[index];
}

export function Avatar({
  name,
  src,
  size = "md",
  className = "",
}: AvatarProps) {
  const [imageError, setImageError] = useState(false);

  const sizeClass = SIZE_STYLES[size];
  const colorClass = getColor(name);

  const baseClass = [
    sizeClass,
    "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (src && !imageError) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name || "Avatar"}
        loading="lazy"
        onError={() => setImageError(true)}
        className={`${baseClass} object-cover`}
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={name || "Avatar"}
      className={`${baseClass} ${colorClass}`}
    >
      {getInitials(name)}
    </span>
  );
}

export default Avatar;
