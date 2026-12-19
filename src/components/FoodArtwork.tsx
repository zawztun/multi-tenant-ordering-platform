"use client";

import React from "react";

interface FoodArtworkProps {
  imageKey: string;
  name: string;
  className?: string;
}

const ARTWORK_PALETTES: Record<
  string,
  { bgFrom: string; bgTo: string; accent: string; emoji: string; subEmoji: string }
> = {
  "sushi-dragon": {
    bgFrom: "#FFF1F2",
    bgTo: "#FFE4E6",
    accent: "#E11D48",
    emoji: "🍣",
    subEmoji: "🐉",
  },
  "sushi-salmon": {
    bgFrom: "#FFF7ED",
    bgTo: "#FFEDD5",
    accent: "#EA580C",
    emoji: "🍣",
    subEmoji: "🥑",
  },
  "sushi-nigiri": {
    bgFrom: "#FEF2F2",
    bgTo: "#FEE2E2",
    accent: "#DC2626",
    emoji: "🍤",
    subEmoji: "🐟",
  },
  "sushi-crispy": {
    bgFrom: "#FEFCE8",
    bgTo: "#FEF08A",
    accent: "#CA8A04",
    emoji: "🍙",
    subEmoji: "🌶️",
  },
  "sushi-bento": {
    bgFrom: "#FDF2F8",
    bgTo: "#FCE7F3",
    accent: "#BE185D",
    emoji: "🍱",
    subEmoji: "🥢",
  },
  "drink-matcha": {
    bgFrom: "#ECFDF5",
    bgTo: "#D1FAE5",
    accent: "#059669",
    emoji: "🍵",
    subEmoji: "🍋",
  },
  "burger-smash": {
    bgFrom: "#FEF3C7",
    bgTo: "#FDE68A",
    accent: "#D97706",
    emoji: "🍔",
    subEmoji: "🧀",
  },
  "burger-chicken": {
    bgFrom: "#FFEDD5",
    bgTo: "#FED7AA",
    accent: "#C2410C",
    emoji: "🍗",
    subEmoji: "🍯",
  },
  "drink-shake": {
    bgFrom: "#FDF4FF",
    bgTo: "#FAE8FF",
    accent: "#A21CAF",
    emoji: "🥤",
    subEmoji: "🍦",
  },
  "bowl-harissa": {
    bgFrom: "#ECFDF5",
    bgTo: "#D1FAE5",
    accent: "#0F5132",
    emoji: "🥗",
    subEmoji: "🔥",
  },
  "bowl-pita": {
    bgFrom: "#F0FDF4",
    bgTo: "#DCFCE7",
    accent: "#15803D",
    emoji: "🥙",
    subEmoji: "🌿",
  },
  "drink-lemonade": {
    bgFrom: "#FEFCE8",
    bgTo: "#ECFCCB",
    accent: "#65A30D",
    emoji: "🍋",
    subEmoji: "🧊",
  },
};

export function FoodArtwork({ imageKey, name, className = "" }: FoodArtworkProps) {
  const palette = ARTWORK_PALETTES[imageKey] ?? {
    bgFrom: "#F3F4F6",
    bgTo: "#E5E7EB",
    accent: "#4B5563",
    emoji: "🍽️",
    subEmoji: "✨",
  };

  return (
    <div
      role="img"
      aria-label={name}
      className={`relative flex items-center justify-center overflow-hidden select-none ${className}`}
      style={{
        background: `radial-gradient(circle at 30% 25%, ${palette.bgFrom}, ${palette.bgTo})`,
      }}
    >
      {/* Decorative plate ring */}
      <div
        className="absolute h-[76%] w-[76%] rounded-full border-2 border-dashed opacity-25"
        style={{ borderColor: palette.accent }}
      />
      <div className="absolute -bottom-6 -right-6 h-24 w-24 rounded-full bg-white/40 blur-xl" />
      <div className="relative flex flex-col items-center justify-center">
        <span className="text-6xl md:text-7xl drop-shadow-sm transition-transform duration-300 group-hover:scale-110">
          {palette.emoji}
        </span>
        <span className="absolute -right-5 -top-2 rounded-full bg-white/90 px-1.5 py-0.5 text-lg shadow-sm">
          {palette.subEmoji}
        </span>
      </div>
    </div>
  );
}
