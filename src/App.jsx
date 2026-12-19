import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const services = [
  ["01", "Brand identity", "Visual worlds, logo systems, colour and typography."],
  ["02", "Social content", "Content with a point of view, built to feel unmistakably yours."],
  ["03", "Creative campaigns", "Ideas that give people a reason to stop, look and remember."],
  ["04", "Digital presence", "Websites and digital experiences with personality."]
];

function SculptureStage({ theme }) {
  const mount = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      host.classList.add("webgl-fallback");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
    camera.position.set(0, 0, 11);
    scene.add(new THREE.HemisphereLight(0xfff5e6, 0x514b3f, 2.4));
    const key = new THREE.DirectionalLight(0xfff4df, 3.5);
    key.position.set(-4, 6, 8);
    scene.add(key);
    const fill = new THREE.PointLight(theme === "nature" ? 0x9fbe88 : theme === "coffee" ? 0xd8a879 : theme === "minimal" ? 0xe8e4da : 0xd4c5a8, 42, 18);
    fill.position.set(4, -2, 5);
    scene.add(fill);
    const rim = new THREE.PointLight(theme === "nature" ? 0x567d58 : theme === "coffee" ? 0x8a5535 : theme === "minimal" ? 0xb6b3aa : 0x55c9ef, 38, 15);
    rim.position.set(-4, 1, -2);
    scene.add(rim);

    const palettes = { formae:["#4cccf3","#ff72c6","#a78bfa","#ffe46b","#ff9bd4"], nature:["#72966b","#c0c78a","#365c43","#a8b88a","#d2dfb2"], coffee:["#9c6746","#d9b98e","#5a3525","#b67b50","#e4caa6"], minimal:["#e4dfd3","#b9b5aa","#777a76","#f6f2e9","#c7c3b9"] };
    const palette = palettes[theme] || palettes.formae;
    const material = (color, metalness = .2, roughness = .25) =>
      new THREE.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: .9, clearcoatRoughness: .16 });
    const objects = [];
    const add = (geometry, mat, position, scale, name) => {
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(...position);
      mesh.scale.setScalar(scale);
      mesh.userData.base = mesh.position.clone();
      mesh.userData.homeRotation = mesh.rotation.clone();
      mesh.userData.name = name;
      scene.add(mesh);
      objects.push(mesh);
      return mesh;
    };

    const blobGeo = theme === "nature" ? new THREE.SphereGeometry(1, 48, 32) : theme === "coffee" ? new THREE.TorusGeometry(.72, .27, 36, 96) : theme === "minimal" ? new THREE.BoxGeometry(1.45, 1.45, 1.45, 8, 8, 8) : new THREE.IcosahedronGeometry(1, 5);
    const bp = blobGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(bp, i);
      const wave = 1 + .13 * Math.sin(v.x * 4.8 + v.y * 2.7) * Math.cos(v.z * 4.2) + .045 * Math.sin(v.y * 8);
      v.multiplyScalar(wave);
      bp.setXYZ(i, v.x, v.y, v.z);
    }
    blobGeo.computeVertexNormals();

    const blob = add(blobGeo, material(palette[0], .42, .13), [-3.05, .65, .1], 1.08, "stone form");
    blob.rotation.set(.3, .2, -.2);

    const knotGeometry = theme === "nature" ? new THREE.SphereGeometry(.9, 48, 32) : theme === "coffee" ? new THREE.CylinderGeometry(.62, .78, 1.45, 64) : theme === "minimal" ? new THREE.TorusGeometry(.82, .12, 24, 96) : new THREE.TorusKnotGeometry(.78, .22, 180, 28, 2, 3);
    const knot = add(knotGeometry, material(palette[1], .58, .12), [3.0, .55, -.2], .94, "twisted ribbon");
    knot.rotation.set(.65, .1, .15);

    const ringGeometry = theme === "nature" ? new THREE.TorusGeometry(.86, .12, 32, 100) : theme === "coffee" ? new THREE.TorusGeometry(.72, .16, 32, 100) : new THREE.TorusGeometry(.86, .2, 40, 120);
    const ring = add(ringGeometry, material(palette[2], .78, .1), [-1.45, -1.85, .3], .82, "metal loop");
    ring.rotation.set(1.1, .35, -.35);

    const pebbleGeometry = theme === "nature" ? new THREE.ConeGeometry(.7, 1.35, 48, 5) : theme === "coffee" ? new THREE.SphereGeometry(.62, 48, 32) : theme === "minimal" ? new THREE.OctahedronGeometry(.72, 1) : new THREE.SphereGeometry(.72, 64, 48);
    const pebble = add(pebbleGeometry, material(palette[3], .35, .16), [1.45, 1.95, -.7], .48, "floating pebble");
    pebble.scale.set(.48, .68, .42);

    const cubeGeo = new THREE.BoxGeometry(1.25, 1.25, 1.25, 8, 8, 8);
    const cp = cubeGeo.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(cp, i);
      v.x *= .94 + Math.abs(v.y) * .07;
      v.y *= .94 + Math.abs(v.z) * .07;
      v.z *= .94 + Math.abs(v.x) * .07;
      cp.setXYZ(i, v.x, v.y, v.z);
    }
    cubeGeo.computeVertexNormals();
    const cube = add(cubeGeo, material(palette[4], .3, .17), [3.65, -1.55, .2], .56, "soft cube");
    cube.rotation.set(.4, .5, .25);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hit = new THREE.Vector3();
    const offset = new THREE.Vector3();
    let selected = null;
    let pointerId = null;
    let frame = 0;
    const setPointer = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const down = (e) => {
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);
      const intersections = raycaster.intersectObjects(objects, false);
      if (!intersections.length) return;
      selected = intersections[0].object;
      pointerId = e.pointerId;
      renderer.domElement.setPointerCapture(pointerId);
      dragPlane.constant = -selected.position.z;
      raycaster.ray.intersectPlane(dragPlane, hit);
      offset.copy(selected.position).sub(hit);
      renderer.domElement.style.cursor = "grabbing";
    };
    const move = (e) => {
      setPointer(e);
      if (selected && pointerId === e.pointerId) {
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(dragPlane, hit)) {
          selected.userData.target = new THREE.Vector3(
            THREE.MathUtils.clamp(hit.x + offset.x, -4.25, 4.25),
            THREE.MathUtils.clamp(hit.y + offset.y, -2.45, 2.45),
            selected.userData.base.z
          );
        }
      } else {
        raycaster.setFromCamera(pointer, camera);
        renderer.domElement.style.cursor = raycaster.intersectObjects(objects, false).length ? "grab" : "default";
      }
    };
    const release = (e) => {
      if (selected && (pointerId === null || e.pointerId === pointerId)) {
        selected.userData.target = selected.userData.base.clone();
        selected = null;
        pointerId = null;
        renderer.domElement.style.cursor = "grab";
      }
    };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", release);
    renderer.domElement.addEventListener("pointercancel", release);

    const clock = new THREE.Clock();
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      objects.forEach((mesh, i) => {
        const home = mesh.userData.base;
        const target = mesh.userData.target || home;
        mesh.position.x += (target.x - mesh.position.x) * .085;
        mesh.position.y += (target.y - mesh.position.y) * .085;
        mesh.position.z += (target.z - mesh.position.z) * .085;
        if (mesh !== selected) {
          mesh.position.y += Math.sin(t * .95 + i * 1.6) * .0018;
          mesh.rotation.x += .0018 * (i % 2 ? -1 : 1);
          mesh.rotation.y += .003 + i * .00045;
          mesh.rotation.z = mesh.userData.homeRotation.z + Math.sin(t * .5 + i) * .07;
        } else {
          mesh.rotation.z += .008;
        }
      });
      camera.position.x += (pointer.x * .24 - camera.position.x) * .018;
      camera.position.y += (pointer.y * .15 - camera.position.y) * .018;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.position.z = width < 650 ? 13 : 11;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    animate();
    setReady(true);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerup", release);
      renderer.domElement.removeEventListener("pointercancel", release);
      scene.traverse((item) => {
        if (item.geometry) item.geometry.dispose();
        if (item.material) item.material.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [theme]);

  return <div className="three-stage" ref={mount} aria-label="Interactive 3D sculptures. Drag an object to move it, then release to let it float back.">
    {!ready && <div className="stage-loading">FORM IN PROGRESS</div>}
  </div>;
}

