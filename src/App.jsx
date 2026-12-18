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

function SculptureStage() {
  const mount = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      host.classList.add("webgl-fallback");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, host.clientWidth / host.clientHeight, .1, 100);
    camera.position.set(0, 0, 10);
    scene.add(new THREE.HemisphereLight(0xfff5df, 0x494638, 2.1));
    const key = new THREE.DirectionalLight(0xfff4df, 3.1);
    key.position.set(-4, 6, 7); scene.add(key);
    const rim = new THREE.PointLight(0xb6a991, 35, 18);
    rim.position.set(4, -2, 4); scene.add(rim);

    const mat = (color, metalness = .12, roughness = .28) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: .65, clearcoatRoughness: .2 });
    const group = new THREE.Group(); scene.add(group);
    const items = [];
    const add = (geometry, material, position, scale = [1,1,1], name = "shape") => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position); mesh.scale.set(...scale); mesh.userData.base = mesh.position.clone(); mesh.userData.name = name;
      mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh); items.push(mesh); return mesh;
    };

    const blobGeo = new THREE.IcosahedronGeometry(1, 5);
    const pos = blobGeo.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos,i);
      const wobble = 1 + .12*Math.sin(v.x*5+v.y*3)*Math.cos(v.z*4) + .055*Math.sin(v.y*8+v.z*3);
      v.multiplyScalar(wobble); pos.setXYZ(i,v.x,v.y,v.z);
    }
    blobGeo.computeVertexNormals();
    const blob = add(blobGeo, mat("#b6a991", .22, .24), [-2.6,.45,.15], [1.12,1.12,1.12], "soft form");
    const torus = add(new THREE.TorusKnotGeometry(.72,.23,180,24,2,3), mat("#777c69", .56, .22), [2.45,.4,-.2], [.88,.88,.88], "twist");
    const knot = add(new THREE.TorusGeometry(.76,.22,32,100), mat("#d4c8b2", .72, .2), [.1,-1.2,.15], [1.05,.78,.55], "loop");
    const sphere = add(new THREE.SphereGeometry(.72,64,48), mat("#8c806c", .18, .2), [-.15,1.65,-.5], [.65,.65,.65], "pebble");
    const cubeGeo = new THREE.BoxGeometry(1.2,1.2,1.2,8,8,8);
    const cubePos = cubeGeo.attributes.position;
    for(let i=0;i<cubePos.count;i++){const v=new THREE.Vector3().fromBufferAttribute(cubePos,i);v.x*=.94+Math.abs(v.y)*.08;v.y*=.94+Math.abs(v.z)*.08;v.z*=.94+Math.abs(v.x)*.08;cubePos.setXYZ(i,v.x,v.y,v.z);}
    cubeGeo.computeVertexNormals();
    const cube = add(cubeGeo, mat("#d5cfc1", .12, .32), [3.1,-1.25,.1], [.72,.72,.72], "soft cube");

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0,0,1),0);
    const hitPoint = new THREE.Vector3();
    let selected = null, offset = new THREE.Vector3(), pointerDown = false;
    const setPointer = e => { const r=renderer.domElement.getBoundingClientRect(); pointer.x=((e.clientX-r.left)/r.width)*2-1; pointer.y=-((e.clientY-r.top)/r.height)*2+1; };
    const down = e => {
      setPointer(e); raycaster.setFromCamera(pointer,camera);
      const hits=raycaster.intersectObjects(items,false);
      if(!hits.length) return;
      selected=hits[0].object; pointerDown=true; renderer.domElement.setPointerCapture(e.pointerId);
      plane.constant=-selected.position.z; raycaster.ray.intersectPlane(plane,hitPoint); offset.copy(selected.position).sub(hitPoint);
      renderer.domElement.style.cursor="grabbing";
    };
    const move = e => {
      setPointer(e);
      if(pointerDown && selected){raycaster.setFromCamera(pointer,camera);if(raycaster.ray.intersectPlane(plane,hitPoint)){selected.position.x=THREE.MathUtils.clamp(hitPoint.x+offset.x,-4.1,4.1);selected.position.y=THREE.MathUtils.clamp(hitPoint.y+offset.y,-2.5,2.5);selected.rotation.z += (e.movementX||0)*.002;}}
      else {raycaster.setFromCamera(pointer,camera);renderer.domElement.style.cursor=raycaster.intersectObjects(items,false).length?"grab":"default";}
    };
    const up = () => {pointerDown=false;selected=null;renderer.domElement.style.cursor="grab";};
    renderer.domElement.addEventListener("pointerdown",down);
    renderer.domElement.addEventListener("pointermove",move);
    renderer.domElement.addEventListener("pointerup",up);
    renderer.domElement.addEventListener("pointercancel",up);
    const clock=new THREE.Clock();
    let frame=0;
    const animate=()=>{
      frame=requestAnimationFrame(animate);
      const t=clock.getElapsedTime();
      items.forEach((m,i)=>{
        if(m!==selected){m.position.y=m.userData.base.y+Math.sin(t*.75+i*1.7)*.12;m.rotation.x=Math.sin(t*.34+i)*.12;m.rotation.y+=.0025+(i*.0003);}
      });
      renderer.render(scene,camera);
    };
    animate(); setReady(true);
    const resize=()=>{
      const w=host.clientWidth,h=host.clientHeight;
      camera.aspect=w/h; camera.position.z=w<600?12:10; camera.updateProjectionMatrix(); renderer.setSize(w,h);
    };
    const observer=new ResizeObserver(resize); observer.observe(host);
    return ()=>{
      cancelAnimationFrame(frame); observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown",down);renderer.domElement.removeEventListener("pointermove",move);renderer.domElement.removeEventListener("pointerup",up);renderer.domElement.removeEventListener("pointercancel",up);
      scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});
      renderer.dispose();renderer.domElement.remove();
    };
  }, []);

  return <div className="sculpture-stage" ref={mount} aria-label="Interactive three-dimensional sculptures. Drag an object to move it." role="img"><div className="stage-caption">A LITTLE ROOM TO PLAY <span>↗</span></div>{!ready && <div className="stage-loading">FORM IN PROGRESS</div>}</div>;
}

