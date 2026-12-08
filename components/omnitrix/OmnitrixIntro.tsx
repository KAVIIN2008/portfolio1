"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, PointerEvent, WheelEvent } from "react";
import { gsap } from "gsap";
import { ALIEN_SLOTS, OmnitrixSVG } from "./OmnitrixSVG";

const SLOT_COUNT = ALIEN_SLOTS.length;
const SLOT_DEGREES = 360 / SLOT_COUNT;
const SNAP_DURATION = 0.4;
const SNAP_EASE = "back.out(1.7)";
const GLOW_COLOUR = "#39FF14";
const DRAG_THRESHOLD_PX = 4;

type DragState = {
  pointerId: number;
  lastPointerAngle: number;
  startX: number;
  startY: number;
  didDrag: boolean;
};

function wrapIndex(index: number) {
  return ((index % SLOT_COUNT) + SLOT_COUNT) % SLOT_COUNT;
}

function indexAtPointer(rotation: number) {
  return wrapIndex(Math.round(-rotation / SLOT_DEGREES));
}

function nearestSlotRotation(rotation: number, index: number) {
  const baseRotation = -index * SLOT_DEGREES;
  return baseRotation + Math.round((rotation - baseRotation) / 360) * 360;
}

function pointerAngle(event: PointerEvent<SVGSVGElement>) {
  const bounds = event.currentTarget.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  return (Math.atan2(event.clientY - centerY, event.clientX - centerX) * 180) / Math.PI;
}

