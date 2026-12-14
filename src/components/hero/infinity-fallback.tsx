// Static infinity symbol used while the 3D scene loads, when WebGL is
// unavailable, and for server rendering.
export function InfinityFallback() {
  return (
    <svg
      viewBox="0 0 400 200"
      className="h-full w-full"
      role="img"
      aria-label="ORO WORKS infinity symbol"
    >
      <defs>
        <linearGradient id="inf-grad" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor="#19c6d0" />
          <stop offset="100%" stopColor="#6e8eff" />
        </linearGradient>
        <filter id="inf-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <path
        d="M200 100 C160 40 60 40 60 100 C60 160 160 160 200 100 C240 40 340 40 340 100 C340 160 240 160 200 100 Z"
        fill="none"
        stroke="url(#inf-grad)"
        strokeWidth="14"
        strokeLinecap="round"
        opacity="0.5"
        filter="url(#inf-glow)"
      />
      <path
        d="M200 100 C160 40 60 40 60 100 C60 160 160 160 200 100 C240 40 340 40 340 100 C340 160 240 160 200 100 Z"
        fill="none"
        stroke="url(#inf-grad)"
        strokeWidth="10"
        strokeLinecap="round"
      />
    </svg>
  );
}