function CustomCursor() {
  const cursor = useRef(null);
  const label = useRef(null);

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer || !cursor.current) return;
    const node = cursor.current;
    const labelNode = label.current;
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;
    let frame = 0;
    let visible = false;

    const render = () => {
      x += (tx - x) * .22;
      y += (ty - y) * .22;
      node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      frame = requestAnimationFrame(render);
    };
    const move = (event) => {
      tx = event.clientX;
      ty = event.clientY;
      if (!visible) {
        visible = true;
        node.classList.add("is-visible");
      }
    };
    const over = (event) => {
      const target = event.target.closest("a, button, [role='button'], .project-art, canvas, .service-row");
      node.classList.toggle("is-active", Boolean(target));
      if (labelNode) {
        const hint = target?.getAttribute("data-cursor") ||
          (target?.classList.contains("project-art") ? "EXPLORE" :
          target?.tagName === "CANVAS" ? "DRAG" :
          target?.classList.contains("service-row") ? "DISCOVER" :
          target ? "OPEN" : "");
        labelNode.textContent = hint;
        node.classList.toggle("has-label", Boolean(hint));
      }
    };
    const down = () => node.classList.add("is-down");
    const up = () => node.classList.remove("is-down");
    const leave = () => node.classList.remove("is-visible");
    const enter = () => { if (visible) node.classList.add("is-visible"); };

    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.addEventListener("pointerenter", enter);
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.removeEventListener("pointerenter", enter);
    };
  }, []);

  return <div className="custom-cursor" ref={cursor} aria-hidden="true">
    <span className="cursor-core" />
    <span className="cursor-label" ref={label} />
  </div>;
}



