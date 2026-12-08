import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 35% 30%, #2a1040 0%, #09050e 65%, #000000 100%)",
          borderRadius: 36,
        }}
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="144" height="144">
          <defs>
            <radialGradient id="ballGlow" cx="38%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="28%" stopColor="#e4e4ec" />
              <stop offset="62%" stopColor="#8b8b9c" />
              <stop offset="100%" stopColor="#272733" />
            </radialGradient>
            <radialGradient id="violetTint" cx="72%" cy="72%" r="65%">
              <stop offset="0%" stopColor="#d50ae7" stopOpacity="0.58" />
              <stop offset="55%" stopColor="#a855f7" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <clipPath id="sphere">
              <circle cx="32" cy="34" r="24" />
            </clipPath>
          </defs>
          <rect x="30.5" y="4" width="3" height="7" rx="1.5" fill="#d4d4d8" />
          <rect x="27" y="9" width="10" height="3" rx="1.5" fill="#a1a1aa" />
          <circle cx="32" cy="34" r="24" fill="url(#ballGlow)" />
          <g clipPath="url(#sphere)">
            <rect x="14" y="10" width="9" height="7" fill="#d4d4d8" opacity="0.85" />
            <rect x="24" y="10" width="8" height="7" fill="#ffffff" opacity="0.95" />
            <rect x="33" y="10" width="8" height="7" fill="#f5d0fe" opacity="0.9" />
            <rect x="42" y="10" width="9" height="7" fill="#a1a1aa" opacity="0.8" />
            <rect x="8" y="18" width="9" height="7" fill="#a1a1aa" opacity="0.8" />
            <rect x="18" y="18" width="8" height="7" fill="#ffffff" opacity="0.98" />
            <rect x="27" y="18" width="8" height="7" fill="#f5d0fe" opacity="0.95" />
            <rect x="36" y="18" width="8" height="7" fill="#d8b4fe" opacity="0.88" />
            <rect x="45" y="18" width="10" height="7" fill="#71717a" opacity="0.82" />
            <rect x="7" y="26" width="8" height="7" fill="#71717a" opacity="0.82" />
            <rect x="16" y="26" width="8" height="7" fill="#e4e4e7" opacity="0.9" />
            <rect x="25" y="26" width="8" height="7" fill="#ffffff" opacity="1" />
            <rect x="34" y="26" width="8" height="7" fill="#a855f7" opacity="0.78" />
            <rect x="43" y="26" width="8" height="7" fill="#d4d4d8" opacity="0.84" />
            <rect x="52" y="26" width="6" height="7" fill="#52525b" opacity="0.88" />
            <rect x="7" y="34" width="8" height="7" fill="#52525b" opacity="0.85" />
            <rect x="16" y="34" width="8" height="7" fill="#d8b4fe" opacity="0.85" />
            <rect x="25" y="34" width="8" height="7" fill="#e4e4e7" opacity="0.92" />
            <rect x="34" y="34" width="8" height="7" fill="#d50ae7" opacity="0.82" />
            <rect x="43" y="34" width="8" height="7" fill="#a1a1aa" opacity="0.78" />
            <rect x="52" y="34" width="6" height="7" fill="#3f3f46" opacity="0.9" />
            <rect x="8" y="42" width="9" height="7" fill="#3f3f46" opacity="0.88" />
            <rect x="18" y="42" width="8" height="7" fill="#a1a1aa" opacity="0.82" />
            <rect x="27" y="42" width="8" height="7" fill="#c084fc" opacity="0.8" />
            <rect x="36" y="42" width="8" height="7" fill="#e4e4e7" opacity="0.84" />
            <rect x="45" y="42" width="10" height="7" fill="#3f3f46" opacity="0.9" />
            <rect x="14" y="50" width="9" height="8" fill="#27272a" opacity="0.92" />
            <rect x="24" y="50" width="8" height="8" fill="#71717a" opacity="0.82" />
            <rect x="33" y="50" width="8" height="8" fill="#9333ea" opacity="0.78" />
            <rect x="42" y="50" width="9" height="8" fill="#27272a" opacity="0.92" />
            <circle cx="32" cy="34" r="24" fill="url(#violetTint)" />
          </g>
          <circle cx="32" cy="34" r="24" fill="none" stroke="#18181b" strokeWidth="1.6" />
          <path d="M16 14 L17.6 18.4 L22 20 L17.6 21.6 L16 26 L14.4 21.6 L10 20 L14.4 18.4 Z" fill="#ffffff" />
          <path d="M49 20 L50 22.8 L52.8 23.8 L50 24.8 L49 27.6 L48 24.8 L45.2 23.8 L48 22.8 Z" fill="#f5d0fe" />
        </svg>
      </div>
    ),
    size,
  );
}
