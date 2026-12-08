"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent, WheelEvent, KeyboardEvent } from "react";
import * as THREE from "three";
import { gsap } from "gsap";

const ALIENS = ["HEAT","BEAST","CRYSTAL","SPEED","BRAIN","FOUR-ARM","FLYER","AQUATIC","TECH","GHOST"] as const;
const STEP = Math.PI * 2 / ALIENS.length;
const GREEN = 0x49ff22;
const ALIEN_PALETTES = [0xff6a24,0x9aaf57,0x71d9f0,0xe5edff,0xb48cff,0xd3a26a,0x77d7c6,0x398fbd,0x8fa6a0,0x9b8bbd];

type Parts = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  watch: THREE.Group;
  dial: THREE.Group;
  hinge: THREE.Group;
  core: THREE.Mesh;
  coreLight: THREE.PointLight;
  alienStage: THREE.Group;
  alien: THREE.Group;
  slotMaterials: THREE.MeshStandardMaterial[];
  frame: number;
  observer: ResizeObserver;
};
type Props = { onSelectionChange?: (name: string) => void; onActivate?: () => void };

const metal = (color: number, roughness = 0.25, emissive = 0) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0.84, roughness, emissive, emissiveIntensity: emissive ? 0.65 : 0 });

function disk(radius: number, depth: number, z: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, depth, 80), material);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.z = z;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
function ring(radius: number, tube: number, z: number, material: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 100), material);
  mesh.position.z = z;
  mesh.castShadow = true;
  return mesh;
}
function bolt(parent: THREE.Group, x: number, y: number, z: number, material: THREE.Material) {
  const mesh = disk(0.035, 0.035, z, material);
  mesh.position.x = x; mesh.position.y = y; parent.add(mesh);
}
function makeStrapSegment(direction: 1 | -1, leather: THREE.Material, stitch: THREE.Material) {
  const shape = new THREE.Shape();
  if (direction === 1) {
    shape.moveTo(-0.53, 1.12);
    shape.lineTo(0.53, 1.12);
    shape.lineTo(0.43, 3.22);
    shape.quadraticCurveTo(0, 3.38, -0.43, 3.22);
    shape.closePath();
  } else {
    shape.moveTo(-0.53, -1.12);
    shape.lineTo(0.53, -1.12);
    shape.lineTo(0.43, -3.22);
    shape.quadraticCurveTo(0, -3.38, -0.43, -3.22);
    shape.closePath();
  }
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.17, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.055, bevelThickness: 0.055 });
  const strap = new THREE.Mesh(geometry, leather);
  strap.position.z = -0.25;
  strap.castShadow = true;
  strap.receiveShadow = true;
  const edgePoints: THREE.Vector3[] = [];
  const yValues = direction === 1 ? [1.35, 3.02] : [-1.35, -3.02];
  for (const y of yValues) {
    edgePoints.push(new THREE.Vector3(-0.39, y, -0.02), new THREE.Vector3(0.39, y, -0.02));
  }
  const stitchLine = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edgePoints), new THREE.LineBasicMaterial({ color: 0x7e8c79 }));
  strap.add(stitchLine);
  if (direction === 1) {
    const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.045, 8, 4), stitch);
    buckle.position.set(0, 3.1, 0.03);
    strap.add(buckle);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.07), stitch);
    pin.position.set(0, 3.1, 0.04);
    strap.add(pin);
  } else {
    for (let i = 0; i < 5; i++) {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 16), metal(0x090d0a));
      hole.rotation.x = Math.PI / 2;
      hole.position.set(0, -2.05 - i * 0.2, 0.19);
      strap.add(hole);
    }
  }
  return strap;
}

