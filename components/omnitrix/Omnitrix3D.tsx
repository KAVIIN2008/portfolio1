"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent, WheelEvent, KeyboardEvent } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

const ALIENS = ["HEAT","BEAST","CRYSTAL","SPEED","BRAIN","FOUR-ARM","FLYER","AQUATIC","TECH","GHOST"] as const;
const STEP = Math.PI * 2 / ALIENS.length;
const GREEN = 0x49ff22;

type Parts = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  dial: THREE.Group;
  hinge: THREE.Group;
  core: THREE.Mesh;
  coreLight: THREE.PointLight;
  slotMaterials: THREE.MeshStandardMaterial[];
  frame: number;
  observer: ResizeObserver;
};

type Props = { onSelectionChange?: (name: string) => void; onActivate?: () => void };

const metal = (color: number, roughness = 0.25, emissive = 0) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.84, roughness, emissive, emissiveIntensity: emissive ? 0.65 : 0 });

function disk(radius: number, depth: number, z: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 96), material);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.z = z;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
function ring(radius: number, tube: number, z: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 128), material);
  mesh.position.z = z;
  mesh.castShadow = true;
  return mesh;
}
function bolt(parent: THREE.Group, x: number, y: number, z: number, material: THREE.Material) {
  const mesh = disk(0.035, 0.035, z, material);
  mesh.position.x = x; mesh.position.y = y; parent.add(mesh);
}
function glyph(index: number, material: THREE.Material) {
  const shapes: THREE.BufferGeometry[] = [
    new THREE.TetrahedronGeometry(.12), new THREE.IcosahedronGeometry(.115),
    new THREE.OctahedronGeometry(.13), new THREE.ConeGeometry(.1,.23,5),
    new THREE.DodecahedronGeometry(.115), new THREE.BoxGeometry(.17,.17,.12),
    new THREE.TorusKnotGeometry(.07,.025,40,6,2,3), new THREE.SphereGeometry(.12,16,12),
    new THREE.CylinderGeometry(.09,.13,.19,6), new THREE.TorusGeometry(.09,.03,8,20),
  ];
  const mesh = new THREE.Mesh(shapes[index], material);
  mesh.rotation.set(index*.13,index*.21,index*.17);
  mesh.position.z = .09;
  return mesh;
}

function build(scene: THREE.Scene) {
  const root = new THREE.Group();
  root.rotation.set(-.16,-.12,0);
  scene.add(root);
  const black = metal(0x080d0a), dark = metal(0x252e28), steel = metal(0x87948a,.2);
  const brushed = metal(0x48544b,.3), inner = metal(0x101a12), green = metal(0x168d13,.2,GREEN);
  const pale = metal(0xbaffaa,.2,GREEN);

  // Layered machined housing.
  root.add(disk(2.05,.34,0,black),disk(1.99,.24,.19,dark),ring(1.91,.075,.34,steel));
  root.add(disk(1.82,.14,.31,brushed),ring(1.72,.045,.405,black),disk(1.64,.12,.39,black));
  root.add(ring(1.55,.055,.48,steel),disk(1.48,.1,.45,inner),ring(1.39,.035,.515,brushed));
  for(let i=0;i<40;i++){
    const a=i/40*Math.PI*2;
    const tooth=new THREE.Mesh(new THREE.BoxGeometry(.075,.19,.12),steel);
    tooth.position.set(Math.cos(a)*1.99,Math.sin(a)*1.99,.18); tooth.rotation.z=a; root.add(tooth);
  }
  for(let i=0;i<60;i++){
    const a=i/60*Math.PI*2, major=i%5===0;
    const tick=new THREE.Mesh(new THREE.BoxGeometry(major?.025:.012,major?.16:.105,.012),pale);
    tick.position.set(Math.sin(a)*1.73,Math.cos(a)*1.73,.53); tick.rotation.z=-a; root.add(tick);
  }
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;bolt(root,Math.cos(a)*1.82,Math.sin(a)*1.82,.49,steel);}

  // Glowing reactor under the selector.
  root.add(disk(1.34,.12,.48,black),disk(1.28,.055,.56,green),ring(1.28,.035,.61,pale),ring(1.12,.018,.625,pale));
  const core=new THREE.Mesh(new THREE.SphereGeometry(.69,48,32),new THREE.MeshPhysicalMaterial({
    color:0x53ff28,emissive:0x21ff08,emissiveIntensity:2,roughness:.12,metalness:.08,
    transparent:true,opacity:.88,transmission:.1,thickness:.5
  }));
  core.scale.set(1,1,.24);core.position.z=.73;root.add(core);
  root.add(ring(.78,.055,.75,pale),ring(.58,.018,.79,green));
  const coreLight=new THREE.PointLight(GREEN,2.8,4.2,1.8);coreLight.position.z=1.15;root.add(coreLight);

  // Independent rotating selector with ten original abstract glyphs.
  const dial=new THREE.Group();dial.position.z=.69;root.add(dial);
  const slotMaterials:THREE.MeshStandardMaterial[]=[];
  ALIENS.forEach((_,i)=>{
    const a=i/ALIENS.length*Math.PI*2,slot=new THREE.Group();
    slot.position.set(Math.sin(a)*1.02,Math.cos(a)*1.02,0);dial.add(slot);
    const face=metal(0x0b1b0c,.22,0x0b3d08);slotMaterials.push(face);
    slot.add(disk(.205,.075,.02,face),ring(.19,.014,.07,pale));
    slot.add(glyph(i,metal(0xcaffbd,.22,GREEN)));
  });

  // Center bezel and original geometric emblem.
  const center=new THREE.Group();center.position.z=.88;root.add(center);
  center.add(disk(.53,.13,0,black),ring(.49,.035,.09,steel),disk(.43,.035,.09,green));
  const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(.28),metal(0x071009,.16,GREEN));
  emblem.position.z=.16;emblem.rotation.set(.3,.2,Math.PI/4);center.add(emblem);

  // Hinged 3D faceplate; the pivot is at its upper edge.
  const hinge=new THREE.Group();hinge.position.set(0,.83,1.04);root.add(hinge);
  const cover=new THREE.Group();cover.position.y=-.83;hinge.add(cover);
  cover.add(disk(.79,.2,.02,black),disk(.73,.12,.14,dark),ring(.68,.055,.22,steel));
  cover.add(disk(.62,.055,.22,inner),ring(.54,.018,.27,pale));
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.36),metal(0x0a1c0b,.16,GREEN));
  gem.position.z=.31;gem.rotation.z=Math.PI/4;cover.add(gem);
  const gemFace=new THREE.Mesh(new THREE.OctahedronGeometry(.22),metal(0x3dff20,.12,GREEN));
  gemFace.position.z=.43;gemFace.rotation.z=Math.PI/4;cover.add(gemFace);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;bolt(cover,Math.cos(a)*.66,Math.sin(a)*.66,.24,steel);}

  // Fixed luminous index pointer.
  const pointer=new THREE.Group();pointer.position.set(0,2.13,.38);root.add(pointer);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.13,.24,3),metal(0xbaffaa,.16,GREEN));
  tip.rotation.z=Math.PI;tip.position.z=.08;pointer.add(tip);
  pointer.add(new THREE.PointLight(GREEN,.8,1.1));
  return {root,dial,hinge,core,coreLight,slotMaterials};
}

