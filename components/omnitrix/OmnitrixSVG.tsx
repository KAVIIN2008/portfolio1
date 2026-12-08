"use client";

import type {
  KeyboardEventHandler,
  MouseEvent,
  PointerEventHandler,
  RefObject,
  WheelEventHandler,
} from "react";

export const ALIEN_SLOTS = [
  { name: "HEAT", archetype: "heat", path: "M0 -13 C-2 -8 -10 -4 -8 4 C-7 12 2 14 7 8 C12 2 6 -5 4 -9 C3 -4 0 -2 0 2 C-4 -2 -2 -8 0 -13Z" },
  { name: "BEAST", archetype: "beast", path: "M-12 -8 L-5 -12 L0 -8 L5 -12 L12 -8 L10 5 L4 12 L-4 12 L-10 5Z M-7 -2 L-3 -4 L-1 0 L-6 2Z M7 -2 L3 -4 L1 0 L6 2Z" },
  { name: "CRYSTAL", archetype: "crystal", path: "M0 -14 L11 -5 L8 9 L0 14 L-8 9 L-11 -5Z M0 -14 L0 14 M-11 -5 L8 9 M11 -5 L-8 9" },
  { name: "SPEED", archetype: "speed", path: "M-13 -8 L-2 -8 L-8 -2 L8 -2 L-4 13 L0 3 L-12 3 L-5 -3 L-13 -3Z M3 -11 L13 -11 L8 -6 L13 -6 L5 0" },
  { name: "BRAIN", archetype: "brain", path: "M-8 -2 C-13 -10 -2 -15 2 -9 C9 -14 15 -6 10 0 C15 7 7 13 1 9 C-5 15 -13 8 -9 3Z M-4 -4 Q0 -9 4 -4 M-5 4 Q0 0 5 5" },
  { name: "FOUR-ARM", archetype: "four-arm", path: "M-5 -12 L5 -12 L8 -4 L13 -1 L11 4 L6 2 L7 12 L2 12 L0 5 L-2 12 L-7 12 L-6 2 L-11 4 L-13 -1 L-8 -4Z" },
  { name: "FLYER", archetype: "flyer", path: "M0 -3 C-4 -11 -12 -13 -13 -12 C-12 -4 -7 2 -2 4 L-8 11 L0 8 L8 11 L2 4 C7 2 12 -4 13 -12 C12 -13 4 -11 0 -3Z" },
  { name: "AQUATIC", archetype: "aquatic", path: "M-12 0 Q-5 -10 4 -7 L12 -12 L10 -3 L13 2 L5 1 Q-4 10 -12 0Z M-5 -1 L-2 2 L1 -1" },
  { name: "TECH", archetype: "tech", path: "M-9 -10 L9 -10 L9 -5 L13 -5 L13 5 L9 5 L9 10 L-9 10 L-9 5 L-13 5 L-13 -5 L-9 -5Z M-4 -4 L4 -4 L4 4 L-4 4Z M0 -14 L0 -10 M0 10 L0 14" },
  { name: "GHOST", archetype: "ghost", path: "M-10 10 L-10 -3 C-10 -14 10 -14 10 -3 L10 10 L5 6 L0 11 L-5 6Z M-5 -2 L-2 -3 M5 -2 L2 -3" },
] as const;

export type AlienSlot = (typeof ALIEN_SLOTS)[number];

type OmnitrixSVGProps = {
  className?: string;
  selectedIndex: number;
  svgRef: RefObject<SVGSVGElement | null>;
  dialRef: RefObject<SVGGElement | null>;
  centerRef: RefObject<SVGGElement | null>;
  faceplateRef: RefObject<SVGGElement | null>;
  pointerRef: RefObject<SVGGElement | null>;
  glowRef: RefObject<SVGCircleElement | null>;
  onPointerDown: PointerEventHandler<SVGSVGElement>;
  onPointerMove: PointerEventHandler<SVGSVGElement>;
  onPointerUp: PointerEventHandler<SVGSVGElement>;
  onPointerCancel: PointerEventHandler<SVGSVGElement>;
  onWheel: WheelEventHandler<SVGSVGElement>;
  onKeyDown: KeyboardEventHandler<SVGSVGElement>;
  onContextMenu: (event: MouseEvent<SVGSVGElement>) => void;
};