function makeGlyph(index: number, material: THREE.Material) {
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

function makeAlien(index: number) {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: ALIEN_PALETTES[index], roughness: .48, metalness: .12 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x142019, roughness: .35, metalness: .35 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xcaffbd, emissive: 0x4aff2b, emissiveIntensity: 1.2 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, position: [number,number,number], scale?: [number,number,number]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const sphere = new THREE.SphereGeometry(1, 24, 18);
  const capsule = new THREE.CapsuleGeometry(.18, .52, 5, 10);
  const bodyScale: [number,number,number] = index === 5 ? [.58,.72,.34] : index === 3 ? [.34,.62,.28] : [.46,.7,.32];
  add(sphere, skin, [0,0,0], bodyScale);
  add(sphere, skin, [0,.83,0], index === 1 ? [.43,.38,.38] : index === 2 ? [.34,.43,.32] : [.36,.4,.34]);
  add(sphere, dark, [0,.14,.29], [.23,.13,.08]);
  for (const side of [-1,1]) {
    add(capsule, skin, [side*.58,-.02,0], [.78,1,1]).rotation.z = side*.22;
    add(capsule, skin, [side*.23,-.88,0], [.72,1,.82]).rotation.z = side*.08;
    add(sphere, glow, [side*.14,.88,.3], [.055,.075,.035]);
    add(sphere, dark, [side*.58,-.32,.03], [.2,.19,.2]);
  }
  if (index === 0) {
    for (let i=0;i<5;i++) add(new THREE.ConeGeometry(.14,.42,5), glow, [Math.sin(i*1.1)*.32,1.12+Math.cos(i*1.1)*.16,.02]).rotation.z = Math.sin(i)*.5;
    add(new THREE.SphereGeometry(.32,20,16), new THREE.MeshBasicMaterial({color:0xff6b18,wireframe:true}), [0,0,0], [1.45,1.55,1.2]);
  } else if (index === 1) {
    add(new THREE.ConeGeometry(.22,.55,5), skin, [0,1.22,0]);
    add(new THREE.ConeGeometry(.16,.35,5), skin, [-.32,1.02,0]).rotation.z=.8;
    add(new THREE.ConeGeometry(.16,.35,5), skin, [.32,1.02,0]).rotation.z=-.8;
  } else if (index === 2) {
    for(let i=0;i<6;i++) add(new THREE.OctahedronGeometry(.18), glow, [Math.cos(i*Math.PI/3)*.48,Math.sin(i*Math.PI/3)*.65,.02]);
  } else if (index === 3) {
    add(new THREE.ConeGeometry(.18,.55,6), skin, [0,1.28,0]);
    add(new THREE.ConeGeometry(.16,.42,6), skin, [-.3,-.5,0]).rotation.z=.5;
    add(new THREE.ConeGeometry(.16,.42,6), skin, [.3,-.5,0]).rotation.z=-.5;
  } else if (index === 4) {
    add(new THREE.SphereGeometry(.19,18,14), skin, [0,1.26,0], [1.3,.8,1]);
    for(let i=0;i<3;i++) add(new THREE.SphereGeometry(.1,12,10), glow, [0,1.3+i*.13,.2]);
  } else if (index === 5) {
    for(const side of [-1,1]) {
      add(capsule, skin, [side*.78,.25,0], [.75,.95,.8]);
      add(capsule, skin, [side*.92,-.35,0], [.65,.9,.8]);
    }
  } else if (index === 6) {
    for(const side of [-1,1]) add(new THREE.ConeGeometry(.48,.95,5), skin, [side*.78,.12,-.05]).rotation.z=side*.9;
  } else if (index === 7) {
    add(new THREE.SphereGeometry(.25,18,12), skin, [0,1.28,0], [1.5,.65,1]);
    for(let i=0;i<3;i++) add(new THREE.ConeGeometry(.12,.32,5), skin, [0,-.1-i*.22,.25]);
  } else if (index === 8) {
    add(new THREE.TorusGeometry(.35,.12,10,24), dark, [0,0,.02]);
    for(let i=0;i<4;i++) add(new THREE.BoxGeometry(.13,.13,.13), glow, [Math.cos(i*Math.PI/2)*.4,Math.sin(i*Math.PI/2)*.4,.3]);
  } else {
    add(new THREE.TorusGeometry(.4,.06,10,24), glow, [0,1.1,0]);
    add(new THREE.ConeGeometry(.18,.45,5), skin, [0,1.3,0]);
  }
  const badge = new THREE.Mesh(new THREE.OctahedronGeometry(.17), glow);
  badge.position.set(0,.02,.34);
  group.add(badge);
  group.scale.setScalar(0.92);
  return group;
}

function buildWatch(scene: THREE.Scene) {
  const watch = new THREE.Group();
  watch.scale.setScalar(.76);
  watch.position.x = -2.35;
  watch.rotation.set(-.22,-.24,.02);
  scene.add(watch);
  const black=metal(0x080d0a), dark=metal(0x252e28), steel=metal(0x87948a,.2);
  const brushed=metal(0x48544b,.3), inner=metal(0x101a12), green=metal(0x168d13,.2,GREEN);
  const pale=metal(0xbaffaa,.2,GREEN);
  const leather=new THREE.MeshStandardMaterial({color:0x151d17,roughness:.72,metalness:.18});
  watch.add(makeStrapSegment(1,leather,steel),makeStrapSegment(-1,leather,steel));
  watch.add(disk(1.35,.34,0,black),disk(1.29,.24,.19,dark),ring(1.22,.075,.34,steel));
  watch.add(disk(1.17,.14,.31,brushed),ring(1.09,.045,.405,black),disk(1.03,.12,.39,black));
  watch.add(ring(.98,.055,.48,steel),disk(.92,.1,.45,inner),ring(.86,.035,.515,brushed));
  for(let i=0;i<32;i++){
    const a=i/32*Math.PI*2;
    const tooth=new THREE.Mesh(new THREE.BoxGeometry(.055,.13,.12),steel);
    tooth.position.set(Math.cos(a)*1.31,Math.sin(a)*1.31,.18);tooth.rotation.z=a;watch.add(tooth);
  }
  for(let i=0;i<48;i++){
    const a=i/48*Math.PI*2,major=i%4===0;
    const tick=new THREE.Mesh(new THREE.BoxGeometry(major?.022:.011,major?.12:.075,.012),pale);
    tick.position.set(Math.sin(a)*1.02,Math.cos(a)*1.02,.53);tick.rotation.z=-a;watch.add(tick);
  }
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;bolt(watch,Math.cos(a)*1.15,Math.sin(a)*1.15,.49,steel);}
  watch.add(disk(.82,.12,.48,black),disk(.78,.055,.56,green),ring(.78,.035,.61,pale),ring(.68,.018,.625,pale));
  const core=new THREE.Mesh(new THREE.SphereGeometry(.42,40,28),new THREE.MeshPhysicalMaterial({
    color:0x53ff28,emissive:0x21ff08,emissiveIntensity:2,roughness:.12,metalness:.08,
    transparent:true,opacity:.88,transmission:.1,thickness:.5
  }));
  core.scale.set(1,1,.24);core.position.z=.73;watch.add(core);
  watch.add(ring(.48,.045,.75,pale),ring(.35,.018,.79,green));
  const coreLight=new THREE.PointLight(GREEN,2.8,3.2,1.8);coreLight.position.z=1.05;watch.add(coreLight);
  const dial=new THREE.Group();dial.position.z=.69;watch.add(dial);
  const slotMaterials:THREE.MeshStandardMaterial[]=[];
  ALIENS.forEach((_,i)=>{
    const a=i/ALIENS.length*Math.PI*2,slot=new THREE.Group();
    slot.position.set(Math.sin(a)*.64,Math.cos(a)*.64,0);dial.add(slot);
    const face=metal(0x0b1b0c,.22,0x0b3d08);slotMaterials.push(face);
    slot.add(disk(.13,.06,.02,face),ring(.12,.012,.07,pale),makeGlyph(i,metal(0xcaffbd,.22,GREEN)));
  });
  const center=new THREE.Group();center.position.z=.88;watch.add(center);
  center.add(disk(.4,.13,0,black),ring(.37,.035,.09,steel),disk(.32,.035,.09,green));
  const emblem=new THREE.Mesh(new THREE.OctahedronGeometry(.2),metal(0x071009,.16,GREEN));
  emblem.position.z=.16;emblem.rotation.set(.3,.2,Math.PI/4);center.add(emblem);
  const hinge=new THREE.Group();hinge.position.set(0,.55,1.04);watch.add(hinge);
  const cover=new THREE.Group();cover.position.y=-.55;hinge.add(cover);
  cover.add(disk(.58,.2,.02,black),disk(.53,.12,.14,dark),ring(.49,.045,.22,steel));
  cover.add(disk(.45,.055,.22,inner),ring(.39,.018,.27,pale));
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.25),metal(0x0a1c0b,.16,GREEN));
  gem.position.z=.31;gem.rotation.z=Math.PI/4;cover.add(gem);
  const pointer=new THREE.Group();pointer.position.set(0,1.43,.38);watch.add(pointer);
  const tip=new THREE.Mesh(new THREE.ConeGeometry(.1,.18,3),metal(0xbaffaa,.16,GREEN));
  tip.rotation.z=Math.PI;tip.position.z=.08;pointer.add(tip);
  // Side crown and two pushers make the housing read as a real wristwatch.
  const crown=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.32,24),steel);
  crown.rotation.z=Math.PI/2;crown.position.set(1.42,.05,.04);watch.add(crown);
  for(const y of [.43,-.34]){
    const pusher=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.22,20),dark);
    pusher.rotation.z=Math.PI/2;pusher.position.set(1.38,y,.08);watch.add(pusher);
  }
  return {watch,dial,hinge,core,coreLight,slotMaterials};
}