export function Omnitrix3D({onSelectionChange,onActivate}:Props){
  const mount=useRef<HTMLDivElement|null>(null),parts=useRef<Parts|null>(null);
  const rotation=useRef(0),selected=useRef(0),drag=useRef<{id:number;x:number;moved:boolean}|null>(null);
  const selectionCallback=useRef(onSelectionChange),activationCallback=useRef(onActivate);
  const [selectedIndex,setSelectedIndex]=useState(0),[activated,setActivated]=useState(false);
  useEffect(()=>{selectionCallback.current=onSelectionChange;},[onSelectionChange]);
  useEffect(()=>{activationCallback.current=onActivate;},[onActivate]);

  const select=useCallback((raw:number,animate=true)=>{
    const index=(raw%ALIENS.length+ALIENS.length)%ALIENS.length;
    selected.current=index;setSelectedIndex(index);selectionCallback.current?.(ALIENS[index]);
    const p=parts.current;if(!p)return;
    p.slotMaterials.forEach((m,i)=>{
      const active=i===index;m.color.setHex(active?0x174b12:0x0b1b0c);
      m.emissive.setHex(active?GREEN:0x0b3d08);m.emissiveIntensity=active?.9:.15;
    });
    const base=-index*STEP,target=base+Math.round((rotation.current-base)/(Math.PI*2))*Math.PI*2;
    gsap.killTweensOf(p.dial.rotation);
    if(!animate||window.matchMedia("(prefers-reduced-motion: reduce)").matches){p.dial.rotation.z=target;rotation.current=target;return;}
    gsap.to(p.dial.rotation,{z:target,duration:.38,ease:"back.out(1.6)",
      onUpdate:()=>{rotation.current=p.dial.rotation.z;},onComplete:()=>{rotation.current=target;}});
  },[]);

  const activate=useCallback(()=>{
    if(activated)return;setActivated(true);
    const p=parts.current;
    if(p){
      gsap.to(p.hinge.rotation,{x:-.98,z:-.08,duration:1.05,ease:"power3.inOut"});
      gsap.to(p.coreLight,{intensity:5.2,distance:5.5,duration:.7,yoyo:true,repeat:1,ease:"sine.inOut"});
      gsap.to(p.core.scale,{x:1.12,y:1.12,duration:.5,yoyo:true,repeat:1,ease:"sine.inOut"});
    }
    activationCallback.current?.();
  },[activated]);

  useEffect(()=>{
    const host=mount.current;if(!host)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"high-performance"});}
    catch{host.dataset.webglUnavailable="true";return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden","true");host.appendChild(renderer.domElement);

    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,100);
    camera.position.set(0,.18,8.7);camera.lookAt(0,0,0);
    scene.add(new THREE.HemisphereLight(0xc9ffd0,0x071008,1.55));
    const key=new THREE.DirectionalLight(0xe3f0e4,3.2);key.position.set(-3.8,4.5,6);scene.add(key);
    const rim=new THREE.DirectionalLight(0x63ff42,2.4);rim.position.set(4,-2.5,-2);scene.add(rim);
    const fill=new THREE.PointLight(0x8bff74,1.2,8);fill.position.set(0,3.2,3.5);scene.add(fill);
    const model=build(scene),clock=new THREE.Clock();
    const observer=new ResizeObserver(()=>{
      const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
      camera.aspect=w/h;camera.position.z=w<480?9.8:8.7;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    });
    observer.observe(host);
    const state:Parts={renderer,scene,dial:model.dial,hinge:model.hinge,core:model.core,coreLight:model.coreLight,
      slotMaterials:model.slotMaterials,frame:0,observer};
    parts.current=state;
    model.slotMaterials[0].color.setHex(0x174b12);model.slotMaterials[0].emissive.setHex(GREEN);model.slotMaterials[0].emissiveIntensity=.9;
    const render=()=>{
      const t=clock.getElapsedTime();model.root.position.y=Math.sin(t*.8)*.035;
      model.coreLight.intensity=2.6+Math.sin(t*2.1)*.35;
      renderer.render(scene,camera);state.frame=requestAnimationFrame(render);
    };
    const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);state.frame=requestAnimationFrame(render);
    return()=>{cancelAnimationFrame(state.frame);observer.disconnect();gsap.killTweensOf(model.dial.rotation);gsap.killTweensOf(model.hinge.rotation);
      scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});
      renderer.dispose();renderer.domElement.remove();parts.current=null;};
  },[]);

  const down=(e:PointerEvent<HTMLDivElement>)=>{if(e.button!==0)return;e.preventDefault();drag.current={id:e.pointerId,x:e.clientX,moved:false};e.currentTarget.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent<HTMLDivElement>)=>{
    const d=drag.current,p=parts.current;if(!d||d.id!==e.pointerId||!p)return;
    const dx=e.clientX-d.x;if(Math.abs(dx)>1)d.moved=true;d.x=e.clientX;
    if(d.moved){gsap.killTweensOf(p.dial.rotation);rotation.current+=dx*.012;p.dial.rotation.z=rotation.current;
      const index=(Math.round(-rotation.current/STEP)%ALIENS.length+ALIENS.length)%ALIENS.length;
      if(index!==selected.current){selected.current=index;setSelectedIndex(index);selectionCallback.current?.(ALIENS[index]);
        p.slotMaterials.forEach((m,i)=>{const active=i===index;m.color.setHex(active?0x174b12:0x0b1b0c);m.emissive.setHex(active?GREEN:0x0b3d08);m.emissiveIntensity=active?.9:.15;});}
    }
  };
  const up=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;
    if(!d.moved)activate();else select(Math.round(-rotation.current/STEP));};
  const wheel=(e:WheelEvent<HTMLDivElement>)=>{e.preventDefault();if(e.deltaY)select(selected.current+(e.deltaY>0?1:-1));};
  const key=(e:KeyboardEvent<HTMLDivElement>)=>{
    if(e.key==="ArrowRight"||e.key==="ArrowDown"){e.preventDefault();select(selected.current+1);}
    else if(e.key==="ArrowLeft"||e.key==="ArrowUp"){e.preventDefault();select(selected.current-1);}
    else if(e.key==="Enter"||e.key===" "){e.preventDefault();activate();}
  };

  return <div ref={mount} className="omnitrix-3d" role="slider" tabIndex={0}
    aria-label="3D Omnitrix selector. Drag horizontally, scroll, or use arrow keys."
    aria-valuemin={0} aria-valuemax={9} aria-valuenow={selectedIndex} aria-valuetext={ALIENS[selectedIndex]}
    onPointerDown={down} onPointerMove={move} onPointerUp={up}
    onPointerCancel={()=>{drag.current=null;}} onWheel={wheel} onKeyDown={key}
    onContextMenu={e=>e.preventDefault()} data-activated={activated?"true":"false"}>
    <span className="sr-only" aria-live="polite">{activated?"Power core online. Faceplate released.":ALIENS[selectedIndex]}</span>
    <span className="webgl-fallback" role="status">WebGL is unavailable. Enable browser hardware acceleration to view the 3D device.</span>
  </div>;
}