function FormUniverse({ onChoose }) {
  const mount = useRef(null);
  const chooseRef = useRef(onChoose);
  useEffect(() => { chooseRef.current = onChoose; }, [onChoose]);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ alpha:true, antialias:true, powerPreference:"high-performance" }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setClearColor(0x000000,0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38,1,.1,100);
    camera.position.set(0,0,12);
    scene.add(new THREE.HemisphereLight(0xffffff,0x28252a,2.2));
    const key = new THREE.DirectionalLight(0xffffff,3.2); key.position.set(-4,6,8); scene.add(key);
    const palettes = {
      formae:[0x4cccf3,0xff72c6,0xa78bfa,0xffe46b],
      nature:[0x72966b,0xc0c78a,0x365c43,0xa8b88a],
      coffee:[0x9c6746,0xd9b98e,0x5a3525,0xb67b50],
      minimal:[0xe4dfd3,0xb9b5aa,0x777a76,0xf6f2e9]
    };
    const groups=[];
    const add=(group,geometry,material,pos,scale=1)=>{const m=new THREE.Mesh(geometry,material);m.position.set(...pos);m.scale.setScalar(scale);group.add(m);return m;};
    const mat=(color,metalness=.22,roughness=.2)=>new THREE.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:1,clearcoatRoughness:.12});
    const configs=[
      {id:"formae",name:"FORMAE",x:-4.35},
      {id:"nature",name:"NATURE",x:-1.45},
      {id:"coffee",name:"COFFEE",x:1.45},
      {id:"minimal",name:"MINIMAL",x:4.35}
    ];
    configs.forEach((cfg,index)=>{
      const group=new THREE.Group(); group.position.set(cfg.x,.2,0); scene.add(group);
      const p=palettes[cfg.id];
      if(cfg.id==="formae"){
        const knot=add(group,new THREE.TorusKnotGeometry(.72,.22,160,24,2,3),mat(p[0],.62,.12),[0,0,0],1);
        knot.rotation.set(.7,.3,.2);
        add(group,new THREE.SphereGeometry(.3,40,32),mat(p[1],.4,.13),[.62,.48,.25],1);
      } else if(cfg.id==="nature"){
        const leafShape=new THREE.Shape(); leafShape.moveTo(0,0);leafShape.bezierCurveTo(-1.1,.35,-.95,1.25,0,1.55);leafShape.bezierCurveTo(.95,1.2,1.05,.35,0,0);
        const leaf=new THREE.Mesh(new THREE.ExtrudeGeometry(leafShape,{depth:.12,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.07,bevelThickness:.06}),mat(p[0],.12,.32));
        leaf.scale.set(.75,.8,.75);leaf.rotation.z=-.55;leaf.position.set(-.35,-.65,0);group.add(leaf);
        const stem=add(group,new THREE.CylinderGeometry(.018,.03,1.8,12),mat(p[1],.1,.5),[.12,.05,.12],1);stem.rotation.z=-.5;
      } else if(cfg.id==="coffee"){
        add(group,new THREE.CylinderGeometry(.62,.78,1.15,64,1,false),mat(p[1],.08,.24),[0,-.1,0],1);
        const handle=add(group,new THREE.TorusGeometry(.43,.105,24,64),mat(p[0],.25,.2),[.68,.02,-.02],1);handle.rotation.y=Math.PI/2;
        add(group,new THREE.CylinderGeometry(.55,.55,.07,64),mat(p[2],.05,.3),[0,.49,0],1);
        add(group,new THREE.TorusGeometry(.28,.045,20,48),mat(p[3],.1,.2),[0,.55,.02],1);
      } else {
        const cube=add(group,new THREE.BoxGeometry(1.4,1.4,1.4,1,1,1),mat(p[0],.28,.2),[0,0,0],1);
        cube.rotation.set(.48,.62,.25);
        const ring=add(group,new THREE.TorusGeometry(1.12,.035,12,96),mat(p[2],.55,.25),[0,0,-.1],1);
        ring.rotation.set(1.1,.3,.2);
      }
      group.userData.form=cfg.id;group.userData.baseY=.2;group.userData.index=index;
      groups.push(group);
    });
    const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
    let hovered=null,frame=0;
    const move=e=>{const rect=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(groups,true);const found=hits.length?groups.find(g=>{let o=hits[0].object;while(o&&o.parent!==g)o=o.parent;return o&&o.parent===g;}):null;hovered=found||null;renderer.domElement.style.cursor=hovered?"pointer":"default";};
    const click=()=>{if(hovered)chooseRef.current(hovered.userData.form);};
    renderer.domElement.addEventListener("pointermove",move);
    renderer.domElement.addEventListener("click",click);
    const clock=new THREE.Clock();
    const animate=()=>{frame=requestAnimationFrame(animate);const t=clock.getElapsedTime();groups.forEach((g,i)=>{g.position.y=g.userData.baseY+Math.sin(t*.8+i*1.4)*.16;g.rotation.y=Math.sin(t*.35+i)*.12;g.rotation.x=Math.sin(t*.55+i*.7)*.07;const target=g===hovered?1.13:1;g.scale.lerp(new THREE.Vector3(target,target,target),.08);});renderer.render(scene,camera);};
    const resize=()=>{const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1);camera.aspect=w/h;camera.position.z=w<700?14:12;camera.updateProjectionMatrix();renderer.setSize(w,h);};
    const observer=new ResizeObserver(resize);observer.observe(host);resize();animate();
    return ()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("click",click);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});renderer.dispose();renderer.domElement.remove();};
  },[]);
  return <div className="form-universe" ref={mount} aria-label="Four animated 3D forms. Select one to enter." />;
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [loadingIntro, setLoadingIntro] = useState(true);
  const [loadingWord, setLoadingWord] = useState(0);
  const [enteringForm, setEnteringForm] = useState(false);
  const loadingWords = ["GIVING IDEAS SHAPE", "FINDING A POINT OF VIEW", "MAKING THE UNEXPECTED", "BUILDING CREATIVE WORLDS", "FORMING SOMETHING NEW"];
  useEffect(() => {
    const wordTimer = window.setInterval(() => setLoadingWord(v => (v + 1) % loadingWords.length), 430);
    const introTimer = window.setTimeout(() => setLoadingIntro(false), 3000);
    return () => { window.clearInterval(wordTimer); window.clearTimeout(introTimer); };
  }, []);
  const chooseForm = (next) => {
    setEnteringForm(true);
    window.setTimeout(() => { setForm(next); document.documentElement.dataset.form = next; window.scrollTo(0,0); }, 760);
  };
  const [portraitAvailable, setPortraitAvailable] = useState(true);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const intro = gsap.timeline({ defaults: { ease: "power4.out" } });
      intro.from(".hero-topline span", { y: 18, opacity: 0, duration: .7, stagger: .12 })
        .from(".hero-copy .eyebrow", { y: 18, opacity: 0, duration: .65 }, "-=.35")
        .from(".hero-copy h1", { yPercent: 115, opacity: 0, duration: 1.15 }, "-=.28")
        .from(".hero-subtitle", { y: 20, opacity: 0, duration: .8 }, "-=.55")
        .from(".hero-bottom > *", { y: 16, opacity: 0, duration: .65, stagger: .1 }, "-=.35")
        .from(".hero-frame", { scale: .975, duration: 1.1, ease: "power3.out" }, 0);

      gsap.utils.toArray(".reveal").forEach((element) => {
        gsap.from(element, {
          y: 64, opacity: 0, duration: 1.05, ease: "power3.out",
          scrollTrigger: { trigger: element, start: "top 86%", once: true }
        });
      });

      gsap.to(".hero-frame", {
        y: -55, scale: .975, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 1 }
      });
      gsap.to(".flow-track", { xPercent: -24, ease: "none", scrollTrigger: { trigger: ".flow-strip", start: "top bottom", end: "bottom top", scrub: 1 } });
      gsap.utils.toArray(".manifesto-copy p, .services-intro, .project-caption h3").forEach((element) => { gsap.fromTo(element, { y: 45, opacity: 0, skewY: 3 }, { y: 0, opacity: 1, skewY: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: element, start: "top 88%", end: "top 55%", scrub: .7 } }); });
      gsap.to(".manifesto-orbit", {
        rotate: 360, ease: "none",
        scrollTrigger: { trigger: ".manifesto", start: "top bottom", end: "bottom top", scrub: 1.2 }
      });
      gsap.utils.toArray(".project-art").forEach((element, index) => {
        gsap.fromTo(element, { scale: .9, rotate: index ? 5 : -4 }, {
          scale: 1, rotate: 0, ease: "none",
          scrollTrigger: { trigger: element, start: "top 95%", end: "top 25%", scrub: 1 }
        });
      });
      gsap.utils.toArray(".service-row").forEach((element) => {
        gsap.fromTo(element, { x: 55, opacity: .25 }, {
          x: 0, opacity: 1, ease: "power2.out",
          scrollTrigger: { trigger: element, start: "top 92%", end: "top 65%", scrub: .6 }
        });
      });
      gsap.to(".sable-orbit", { rotate: 28, ease: "none", scrollTrigger: { trigger: ".sable-art", start: "top bottom", end: "bottom top", scrub: 1.2 } });
      gsap.to(".form-orbit", { rotate: -22, scale: 1.12, ease: "none", scrollTrigger: { trigger: ".form-art", start: "top bottom", end: "bottom top", scrub: 1.2 } });

      gsap.utils.toArray(".about-note").forEach((element, index) => {
        gsap.fromTo(element, { y: 90, rotation: index === 1 ? 3 : -2, opacity: 0 }, {
          y: 0, rotation: 0, opacity: 1, ease: "power2.out",
          scrollTrigger: { trigger: element, start: "top 92%", end: "top 58%", scrub: .8 }
        });
      });
      gsap.to(".sovn-orbit, .index-orbit", {
        rotation: 360, ease: "none",
        scrollTrigger: { trigger: ".work", start: "top bottom", end: "bottom top", scrub: 1.4 }
      });
      gsap.to(".sovn-moon, .sovn-luna", {
        y: -65, rotation: 18, ease: "none",
        scrollTrigger: { trigger: ".sovn-art", start: "top bottom", end: "bottom top", scrub: 1.3 }
      });
      gsap.to(".index-number", {
        y: 45, rotation: -8, ease: "none",
        scrollTrigger: { trigger: ".index-art", start: "top bottom", end: "bottom top", scrub: 1.2 }
      });
      gsap.to(".morph-body", {
        y: -24, rotation: 18, scale: 1.13, ease: "none",
        scrollTrigger: { trigger: ".morph-art", start: "top bottom", end: "bottom top", scrub: 1 }
      });
      gsap.to(".founder-portrait", {
        y: -35, ease: "none",
        scrollTrigger: { trigger: ".founder", start: "top bottom", end: "bottom top", scrub: 1 }
      });
      gsap.to(".contact-orbit", {
        rotate: 360, scale: 1.12, ease: "none",
        scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom top", scrub: 1 }
      });

      gsap.fromTo(".about-values span, .about-values i", { y: 22, opacity: 0, rotate: -8 }, {
        y: 0, opacity: 1, rotate: 0, stagger: .08, ease: "power2.out",
        scrollTrigger: { trigger: ".about-values", start: "top 88%", end: "top 55%", scrub: .7 }
      });
      gsap.fromTo(".founder-copy .eyebrow, .founder-copy h2, .founder-copy>p, .founder-links", {
        y: 38, opacity: 0, rotateX: -5
      }, {
        y: 0, opacity: 1, rotateX: 0, stagger: .09, ease: "power2.out",
        scrollTrigger: { trigger: ".founder-copy", start: "top 82%", end: "top 38%", scrub: .8 }
      });
      gsap.fromTo(".contact h2 em", { xPercent: -12, skewX: -8, opacity: .3 }, {
        xPercent: 0, skewX: 0, opacity: 1, ease: "none",
        scrollTrigger: { trigger: ".contact", start: "top 75%", end: "top 20%", scrub: 1 }
      });

      // A quiet progress line makes the long editorial scroll feel intentional.
      gsap.to(".scroll-progress span", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.15 }
      });

      // Magnetic navigation and action links — subtle, tactile movement on desktop.
      if (window.matchMedia("(pointer: fine) and (hover: hover)").matches) {
        gsap.utils.toArray(".nav a, .nav button, .contact-link, .text-link").forEach((element) => {
          const move = (event) => {
            const bounds = element.getBoundingClientRect();
            const dx = event.clientX - (bounds.left + bounds.width / 2);
            const dy = event.clientY - (bounds.top + bounds.height / 2);
            gsap.to(element, { x: dx * 0.12, y: dy * 0.16, duration: 0.35, ease: "power3.out", overwrite: true });
          };
          const reset = () => gsap.to(element, { x: 0, y: 0, duration: 0.65, ease: "elastic.out(1, 0.45)", overwrite: true });
          element.addEventListener("pointermove", move);
          element.addEventListener("pointerleave", reset);
          element._formaeMagneticCleanup = () => {
            element.removeEventListener("pointermove", move);
            element.removeEventListener("pointerleave", reset);
            gsap.set(element, { clearProps: "transform" });
          };
        });
      }

      // Preserve the original subtle scroll treatment on the hero's top labels.
      gsap.utils.toArray(".hero-topline span").forEach((item) => {
        gsap.fromTo(item, { letterSpacing: ".28em", opacity: .25 }, {
          letterSpacing: ".12em", opacity: 1, ease: "none",
          scrollTrigger: { trigger: item, start: "top 95%", end: "top 65%", scrub: .6 }
        });
      });

      gsap.to(".contact", {
        borderTopLeftRadius: "42px", borderTopRightRadius: "42px",
        scrollTrigger: { trigger: ".contact", start: "top bottom", end: "top top", scrub: 1 }
      });
    });
    return () => {
      gsap.utils.toArray(".nav a, .nav button, .contact-link, .text-link").forEach((element) => element._formaeMagneticCleanup?.());
      ctx.revert();
    };
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return <main id="top" data-form={form || "formae"}>
    {!form && <section className={`form-chooser ${loadingIntro ? "is-loading" : "is-ready"} ${enteringForm ? "is-entering" : ""}`} aria-label="Choose your form">
      {loadingIntro ? <div className="loading-world"><span className="loading-mark">F<span>™</span></span><div className="loading-copy"><p>FORMAE / INDEPENDENT CREATIVE STUDIO</p><h1>{loadingWords[loadingWord]}<i>...</i></h1></div><div className="loading-foot"><span>INITIALISING CREATIVE WORLDS</span><span>00:0{Math.min(3,Math.floor((loadingWord+1)*.6))}</span></div><div className="loading-orbit orbit-one"></div><div className="loading-orbit orbit-two"></div></div> :
      <div className="choose-world">
        <div className="chooser-top"><span>FORMAE™ / CREATIVE WORLDS</span><span>01 — 04</span></div>
        <div className="chooser-intro"><p>AN INDEPENDENT CREATIVE STUDIO</p><h1>Choose your <em>form.</em></h1><span>Four expressions. One creative studio.</span></div>
        <FormUniverse onChoose={chooseForm} />
        <div className="form-labels">
          <button onClick={() => chooseForm("formae")}><small>01 / THE ORIGINAL</small><strong>FORMAE</strong><span>Expressive · Glossy · Unexpected</span></button>
          <button onClick={() => chooseForm("nature")}><small>02 / THE ORGANIC</small><strong>NATURE</strong><span>Organic · Alive · Grounded</span></button>
          <button onClick={() => chooseForm("coffee")}><small>03 / THE WARM</small><strong>COFFEE</strong><span>Warm · Rich · Inviting</span></button>
          <button onClick={() => chooseForm("minimal")}><small>04 / THE QUIET</small><strong>MINIMAL</strong><span>Quiet · Architectural · Refined</span></button>
        </div>
        <div className="chooser-bottom"><span>SELECT A FORM TO ENTER</span><span>IDEAS, MADE VISIBLE.</span></div>
      </div>}
    </section>}
    <div className="scroll-progress" aria-hidden="true"><span /></div>
    <CustomCursor />
    <nav className="nav">
      <a className="wordmark" href="#top" onClick={closeMenu}>FORMAE<span>™</span></a>
      <button className={`menu-toggle ${menuOpen ? "active" : ""}`} onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>
        <span>{menuOpen ? "CLOSE" : "MENU"}</span><i>{menuOpen ? "×" : "＋"}</i>
      </button>
      <div className={`nav-links ${menuOpen ? "open" : ""}`}>
        {[["01", "Work", "#work"], ["02", "Studio", "#studio"], ["03", "About", "#about"], ["04", "Services", "#services"], ["05", "Founder", "#founder"]].map(([n, label, href]) =>
          <a href={href} key={n} onClick={closeMenu}><small>{n}</small>{label}<span>↗</span></a>
        )}
      </div>
      <button className="change-form" onClick={() => { setForm(null); window.scrollTo({ top: 0, behavior: "instant" }); }}>CHANGE FORM ↗</button>
      <a className="nav-contact" href="#contact">LET'S TALK <span>↗</span></a>
    </nav>

    <section className="hero">
      <div className="hero-frame">
        <div className="hero-topline"><span>INDEPENDENT CREATIVE STUDIO</span><span>EST. 2026 · UAE / EVERYWHERE</span></div>
        <SculptureStage theme={form || "formae"} />
        <div className="hero-copy">
          <p className="eyebrow">A LITTLE UNEXPECTED. A LOT OF INTENTION.</p>
          <div className="title-window"><h1>FORMAE<span>™</span></h1></div>
          <p className="hero-subtitle">Ideas, made visible.<br /><span>We shape identities, digital experiences and creative worlds with a point of view.</span></p>
        </div>
        <div className="hero-bottom">
          <span>STRATEGY / IDENTITY / DIGITAL</span>
          <span className="drag-hint">↔ &nbsp; DRAG THE OBJECTS · PLAY A LITTLE</span>
          <a href="#studio">SCROLL TO EXPLORE <b>↓</b></a>
        </div>
        <span className="edge-label edge-left">CREATIVE WITH INTENTION</span>
        <span className="edge-label edge-right">MADE TO MAKE AN IMPRESSION</span>
      </div>
    </section>

    <section className="flow-strip" aria-label="FORMAE creative studio"><div className="flow-track"><span>MAKE IT MATTER ✳</span><span>THINK IN COLOUR ✳</span><span>BREAK THE GRID ✳</span><span>MAKE IT MATTER ✳</span><span>THINK IN COLOUR ✳</span><span>BREAK THE GRID ✳</span></div></section>

    <section className="manifesto section-pad glass-screen" id="studio">
      <div className="manifesto-orbit"><span>F</span></div>
      <div className="manifesto-head reveal"><p className="section-label">01 / THE STUDIO</p><h2>Not here<br /><em>to blend</em><br />in.</h2></div>
      <div className="manifesto-copy reveal"><p>FORMAE is an independent creative studio making brands, campaigns and digital experiences. We help businesses find a clear point of view, then turn it into identity systems, social content and websites people remember.</p><span>BRAND IDENTITY · CAMPAIGNS · DIGITAL</span></div>
    </section>


    <section className="about section-pad glass-screen" id="about">
      <div className="about-heading reveal">
        <p className="section-label">02 / A LITTLE MORE ABOUT US</p>
        <h2>Good ideas.<br /><em>Strong character.</em></h2>
        <p className="about-lede">We work with businesses and founders to shape how they look, sound and show up — from the first impression to the full digital experience.</p>
      </div>
      <div className="about-body">
        <div className="about-note reveal"><span className="about-index">01 — WHAT WE ARE</span><h3>Not another lookalike brand.</h3><p>We find the detail that makes a business itself, then build the visual language around it — from the first sketch to the final screen.</p></div>
        <div className="about-note reveal"><span className="about-index">02 — WHO WE WORK WITH</span><h3>For the ones making moves.</h3><p>We partner with start-ups, small businesses and growing teams that need a stronger identity, clearer communication or a more distinctive online presence.</p></div>
        <div className="about-note reveal"><span className="about-index">03 — HOW WE THINK</span><h3>A reason behind every choice.</h3><p>We ask what needs to be said, what can be left out and what deserves to be impossible to ignore. Then we make every choice earn its place.</p></div>
      </div>
      <div className="about-values"><span>CURIOUS BY NATURE</span><i>✳</i><span>THOUGHTFUL BY DESIGN</span><i>✳</i><span>OPEN TO THE UNEXPECTED</span></div>
    </section>

    <section className="work section-pad glass-screen" id="work">
      <div className="section-heading reveal"><div><p className="section-label">03 / SELECTED WORK</p><h2>Ideas taking<br /><em>their own shape.</em></h2></div><p>Selected independent projects and experiments — each labelled by its actual stage and scope.</p></div>

      <article className="work-card reveal">
        <div className="project-art sovn-art"><div className="sovn-moon"></div><div className="sovn-orbit"></div><span className="sovn-word">SØVN<span>SLEEP</span></span><i>UNDERSTAND · IMPROVE · REST</i><small>01 / DIGITAL PRODUCT</small><b className="sovn-luna">✳</b></div>
        <div className="project-caption"><div><span>INDEPENDENT PROJECT · SLEEP TECHNOLOGY</span><h3>Rest, reimagined.</h3></div><p>A sleep-technology concept exploring sleep tracking, personal insights and Luna, a conversational companion. An independent product exploration — not a client commission.</p></div>
      </article>
      <article className="work-card reveal">
        <div className="project-art morph-art"><div className="morph-shadow"></div><div className="morph-body"><i></i><i></i></div><span className="morph-word">MORPH</span><small>02 / INTERACTIVE 3D PROTOTYPE</small><b>TOUCH · SHAPE · PLAY</b></div>
        <div className="project-caption"><div><span>EXPERIMENTAL INTERACTION · 3D</span><h3>A little form<br />of its own.</h3></div><p>An early browser-based 3D companion prototype exploring a mouldable character, expressive movement and tactile interaction.</p></div>
      </article>
      <article className="work-card reveal">
        <div className="project-art index-art"><div className="index-orbit"></div><span className="index-number">3</span><span className="index-name">IND3X</span><small>03 / VISUAL IDENTITY STUDY</small><b>FORM / FUNCTION / FUTURE</b></div>
        <div className="project-caption"><div><span>IDENTITY EXPLORATION · TECHNOLOGY</span><h3>Designed to<br />stand apart.</h3></div><p>An exploratory identity study built around precision, geometric typography and a technology-led visual language.</p></div>
      </article>
      <p className="work-note">INDEPENDENT PROJECTS · CONCEPTS · PROTOTYPES</p>
    </section>

    <section className="services section-pad glass-screen" id="services">
      <p className="section-label">04 / WHAT WE DO</p>
      <div className="services-content reveal"><h2>Thoughtful creative.<br /><em>Made accessible.</em></h2><p className="services-intro">Small details. Strong point of view. Work that knows what it is.</p>
        <div className="service-list">{services.map(([number, title, description]) =>
          <div className="service-row" key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p><b>↗</b></div>
        )}</div>
      </div>
    </section>

    <section className="founder section-pad glass-screen" id="founder">
      <div className="founder-top"><p className="section-label">05 / THE PERSON BEHIND IT</p><span>INDEPENDENT BY DESIGN</span></div>
      <div className="founder-content reveal">
        <div className="founder-portrait">
          <div className="portrait-fallback">M<span>.</span></div>
          {portraitAvailable && <img src="/manaal.jpg" alt="Manaal Syed, founder of FORMAE" onError={() => setPortraitAvailable(false)} />}
          <span className="portrait-caption">MANAAL SYED · FOUNDER</span>
        </div>
        <div className="founder-copy"><p className="eyebrow">FOUNDER & CREATIVE LEAD</p><h2>Manaal<br /><em>Syed.</em></h2><p>FORMAE is an independent creative studio founded by Manaal Syed — built around curiosity, considered design and the belief that good ideas deserve to be seen.</p><div className="founder-links"><a className="text-link" href="https://manaalsyed.vercel.app/" target="_blank" rel="noreferrer">PERSONAL PORTFOLIO <b>↗</b></a><a className="text-link" href="https://www.linkedin.com/in/manaal-syed2026/" target="_blank" rel="noreferrer">LINKEDIN <b>↗</b></a></div></div>
      </div>
      <div className="founder-foot"><span>FORMAE / FOUNDER-LED</span><span>UAE · WORKING EVERYWHERE</span></div>
    </section>

    <section className="contact section-pad glass-screen" id="contact">
      <div className="contact-orbit"><span>F</span></div>
      <p className="section-label">06 / YOUR TURN</p><h2>Have an idea?<br /><em>Let's give it form.</em></h2>
      <p className="contact-copy">Have a half-formed idea, a clear brief or just a feeling something could be better? Start there.</p>
      <a className="contact-link" href="mailto:manaal.o@icloud.com?subject=FORMAE%20Project%20Enquiry">START A CONVERSATION <span>↗</span></a>
      <footer><a className="wordmark" href="#top">FORMAE<span>™</span></a><span>IDEAS, MADE VISIBLE.</span><a href="#top">BACK TO TOP ↑</a><small>© FORMAE 2026 · MANAAL SYED</small></footer>
    </section>
  </main>;
}

export default App;
