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

function makeSpiralPath(turns = 5.35, phase = 0, startRadius = 10, endRadius = 465) {
  const steps = 620;
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const progress = i / steps;
    const angle = phase + progress * turns * Math.PI * 2;
    const radius = startRadius + progress * (endRadius - startRadius);
    points.push(`${(500 + Math.cos(angle) * radius).toFixed(2)} ${(500 + Math.sin(angle) * radius).toFixed(2)}`);
  }
  return `M ${points[0]} L ${points.slice(1).join(" L ")}`;
}

function SculptureStage() {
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
    const fill = new THREE.PointLight(0xd4c5a8, 42, 18);
    fill.position.set(4, -2, 5);
    scene.add(fill);
    const rim = new THREE.PointLight(0x55c9ef, 38, 15);
    rim.position.set(-4, 1, -2);
    scene.add(rim);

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

    const blobGeo = new THREE.IcosahedronGeometry(1, 5);
    const bp = blobGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(bp, i);
      const wave = 1 + .13 * Math.sin(v.x * 4.8 + v.y * 2.7) * Math.cos(v.z * 4.2) + .045 * Math.sin(v.y * 8);
      v.multiplyScalar(wave);
      bp.setXYZ(i, v.x, v.y, v.z);
    }
    blobGeo.computeVertexNormals();

    const blob = add(blobGeo, material("#42c9f4", .42, .13), [-3.05, .65, .1], 1.08, "stone form");
    blob.rotation.set(.3, .2, -.2);

    const knot = add(new THREE.TorusKnotGeometry(.78, .22, 180, 28, 2, 3), material("#ff55b7", .58, .12), [3.0, .55, -.2], .94, "twisted ribbon");
    knot.rotation.set(.65, .1, .15);

    const ring = add(new THREE.TorusGeometry(.86, .2, 40, 120), material("#a58bff", .78, .1), [-1.45, -1.85, .3], .82, "metal loop");
    ring.rotation.set(1.1, .35, -.35);

    const pebble = add(new THREE.SphereGeometry(.72, 64, 48), material("#ffe36a", .35, .16), [1.45, 1.95, -.7], .48, "floating pebble");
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
    const cube = add(cubeGeo, material("#ff8fd1", .3, .17), [3.65, -1.55, .2], .56, "soft cube");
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
  }, []);

  return <div className="three-stage" ref={mount} aria-label="Interactive 3D sculptures. Move the pointer and drag a sculpture to pull it around." role="img">
    {!ready && <div className="stage-loading">FORM IN PROGRESS</div>}
  </div>;
}

