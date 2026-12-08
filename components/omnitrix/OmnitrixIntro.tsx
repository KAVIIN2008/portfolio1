"use client";

import { useCallback, useState } from "react";
import type { CSSProperties } from "react";
import { Omnitrix3D } from "./Omnitrix3D";

const GLOW_COLOUR = "#39FF14";

export function OmnitrixIntro() {
  const [selectedAlien,setSelectedAlien]=useState("HEAT");
  const [isArmed,setIsArmed]=useState(false);
  const onSelection=useCallback((name:string)=>setSelectedAlien(name),[]);
  const onActivation=useCallback(()=>setIsArmed(true),[]);

  return <main className={`intro-screen omnitrix-screen${isArmed?" is-armed":""}`} style={{"--selector-glow":GLOW_COLOUR} as CSSProperties}>
    <div className="ambient ambient-one" aria-hidden="true"/>
    <div className="ambient ambient-two" aria-hidden="true"/>
    <div className="screen-grid" aria-hidden="true"/>
    <header className="topline">
      <span className="topline-mark"><span/> SYSTEM // 01</span>
      <span className="topline-status">{isArmed?"POWER CORE ONLINE":"POWER CORE STANDBY"}</span>
    </header>
    <section className="device-stage" aria-label="Interactive three-dimensional portfolio device">
      <div className="device-aura" aria-hidden="true"/>
      <div className="device-shell device-shell-3d"><Omnitrix3D onSelectionChange={onSelection} onActivate={onActivation}/></div>
      <p className="activation-prompt"><span className="prompt-line"/><span>{isArmed?"FACEPLATE RELEASED":"DRAG TO ROTATE // TAP TO ACTIVATE"}</span><span className="prompt-line"/></p>
      <div className="selected-alien" aria-live="polite"><span className="selected-alien-label">HOLOGRAM // SELECTED ALIEN</span><span className="selected-alien-name">{selectedAlien}</span></div>
    </section>
    <div className="skip-intro"><span>INTRO SEQUENCE</span><span className="skip-divider"/><span>{isArmed?"STAGE 02 / ARMED":"STAGE 01 / SELECTOR"}</span></div>
    <footer className="bottomline"><span>DESIGNED TO EXPLORE</span><span className="signature">KAVIN <b>S</b></span><span>EST. 2026</span></footer>
  </main>;
}
