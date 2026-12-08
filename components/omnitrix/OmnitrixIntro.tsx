"use client";

import { useEffect, useState } from "react";
import { OmnitrixSVG } from "./OmnitrixSVG";

export function OmnitrixIntro() {
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <main className={`intro-screen${reducedMotion ? " reduced-motion" : ""}`}>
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
          <OmnitrixSVG className="omnitrix-svg" />
        </div>
        <p className="activation-prompt">
          <span className="prompt-line" />
          <span>PRESS TO ACTIVATE</span>
          <span className="prompt-line" />
        </p>
      </section>

      <div className="skip-intro">
        <span>INTRO SEQUENCE</span>
        <span className="skip-divider" />
        <span>STAGE 01 / IDLE</span>
      </div>

      <footer className="bottomline">
        <span>DESIGNED TO EXPLORE</span>
        <span className="signature">KAVIN <b>S</b></span>
        <span>EST. 2026</span>
      </footer>
    </main>
  );
}