export function Omnitrix3D({onSelectionChange,onActivate}:Props){
  const mount=useRef<HTMLDivElement|null>(null),parts=useRef<Parts|null>(null);
  const rotation=useRef(0),selected=useRef(0),drag=useRef<{id:number;x:number;moved:boolean}|null>(null);
  const selectionCallback=useRef(onSelectionChange),activationCallback=useRef(onActivate);
  const [selectedIndex,setSelectedIndex]=useState(0),[activated,setActivated]=useState(false);
  useEffect(()=>{selectionCallback.current=onSelectionChange;},[onSelectionChange]);
  useEffect(()=>{activationCallback.current=onActivate;},[onActivate]);

  const updateAlien=useCallback((index:number)=>{
    const p=parts.current;if(!p)return;
    const old=p.alien;
    p.alienStage.remove(old);
    old.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});
    const next=makeAlien(index);
    next.position.set(0,-.05,0);
    p.alienStage.add(next);p.alien=next;
    gsap.fromTo(next.scale,{x:.72,y:.72,z:.72},{x:.92,y:.92,z:.92,duration:.55,ease:"back.out(1.8)"});
  },[]);

  const select=useCallback((raw:number,animate=true)=>{
    const index=(raw%ALIENS.length+ALIENS.length)%ALIENS.length;
    selected.current=index;setSelectedIndex(index);selectionCallback.current?.(ALIENS[index]);
    const p=parts.current;if(!p)return;
    p.slotMaterials.forEach((m,i)=>{const active=i===index;m.color.setHex(active?0x174b12:0x0b1b0c);m.emissive.setHex(active?GREEN:0x0b3d08);m.emissiveIntensity=active?.9:.15;});
    const base=-index*STEP,target=base+Math.round((rotation.current-base)/(Math.PI*2))*Math.PI*2;
    gsap.killTweensOf(p.dial.rotation);
    if(!animate||window.matchMedia("(prefers-reduced-motion: reduce)").matches){p.dial.rotation.z=target;rotation.current=target;}
    else gsap.to(p.dial.rotation,{z:target,duration:.38,ease:"back.out(1.6)",onUpdate:()=>{rotation.current=p.dial.rotation.z;},onComplete:()=>{rotation.current=target;}});
    updateAlien(index);
  },[updateAlien]);

  const activate=useCallback(()=>{
    if(activated)return;setActivated(true);
    const p=parts.current;if(p){
      gsap.to(p.hinge.rotation,{x:-.98,z:-.08,duration:1.05,ease:"power3.inOut"});
      gsap.to(p.coreLight,{intensity:5.2,distance:4.5,duration:.7,yoyo:true,repeat:1,ease:"sine.inOut"});
      gsap.to(p.core.scale,{x:1.12,y:1.12,duration:.5,yoyo:true,repeat:1,ease:"sine.inOut"});
    }
    activationCallback.current?.();
  },[activated]);

  useEffect(()=>{
    const host=mount.current;if(!host)return;
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"high-performance"});}
    catch{host.dataset.webglUnavailable="true";return;}
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
    renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden","true");host.appendChild(renderer.domElement);
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,1,.1,100);
    camera.position.set(0,.1,11.8);camera.lookAt(0,0,0);
    scene.add(new THREE.HemisphereLight(0xc9ffd0,0x071008,1.55));
    const key=new THREE.DirectionalLight(0xe3f0e4,3.2);key.position.set(-3.8,4.5,6);scene.add(key);
    const rim=new THREE.DirectionalLight(0x63ff42,2.4);rim.position.set(4,-2.5,-2);scene.add(rim);
    const fill=new THREE.PointLight(0x8bff74,1.2,8);fill.position.set(0,3.2,3.5);scene.add(fill);
    const model=buildWatch(scene);
    const alienStage=new THREE.Group();alienStage.position.set(2.35,-.12,.05);scene.add(alienStage);
    const alien=makeAlien(0);alienStage.add(alien);
    const labelRing=new THREE.Mesh(new THREE.TorusGeometry(1.35,.012,8,80),new THREE.MeshBasicMaterial({color:0x3cff27,transparent:true,opacity:.35}));
    labelRing.rotation.x=.12;labelRing.position.z=-.35;alienStage.add(labelRing);
    const observer=new ResizeObserver(()=>{
      const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight),mobile=w<680;
      camera.aspect=w/h;camera.position.set(0,.1,mobile?14.8:11.8);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
      model.watch.position.set(mobile?0: -2.35,mobile?1.65:0,0);
      model.watch.scale.setScalar(mobile?.52:.76);
      alienStage.position.set(mobile?0:2.35,mobile?-2.15:-.12,.05);
      alienStage.scale.setScalar(mobile?.68:1);
      renderer.setSize(w,h,false);
    });
    observer.observe(host);
    const state:Parts={renderer,scene,camera,watch:model.watch,dial:model.dial,hinge:model.hinge,core:model.core,coreLight:model.coreLight,
      alienStage,alien,slotMaterials:model.slotMaterials,frame:0,observer};
    parts.current=state;
    model.slotMaterials[0].color.setHex(0x174b12);model.slotMaterials[0].emissive.setHex(GREEN);model.slotMaterials[0].emissiveIntensity=.9;
    const clock=new THREE.Clock();
    const render=()=>{
      const t=clock.getElapsedTime();
      model.watch.position.z=Math.sin(t*.8)*.025;
      model.coreLight.intensity=2.6+Math.sin(t*2.1)*.35;
      state.alien.rotation.y=Math.sin(t*.55)*.16;
      state.alien.position.y=-.05+Math.sin(t*1.35)*.055;
      labelRing.rotation.z=t*.12;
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
        p.slotMaterials.forEach((m,i)=>{const active=i===index;m.color.setHex(active?0x174b12:0x0b1b0c);m.emissive.setHex(active?GREEN:0x0b3d08);m.emissiveIntensity=active?.9:.15;});
        updateAlien(index);
      }
    }
  };
  const up=(e:PointerEvent<HTMLDivElement>)=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;if(!d.moved)activate();else select(Math.round(-rotation.current/STEP));};
  const wheel=(e:WheelEvent<HTMLDivElement>)=>{e.preventDefault();if(e.deltaY)select(selected.current+(e.deltaY>0?1:-1));};
  const key=(e:KeyboardEvent<HTMLDivElement>)=>{
    if(e.key==="ArrowRight"||e.key==="ArrowDown"){e.preventDefault();select(selected.current+1);}
    else if(e.key==="ArrowLeft"||e.key==="ArrowUp"){e.preventDefault();select(selected.current-1);}
    else if(e.key==="Enter"||e.key===" "){e.preventDefault();activate();}
  };

  return <div ref={mount} className="omnitrix-3d" role="slider" tabIndex={0}
    aria-label="Interactive 3D wristwatch selector. Drag horizontally, scroll, or use arrow keys."
    aria-valuemin={0} aria-valuemax={9} aria-valuenow={selectedIndex} aria-valuetext={ALIENS[selectedIndex]}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{drag.current=null;}}
    onWheel={wheel} onKeyDown={key} onContextMenu={e=>e.preventDefault()} data-activated={activated?"true":"false"}>
    <span className="sr-only" aria-live="polite">{activated?"Power core online. Faceplate released.":ALIENS[selectedIndex]}</span>
    <span className="webgl-fallback" role="status">WebGL is unavailable. Enable browser hardware acceleration to view the 3D watch.</span>
  </div>;
}