export function OmnitrixSVG({
  className,
  selectedIndex,
  svgRef,
  dialRef,
  centerRef,
  faceplateRef,
  pointerRef,
  glowRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onWheel,
  onKeyDown,
  onContextMenu,
}: OmnitrixSVGProps) {
  const selectedAlien = ALIEN_SLOTS[selectedIndex];

  return (
    <svg
      ref={svgRef}
      className={className}
      viewBox="0 0 420 420"
      role="slider"
      tabIndex={0}
      aria-label="Omnitrix alien selector. Drag, use the mouse wheel, or press the arrow keys to select an alien."
      aria-valuemin={0}
      aria-valuemax={ALIEN_SLOTS.length - 1}
      aria-valuenow={selectedIndex}
      aria-valuetext={selectedAlien.name}
      aria-orientation="horizontal"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onWheel={onWheel}
      onKeyDown={onKeyDown}
      onContextMenu={onContextMenu}
      xmlns="http://www.w3.org/2000/svg"
    >
      <title>Original Omnitrix-inspired alien selector</title>
      <desc>
        Rotate the dial to select one of ten original alien archetypes. The
        centre emblem stays upright while the outer selector rotates.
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

      <circle cx="210" cy="210" r="176" fill="#39ff14" opacity=".09" filter="url(#soft-shadow)" />

      {/* This complete mechanical layer rotates as one dial around its true SVG centre. */}
      <g ref={dialRef}>
        <circle cx="210" cy="210" r="174" fill="#030503" stroke="#080d09" strokeWidth="9" />
        <circle cx="210" cy="210" r="164" fill="url(#metal)" stroke="#7a847a" strokeOpacity=".42" strokeWidth="2" />
        <circle cx="210" cy="210" r="151" fill="#080c09" stroke="#020402" strokeWidth="8" />
        <circle cx="210" cy="210" r="143" fill="url(#inner-metal)" stroke="#778077" strokeOpacity=".45" strokeWidth="2" />

        {/* Machined radial ticks */}
        <g stroke="#a6b1a5" strokeLinecap="round" opacity=".58">
          {Array.from({ length: 60 }, (_, index) => (
            <line
              key={index}
              x1="210"
              y1={index % 5 === 0 ? "43" : "49"}
              x2="210"
              y2="61"
              strokeWidth={index % 5 === 0 ? "2.4" : "1"}
              transform={`rotate(${index * 6} 210 210)`}
            />
          ))}
        </g>

        {/* Glowing dial and bezel */}
        <circle cx="210" cy="210" r="126" fill="#020502" stroke="#a4ada3" strokeOpacity=".55" strokeWidth="3" />
        <circle cx="210" cy="210" r="117" fill="#071008" stroke="#101b11" strokeWidth="5" />
        <circle cx="210" cy="210" r="108" fill="url(#dial-fill)" opacity=".9" />
        <circle
          ref={glowRef}
          cx="210"
          cy="210"
          r="108"
          fill="none"
          stroke="#c4ffb5"
          strokeOpacity=".55"
          strokeWidth="2"
          filter="url(#green-glow)"
        />
        <circle cx="210" cy="210" r="96" fill="none" stroke="#d2ffc8" strokeOpacity=".22" strokeWidth="1.5" />

        {/* Ten original archetype markers orbit with the selector ring. */}
        {ALIEN_SLOTS.map((alien, index) => {
          const angle = (index * (360 / ALIEN_SLOTS.length) * Math.PI) / 180;
          const x = 210 + Math.sin(angle) * 82;
          const y = 210 - Math.cos(angle) * 82;
          return (
            <g key={alien.archetype} transform={`translate(${x} ${y})`}>
              <circle r="17" fill="#071008" fillOpacity=".82" stroke="#d5ffd0" strokeOpacity=".62" strokeWidth="1.2" />
              <path
                d={alien.path}
                fill="#baffaa"
                stroke="#baffaa"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="scale(.72)"
              />
              <circle r="2" fill="#d8ffd0" opacity=".75" />
            </g>
          );
        })}

        {/* Four subtle mechanical fasteners */}
        <g fill="#0b100c" stroke="#9ba59a" strokeOpacity=".65" strokeWidth="2">
          <circle cx="210" cy="49" r="5" />
          <circle cx="371" cy="210" r="5" />
          <circle cx="210" cy="371" r="5" />
          <circle cx="49" cy="210" r="5" />
        </g>
      </g>

      {/* Centre stays upright: GSAP counter-rotates this group while the ring turns. */}
      <g ref={centerRef}>
        <circle cx="210" cy="210" r="55" fill="#071008" stroke="#d5ffd0" strokeOpacity=".72" strokeWidth="2" />
        <circle cx="210" cy="210" r="48" fill="url(#dial-fill)" opacity=".94" />
        <path
          d="M-30 -37 L30 -37 L10 -4 L30 37 L-30 37 L-10 -4 Z"
          transform="translate(210 210)"
          fill="#061007"
          stroke="#baffaa"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d={selectedAlien.path} transform="translate(210 210) scale(1.12)" fill="#baffaa" stroke="#061007" strokeWidth=".7" strokeLinejoin="round" />
      </g>

      {/* Original mechanical faceplate: it lifts away to expose the selected core. */}
      <g ref={faceplateRef} pointerEvents="none">
        <circle cx="210" cy="210" r="63" fill="#050805" stroke="#b7c4b4" strokeOpacity=".82" strokeWidth="3" />
        <circle cx="210" cy="210" r="56" fill="url(#metal)" stroke="#111a12" strokeWidth="4" />
        <circle cx="210" cy="210" r="47" fill="#0a130b" stroke="#6b7869" strokeOpacity=".8" strokeWidth="1.5" />
        <path d="M210 174 L241 192 L235 225 L210 246 L185 225 L179 192 Z" fill="url(#inner-metal)" stroke="#baffaa" strokeOpacity=".75" strokeWidth="1.5" />
        <path d="M210 184 L229 196 L225 220 L210 233 L195 220 L191 196 Z" fill="#09120a" stroke="#39ff14" strokeOpacity=".72" strokeWidth="1.2" />
        <path d="M210 192 L222 210 L210 228 L198 210 Z" fill="#39ff14" opacity=".72" />
        <g fill="#c4d0c1" opacity=".82">
          <circle cx="210" cy="154" r="3" />
          <circle cx="266" cy="210" r="3" />
          <circle cx="210" cy="266" r="3" />
          <circle cx="154" cy="210" r="3" />
        </g>
        <path d="M174 165 Q210 145 246 165" fill="none" stroke="#d7e0d4" strokeOpacity=".45" strokeWidth="2" />
      </g>

      {/* The pointer is fixed to the screen, not part of the rotating dial. */}
      <g ref={pointerRef} pointerEvents="none">
        <circle cx="210" cy="30" r="10" fill="#39ff14" opacity=".18" filter="url(#green-glow)" />
        <path d="M210 24 L220 39 L210 35 L200 39 Z" fill="#baffaa" stroke="#173d13" strokeWidth="1.5" />
        <path d="M210 27 L214 35 L210 33 L206 35 Z" fill="#39ff14" />
      </g>
    </svg>
  );
}