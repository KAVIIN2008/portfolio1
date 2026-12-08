"use client";

type OmnitrixSVGProps = {
  className?: string;
};

export function OmnitrixSVG({ className }: OmnitrixSVGProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 420 420"
      role="img"
      aria-labelledby="omnitrix-title omnitrix-description"
      xmlns="http://www.w3.org/2000/svg"
    >
      <title id="omnitrix-title">Original Omnitrix-inspired device</title>
      <desc id="omnitrix-description">
        A futuristic circular wrist device with a glowing green dial and an
        original hourglass-shaped geometric emblem.
      </desc>
      <defs>
        <radialGradient id="dial-fill" cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#b9ff9c" />
          <stop offset="38%" stopColor="#56ff32" />
          <stop offset="100%" stopColor="#0c6814" />
        </radialGradient>
        <linearGradient id="metal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#727b72" />
          <stop offset="22%" stopColor="#252b26" />
          <stop offset="52%" stopColor="#0e120f" />
          <stop offset="78%" stopColor="#4b554b" />
          <stop offset="100%" stopColor="#111511" />
        </linearGradient>
        <linearGradient id="inner-metal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a0aaa0" />
          <stop offset="35%" stopColor="#303830" />
          <stop offset="72%" stopColor="#090d0a" />
          <stop offset="100%" stopColor="#697369" />
        </linearGradient>
        <filter id="green-glow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="10" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="soft-shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* Ambient halo */}
      <circle cx="210" cy="210" r="176" fill="#39ff14" opacity=".09" filter="url(#soft-shadow)" />

      {/* Outer casing */}
      <circle cx="210" cy="210" r="174" fill="#030503" stroke="#080d09" strokeWidth="9" />
      <circle cx="210" cy="210" r="164" fill="url(#metal)" stroke="#7a847a" strokeOpacity=".42" strokeWidth="2" />
      <circle cx="210" cy="210" r="151" fill="#080c09" stroke="#020402" strokeWidth="8" />
      <circle cx="210" cy="210" r="143" fill="url(#inner-metal)" stroke="#778077" strokeOpacity=".45" strokeWidth="2" />

      {/* Machined radial markers */}
      <g stroke="#a6b1a5" strokeLinecap="round" opacity=".48">
        {Array.from({ length: 48 }, (_, index) => (
          <line
            key={index}
            x1="210"
            y1={index % 4 === 0 ? "48" : "54"}
            x2="210"
            y2="62"
            strokeWidth={index % 4 === 0 ? "2.4" : "1"}
            transform={`rotate(${index * 7.5} 210 210)`}
          />
        ))}
      </g>

      {/* Dial and its dark bezel */}
      <circle cx="210" cy="210" r="126" fill="#020502" stroke="#a4ada3" strokeOpacity=".55" strokeWidth="3" />
      <circle cx="210" cy="210" r="117" fill="#071008" stroke="#101b11" strokeWidth="5" />
      <circle cx="210" cy="210" r="108" fill="url(#dial-fill)" opacity=".9" />
      <circle cx="210" cy="210" r="108" fill="none" stroke="#c4ffb5" strokeOpacity=".55" strokeWidth="2" filter="url(#green-glow)" />
      <circle cx="210" cy="210" r="96" fill="none" stroke="#d2ffc8" strokeOpacity=".22" strokeWidth="1.5" />

      {/* Original hourglass geometry — not an official franchise mark */}
      <g transform="translate(210 210)">
        <path
          d="M-57 -69 L57 -69 L18 -8 L57 69 L-57 69 L-18 -8 Z"
          fill="#061007"
          stroke="#baffaa"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M-38 -49 L38 -49 L0 -8 Z" fill="#142416" />
        <path d="M-38 49 L38 49 L0 8 Z" fill="#142416" />
        <path d="M-18 -8 L18 -8 L0 8 Z" fill="#050805" />
      </g>

      {/* Four subtle fasteners */}
      <g fill="#0b100c" stroke="#9ba59a" strokeOpacity=".65" strokeWidth="2">
        <circle cx="210" cy="49" r="5" />
        <circle cx="371" cy="210" r="5" />
        <circle cx="210" cy="371" r="5" />
        <circle cx="49" cy="210" r="5" />
      </g>
    </svg>
  );
}