function UniverseStage() {
  const mount = useRef(null);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    } catch {
      host.classList.add("universe-fallback");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setClearColor(0x080808, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x09080e, .018);
    const camera = new THREE.PerspectiveCamera(54, 1, .1, 180);
    camera.position.set(0, 0, 15);
    const world = new THREE.Group();
    scene.add(world);

    scene.add(new THREE.HemisphereLight(0xfff7ff, 0x21152e, 2.1));
    const key = new THREE.PointLight(0xff72c6, 95, 42);
    key.position.set(-7, 5, 8);
    scene.add(key);
    const blue = new THREE.PointLight(0x4cccf3, 110, 48);
    blue.position.set(7, -3, -14);
    scene.add(blue);
    const lavender = new THREE.PointLight(0xa78bfa, 85, 50);
    lavender.position.set(0, 8, -34);
    scene.add(lavender);

    const physical = (color, metalness = .38, roughness = .18) =>
      new THREE.MeshPhysicalMaterial({ color, metalness, roughness, clearcoat: 1, clearcoatRoughness: .12 });
    const pink = physical("#ff72c6", .42, .14);
    const blueMat = physical("#4cccf3", .48, .16);
    const lavenderMat = physical("#a78bfa", .58, .12);
    const yellow = physical("#ffe46b", .28, .2);
    const pearl = physical("#fffefa", .22, .16);
    const objects = [];
    const add = (geometry, material, position, scale, spin = .003) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(...position);
      mesh.scale.setScalar(scale);
      mesh.userData.home = mesh.position.clone();
      mesh.userData.spin = spin;
      world.add(mesh);
      objects.push(mesh);
      return mesh;
    };

    // A field of sculptural forms arranged around a deep, walk-through axis.
    const heroKnot = add(new THREE.TorusKnotGeometry(1.18, .28, 220, 32, 2, 5), pink, [-3.1, 1.1, -2], 1.05, .004);
    heroKnot.rotation.set(.4, .2, .3);
    const heroRing = add(new THREE.TorusGeometry(1.55, .19, 42, 140), blueMat, [3.05, -1.05, -9], 1.05, -.003);
    heroRing.rotation.set(1.1, .25, -.4);
    const heroBlobGeo = new THREE.IcosahedronGeometry(1.35, 5);
    const pos = heroBlobGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      const wave = 1 + .12 * Math.sin(v.x * 3.8 + v.z * 2.2) * Math.cos(v.y * 4.1);
      v.multiplyScalar(wave);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    heroBlobGeo.computeVertexNormals();
    add(heroBlobGeo, lavenderMat, [-2.5, -2.5, -17], 1.05, .0025);
    const softCube = add(new THREE.BoxGeometry(1.8, 1.8, 1.8, 8, 8, 8), yellow, [2.8, 2.3, -24], .86, .003);
    softCube.rotation.set(.4, .3, .2);
    const pearlSphere = add(new THREE.SphereGeometry(1.2, 64, 48), pearl, [-.3, 2.9, -31], .8, -.002);

    // Original FORMAE astronaut sculpture — a polished, interactive-world focal point.
    const astronaut = new THREE.Group();
    astronaut.position.set(3.05, -.12, -1.6);
    astronaut.rotation.set(-.08, -.22, -.12);
    astronaut.scale.setScalar(1.12);
    world.add(astronaut);

    const suit = new THREE.MeshPhysicalMaterial({ color: 0xfffefa, metalness: .24, roughness: .24, clearcoat: 1, clearcoatRoughness: .1 });
    const suitShade = new THREE.MeshPhysicalMaterial({ color: 0xd8d8e7, metalness: .42, roughness: .22, clearcoat: 1 });
    const visorMat = new THREE.MeshPhysicalMaterial({ color: 0x111a31, metalness: .78, roughness: .09, clearcoat: 1, clearcoatRoughness: .04 });
    const pinkDetail = new THREE.MeshStandardMaterial({ color: 0xff72c6, metalness: .52, roughness: .24, emissive: 0x5a173e, emissiveIntensity: .5 });
    const blueDetail = new THREE.MeshStandardMaterial({ color: 0x4cccf3, metalness: .56, roughness: .2, emissive: 0x123e56, emissiveIntensity: .45 });
    const goldDetail = new THREE.MeshStandardMaterial({ color: 0xffe46b, metalness: .65, roughness: .2 });
    const part = (geometry, mat, position, scale = [1,1,1], rotation = [0,0,0]) => {
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(...position);
      mesh.scale.set(...scale);
      mesh.rotation.set(...rotation);
      astronaut.add(mesh);
      return mesh;
    };

    // Backpack and life-support pack.
    part(new THREE.BoxGeometry(.72,.92,.34,4,4,4), suitShade, [0,-.12,-.42], [1,1,1], [.04,0,0]);
    part(new THREE.BoxGeometry(.48,.64,.12), visorMat, [0,-.1,-.64]);
    part(new THREE.BoxGeometry(.16,.72,.12), pinkDetail, [-.31,-.1,-.48]);
    part(new THREE.BoxGeometry(.16,.72,.12), blueDetail, [.31,-.1,-.48]);
    // Body, collar and helmet.
    part(new THREE.CapsuleGeometry(.39,.66,8,20), suit, [0,-.16,0], [1,1,.82]);
    part(new THREE.TorusGeometry(.39,.085,18,64), suitShade, [0,.36,.02], [1,1,.78]);
    part(new THREE.SphereGeometry(.57,48,40), suit, [0,.99,.02], [1,1,.92]);
    part(new THREE.SphereGeometry(.465,48,36), visorMat, [0,.99,.405], [.92,.78,.28]);
    part(new THREE.SphereGeometry(.34,32,24), new THREE.MeshBasicMaterial({color:0x4cccf3,transparent:true,opacity:.14}), [-.1,1.16,.49], [.66,.12,.035]);
    part(new THREE.TorusGeometry(.51,.035,14,64), pinkDetail, [0,.99,.02], [1,1,.92]);
    // Chest instrument panel and tiny status lights.
    part(new THREE.BoxGeometry(.43,.3,.075,3,3,2), suitShade, [0,-.05,.345], [1,1,1], [-.08,0,0]);
    part(new THREE.BoxGeometry(.27,.12,.035), visorMat, [0,-.035,.39]);
    part(new THREE.SphereGeometry(.045,16,12), pinkDetail, [-.12,-.035,.42]);
    part(new THREE.SphereGeometry(.045,16,12), blueDetail, [0,-.035,.42]);
    part(new THREE.SphereGeometry(.045,16,12), goldDetail, [.12,-.035,.42]);
    // Rounded articulated arms and legs.
    part(new THREE.CapsuleGeometry(.145,.62,6,16), suit, [-.53,-.18,.01], [1,1,1], [0,0,-.48]);
    part(new THREE.CapsuleGeometry(.145,.62,6,16), suit, [.53,-.18,.01], [1,1,1], [0,0,.48]);
    part(new THREE.SphereGeometry(.18,24,18), suitShade, [-.78,-.48,.02]);
    part(new THREE.SphereGeometry(.18,24,18), suitShade, [.78,-.48,.02]);
    part(new THREE.CapsuleGeometry(.17,.58,6,16), suit, [-.22,-.91,.02], [1,1,1], [0,0,-.08]);
    part(new THREE.CapsuleGeometry(.17,.58,6,16), suit, [.22,-.91,.02], [1,1,1], [0,0,.08]);
    part(new THREE.BoxGeometry(.42,.2,.48), suitShade, [-.22,-1.34,.12], [1,1,1], [0,0,-.05]);
    part(new THREE.BoxGeometry(.42,.2,.48), suitShade, [.22,-1.34,.12], [1,1,1], [0,0,.05]);
    part(new THREE.TorusGeometry(.18,.035,12,32), blueDetail, [-.22,-1.28,.34], [1,1,.55]);
    part(new THREE.TorusGeometry(.18,.035,12,32), pinkDetail, [.22,-1.28,.34], [1,1,.55]);

    const astronautHalo = new THREE.Mesh(new THREE.TorusGeometry(1.42,.018,12,120), new THREE.MeshBasicMaterial({color:0xa78bfa,transparent:true,opacity:.72}));
    astronautHalo.position.set(0,.05,-.72);
    astronautHalo.rotation.set(.95,.22,.15);
    astronaut.add(astronautHalo);
    const astronautOrbit = new THREE.Mesh(new THREE.TorusGeometry(1.72,.012,10,120), new THREE.MeshBasicMaterial({color:0x4cccf3,transparent:true,opacity:.55}));
    astronautOrbit.position.set(0,.05,-.8);
    astronautOrbit.rotation.set(1.18,-.35,-.2);
    astronaut.add(astronautOrbit);

    for (let i = 0; i < 34; i++) {
      const angle = i * 2.399;
      const z = -3 - i * 1.72;
      const radius = 4.2 + (i % 4) * .72;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * .72;
      const geometry = i % 3 === 0
        ? new THREE.TorusGeometry(.42 + (i % 4) * .08, .09, 16, 48)
        : i % 3 === 1
          ? new THREE.OctahedronGeometry(.48 + (i % 5) * .06, 1)
          : new THREE.IcosahedronGeometry(.42 + (i % 3) * .1, 2);
      const mat = [pink, blueMat, lavenderMat, yellow, pearl][i % 5];
      const item = add(geometry, mat, [x, y, z], 1, (i % 2 ? 1 : -1) * .004);
      item.userData.small = true;
    }

    const rails = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const curve = new THREE.CatmullRomCurve3(Array.from({ length: 100 }, (_, j) => {
        const t = j / 99;
        const a = t * Math.PI * 10 + i * Math.PI * 2 / 3;
        const r = 5.4 + t * 1.5;
        return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -t * 62);
      }));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 360, .035 + i * .012, 8, false), [pink, blueMat, lavenderMat][i]);
      rails.add(tube);
    }
    world.add(rails);

    const starsGeo = new THREE.BufferGeometry();
    const starPositions = new Float32Array(1500 * 3);
    for (let i = 0; i < 1500; i++) {
      starPositions[i * 3] = (Math.random() - .5) * 46;
      starPositions[i * 3 + 1] = (Math.random() - .5) * 34;
      starPositions[i * 3 + 2] = -Math.random() * 82 + 8;
    }
    starsGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xfffefa, size: .035, transparent: true, opacity: .7 }));
    world.add(stars);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hit = new THREE.Vector3();
    const offset = new THREE.Vector3();
    let selected = null;
    let pointerId = null;
    const setPointer = (event) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const down = (event) => {
      setPointer(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(objects.filter(o => !o.userData.small), false);
      if (!hits.length) return;
      selected = hits[0].object;
      pointerId = event.pointerId;
      renderer.domElement.setPointerCapture(pointerId);
      dragPlane.constant = -selected.position.z;
      raycaster.ray.intersectPlane(dragPlane, hit);
      offset.copy(selected.position).sub(hit);
      host.classList.add("is-dragging");
    };
    const move = (event) => {
      setPointer(event);
      if (selected && pointerId === event.pointerId) {
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(dragPlane, hit)) {
          selected.userData.target = new THREE.Vector3(
            THREE.MathUtils.clamp(hit.x + offset.x, -7, 7),
            THREE.MathUtils.clamp(hit.y + offset.y, -5, 5),
            selected.userData.home.z
          );
        }
      }
    };
    const up = () => {
      if (selected) selected.userData.target = selected.userData.home.clone();
      selected = null;
      pointerId = null;
      host.classList.remove("is-dragging");
    };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", up);

    const clock = new THREE.Clock();
    let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      objects.forEach((mesh, i) => {
        const home = mesh.userData.home;
        const target = mesh.userData.target || home;
        mesh.position.lerp(target, .075);
        mesh.rotation.x += mesh.userData.spin;
        mesh.rotation.y += mesh.userData.spin * 1.3;
        if (mesh.userData.small) mesh.position.y += Math.sin(t * .8 + i) * .0015;
      });
      rails.rotation.z = Math.sin(t * .18) * .035;
      stars.rotation.z = t * .002;
      astronaut.position.y = -.12 + Math.sin(t * .72) * .16;
      astronaut.rotation.y = -.22 + Math.sin(t * .28) * .13;
      astronaut.rotation.z = -.12 + Math.sin(t * .5) * .055;
      astronautHalo.rotation.z = t * .12;
      astronautOrbit.rotation.z = -t * .09;
      camera.position.x += (pointer.x * .55 - camera.position.x) * .018;
      camera.position.y += (pointer.y * .34 - camera.position.y) * .018;
      camera.lookAt(0, 0, camera.position.z - 12);
      renderer.render(scene, camera);
    };

    const resize = () => {
      const width = Math.max(host.clientWidth, 1);
      const height = Math.max(host.clientHeight, 1);
      camera.aspect = width / height;
      camera.fov = width < 700 ? 64 : 54;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    animate();

    const travel = gsap.timeline({
      scrollTrigger: {
        trigger: host.closest(".universe-section"),
        start: "top top",
        end: "+=230%",
        scrub: 1.15,
        pin: true,
        anticipatePin: 1
      }
    });
    travel.to(camera.position, { z: -31, ease: "none" }, 0);
    travel.to(world.rotation, { z: Math.PI * 1.7, y: Math.PI * 1.15, ease: "none" }, 0);
    travel.to(world.position, { y: -1.4, ease: "none" }, 0);
    travel.to(".universe-copy", { yPercent: -115, opacity: 0, ease: "none" }, .08);
    travel.fromTo(".universe-end", { opacity: 0, scale: .7 }, { opacity: 1, scale: 1.15, ease: "none" }, .68);

    return () => {
      travel.scrollTrigger?.kill();
      travel.kill();
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("pointercancel", up);
      scene.traverse((item) => {
        if (item.geometry) item.geometry.dispose();
        if (item.material) {
          if (Array.isArray(item.material)) item.material.forEach(m => m.dispose());
          else item.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className="universe-canvas" ref={mount} aria-label="Interactive 3D FORMAE world. Drag the large sculptures." role="img" />;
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

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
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
      const passageMotion = gsap.timeline({
        scrollTrigger: {
          trigger: ".spiral-passage",
          start: "top top",
          end: "+=230%",
          scrub: 1,
          pin: ".spiral-viewport",
          anticipatePin: 1
        }
      });
      passageMotion.fromTo(".spiral-artwork", {
        scale: .34, rotation: -18, z: -520, opacity: .8
      }, {
        scale: 4.6, rotation: 92, z: 360, opacity: 1, ease: "none"
      }, 0);
      passageMotion.fromTo(".spiral-ribbon", {
        strokeDashoffset: 0, rotate: -12
      }, {
        strokeDashoffset: -520, rotate: 28, ease: "none"
      }, 0);
      passageMotion.fromTo(".spiral-copy", {
        y: 55, opacity: 0, scale: .92
      }, {
        y: -85, opacity: 1, scale: .82, ease: "none"
      }, .08);
      passageMotion.to(".spiral-copy", { opacity: 0, ease: "none" }, .58);
      passageMotion.to(".spiral-exit", { opacity: 1, ease: "none" }, .66);
      passageMotion.to(".spiral-artwork", { opacity: .08, ease: "none" }, .78);

      gsap.utils.toArray(".project-art").forEach((element, index) => {
        gsap.fromTo(element, { scale: .9, rotate: index ? 5 : -4 }, {
          scale: 1, rotate: 0, ease: "none",
          scrollTrigger: { trigger: element, start: "top 95%", end: "top 25%", scrub: 1 }
        });
      });
      gsap.utils.toArray(".kinetic-line span").forEach((element, index) => {
        gsap.fromTo(element, { yPercent: 110, rotate: index % 2 ? 5 : -5 }, {
          yPercent: 0, rotate: 0, ease: "none",
          scrollTrigger: { trigger: ".kinetic-statement", start: "top 82%", end: "center 48%", scrub: .8 }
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

      // Extra scroll choreography: let the artwork move in layers, not as flat cards.
      gsap.utils.toArray(".work-card").forEach((card, index) => {
        const art = card.querySelector(".project-art");
        const caption = card.querySelector(".project-caption");
        const layers = art?.querySelectorAll(":scope > *");
        if (art) {
          gsap.fromTo(art, { rotateY: index % 2 ? 7 : -7, transformPerspective: 1100 }, {
            rotateY: 0, ease: "none",
            scrollTrigger: { trigger: card, start: "top 88%", end: "top 25%", scrub: 1 }
          });
        }
        if (layers?.length) {
          gsap.fromTo(layers, { y: (i) => (i % 2 ? 48 : -34), rotate: (i) => (i % 2 ? 8 : -6) }, {
            y: 0, rotate: 0, ease: "none", stagger: .025,
            scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: 1.25 }
          });
        }
        if (caption) {
          gsap.fromTo(caption, { x: index % 2 ? 55 : -55, opacity: .45 }, {
            x: 0, opacity: 1, ease: "none",
            scrollTrigger: { trigger: caption, start: "top 92%", end: "top 55%", scrub: .8 }
          });
        }
      });

      // Services arrive one by one with a little overshoot.
      gsap.fromTo(".service-row", { y: 70, rotateX: -12, transformPerspective: 900, opacity: .2 }, {
        y: 0, rotateX: 0, opacity: 1, ease: "power3.out", stagger: .12,
        scrollTrigger: { trigger: ".service-list", start: "top 82%", end: "bottom 65%", scrub: .8 }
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

      // Pin the oversized statement briefly so it becomes a scroll-led scene.
      if (window.innerWidth > 760 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        const statement = gsap.timeline({
          scrollTrigger: {
            trigger: ".kinetic-statement",
            start: "top top",
            end: "+=105%",
            scrub: 1,
            pin: true,
            anticipatePin: 1
          }
        });
        statement
          .fromTo(".kinetic-line:first-of-type", { xPercent: -12, scale: .82, opacity: .55 }, { xPercent: 0, scale: 1, opacity: 1, ease: "none" }, 0)
          .fromTo(".kinetic-line.outline-line", { xPercent: 14, scale: .86, opacity: .45 }, { xPercent: 0, scale: 1, opacity: 1, ease: "none" }, 0)
          .fromTo(".kinetic-orb", { rotation: -100, scale: .4, opacity: .25 }, { rotation: 250, scale: 1.25, opacity: 1, ease: "none" }, 0)
          .fromTo(".kinetic-foot", { y: 45, opacity: 0 }, { y: 0, opacity: 1, ease: "none" }, .25);
      }

      // Deeper editorial scroll choreography
      gsap.utils.toArray(".project-art").forEach((element, index) => {
        gsap.fromTo(element,
          { clipPath: "inset(12% 8% 12% 8% round 2px)", y: 90, scale: .92 },
          { clipPath: "inset(0% 0% 0% 0% round 2px)", y: 0, scale: 1, ease: "none",
            scrollTrigger: { trigger: element, start: "top 92%", end: "top 34%", scrub: 1.1 } }
        );
        gsap.to(element.querySelectorAll(".sovn-word, .morph-word, .index-name"), {
          y: index % 2 ? -34 : 34, ease: "none",
          scrollTrigger: { trigger: element, start: "top bottom", end: "bottom top", scrub: 1.2 }
        });
      });
      gsap.utils.toArray(".section-heading h2, .about-heading h2, .founder-copy h2, .contact h2").forEach((heading) => {
        gsap.fromTo(heading, { y: 70, skewY: 4, transformOrigin: "left bottom" }, {
          y: 0, skewY: 0, ease: "none",
          scrollTrigger: { trigger: heading, start: "top 92%", end: "top 48%", scrub: .85 }
        });
      });
      gsap.utils.toArray(".about-values span, .founder-foot span, .hero-topline span").forEach((item) => {
        gsap.fromTo(item, { letterSpacing: ".28em", opacity: .25 }, {
          letterSpacing: ".12em", opacity: 1, ease: "none",
          scrollTrigger: { trigger: item, start: "top 95%", end: "top 65%", scrub: .6 }
        });
      });
      gsap.utils.toArray(".manifesto, .about, .work, .services, .founder").forEach((section) => {
        const art = section.querySelector(".manifesto-orbit, .about-values, .project-art, .founder-portrait");
        if (art) gsap.fromTo(art, { y: 70 }, { y: -45, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 1.2 } });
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

  return <main id="top">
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
      <a className="nav-contact" href="#contact">LET'S TALK <span>↗</span></a>
    </nav>

    <section className="hero">
      <div className="hero-frame">
        <div className="hero-topline"><span>INDEPENDENT CREATIVE STUDIO</span><span>EST. 2026 · UAE / EVERYWHERE</span></div>
        <SculptureStage />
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
    <section className="universe-section" id="experience" aria-label="Explore the FORMAE creative universe">
      <div className="universe-topline"><span>01 / ENTER THE FORMAE UNIVERSE</span><span>MOVE · DRAG · SCROLL</span></div>
      <UniverseStage />
      <div className="universe-copy">
        <p>MISSION 001 / CREATIVE EXPLORATION</p>
        <h2>Out of the<br /><em>ordinary.</em></h2>
        <span>SCROLL TO FLY THROUGH THE FORMAE UNIVERSE.</span>
      </div>
      <div className="astronaut-caption" aria-hidden="true"><span>FORMAE SPACE PROGRAM</span><b>01</b><i>IDEAS WITHOUT GRAVITY</i></div>
      <div className="universe-end"><span>THINK BEYOND THE FRAME</span><b>✳</b><span>THEN MAKE IT REAL.</span></div>
      <div className="universe-bottom"><span>FORMAE™ / CREATIVE STUDIO</span><span>KEEP EXPLORING ↓</span></div>
    </section>

    <section className="manifesto section-pad" id="studio">
      <div className="manifesto-orbit"><span>F</span></div>
      <div className="manifesto-head reveal"><p className="section-label">01 / THE STUDIO</p><h2>Not here<br /><em>to blend</em><br />in.</h2></div>
      <div className="manifesto-copy reveal"><p>FORMAE is an independent creative studio making brands, campaigns and digital experiences. We help businesses find a clear point of view, then turn it into identity systems, social content and websites people remember.</p><span>BRAND IDENTITY · CAMPAIGNS · DIGITAL</span></div>
    </section>


    <section className="spiral-passage" id="passage" aria-label="A continuous three-colour spiral transition">
      <div className="spiral-head">
        <p className="section-label">A DIFFERENT WAY THROUGH</p>
        <span>SCROLL TO ENTER ↓</span>
      </div>
      <div className="spiral-viewport">
        <svg className="spiral-artwork" viewBox="0 0 1000 1000" aria-hidden="true">
          <defs>
            <linearGradient id="formaPink" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#ff72c6"/><stop offset="52%" stopColor="#f9a5d9"/><stop offset="100%" stopColor="#a78bfa"/></linearGradient>
            <linearGradient id="formaBlue" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stopColor="#4cccf3"/><stop offset="52%" stopColor="#a78bfa"/><stop offset="100%" stopColor="#ff72c6"/></linearGradient>
            <linearGradient id="formaLavender" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#a78bfa"/><stop offset="48%" stopColor="#ff72c6"/><stop offset="100%" stopColor="#4cccf3"/></linearGradient>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path className="spiral-ribbon ribbon-one" d={makeSpiralPath(5.35, -.28)} stroke="url(#formaPink)"/>
            <path className="spiral-ribbon ribbon-two" d={makeSpiralPath(5.35, 1.82, 14, 462)} stroke="url(#formaBlue)"/>
            <path className="spiral-ribbon ribbon-three" d={makeSpiralPath(5.35, 3.92, 18, 454)} stroke="url(#formaLavender)"/>
          </g>
          <circle className="spiral-centre" cx="500" cy="500" r="12"/>
        </svg>
        <div className="spiral-copy">
          <span>02 / THE IN-BETWEEN</span>
          <h2>Go beyond<br /><em>the obvious.</em></h2>
          <p>Follow the thought. Find the unexpected.</p>
        </div>
        <div className="spiral-exit" aria-hidden="true"/>
      </div>
      <div className="spiral-foot"><span>IDEAS ARE NEVER ONE-DIMENSIONAL</span><span>KEEP GOING ↘</span></div>
    </section>

    <section className="kinetic-statement" aria-label="Our approach">
      <div className="kinetic-orb" aria-hidden="true">✳</div>
      <p className="section-label">A POINT OF VIEW, IN MOTION</p>
      <div className="kinetic-line"><span>MAKE</span><i>✳</i><span>ROOM</span></div>
      <div className="kinetic-line outline-line"><span>FOR</span><i>✳</i><span>THE</span><span>UNEXPECTED.</span></div>
      <p className="kinetic-foot">IF IT COULD BELONG TO ANYONE, START AGAIN.</p>
    </section>


    <section className="about section-pad" id="about">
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

    <section className="work section-pad" id="work">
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

    <section className="services section-pad" id="services">
      <p className="section-label">04 / WHAT WE DO</p>
      <div className="services-content reveal"><h2>Thoughtful creative.<br /><em>Made accessible.</em></h2><p className="services-intro">Small details. Strong point of view. Work that knows what it is.</p>
        <div className="service-list">{services.map(([number, title, description]) =>
          <div className="service-row" key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p><b>↗</b></div>
        )}</div>
      </div>
    </section>

    <section className="founder section-pad" id="founder">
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

    <section className="contact section-pad" id="contact">
      <div className="contact-orbit"><span>F</span></div>
      <p className="section-label">06 / YOUR TURN</p><h2>Have an idea?<br /><em>Let's give it form.</em></h2>
      <p className="contact-copy">Have a half-formed idea, a clear brief or just a feeling something could be better? Start there.</p>
      <a className="contact-link" href="mailto:manaal.o@icloud.com?subject=FORMAE%20Project%20Enquiry">START A CONVERSATION <span>↗</span></a>
      <footer><a className="wordmark" href="#top">FORMAE<span>™</span></a><span>IDEAS, MADE VISIBLE.</span><a href="#top">BACK TO TOP ↑</a><small>© FORMAE 2026 · MANAAL SYED</small></footer>
    </section>
  </main>;
}

export default App;
