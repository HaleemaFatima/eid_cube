import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function App() {
  const mountRef  = useRef(null);
  const clickedRef = useRef(false);
  const [showText, setShowText] = useState(false);
  const [hinted,   setHinted]   = useState(true);

  useEffect(() => {
    // ── Renderer ───────────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    mountRef.current.appendChild(renderer.domElement);

    // ── Scene ──────────────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#080b0a");
    scene.fog = new THREE.Fog("#080b0a", 14, 32);

    // ── Camera ─────────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.5, 6.5);
    camera.lookAt(0, 0, 0);

    // ── Lights ─────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.5));
    const dir = new THREE.DirectionalLight(0x00d2be, 2);
    dir.position.set(5, 8, 5);
    dir.castShadow = true;
    scene.add(dir);
    const rim = new THREE.PointLight(0x00d2be, 1.5, 18);
    rim.position.set(-4, 3, -2);
    scene.add(rim);

    // ── Ground ─────────────────────────────────────────────────────
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x050e0c })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.8;
    ground.receiveShadow = true;
    scene.add(ground);

    // ── Stars ──────────────────────────────────────────────────────
    const sGeo = new THREE.BufferGeometry();
    const sArr = new Float32Array(1800);
    for (let i = 0; i < 1800; i++) sArr[i] = (Math.random() - 0.5) * 50;
    sGeo.setAttribute("position", new THREE.BufferAttribute(sArr, 3));
    scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.055 })));

    // ── Floating teal particles ────────────────────────────────────
    const pCount = 70;
    const pGeo   = new THREE.BufferGeometry();
    const pArr   = new Float32Array(pCount * 3);
    const pVy    = [];
    for (let i = 0; i < pCount; i++) {
      pArr[i*3]   = (Math.random()-0.5)*14;
      pArr[i*3+1] = (Math.random()-0.5)*6;
      pArr[i*3+2] = (Math.random()-0.5)*8;
      pVy.push(0.003 + Math.random()*0.004);
    }
    pGeo.setAttribute("position", new THREE.BufferAttribute(pArr, 3));
    scene.add(new THREE.Points(pGeo, new THREE.PointsMaterial({
      color: 0x00d2be, size: 0.08, transparent: true, opacity: 0.55
    })));

    // ── CUBE: 4×4×4 grid of bricks ────────────────────────────────
    const GRID = 4, CELL = 0.48, STEP = CELL + 0.02;
    const HALF = ((GRID - 1) * STEP) / 2;

    const cubeGroup = new THREE.Group();
    scene.add(cubeGroup);

    const bricks = [];
    for (let x = 0; x < GRID; x++) {
      for (let y = 0; y < GRID; y++) {
        for (let z = 0; z < GRID; z++) {
          const geo  = new THREE.BoxGeometry(CELL, CELL, CELL);
          const mat  = new THREE.MeshStandardMaterial({
            color: 0x0f2a26,
            emissive: 0x00d2be,
            emissiveIntensity: 0.15,
            roughness: 0.2,
            metalness: 0.15,
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = true;
          const px = x*STEP - HALF;
          const py = y*STEP - HALF;
          const pz = z*STEP - HALF;
          mesh.position.set(px, py, pz);

          // teal edge lines
          mesh.add(new THREE.LineSegments(
            new THREE.EdgesGeometry(geo),
            new THREE.LineBasicMaterial({ color: 0x00d2be, transparent: true, opacity: 0.35 })
          ));

          cubeGroup.add(mesh);

          // Each brick gets a blast direction away from cube centre
          const blastDir = new THREE.Vector3(
            px + (Math.random()-0.5)*0.4,
            py + (Math.random()-0.5)*0.4 + 0.5,
            pz + (Math.random()-0.5)*0.4
          ).normalize().multiplyScalar(0.07 + Math.random()*0.09);

          bricks.push({
            mesh, mat,
            vel: blastDir,
            rot: new THREE.Vector3(
              (Math.random()-0.5)*0.14,
              (Math.random()-0.5)*0.14,
              (Math.random()-0.5)*0.14
            ),
            opacity: 1,
          });
        }
      }
    }

    // Pulsing ring hint below cube
    const ringMat = new THREE.MeshBasicMaterial({ color:0x00d2be, transparent:true, opacity:0.22, side:THREE.DoubleSide });
    const ring    = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.38, 48), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -1.05;
    cubeGroup.add(ring);

    // ── VOXEL TEXT: EID MUBARAK ────────────────────────────────────
    const LETTERS = {
      E:{ w:3, c:[[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[0,2],[2,0],[2,1],[2,2],[4,1],[4,2]] },
      I:{ w:1, c:[[0,0],[1,0],[2,0],[3,0],[4,0]] },
      D:{ w:3, c:[[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[1,2],[2,2],[3,2],[4,1]] },
      " ":{ w:1, c:[] },
      M:{ w:4, c:[[0,0],[1,0],[2,0],[3,0],[4,0],[1,1],[0,2],[2,2],[3,2],[4,2],[1,3]] },
      U:{ w:3, c:[[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[4,2],[0,2],[1,2],[2,2],[3,2]] },
      B:{ w:3, c:[[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[2,1],[4,1],[0,2],[1,2],[3,2],[4,2]] },
      A:{ w:3, c:[[1,0],[0,1],[2,1],[0,2],[1,2],[2,2],[3,2],[4,2],[0,3]] },
      R:{ w:3, c:[[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[2,1],[0,2],[1,2],[3,2],[4,2]] },
      K:{ w:3, c:[[0,0],[1,0],[2,0],[3,0],[4,0],[2,1],[1,2],[3,2],[4,2]] },
    };

    const textGroup = new THREE.Group();
    textGroup.visible = false;
    scene.add(textGroup);

    const goldMats = [];
    const S = 0.17, G = 0.035, CS = S + G;
    let curX = 0;

    for (const ch of "EID MUBARAK") {
      const def = LETTERS[ch];
      if (!def) { curX += CS*2; continue; }
      for (const [row, col] of def.c) {
        const m = new THREE.MeshStandardMaterial({
          color: 0xf5c842, emissive: 0xff8c00, emissiveIntensity: 0,
          roughness: 0.08, metalness: 0.55,
          transparent: true, opacity: 0,
        });
        goldMats.push(m);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(S, S, S*0.65), m);
        mesh.position.set(curX + col*CS, -(row-2)*CS, 0);
        textGroup.add(mesh);
      }
      curX += (def.w + 1) * CS;
    }
    textGroup.position.set(-(curX - CS) / 2, 0.1, 0);
    textGroup.scale.set(0.01, 0.01, 0.01);

    // ── State ──────────────────────────────────────────────────────
    let shatterT  = 0;
    let textT     = 0;
    let revealText = false;

    // ── Click — fires on ANY click on the canvas ───────────────────
    function handleClick() {
      if (clickedRef.current) return;
      clickedRef.current = true;

      // Remove ring
      cubeGroup.remove(ring);
      setHinted(false);

      // After short delay show text
      setTimeout(() => {
        textGroup.visible = true;
        revealText = true;
      }, 380);

      setTimeout(() => setShowText(true), 1150);
    }

    renderer.domElement.addEventListener("click", handleClick);

    // ── Easing ─────────────────────────────────────────────────────
    const easeElastic = t => {
      if (t <= 0 || t >= 1) return t;
      return Math.pow(2, -10*t) * Math.sin((t*10 - 0.75) * (2*Math.PI/3)) + 1;
    };

    // ── Animation loop ─────────────────────────────────────────────
    let animId;
    let last = performance.now();

    function animate() {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt  = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = now * 0.001;

      // Particles drift upward
      for (let i = 0; i < pCount; i++) {
        pArr[i*3+1] += pVy[i];
        if (pArr[i*3+1] > 5) pArr[i*3+1] = -5;
      }
      pGeo.attributes.position.needsUpdate = true;

      if (!clickedRef.current) {
        // ── IDLE: cube floats ──────────────────────────────────────
        cubeGroup.rotation.y += 0.007;
        cubeGroup.rotation.x  = Math.sin(t * 0.5) * 0.07;
        cubeGroup.position.y  = Math.sin(t * 0.9) * 0.13;
        ringMat.opacity = 0.12 + Math.sin(t * 2.8) * 0.1;
        ring.scale.setScalar(1 + Math.sin(t * 2.8) * 0.05);

      } else {
        // ── SHATTER ────────────────────────────────────────────────
        shatterT += dt;

        if (shatterT > 0.03) {
          bricks.forEach(b => {
            b.mesh.position.addScaledVector(b.vel, 1);
            b.mesh.rotation.x += b.rot.x;
            b.mesh.rotation.y += b.rot.y;
            b.mesh.rotation.z += b.rot.z;
            b.vel.y -= 0.0028;          // gravity pull
            b.opacity = Math.max(0, b.opacity - dt * 0.5);
            b.mat.opacity     = b.opacity;
            b.mat.transparent = true;
          });
        }

        // ── TEXT REVEAL ────────────────────────────────────────────
        if (revealText) {
          textT += dt;
          const s = easeElastic(Math.min(textT / 0.85, 1));
          textGroup.scale.setScalar(Math.max(0.01, s));

          goldMats.forEach((m, i) => {
            const lt = Math.max(0, textT - i * 0.011);
            m.opacity          = Math.min(lt * 4, 1);
            m.emissiveIntensity = Math.min(lt * 2.8, 2.5);
          });

          textGroup.position.y = 0.1 + Math.sin(t * 1.1) * 0.06;
          textGroup.rotation.y = Math.sin(t * 0.45) * 0.04;
        }
      }

      camera.lookAt(0, 0.1, 0);
      renderer.render(scene, camera);
    }

    animate();

    // ── Resize ─────────────────────────────────────────────────────
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("click", handleClick);
      try { if (mountRef.current) mountRef.current.removeChild(renderer.domElement); } catch(e) {}
      renderer.dispose();
    };
  }, []);

  return (
    <div style={{ position:"relative", width:"100vw", height:"100vh", background:"#080b0a", overflow:"hidden" }}>
      <div ref={mountRef} style={{ width:"100%", height:"100%" }} />

      {/* Click hint */}
      {hinted && (
        <div style={{
          position:"absolute", bottom:"2rem", left:0, right:0,
          textAlign:"center", pointerEvents:"none",
          animation:"pulse 2s ease-in-out infinite",
        }}>
          <span style={{
            fontFamily:"'Orbitron',monospace",
            fontSize:"0.72rem", letterSpacing:"0.3em",
            color:"#00d2be", opacity:0.7,
          }}>
            ▼ &nbsp; CLICK TO OPEN &nbsp; ▼
          </span>
        </div>
      )}

      {/* Eid message */}
      {showText && (
        <div style={{
          position:"absolute", bottom:0, left:0, right:0,
          display:"flex", flexDirection:"column", alignItems:"center",
          paddingBottom:"1.8rem", pointerEvents:"none",
          animation:"fadeUp 1.2s cubic-bezier(0.22,1.2,0.36,1) both",
        }}>
          <div style={{
            fontFamily:"'Orbitron',monospace",
            fontSize:"clamp(1.1rem,3vw,2rem)",
            fontWeight:900, color:"#f5c842",
            letterSpacing:"0.15em",
            textShadow:"0 0 28px #ff990099, 0 0 52px #ff990044",
          }}>
            EID MUBARAK 2026
          </div>
          <div style={{
            marginTop:"0.45rem",
            fontFamily:"'Titillium Web',sans-serif",
            fontSize:"clamp(0.75rem,1.8vw,0.95rem)",
            color:"#7a9690", letterSpacing:"0.08em", textAlign:"center",
          }}>
            Wishing you a peaceful, joyful Eid<br/>
            full of <strong style={{ color:"#b8cec8" }}>podium moments.</strong>
          </div>
          <div style={{
            marginTop:"0.55rem",
            fontFamily:"'Orbitron',monospace",
            fontSize:"0.62rem", letterSpacing:"0.26em",
            color:"#00d2be55",
          }}>
            WITH RESPECT · HALEEMA
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Titillium+Web:wght@300;400&display=swap');
        * { margin:0; padding:0; box-sizing:border-box; }
        body { overflow:hidden; background:#080b0a; cursor:pointer; }
        @keyframes pulse {
          0%,100% { opacity:0.7; }
          50%      { opacity:1; transform:scale(1.04); }
        }
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(14px); }
          to   { opacity:1; transform:translateY(0); }
        }
      `}</style>
    </div>
  );
}