function ExperimentalNav() {
  const [open,setOpen]=useState(false);
  const close=()=>setOpen(false);
  return <>
    <nav className="nav">
      <a className="wordmark" href="#top" onClick={close}>FORMAE<span>®</span></a>
      <button className={`nav-trigger ${open?"active":""}`} onClick={()=>setOpen(!open)} aria-expanded={open} aria-label={open?"Close navigation":"Open navigation"}>
        <span>{open?"CLOSE":"EXPLORE"}</span><i>{open?"×":"＋"}</i>
      </button>
      <a className="nav-contact" href="#contact">LET'S TALK <span>↗</span></a>
    </nav>
    <div className={`nav-overlay ${open?"visible":""}`} aria-hidden={!open}>
      <div className="nav-overlay-inner">
        <p>WHERE TO?</p>
        {[["01","Work","#work"],["02","Studio","#studio"],["03","Services","#services"],["04","Contact","#contact"]].map(([n,t,h])=><a href={h} key={n} onClick={close}><small>{n}</small>{t}<span>↗</span></a>)}
        <span className="overlay-note">IDEAS, MADE VISIBLE.</span>
      </div>
    </div>
  </>;
}

function App() {
  useEffect(()=>{
    const ctx=gsap.context(()=>{
      gsap.from(".hero-kicker",{y:18,opacity:0,duration:.8,ease:"power3.out",delay:.15});
      gsap.from(".hero-title",{yPercent:115,opacity:0,duration:1.15,ease:"power4.out",delay:.22});
      gsap.from(".hero-intro",{y:24,opacity:0,duration:.9,ease:"power3.out",delay:.55});
      gsap.utils.toArray(".reveal").forEach(el=>gsap.from(el,{y:55,opacity:0,duration:1,ease:"power3.out",scrollTrigger:{trigger:el,start:"top 84%",once:true}}));
      gsap.to(".manifesto-mark",{rotate:180,scrollTrigger:{trigger:".manifesto",start:"top bottom",end:"bottom top",scrub:1}});
      gsap.to(".work-stamp",{y:-90,rotate:-12,scrollTrigger:{trigger:".work",start:"top bottom",end:"bottom top",scrub:1}});
      gsap.to(".closing-orbit",{rotate:360,scrollTrigger:{trigger:".contact",start:"top bottom",end:"bottom top",scrub:1}});
    });
    return ()=>ctx.revert();
  },[]);

  return <main id="top">
    <ExperimentalNav/>
    <section className="hero">
      <div className="hero-meta"><span className="hero-kicker">INDEPENDENT CREATIVE STUDIO</span><span>EST. 2026 · EVERYWHERE</span></div>
      <div className="hero-layout">
        <div className="hero-copy">
          <p className="eyebrow">GOOD IDEAS DESERVE TO TAKE SHAPE.</p>
          <div className="title-mask"><h1 className="hero-title">FORMAE<span>®</span></h1></div>
          <p className="hero-intro">Ideas, made visible.<br/><span>We shape identities, digital experiences and creative worlds with a point of view.</span></p>
          <a className="text-link" href="#work">DISCOVER THE WORK <b>↘</b></a>
        </div>
        <SculptureStage/>
      </div>
      <div className="hero-foot"><span>STRATEGY / IDENTITY / DIGITAL</span><span>DRAG THE FORMS. SEE WHAT HAPPENS.</span><span>01 — 06</span></div>
      <div className="hero-side-note">CREATIVE WITH INTENTION · MADE TO MAKE AN IMPRESSION</div>
    </section>

    <section className="manifesto section-pad" id="studio">
      <div className="manifesto-top"><p className="section-label">01 / THE STUDIO</p><span className="manifesto-mark">✳</span></div>
      <div className="manifesto-main reveal"><h2>Good work starts<br/>with a <em>different</em><br/>point of view.</h2><p>We believe the best creative work lives where clear thinking meets curiosity. We bring ideas into focus through thoughtful design, distinctive identities and digital experiences that feel considered from the first detail to the last.</p></div>
      <div className="manifesto-foot"><span>THOUGHTFUL BY DESIGN</span><span>CURIOUS BY NATURE</span></div>
    </section>

    <section className="work section-pad" id="work">
      <div className="section-heading reveal"><div><p className="section-label">02 / SELECTED WORK</p><h2>Ideas taking<br/><em>their own shape.</em></h2></div><p className="work-intro">A selection of concepts, experiments and visual directions from the FORMAE studio.</p></div>
      <article className="project project-sable reveal">
        <div className="project-visual sable-visual"><div className="sable-orbit"></div><div className="sable-word">SABLE<sup>®</sup></div><p>THE ART OF SLOW LIVING</p><span className="project-index">01 / IDENTITY STUDY</span></div>
        <div className="project-caption"><div><span>CONCEPT PROJECT · HOSPITALITY</span><h3>A softer kind<br/>of everyday.</h3></div><p>An identity exploration built around quiet confidence, tactile details and a slower rhythm.</p></div>
      </article>
      <article className="project project-form reveal">
        <div className="project-visual form-visual"><div className="form-sculpture">F</div><span className="form-vertical">FORM FOLLOWS FEELING</span><span className="form-number">Nº 001</span></div>
        <div className="project-caption"><div><span>CREATIVE EXPERIMENT · ART DIRECTION</span><h3>Shape a feeling.</h3></div><p>A study in material, movement and the expressive potential of a single letterform.</p></div>
      </article>
      <p className="work-footnote">CONCEPT WORK IS CLEARLY LABELLED. MORE IS COMING INTO FORM.</p>
      <div className="work-stamp">F<span>®</span></div>
    </section>

    <section className="services section-pad" id="services">
      <p className="section-label">03 / WHAT WE DO</p>
      <div className="services-main reveal"><h2>Creative, with<br/><em>purpose.</em></h2><p className="services-intro">From the first spark to the final detail, we help ideas find their clearest expression.</p>
        <div className="service-list">{services.map(([n,t,d])=><div className="service-row" key={n}><span>{n}</span><h3>{t}</h3><p>{d}</p><b>↗</b></div>)}</div>
      </div>
    </section>

    <section className="founder section-pad" id="founder">
      <div className="founder-label"><p className="section-label">04 / THE PERSON BEHIND IT</p><span>INDEPENDENT BY DESIGN</span></div>
      <div className="founder-content reveal"><div className="founder-monogram">M<span>.</span></div><div className="founder-copy"><p className="eyebrow">FOUNDER & CREATIVE LEAD</p><h2>Manaal<br/><em>Syed.</em></h2><p>FORMAE is an independent creative studio founded by Manaal Syed — built around curiosity, considered design and the belief that good ideas deserve to be seen.</p><a className="text-link" href="https://manaalsyed.vercel.app/" target="_blank" rel="noreferrer">EXPLORE MANAAL'S PORTFOLIO <b>↗</b></a></div></div>
      <div className="founder-foot"><span>FORMAE / FOUNDER-LED</span><span>UAE · WORKING EVERYWHERE</span></div>
    </section>

    <section className="contact section-pad" id="contact">
      <div className="closing-orbit"><span>F</span></div>
      <p className="section-label">05 / YOUR TURN</p><h2>Have an idea?<br/><em>Let's give it form.</em></h2>
      <p className="contact-copy">Tell us what you're imagining. We'll take it from there.</p>
      <a className="contact-link" href="mailto:manaal.o@icloud.com?subject=FORMAE%20Project%20Enquiry">START A CONVERSATION <span>↗</span></a>
      <footer><a className="wordmark" href="#top">FORMAE<span>®</span></a><span>IDEAS, MADE VISIBLE.</span><a href="#top">BACK TO TOP ↑</a><small>© FORMAE 2026 · MANAAL SYED</small></footer>
    </section>
  </main>;
}
export default App;
