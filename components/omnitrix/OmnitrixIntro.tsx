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
  const svg = event.currentTarget;
  const screenMatrix = svg.getScreenCTM();

  if (screenMatrix) {
    // Convert the pointer from viewport pixels into the SVG's own viewBox coordinates.
    // This keeps the rotation centre correct at every responsive size and zoom level.
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const localPoint = point.matrixTransform(screenMatrix.inverse());

    return (
      (Math.atan2(localPoint.y - 210, localPoint.x - 210) * 180) /
      Math.PI
    );
  }

  // Fallback for browsers that temporarily cannot provide an SVG screen matrix.
  const bounds = svg.getBoundingClientRect();
  const localX = ((event.clientX - bounds.left) / bounds.width) * 420;
  const localY = ((event.clientY - bounds.top) / bounds.height) * 420;
  return (Math.atan2(localY - 210, localX - 210) * 180) / Math.PI;
}

function shortestAngleDelta(nextAngle: number, previousAngle: number) {
  let delta = nextAngle - previousAngle;

  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;

  return delta;
}

export function OmnitrixIntro() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isArmed, setIsArmed] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const dialRef = useRef<SVGGElement | null>(null);
  const centerRef = useRef<SVGGElement | null>(null);
  const faceplateRef = useRef<SVGGElement | null>(null);
  const armedRef = useRef(false);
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
    if (faceplateRef.current) {
      gsap.set(faceplateRef.current, { x: 0, y: 0, rotation: 0, svgOrigin: "210 210" });
    }

    return () => {
      media.removeEventListener("change", update);
      gsap.killTweensOf([dialRef.current, centerRef.current, faceplateRef.current, pointerRef.current, glowRef.current]);
    };
  }, []);

  const activateDevice = useCallback(() => {
    if (armedRef.current) return;

    armedRef.current = true;
    setIsArmed(true);

    const timeline = gsap.timeline();
    if (faceplateRef.current) {
      timeline.to(faceplateRef.current, {
        y: -82,
        rotation: -9,
        duration: reducedMotion ? 0 : 0.72,
        ease: "power3.inOut",
      }, 0);
    }
    if (glowRef.current) {
      timeline.to(glowRef.current, {
        opacity: 1,
        duration: reducedMotion ? 0 : 0.24,
      }, 0);
    }
    if (dialRef.current && !reducedMotion) {
      timeline.to(dialRef.current, {
        scale: 1.025,
        duration: 0.18,
        yoyo: true,
        repeat: 1,
        svgOrigin: "210 210",
        ease: "power1.inOut",
      }, 0);
    }
    setAnnouncement("Power core online. Faceplate released.");
  }, [reducedMotion]);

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
          svgOrigin: "210 34",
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

    event.preventDefault();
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

      event.preventDefault();

      const nextAngle = pointerAngle(event);
      // Unwrap the angle delta at the +/-180 boundary. rotationRef remains unbounded,
      // so one or several complete 360-degree turns are retained during the drag.
      const delta = shortestAngleDelta(nextAngle, drag.lastPointerAngle);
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
      } else {
        activateDevice();
      }
    },
    [activateDevice, snapToIndex],
  );

  const handleWheel = useCallback(
    (event: WheelEvent<SVGSVGElement>) => {
      event.preventDefault();
      stepSelection(event.deltaY >= 0 ? 1 : -1);
    },
    [activateDevice, stepSelection],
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
        activateDevice();
      }
    },
    [stepSelection],
  );

  const handleContextMenu = useCallback((event: MouseEvent<SVGSVGElement>) => {
    event.preventDefault();
  }, []);

  const handlePointerUp = useCallback((event: PointerEvent<SVGSVGElement>) => {
    finishPointer(event);
  }, [finishPointer]);

  const handlePointerCancel = useCallback((event: PointerEvent<SVGSVGElement>) => {
    finishPointer(event);
  }, [finishPointer]);

  const selectedAlien = ALIEN_SLOTS[selectedIndex];

  return (
    <main className={`intro-screen${reducedMotion ? " reduced-motion" : ""}${isArmed ? " is-armed" : ""}`} style={{ "--selector-glow": GLOW_COLOUR } as CSSProperties}>
      <div className="ambient ambient-one" aria-hidden="true" />
      <div className="ambient ambient-two" aria-hidden="true" />
      <div className="screen-grid" aria-hidden="true" />

      <header className="topline">
        <span className="topline-mark"><span /> SYSTEM // 01</span>
        <span className="topline-status">{isArmed ? "POWER CORE ONLINE" : "POWER CORE STANDBY"}</span>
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
            faceplateRef={faceplateRef}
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
          <span>{isArmed ? "FACEPLATE RELEASED" : "PRESS TO ACTIVATE"}</span>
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
        <span>{isArmed ? "STAGE 02 / ARMED" : "STAGE 01 / SELECTOR"}</span>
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