export function OmnitrixIntro() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dialRef = useRef<SVGGElement | null>(null);
  const centerRef = useRef<SVGGElement | null>(null);
  const pointerRef = useRef<SVGGElement | null>(null);
  const glowRef = useRef<SVGCircleElement | null>(null);
  const rotationRef = useRef(0);
  const dragRef = useRef<DragState | null>(null);
  const selectedIndexRef = useRef(0);

  const setSelection = useCallback((index: number) => {
    const nextIndex = wrapIndex(index);
    selectedIndexRef.current = nextIndex;
    setSelectedIndex(nextIndex);
    setAnnouncement(ALIEN_SLOTS[nextIndex].name);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);

    if (dialRef.current) {
      gsap.set(dialRef.current, { rotation: 0, svgOrigin: "210 210" });
    }
    if (centerRef.current) {
      gsap.set(centerRef.current, { rotation: 0, svgOrigin: "210 210" });
    }

    return () => {
      media.removeEventListener("change", update);
      gsap.killTweensOf([dialRef.current, centerRef.current, pointerRef.current, glowRef.current]);
    };
  }, []);

  const pulseSlotFeedback = useCallback(() => {
    if (reducedMotion) return;

    if (pointerRef.current) {
      gsap.fromTo(
        pointerRef.current,
        { scale: 1 },
        {
          scale: 1.16,
          duration: 0.1,
          yoyo: true,
          repeat: 1,
          transformOrigin: "210px 34px",
          overwrite: true,
        },
      );
    }

    if (glowRef.current) {
      gsap.fromTo(
        glowRef.current,
        { opacity: 0.32 },
        { opacity: 0.95, duration: 0.08, yoyo: true, repeat: 1, overwrite: true },
      );
    }
  }, [reducedMotion]);

  const applyRotation = useCallback((degrees: number) => {
    rotationRef.current = degrees;
    if (dialRef.current) {
      gsap.set(dialRef.current, { rotation: degrees, svgOrigin: "210 210" });
    }
    if (centerRef.current) {
      gsap.set(centerRef.current, { rotation: -degrees, svgOrigin: "210 210" });
    }
  }, []);

  const snapToIndex = useCallback(
    (index: number, animate = true) => {
      const nextIndex = wrapIndex(index);
      const targetRotation = nearestSlotRotation(rotationRef.current, nextIndex);
      setSelection(nextIndex);

      if (!animate || reducedMotion) {
        gsap.killTweensOf([dialRef.current, centerRef.current]);
        applyRotation(targetRotation);
        return;
      }

      gsap.killTweensOf([dialRef.current, centerRef.current]);
      const tweenState = { rotation: rotationRef.current };
      gsap.to(tweenState, {
        rotation: targetRotation,
        duration: SNAP_DURATION,
        ease: SNAP_EASE,
        onUpdate: () => applyRotation(tweenState.rotation),
        onComplete: () => applyRotation(targetRotation),
      });
    },
    [applyRotation, reducedMotion, setSelection],
  );

  const stepSelection = useCallback(
    (direction: -1 | 1) => {
      const nextIndex = wrapIndex(selectedIndexRef.current + direction);
      const targetRotation = nearestSlotRotation(rotationRef.current, nextIndex);
      setSelection(nextIndex);

      if (reducedMotion) {
        applyRotation(targetRotation);
        return;
      }

      gsap.killTweensOf([dialRef.current, centerRef.current]);
      const tweenState = { rotation: rotationRef.current };
      gsap.to(tweenState, {
        rotation: targetRotation,
        duration: SNAP_DURATION,
        ease: SNAP_EASE,
        onUpdate: () => applyRotation(tweenState.rotation),
        onComplete: () => applyRotation(targetRotation),
      });
    },
    [applyRotation, reducedMotion, setSelection],
  );

  const handlePointerDown = useCallback((event: PointerEvent<SVGSVGElement>) => {
    // Right mouse button is the primary selector gesture; left and touch are also supported.
    if (event.pointerType === "mouse" && event.button !== 0 && event.button !== 2) return;
    if (dragRef.current) return;

    setIsDragging(true);
    gsap.killTweensOf([dialRef.current, centerRef.current]);
    dragRef.current = {
      pointerId: event.pointerId,
      lastPointerAngle: pointerAngle(event),
      startX: event.clientX,
      startY: event.clientY,
      didDrag: false,
    };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail if the browser has already cancelled this pointer.
    }
  }, []);

  const handlePointerMove = useCallback(
    (event: PointerEvent<SVGSVGElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (!drag.didDrag && distance < DRAG_THRESHOLD_PX) return;
      drag.didDrag = true;

      const nextAngle = pointerAngle(event);
      // Normalize each delta to [-180, 180] so crossing the atan2 boundary never jumps.
      const delta = ((nextAngle - drag.lastPointerAngle + 540) % 360) - 180;
      drag.lastPointerAngle = nextAngle;

      const previousIndex = indexAtPointer(rotationRef.current);
      const nextRotation = rotationRef.current + delta;
      applyRotation(nextRotation);

      const nextIndex = indexAtPointer(nextRotation);
      if (nextIndex !== previousIndex) {
        setSelection(nextIndex);
        pulseSlotFeedback();
      }
    },
    [applyRotation, pulseSlotFeedback, setSelection],
  );

  const finishPointer = useCallback(
    (event: PointerEvent<SVGSVGElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;

      dragRef.current = null;
      setIsDragging(false);

      try {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      } catch {
        // The browser may have released capture automatically.
      }

      // A press without movement remains a normal click; no selector snap is needed.
      if (drag.didDrag) {
        snapToIndex(indexAtPointer(rotationRef.current));
      }
    },
    [snapToIndex],
  );

  const handleWheel = useCallback(
    (event: WheelEvent<SVGSVGElement>) => {
      event.preventDefault();
      stepSelection(event.deltaY >= 0 ? 1 : -1);
    },
    [stepSelection],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<SVGSVGElement>) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        stepSelection(1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        stepSelection(-1);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setAnnouncement(`Confirmed: ${ALIEN_SLOTS[selectedIndexRef.current].name}`);
      }
    },
    [stepSelection],
  );

  const handleContextMenu = useCallback((event: MouseEvent<SVGSVGElement>) => {
    event.preventDefault();
  }, []);

  const handlePointerUp = useCallback((event: React.PointerEvent<SVGSVGElement>) => {
    finishPointer(event);
  }, [finishPointer]);

  const handlePointerCancel = useCallback((event: React.PointerEvent<SVGSVGElement>) => {
    finishPointer(event);
  }, [finishPointer]);

  const selectedAlien = ALIEN_SLOTS[selectedIndex];

  return (
    <main className={`intro-screen${reducedMotion ? " reduced-motion" : ""}`} style={{ "--selector-glow": GLOW_COLOUR } as CSSProperties}>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div className="screen-grid" aria-hidden="true" />

      <header className="topline">
        <span className="topline-mark"><span /> SYSTEM // 01</span>
        <span className="topline-status">POWER CORE STANDBY</span>
      </header>

      <section className="device-stage" aria-label="Portfolio activation device">
        <div className="device-aura" aria-hidden="true" />
        <div className="device-shell">
          <div className="device-ticks" aria-hidden="true" />
          <OmnitrixSVG
            className={`omnitrix-svg${isDragging ? " is-grabbing" : ""}`}
            selectedIndex={selectedIndex}
            svgRef={svgRef}
            dialRef={dialRef}
            centerRef={centerRef}
            pointerRef={pointerRef}
            glowRef={glowRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onWheel={handleWheel}
            onKeyDown={handleKeyDown}
            onContextMenu={handleContextMenu}
          />
        </div>
        <p className="activation-prompt">
          <span className="prompt-line" />
          <span>PRESS TO ACTIVATE</span>
          <span className="prompt-line" />
        </p>
        <div className="selected-alien" aria-hidden="true">
          <span className="selected-alien-label">SELECTED LIFEFORM</span>
          <span className="selected-alien-name">{selectedAlien.name}</span>
        </div>
      </section>

      <div className="skip-intro">
        <span>INTRO SEQUENCE</span>
        <span className="skip-divider" />
        <span>STAGE 01 / SELECTOR</span>
      </div>

      <footer className="bottomline">
        <span>DESIGNED TO EXPLORE</span>
        <span className="signature">KAVIN <b>S</b></span>
        <span>EST. 2026</span>
      </footer>

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </main>
  );
}