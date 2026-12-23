import { CAMPUS_LOCATIONS } from '../data/campusLocations';

/**
 * Generates a self-contained single-file HTML version of the Sampran Witthaya
 * Interactive 3D School Map so the user can also download & open it directly
 * as a standalone .html file in any modern browser.
 */
export function downloadSingleFileHtml(): void {
  const serializedLocations = JSON.stringify(CAMPUS_LOCATIONS);

  const html = `<!doctype html>
<html lang="th">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>แผนที่ 3 มิติ โรงเรียนสามพรานวิทยา</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Prompt:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script type="importmap">
  {
    "imports": {
      "three": "https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.module.js",
      "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/"
    }
  }
  </script>
  <style>
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; font-family: "Prompt", sans-serif; background: #bce4ff; }
    #canvas-wrap { position: fixed; inset: 0; }
    #labels { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 10; }
    .label-btn {
      position: absolute; top: 0; left: 0; transform: translate(-50%, -100%);
      background: rgba(255,255,255,0.95); color: #1e293b; border: 1px solid #fff;
      border-radius: 8px; padding: 4px 10px; font-family: inherit; font-size: 12px; font-weight: 600;
      box-shadow: 0 3px 10px rgba(15,23,42,0.18); cursor: pointer; pointer-events: auto;
      white-space: nowrap; display: inline-flex; align-items: center; gap: 6px;
    }
    .label-btn.night { background: rgba(15,23,42,0.92); color: #f1f5f9; border-color: #475569; }
    .label-btn.active { background: #f59e0b; color: #fff; border-color: #fff; }
    .dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; }
    .panel {
      position: fixed; z-index: 20; background: rgba(255,255,255,0.94); color: #1e293b;
      border: 1px solid rgba(226,232,240,0.95); border-radius: 14px;
      box-shadow: 0 8px 28px rgba(15,23,42,0.14); padding: 12px;
    }
    body.night .panel { background: rgba(15,23,42,0.93); color: #f1f5f9; border-color: #334155; }
    #header { top: 14px; left: 14px; padding: 10px 14px; }
    #header h1 { margin: 0; font-size: 15px; font-weight: 700; }
    #header p { margin: 2px 0 0; font-size: 11px; color: #64748b; }
    body.night #header p { color: #94a3b8; }
    #menu { top: 82px; left: 14px; width: 210px; max-height: calc(100vh - 104px); overflow-y: auto; }
    .menu-btn {
      width: 100%; display: flex; align-items: center; gap: 8px; border: 0; background: transparent;
      color: inherit; padding: 7px 9px; border-radius: 9px; cursor: pointer; font-family: inherit;
      font-size: 12.5px; text-align: left; font-weight: 500;
    }
    .menu-btn:hover { background: rgba(14,165,233,0.12); }
    .menu-btn.active { background: #0f766e; color: #fff; }
    #time-box { top: 14px; right: 14px; width: 210px; }
    #time-box input { width: 100%; accent-color: #f59e0b; cursor: pointer; }
    .preset-row { display: flex; gap: 6px; margin-top: 8px; }
    .preset-btn {
      flex: 1; padding: 5px 6px; font-size: 11px; font-family: inherit; font-weight: 600;
      border: 1px solid #cbd5e1; border-radius: 8px; background: #fff; color: #334155; cursor: pointer;
    }
    body.night .preset-btn { background: #1e293b; color: #e2e8f0; border-color: #475569; }
    #detail {
      bottom: 16px; left: 50%; transform: translateX(-50%); width: min(460px, calc(100vw - 28px));
      display: none;
    }
    #detail.open { display: block; }
    #detail h2 { margin: 0 0 4px; font-size: 16px; }
    #detail p { margin: 0 0 8px; font-size: 12.5px; line-height: 1.55; }
    #detail ul { margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.5; }
    .close-btn {
      float: right; border: 0; background: rgba(148,163,184,0.2); color: inherit;
      width: 26px; height: 26px; border-radius: 8px; cursor: pointer; font-weight: 700;
    }
    @media (max-width: 720px) {
      #menu { top: auto; bottom: 12px; left: 12px; right: 12px; width: auto; max-height: 120px; display: flex; gap: 6px; overflow-x: auto; padding: 8px; }
      .menu-btn { width: auto; white-space: nowrap; flex-shrink: 0; }
      #time-box { width: 160px; }
      #detail { bottom: 140px; }
    }
  </style>
</head>
<body>
  <div id="canvas-wrap"></div>
  <div id="labels"></div>

  <div id="header" class="panel">
    <h1>โรงเรียนสามพรานวิทยา</h1>
    <p>แผนที่ 3 มิติแบบโต้ตอบ · Low-Poly</p>
  </div>

  <div id="menu" class="panel"></div>

  <div id="time-box" class="panel">
    <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:6px;">
      <span>ช่วงเวลา</span>
      <span id="time-label">10:30 น.</span>
    </div>
    <input id="time-slider" type="range" min="0" max="24" step="0.1" value="10.5" />
    <div class="preset-row">
      <button class="preset-btn" data-hour="10.5">กลางวัน</button>
      <button class="preset-btn" data-hour="17.8">เย็น</button>
      <button class="preset-btn" data-hour="21.5">กลางคืน</button>
    </div>
  </div>

  <div id="detail" class="panel">
    <button id="detail-close" class="close-btn" aria-label="ปิด">×</button>
    <h2 id="detail-title"></h2>
    <p id="detail-pos" style="font-size:11px;opacity:0.75;margin-top:-2px;"></p>
    <p id="detail-desc"></p>
    <ul id="detail-list"></ul>
  </div>

  <script type="module">
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

    const LOCATIONS = ${serializedLocations};
    const EAST_TILT = -0.095;
    const SOUTH_TILT = -0.045;
    const eastRoadX = (z) => 34.3 + ((z + 40) / 80) * (25.9 - 34.3);
    const southRoadZ = (x) => 38.6 + x * 0.028;
    const eastRoadAngle = Math.atan2(eastRoadX(40) - eastRoadX(-40), 80);
    const southRoadAngle = Math.atan2(southRoadZ(40) - southRoadZ(-40), 80);

    const wrap = document.getElementById('canvas-wrap');
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    wrap.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xbce4ff);
    scene.fog = new THREE.FogExp2(0xc8e8ff, 0.0028);

    const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 450);
    camera.position.set(4, 72, 74);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-3, 0, -2);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI * 0.465;
    controls.minDistance = 16;
    controls.maxDistance = 155;
    controls.update();

    const hemi = new THREE.HemisphereLight(0xaee0ff, 0x7cb063, 0.98);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff3d4, 2.0);
    sun.position.set(42, 68, 38);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -80; sun.shadow.camera.right = 80;
    sun.shadow.camera.top = 70; sun.shadow.camera.bottom = -70;
    scene.add(sun);

    const nightLights = [];
    const addNightLight = (x, y, z, maxI, dist) => {
      const pl = new THREE.PointLight(0xffd584, 0, dist, 1.4);
      pl.position.set(x, y, z);
      scene.add(pl);
      nightLights.push({ light: pl, maxI });
    };

    const winMat = new THREE.MeshStandardMaterial({ color: 0x3b6a8c, emissive: 0xffd27a, emissiveIntensity: 0, roughness: 0.25 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe099, emissiveIntensity: 0.1 });
    const domeLightMat = new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffe8a3, emissiveIntensity: 0.15, roughness: 0.2 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf6f0e2, roughness: 0.85 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.82 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xdad5ca, roughness: 0.9 });
    const roofRed = new THREE.MeshStandardMaterial({ color: 0xe0473f, roughness: 0.62 });
    const roofTerra = new THREE.MeshStandardMaterial({ color: 0xc85239, roughness: 0.65 });
    const roofDark = new THREE.MeshStandardMaterial({ color: 0x4f5a65, roughness: 0.56 });
    const roofYellow = new THREE.MeshStandardMaterial({ color: 0xf4c63d, roughness: 0.58 });
    const roofBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.52 });
    const pinkTrim = new THREE.MeshStandardMaterial({ color: 0xe6a6ba, roughness: 0.72 });
    const coralMat = new THREE.MeshStandardMaterial({ color: 0xd64f45, roughness: 0.7 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.65 });
    const steelWhite = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.5 });
    const teal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 });

    const makeSignTex = (w, h, bg, border, title, sub, textColor) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      if (border) {
        ctx.strokeStyle = border; ctx.lineWidth = 10;
        ctx.strokeRect(10, 10, w - 20, h - 20);
      }
      ctx.fillStyle = textColor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (sub) {
        ctx.font = 'bold ' + Math.round(h * 0.36) + 'px "Prompt", sans-serif';
        ctx.fillText(title, w / 2, h * 0.4);
        ctx.fillStyle = '#fef3c7';
        ctx.font = '600 ' + Math.round(h * 0.17) + 'px "Prompt", sans-serif';
        ctx.fillText(sub, w / 2, h * 0.76);
      } else {
        ctx.font = 'bold ' + Math.round(h * 0.46) + 'px "Prompt", sans-serif';
        ctx.fillText(title, w / 2, h * 0.52, w - 36);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const createBarrelRoof = (len, width, archH, thick, mat) => {
      const hw = width / 2, segs = 18, shape = new THREE.Shape();
      for (let i = 0; i <= segs; i++) {
        const a = Math.PI * (1 - i / segs);
        const px = Math.cos(a) * hw, py = Math.sin(a) * archH;
        if (i === 0) shape.moveTo(px, py); else shape.lineTo(px, py);
      }
      for (let i = segs; i >= 0; i--) {
        const a = Math.PI * (1 - i / segs);
        shape.lineTo(Math.cos(a) * (hw - thick * 0.65), Math.sin(a) * (archH - thick));
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false, curveSegments: 12 });
      geo.translate(0, 0, -len / 2);
      geo.rotateY(Math.PI / 2);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true;
      return m;
    };

    const createGableRoof = (w, h, d, mat, ridgeX = true) => {
      const span = ridgeX ? d : w, len = ridgeX ? w : d, half = span / 2;
      const shape = new THREE.Shape();
      shape.moveTo(-half, 0); shape.lineTo(0, h); shape.lineTo(half, 0); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
      geo.translate(0, 0, -len / 2);
      if (ridgeX) geo.rotateY(Math.PI / 2);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true;
      return m;
    };
    const createHippedRoof = (w, h, d, inset, mat) => {
      const hw = w / 2, hd = d / 2, rw = Math.max(0.25, hw - inset), rd = Math.max(0.15, hd - inset * 0.92);
      const pos = new Float32Array([
        -hw,0,hd, hw,0,hd, rw,h,rd, -hw,0,hd, rw,h,rd, -rw,h,rd,
        hw,0,-hd, -hw,0,-hd, -rw,h,-rd, hw,0,-hd, -rw,h,-rd, rw,h,-rd,
        -hw,0,-hd, -hw,0,hd, -rw,h,rd, -hw,0,-hd, -rw,h,rd, -rw,h,-rd,
        hw,0,hd, hw,0,-hd, rw,h,-rd, hw,0,hd, rw,h,-rd, rw,h,rd,
        -rw,h,rd, rw,h,rd, rw,h,-rd, -rw,h,rd, rw,h,-rd, -rw,h,-rd,
      ]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true;
      return m;
    };

    // Ground & roads
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), new THREE.MeshStandardMaterial({ color: 0x8ac46c, roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const campusPad = new THREE.Mesh(new THREE.BoxGeometry(80, 0.08, 74), concreteMat);
    campusPad.position.set(-8, 0.03, -4.0); campusPad.rotation.y = EAST_TILT; campusPad.receiveShadow = true;
    scene.add(campusPad);

    const internalRoadMat = new THREE.MeshStandardMaterial({ color: 0xd6d2c9, roughness: 0.9 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xb4afa4, roughness: 0.88 });
    const dashMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 });
    const addCampusRoad = (x, z, len, width, rotY = 0) => {
      const rg = new THREE.Group();
      rg.position.set(x, 0.08, z); rg.rotation.y = rotY;
      const curb = new THREE.Mesh(new THREE.BoxGeometry(len + 0.35, 0.09, width + 0.5), curbMat);
      curb.receiveShadow = true; rg.add(curb);
      const concrete = new THREE.Mesh(new THREE.BoxGeometry(len, 0.11, width), internalRoadMat);
      concrete.position.y = 0.02; concrete.receiveShadow = true; rg.add(concrete);
      const n = Math.max(2, Math.floor(len / 4.2));
      for (let i = 0; i < n; i++) {
        const d = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.02, 0.15), dashMat);
        d.position.set(((i + 0.5) / n - 0.5) * (len - 2.0), 0.085, 0); rg.add(d);
      }
      scene.add(rg);
    };
    addCampusRoad(3.2, -29.2, 51.0, 3.8, SOUTH_TILT * 0.6);     // ถนนทางเข้าคั่นระหว่างอาคาร 1 กับห้องปกครอง
    addCampusRoad(-21.2, -2.5, 49.0, 3.5, Math.PI / 2);          // หน้าอาคาร 3
    addCampusRoad(-2.5, 22.2, 53.0, 4.2, SOUTH_TILT);            // หน้าอาคาร 2 คั่นกับโดม
    addCampusRoad(23.0, -2.5, 51.0, 3.2, Math.PI / 2 + eastRoadAngle); // ฝั่งตะวันออกเชื่อมประตูเข้า-ออก
    const addPad = (w, d, x, z, ry = 0, c = 0xd6d2c9, y = 0.095) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));
      m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m);
    };
    addPad(6.5, 6.5, -21.2, -28.0); addPad(6.5, 6.5, -21.2, 22.4); addPad(6.2, 6.2, 21.8, 22.2);
    addPad(8.6, 5.2, 24.4, 23.35, SOUTH_TILT); addPad(9.6, 6.2, 25.4, -29.2, eastRoadAngle);
    addPad(4.4, 28.5, -16.0, -11.6, 0, 0xd1cbc0, 0.06);

    // Open Concrete Parking Lot (between the 2 attached canteens & Building 3)
    {
      const px = -35.2, pz = -20.9, pw = 25.0, pd = 10.4;
      addPad(pw, pd, px, pz, SOUTH_TILT, 0xd4d0c7, 0.085);
      const lotG = new THREE.Group();
      lotG.position.set(px, 0.135, pz); lotG.rotation.y = SOUTH_TILT;
      const lineMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
      for (let i = -4; i <= 4; i++) {
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 3.2), lineMat);
        line.position.set(i * 2.5, 0, -3.1); lotG.add(line);
      }
      const backLine = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.02, 0.14), lineMat);
      backLine.position.set(0, 0, -4.7); lotG.add(backLine);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x93c5fd, roughness: 0.25 });
      [[-6.25, -3.1, 0xf8fafc], [-1.25, -3.1, 0x94a3b8], [6.25, -3.1, 0xef4444]].forEach(([cx, cz, col]) => {
        const cg = new THREE.Group();
        cg.position.set(cx, 0.01, cz); cg.scale.setScalar(0.84);
        const bodyMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 });
        const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.55, 3.1), bodyMat);
        body.position.y = 0.46; body.castShadow = true; cg.add(body);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 1.65), glassMat);
        cabin.position.set(0, 0.94, -0.15); cg.add(cabin);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.12, 1.55), bodyMat);
        roof.position.set(0, 1.2, -0.15); cg.add(roof);
        [[-0.78, -0.95], [0.78, -0.95], [-0.78, 0.95], [0.78, 0.95]].forEach(([wx, wz]) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), wheelMat);
          w.rotation.z = Math.PI / 2; w.position.set(wx, 0.28, wz); cg.add(w);
        });
        lotG.add(cg);
      });
      scene.add(lotG);
    }

    const eastRoad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 130), new THREE.MeshStandardMaterial({ color: 0x535a63 }));
    eastRoad.position.set(eastRoadX(0), 0.1, 0);
    eastRoad.rotation.y = eastRoadAngle;
    scene.add(eastRoad);

    const southRoad = new THREE.Mesh(new THREE.BoxGeometry(190, 0.2, 7.6), new THREE.MeshStandardMaterial({ color: 0x535a63 }));
    southRoad.position.set(0, 0.11, southRoadZ(0));
    southRoad.rotation.y = -southRoadAngle;
    scene.add(southRoad);

    // School Perimeter Fence Wall (all 4 sides)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.88 });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
    const fenceIronMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
    const addFenceWall = (len, x, z, rotY) => {
      const fg = new THREE.Group();
      fg.position.set(x, 0, z); fg.rotation.y = rotY;
      const base = new THREE.Mesh(new THREE.BoxGeometry(len, 1.25, 0.42), wallMat);
      base.position.y = 0.63; base.castShadow = true; base.receiveShadow = true; fg.add(base);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.14, 0.16, 0.56), wallCapMat);
      cap.position.y = 1.32; fg.add(cap);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.1), fenceIronMat);
      topRail.position.y = 2.02; fg.add(topRail);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.08), fenceIronMat);
      midRail.position.y = 1.68; fg.add(midRail);
      const pillarCount = Math.max(2, Math.round(len / 6.5) + 1);
      for (let i = 0; i < pillarCount; i++) {
        const px = ((i / (pillarCount - 1)) - 0.5) * len;
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.25, 0.62), wallMat);
        pillar.position.set(px, 1.13, 0); pillar.castShadow = true; fg.add(pillar);
        const pCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.18, 0.76), wallCapMat);
        pCap.position.set(px, 2.3, 0); fg.add(pCap);
      }
      scene.add(fg);
    };
    addFenceWall(83.0, -11.8, -44.2, SOUTH_TILT);
    addFenceWall(75.0, -16.0, 34.0, SOUTH_TILT);
    addFenceWall(78.4, -53.4, -5.2, Math.PI / 2);
    addFenceWall(9.0, eastRoadX(-39.6) - 4.8, -39.6, Math.PI / 2 + eastRoadAngle);
    addFenceWall(43.35, eastRoadX(-1.62) - 4.8, -1.62, Math.PI / 2 + eastRoadAngle);
    addFenceWall(8.9, eastRoadX(31.25) - 4.8, 31.25, Math.PI / 2 + eastRoadAngle);

    // Football pitch texture
    const fc = document.createElement('canvas'); fc.width = 512; fc.height = 512;
    const fctx = fc.getContext('2d');
    fctx.fillStyle = '#5bb849'; fctx.fillRect(0, 0, 512, 512);
    fctx.strokeStyle = '#fff'; fctx.lineWidth = 5;
    fctx.strokeRect(36, 32, 440, 448);
    fctx.beginPath(); fctx.moveTo(36, 256); fctx.lineTo(476, 256); fctx.stroke();
    fctx.beginPath(); fctx.arc(256, 256, 48, 0, Math.PI * 2); fctx.stroke();
    fctx.strokeRect(148, 32, 216, 74); fctx.strokeRect(148, 406, 216, 74);
    const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace;

    const field = new THREE.Mesh(new THREE.BoxGeometry(32.8, 0.2, 24.8), new THREE.MeshStandardMaterial({ map: ftex }));
    field.position.set(4.4, 0.12, -8.4);
    field.receiveShadow = true;
    scene.add(field);
    addNightLight(4.4, 10, -8.4, 65, 48);

    // Ceremonial stepped concrete monument (แท่นคบเพลิงริมสนามฟุตบอล)
    {
      const mg = new THREE.Group();
      mg.position.set(21.22, 0, -8.1); mg.rotation.y = -Math.PI / 2 + SOUTH_TILT * 0.4;
      const footing = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.16, 1.02), concreteMat);
      footing.position.y = 0.08; mg.add(footing);
      const totalW = 7.6, totalH = 2.85, depth = 0.66;
      const ms = new THREE.Shape();
      ms.moveTo(-3.8, 0); ms.lineTo(3.8, 0); ms.lineTo(3.8, 1.05); ms.lineTo(2.6, 1.05);
      ms.lineTo(2.6, 1.72); ms.lineTo(1.42, 1.72); ms.lineTo(1.42, 2.85); ms.lineTo(-1.42, 2.85);
      ms.lineTo(-1.42, 1.72); ms.lineTo(-2.6, 1.72); ms.lineTo(-2.6, 1.05); ms.lineTo(-3.8, 1.05); ms.closePath();
      const mGeo = new THREE.ExtrudeGeometry(ms, { depth, bevelEnabled: false });
      mGeo.translate(0, 0, -depth / 2);
      const mBody = new THREE.Mesh(mGeo, new THREE.MeshStandardMaterial({ color: 0xe6e2da, roughness: 0.85 }));
      mBody.position.y = 0.16; mBody.castShadow = true; mBody.receiveShadow = true; mg.add(mBody);
      const mc = document.createElement('canvas'); mc.width = 1024; mc.height = 384;
      const mctx = mc.getContext('2d');
      mctx.fillStyle = '#e8edf2'; mctx.fillRect(0, 0, 1024, 384);
      const ox = 512, oy = 366;
      mctx.fillStyle = '#be3144';
      [[0.94,1.0],[0.80,0.88],[0.66,0.74],[0.26,0.34],[0.12,0.20],[0,0.06]].forEach(([a0, a1]) => {
        mctx.beginPath(); mctx.moveTo(ox, oy);
        mctx.lineTo(ox + Math.cos(Math.PI * a0) * 800, oy - Math.sin(Math.PI * a0) * 800);
        mctx.lineTo(ox + Math.cos(Math.PI * a1) * 800, oy - Math.sin(Math.PI * a1) * 800);
        mctx.closePath(); mctx.fill();
      });
      mctx.beginPath(); mctx.moveTo(ox - 178, 28); mctx.lineTo(ox + 178, 28); mctx.lineTo(ox + 178, 178);
      mctx.quadraticCurveTo(ox + 132, 290, ox, oy); mctx.quadraticCurveTo(ox - 132, 290, ox - 178, 178); mctx.closePath();
      mctx.fillStyle = '#e4db72'; mctx.fill(); mctx.lineWidth = 10; mctx.strokeStyle = '#be3144'; mctx.stroke();
      mctx.lineWidth = 7; mctx.strokeStyle = '#5c584e';
      for (let i = 0; i < 6; i++) {
        mctx.beginPath(); mctx.arc(ox - 110 + i * 44, 188 + (i === 0 || i === 5 ? -10 : 8), 28, 0, Math.PI * 2); mctx.stroke();
      }
      mctx.strokeStyle = '#be3144'; mctx.lineWidth = 16; mctx.strokeRect(8, 8, 1008, 368);
      const mTex = new THREE.CanvasTexture(mc); mTex.colorSpace = THREE.SRGBColorSpace;
      const fGeo = new THREE.ShapeGeometry(ms);
      const uv = fGeo.attributes.uv, pos = fGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + totalW / 2) / totalW, pos.getY(i) / totalH);
      uv.needsUpdate = true;
      const fMesh = new THREE.Mesh(fGeo, new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.72 }));
      fMesh.position.set(0, 0.16, depth / 2 + 0.015); mg.add(fMesh);
      const capMat = new THREE.MeshStandardMaterial({ color: 0xbe3144, roughness: 0.72 });
      [[-3.2, 1.05, 1.24],[3.2, 1.05, 1.24],[-2.01, 1.72, 1.22],[2.01, 1.72, 1.22],[0, 2.85, 2.98]].forEach(([cx, cy, cw]) => {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.09, depth + 0.12), capMat);
        cap.position.set(cx, 0.16 + cy, 0); mg.add(cap);
      });
      const uMat = new THREE.MeshStandardMaterial({ color: 0x272a2e, roughness: 0.45, metalness: 0.55 });
      const uBase = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.56), uMat); uBase.position.set(0, 3.12, 0); mg.add(uBase);
      const uNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.28, 8), uMat); uNeck.position.set(0, 3.32, 0); mg.add(uNeck);
      const uBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.24, 0.46, 8), uMat); uBowl.position.set(0, 3.66, 0); mg.add(uBowl);
      const uRim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.48, 0.08, 8), uMat); uRim.position.set(0, 3.9, 0); mg.add(uRim);
      scene.add(mg);
    }

    // Helper building
    const addBoxBuilding = (x, z, w, d, h, rotY, wallMat, rMat, winRows = 2, bandMat = null) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z); g.rotation.y = rotY;
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true;
      g.add(body);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 1.4, d + 1.2), rMat);
      roof.position.y = h + 0.7; roof.castShadow = true;
      g.add(roof);
      for (let r = 0; r < winRows; r++) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(w - 2, 0.9, d + 0.12), winMat);
        strip.position.y = 1.4 + r * 2.1;
        g.add(strip);
        if (bandMat) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.35, 0.56, 0.85), bandMat);
          band.position.set(0, r * 2.25 + 1.9, d / 2 + 0.25);
          g.add(band);
        }
      }
      scene.add(g);
      return g;
    };

    // อาคารเฉลิมพระเกียรติ ๖ รอบ พระชนมพรรษา (อาคาร 1)
    const b1 = addBoxBuilding(4.2, -35.8, 30.0, 7.4, 7.2, SOUTH_TILT, whiteMat, roofDark, 3, pinkTrim);
    const b1SignTex = makeSignTex(1024, 96, '#e6a6ba', null, 'อาคารเฉลิมพระเกียรติ ๖ รอบ พระชนมพรรษา', null, '#1f2937');
    const b1Sign = new THREE.Mesh(new THREE.PlaneGeometry(18.0, 1.05), new THREE.MeshStandardMaterial({ map: b1SignTex, roughness: 0.58 }));
    b1Sign.position.set(0, 4.18, 4.42); b1.add(b1Sign);
    const salaBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.3, 1.8), concreteMat);
    salaBase.position.set(8.2, 0.15, 4.55); b1.add(salaBase);
    const salaRoof = createGableRoof(3.2, 1.2, 2.4, roofTerra, true);
    salaRoof.position.set(8.2, 2.35, 4.55); b1.add(salaRoof);
    addNightLight(4.2, 6, -30.5, 34, 24);

    // ห้องปกครอง (South side of Entrance Road — separated from Building 1 by concrete road, matching Photo 1!)
    const discG = addBoxBuilding(18.6, -24.0, 9.0, 4.4, 3.2, SOUTH_TILT, new THREE.MeshStandardMaterial({ color: 0xf2d1d6, roughness: 0.82 }), roofTerra, 1);
    const discAwning = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.18, 1.35), coralMat);
    discAwning.position.set(0, 2.45, -2.75); discAwning.rotation.x = -0.18; discG.add(discAwning);

    // 2-PART CANTEEN + TWIN ATTACHED BLUE-ROOFED OUTDOOR CANTEENS!
    const canteenG = new THREE.Group();
    canteenG.position.set(-33.2, 0, -37.47); canteenG.rotation.y = SOUTH_TILT;
    const cPad = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.2, 9.6), concreteMat);
    cPad.position.y = 0.1; cPad.receiveShadow = true; canteenG.add(cPad);
    const cGround = new THREE.Mesh(new THREE.BoxGeometry(23.4, 2.7, 7.2), new THREE.MeshStandardMaterial({ color: 0x7cc6d6 }));
    cGround.position.set(0, 1.35, -0.8); cGround.castShadow = true; canteenG.add(cGround);
    for (let i = -4; i <= 4; i++) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.7, 0.42), new THREE.MeshStandardMaterial({ color: 0x7cc6d6 }));
      col.position.set(i * 2.8, 1.35, 4.35); canteenG.add(col);
    }
    const cSlab = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.34, 10.4), steelWhite);
    cSlab.position.y = 2.8; canteenG.add(cSlab);
    const cUpper = new THREE.Mesh(new THREE.BoxGeometry(24.0, 3.0, 9.6), cream);
    cUpper.position.y = 4.45; cUpper.castShadow = true; canteenG.add(cUpper);
    const cUpperWin = new THREE.Mesh(new THREE.BoxGeometry(22.0, 1.1, 9.74), winMat);
    cUpperWin.position.y = 4.5; canteenG.add(cUpperWin);
    const cSign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.65),
      new THREE.MeshStandardMaterial({ map: makeSignTex(512, 120, '#0f766e', '#fef3c7', 'ห้องดนตรี · ห้องการงาน', 'ชั้น 2 เชื่อมติดอาคาร 1', '#ffffff') })
    );
    cSign.position.set(5.8, 4.65, 4.98); canteenG.add(cSign);
    const cRoof = createGableRoof(25.4, 2.3, 11.2, roofDark, true);
    cRoof.position.y = 5.95; canteenG.add(cRoof);
    const greenCanopy = new THREE.Mesh(new THREE.BoxGeometry(24.4, 0.24, 2.4), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.55 }));
    greenCanopy.position.set(0, 2.58, 5.9); greenCanopy.rotation.x = 0.14; greenCanopy.castShadow = true; canteenG.add(greenCanopy);
    // Twin attached blue-roofed outdoor canteen halls
    const oTableMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7 });
    const oBenchMat = new THREE.MeshStandardMaterial({ color: 0x0284c7 });
    const roofBlueAlt = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.52 });
    const addHall = (cx, cw, cd, rMat) => {
      const oc = new THREE.Group();
      oc.position.set(cx, 0, 8.4);
      const ocFloor = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.2, cd), concreteMat);
      ocFloor.position.y = 0.1; ocFloor.receiveShadow = true; oc.add(ocFloor);
      const ocRoof = createGableRoof(cw + 0.6, 1.38, cd + 0.8, rMat, true);
      ocRoof.position.y = 2.65; oc.add(ocRoof);
      const steps = Math.max(2, Math.floor(cw / 2.6));
      for (let i = 0; i <= steps; i++) {
        const px = ((i / steps) - 0.5) * (cw - 0.8);
        [-cd / 2 + 0.45, cd / 2 - 0.45].forEach((cz) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.65, 6), steelWhite);
          col.position.set(px, 1.32, cz); oc.add(col);
        });
      }
      const cols = Math.max(2, Math.floor((cw - 1.2) / 2.6));
      for (let r = -1; r <= 1; r += 2) {
        for (let i = 0; i < cols; i++) {
          const tx = ((i + 0.5) / cols - 0.5) * (cw - 1.4);
          const t = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.78), oTableMat);
          t.position.set(tx, 0.74, r * 1.25); oc.add(t);
          const bf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.28), oBenchMat);
          bf.position.set(tx, 0.44, r * 1.25 + 0.52); oc.add(bf);
          const bb = bf.clone(); bb.position.z = r * 1.25 - 0.52; oc.add(bb);
        }
      }
      const lip = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.3, 0.16, 1.3), rMat);
      lip.position.set(0, 2.38, cd / 2 + 0.45); lip.rotation.x = 0.14; oc.add(lip);
      canteenG.add(oc);
    };
    addHall(3.2, 13.6, 5.8, roofBlue);
    addHall(-10.0, 12.6, 5.8, roofBlueAlt);
    scene.add(canteenG);
    addNightLight(-33.0, 4.5, -28.0, 42, 30);

    // Attached 2-story Building 1 Connector Wing
    {
      const bg = new THREE.Group();
      bg.position.set(-16.0, 0, -36.71); bg.rotation.y = SOUTH_TILT;
      const bw = 10.6, bd = 7.4;
      const bPad = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.22, bd), concreteMat);
      bPad.position.y = 0.11; bPad.receiveShadow = true; bg.add(bPad);
      const bBack = new THREE.Mesh(new THREE.BoxGeometry(bw, 2.75, bd - 3.0), whiteMat);
      bBack.position.set(0, 1.38, -1.5); bBack.castShadow = true; bg.add(bBack);
      [-4.2, -1.4, 1.4, 4.2].forEach((px) => {
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.75, 0.45), whiteMat);
        col.position.set(px, 1.38, bd / 2 - 0.35); bg.add(col);
      });
      const bSlab = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.36, bd + 0.6), pinkTrim);
      bSlab.position.set(0, 2.87, 0.15); bg.add(bSlab);
      const bUpper = new THREE.Mesh(new THREE.BoxGeometry(bw, 3.25, bd), whiteMat);
      bUpper.position.y = 4.62; bUpper.castShadow = true; bg.add(bUpper);
      const bTop = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.25, 0.5, bd + 0.5), pinkTrim);
      bTop.position.set(0, 6.15, 0.12); bg.add(bTop);
      [-3.4, -1.1, 1.1, 3.4].forEach((wx) => {
        const ws = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.35, 0.16), winMat);
        ws.position.set(wx, 4.6, bd / 2 + 0.06); bg.add(ws);
      });
      const bRoof = createGableRoof(bw + 0.8, 2.0, bd + 1.2, roofDark, true);
      bRoof.position.y = 6.35; bg.add(bRoof);
      scene.add(bg);
      addNightLight(-16.0, 4.2, -31.0, 28, 18);
    }

    // อาคาร 3 (Light warm orange-yellow facade with Jay Chanathip "The Inspiration" mural on North end wall!)
    const b3WallMat = new THREE.MeshStandardMaterial({ color: 0xf6e29c, roughness: 0.84 });
    const b3RoofMat = new THREE.MeshStandardMaterial({ color: 0xd26a5b, roughness: 0.64 });
    const b3OrangeMat = new THREE.MeshStandardMaterial({ color: 0xe39b5e, roughness: 0.72 });
    const b3G = addBoxBuilding(-29.4, 1.5, 9.2, 34.4, 6.8, 0, b3WallMat, b3RoofMat, 3);
    for (let f = 0; f < 3; f++) {
      const be = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 34.6), b3OrangeMat);
      be.position.set(4.8, f * 2.15 + 1.85, 0); b3G.add(be);
      const bw = be.clone(); bw.position.x = -4.8; b3G.add(bw);
    }
    const mFrame = new THREE.Mesh(new THREE.BoxGeometry(8.8, 5.2, 0.24), new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.82 }));
    mFrame.position.set(0, 4.15, -17.28); b3G.add(mFrame);
    const mc = document.createElement('canvas'); mc.width = 512; mc.height = 340;
    const mctx = mc.getContext('2d');
    mctx.fillStyle = '#efe084'; mctx.fillRect(0, 0, 512, 340);
    mctx.fillStyle = '#dc2626'; mctx.fillRect(0, 60, 512, 38); mctx.fillRect(0, 206, 512, 38);
    mctx.fillStyle = '#1e3a8a'; mctx.fillRect(0, 130, 512, 48);
    mctx.fillStyle = '#2563eb'; mctx.beginPath(); mctx.ellipse(256, 330, 120, 86, 0, Math.PI, Math.PI * 2); mctx.fill();
    mctx.fillStyle = '#c27b52'; mctx.beginPath(); mctx.arc(256, 155, 58, 0, Math.PI * 2); mctx.fill();
    mctx.fillStyle = '#1f2937'; mctx.font = 'bold 28px sans-serif'; mctx.fillText('The Inspiration', 34, 308);
    const mTex = new THREE.CanvasTexture(mc); mTex.colorSpace = THREE.SRGBColorSpace;
    const mImg = new Image(); mImg.crossOrigin = 'anonymous';
    mImg.onload = () => { mctx.clearRect(0, 0, 512, 340); mctx.drawImage(mImg, 0, 0, 512, 340); mTex.needsUpdate = true; };
    mImg.src = '/assets/aistudio/IMG_20261222_221712_5873ae8f.jpg';
    const mPlane = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 4.7), new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.78 }));
    mPlane.position.set(0, 4.2, -17.42); mPlane.rotation.y = Math.PI; b3G.add(mPlane);
    const b3Yellow = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.26, 2.2), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 }));
    b3Yellow.position.set(0, 1.72, -18.2); b3Yellow.rotation.x = -0.14; b3G.add(b3Yellow);

    // อาคารสามพรานรวมใจ (center of the single straight cheering-stand row facing East onto football field!)
    {
      const rj = new THREE.Group();
      rj.position.set(-16.0, 0, -11.6);
      const rw = 3.8, rd = 5.4;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.9, 0.28, rd + 1.4), concreteMat);
      plinth.position.y = 0.14; plinth.receiveShadow = true; rj.add(plinth);
      [-1.75, 1.75].forEach((pz) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(rw - 0.5, 2.2, 1.1), cream);
        pier.position.set(0, 1.25, pz); pier.castShadow = true; rj.add(pier);
      });
      const deck = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.35, 0.32, rd + 0.3), concreteMat);
      deck.position.y = 2.4; deck.castShadow = true; rj.add(deck);
      const orangeStair = new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.65 });
      [-1, 1].forEach((dir) => {
        const st = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 2.6), orangeStair);
        st.position.set(rw / 2 - 0.55, 1.35, dir * (rd / 2 - 0.1));
        st.rotation.x = dir * 0.68; st.castShadow = true; rj.add(st);
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 2.5), coralMat);
        sw.position.set(rw / 2 + 0.02, 1.55, dir * (rd / 2 - 0.1));
        sw.rotation.x = dir * 0.68; rj.add(sw);
      });
      [-rw / 2 + 0.32, rw / 2 - 0.32].forEach((px) => {
        [-rd / 2 + 0.35, 0, rd / 2 - 0.35].forEach((pz) => {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.25, 6), steelWhite);
          col.position.set(px, 3.62, pz); col.castShadow = true; rj.add(col);
        });
      });
      const balc = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, rd - 0.3), steelWhite);
      balc.position.set(rw / 2 + 0.05, 2.9, 0); rj.add(balc);
      const archRoof = createBarrelRoof(rd + 1.5, rw + 1.4, 1.15, 0.26, new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.52 }));
      archRoof.rotation.y = Math.PI / 2; archRoof.position.y = 4.55; rj.add(archRoof);
      [-rd / 2 - 0.65, rd / 2 + 0.65].forEach((ez) => {
        const blueEave = createBarrelRoof(0.28, rw + 1.55, 1.22, 0.32, roofBlue);
        blueEave.rotation.y = Math.PI / 2; blueEave.position.set(0, 4.55, ez); rj.add(blueEave);
      });
      const rSign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 0.85),
        new THREE.MeshStandardMaterial({ map: makeSignTex(384, 96, '#1e4d8c', '#facc15', 'อาคารสามพรานรวมใจ', null, '#facc15') })
      );
      rSign.rotation.y = Math.PI / 2; rSign.position.set(rw / 2 + 0.78, 4.55, 0); rj.add(rSign);
      scene.add(rj);
      addNightLight(-14.0, 4.2, -11.6, 24, 16);
    }

    // 4 Stepped Colorful Cheering Stands with mini curved shade roofs
    const addStand = (x, z, seatHex, riserHex, rotY = 0) => {
      const sg = new THREE.Group();
      sg.position.set(x, 0, z); sg.rotation.y = rotY;
      const tiers = 4, stepD = 0.66, stepH = 0.46, totalD = tiers * stepD, len = 4.4;
      const seatMat = new THREE.MeshStandardMaterial({ color: seatHex, roughness: 0.56 });
      const riserMat = new THREE.MeshStandardMaterial({ color: riserHex, roughness: 0.76 });
      for (let t = 0; t < tiers; t++) {
        const h = (t + 1) * stepH;
        const tx = totalD / 2 - (t + 0.5) * stepD;
        const block = new THREE.Mesh(new THREE.BoxGeometry(stepD, h, len), t === 0 ? concreteMat : riserMat);
        block.position.set(tx, h / 2, 0); block.castShadow = true; block.receiveShadow = true; sg.add(block);
        const top = new THREE.Mesh(new THREE.BoxGeometry(stepD + 0.05, 0.14, len + 0.06), seatMat);
        top.position.set(tx, h + 0.07, 0); top.castShadow = true; sg.add(top);
      }
      const backH = tiers * stepH;
      [-len / 2 + 0.25, 0, len / 2 - 0.25].forEach((rz) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.85, 6), steelWhite);
        p.position.set(-totalD / 2 + 0.16, backH + 0.92, rz); sg.add(p);
      });
      const miniRoof = createBarrelRoof(len + 0.35, 1.65, 0.42, 0.12, seatMat);
      miniRoof.rotation.y = Math.PI / 2;
      miniRoof.position.set(-totalD / 2 + 0.55, backH + 1.8, 0);
      sg.add(miniRoof);
      scene.add(sg);
    };
    addStand(-16.0, -23.0, 0xfacc15, 0xfef08a, 0); // สีเหลือง (ข้างอาคารสามพรานรวมใจ ฝั่งอาคาร 1)
    addStand(-16.0, -17.6, 0x22c55e, 0xbbf7d0, 0); // สีเขียว (ข้างอาคารสามพรานรวมใจ ฝั่งอาคาร 1)
    addStand(-16.0, -5.6, 0x0ea5e9, 0xbae6fd, 0);  // สีฟ้า (ข้างอาคารสามพรานรวมใจ ฝั่งโดม)
    addStand(-16.0, -0.2, 0x9333ea, 0xe9d5ff, 0);  // สีม่วง (ข้างอาคารสามพรานรวมใจ ฝั่งใกล้โดม)

    addBoxBuilding(-40.2, -9.0, 5.6, 10.6, 3.6, EAST_TILT, cream, roofYellow, 1); // เหลืองบน
    addBoxBuilding(-44.8, -1.8, 11.4, 4.8, 3.8, SOUTH_TILT, cream, roofYellow, 1); // เหลืองกลาง
    addBoxBuilding(-41.2, 12.8, 5.2, 10.4, 3.4, EAST_TILT, cream, roofYellow, 1); // เหลืองล่าง
    addBoxBuilding(-8.5, 29.0, 55.2, 7.4, 7.4, SOUTH_TILT, whiteMat, roofDark, 3, pinkTrim); // อาคาร 2 (ขาว-ชมพู หลังคาสีเทาเข้มเหมือนอาคาร 1)

    // Small Standalone School Restroom (ห้องน้ำหลังอาคาร 2 ฝั่งตะวันออก)
    {
      const rg = new THREE.Group();
      rg.position.set(7.08, 0, 34.09); rg.rotation.y = SOUTH_TILT;
      const rw = 6.2, rd = 1.24, rh = 2.48;
      const rSlab = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.45, 0.18, rd + 0.28), concreteMat);
      rSlab.position.y = 0.09; rg.add(rSlab);
      const rBody = new THREE.Mesh(new THREE.BoxGeometry(rw, rh, rd), whiteMat);
      rBody.position.y = rh / 2 + 0.16; rBody.castShadow = true; rBody.receiveShadow = true; rg.add(rBody);
      const rStripe = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.06, 0.22, rd + 0.06), pinkTrim);
      rStripe.position.y = 1.08; rg.add(rStripe);
      [-rw / 2 + 0.12, 0, rw / 2 - 0.12].forEach((px) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.24, rh, rd + 0.1), whiteMat);
        pil.position.set(px, rh / 2 + 0.16, 0); rg.add(pil);
      });
      const rRoof = createHippedRoof(rw + 0.65, 0.78, rd + 0.56, 1.8, roofDark);
      rRoof.position.y = rh + 0.16; rg.add(rRoof);
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
      const ventMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
      [[-1.42, 0x3b82f6], [1.42, 0xec4899]].forEach(([dx, dc]) => {
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.62, 0.08), frameMat);
        fr.position.set(dx, 0.99, rd / 2 + 0.03); rg.add(fr);
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.48, 0.06), new THREE.MeshStandardMaterial({ color: dc, roughness: 0.62 }));
        leaf.position.set(dx, 0.97, rd / 2 + 0.06); rg.add(leaf);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), goldMat);
        knob.position.set(dx + 0.25, 0.93, rd / 2 + 0.1); rg.add(knob);
      });
      [-2.3, -0.58, 0.58, 2.3].forEach((vx) => {
        const vt = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.06), ventMat);
        vt.position.set(vx, 2.24, rd / 2 + 0.03); rg.add(vt);
        [-0.07, 0, 0.07].forEach((ly) => {
          const sl = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.03, 0.08), whiteMat);
          sl.position.set(vx, 2.24 + ly, rd / 2 + 0.045); rg.add(sl);
        });
      });
      [-1, 1].forEach((side) => {
        const sv = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.72), ventMat);
        sv.position.set(side * (rw / 2 + 0.03), 2.22, 0); rg.add(sv);
      });
      const rLip = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.08, 0.36), roofDark);
      rLip.position.set(0, 1.88, rd / 2 + 0.18); rLip.rotation.x = 0.22; rg.add(rLip);
      const rLamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), lampMat);
      rLamp.position.set(0, 2.1, rd / 2 + 0.13); rg.add(rLamp);
      scene.add(rg);
    }

    // Enclosed Low-Poly Water Storage Building (อาคารเก็บน้ำมุมซ้ายล่างข้างอาคาร 2)
    {
      const wg = new THREE.Group();
      wg.position.set(-44.6, 0, 26.8); wg.rotation.y = SOUTH_TILT;
      const padW = 8.4, padD = 6.2, bw = 5.4, bd = 4.4, bh = 3.2, bx = -1.05;
      const wBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38, metalness: 0.14 });
      const pBlue = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4, metalness: 0.14 });
      const dSlate = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.56 });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(padW, 0.22, padD), concreteMat);
      pad.position.y = 0.11; pad.receiveShadow = true; wg.add(pad);
      const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), whiteMat);
      body.position.set(bx, bh / 2 + 0.22, 0); body.castShadow = true; body.receiveShadow = true; wg.add(body);
      const dado = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, 0.72, bd + 0.08), wBlue);
      dado.position.set(bx, 0.58, 0); wg.add(dado);
      const band = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, 0.2, bd + 0.08), pBlue);
      band.position.set(bx, bh + 0.08, 0); wg.add(band);
      [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
        const pil = new THREE.Mesh(new THREE.BoxGeometry(0.32, bh, 0.32), whiteMat);
        pil.position.set(bx + sx * (bw / 2 - 0.08), bh / 2 + 0.22, sz * (bd / 2 - 0.08)); wg.add(pil);
      }));
      const bRoof = createHippedRoof(bw + 0.85, 1.38, bd + 0.85, 1.6, roofDark);
      bRoof.position.set(bx, bh + 0.22, 0); wg.add(bRoof);
      const ridgeCap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 0.52), wBlue);
      ridgeCap.position.set(bx, bh + 1.56, 0); wg.add(ridgeCap);
      const dFrame = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.02, 0.1), new THREE.MeshStandardMaterial({ color: 0x475569 }));
      dFrame.position.set(bx, 1.23, bd / 2 + 0.02); wg.add(dFrame);
      [-0.4, 0.4].forEach((dx) => {
        const lf = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.88, 0.08), dSlate);
        lf.position.set(bx + dx, 1.21, bd / 2 + 0.06); wg.add(lf);
        const kb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), goldMat);
        kb.position.set(bx + dx * 0.25, 1.18, bd / 2 + 0.11); wg.add(kb);
      });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.65), wBlue);
      canopy.position.set(bx, 2.34, bd / 2 + 0.28); canopy.rotation.x = 0.22; wg.add(canopy);
      [-1.45, 1.45].forEach((ox) => [-1, 1].forEach((side) => {
        const vt = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.42, 0.08), dSlate);
        vt.position.set(bx + ox, 2.66, side * (bd / 2 + 0.02)); wg.add(vt);
        [-0.1, 0, 0.1].forEach((ly) => {
          const sl = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.035, 0.1), whiteMat);
          sl.position.set(bx + ox, 2.66 + ly, side * (bd / 2 + 0.04)); wg.add(sl);
        });
      }));
      [-1, 1].forEach((oz) => {
        const wv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 1.15), dSlate);
        wv.position.set(bx - bw / 2 - 0.02, 2.66, oz); wg.add(wv);
      });
      const plinthX = bx + bw / 2 + 1.08;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.34, 3.85), new THREE.MeshStandardMaterial({ color: 0xcfd4dc }));
      plinth.position.set(plinthX, 0.39, 0); wg.add(plinth);
      [-0.95, 0.95].forEach((tz) => {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 2.02, 16), wBlue);
        tank.position.set(plinthX, 0.56 + 1.01, tz); tank.castShadow = true; wg.add(tank);
        [0.48, 1.02, 1.56].forEach((ry) => {
          const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 16), pBlue);
          rib.position.set(plinthX, 0.56 + ry, tz); wg.add(rib);
        });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), wBlue);
        dome.scale.y = 0.32; dome.position.set(plinthX, 0.56 + 2.02, tz); wg.add(dome);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0x0369a1 }));
        lid.position.set(plinthX, 0.56 + 2.26, tz); wg.add(lid);
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.65, 8), pBlue);
        pipe.rotation.z = Math.PI / 2; pipe.position.set(plinthX - 0.85, 1.15, tz); wg.add(pipe);
      });
      [-3.45, 3.25].forEach((sx) => {
        const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), new THREE.MeshStandardMaterial({ color: 0x4ba646, flatShading: true }));
        bush.scale.set(1.05, 0.72, 0.85); bush.position.set(sx, 0.48, padD / 2 - 0.55); wg.add(bush);
      });
      const wLamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), lampMat);
      wLamp.position.set(bx, 2.52, bd / 2 + 0.14); wg.add(wLamp);
      addNightLight(-45.6, 4.2, 29.8, 22, 14);
      scene.add(wg);
    }

    // Curved Red Multipurpose Dome (โดม พระธรรมวชิรานุวัตร — with signboard facing Football Field & Thai Flagpole INSIDE!)
    const domeGroup = new THREE.Group();
    domeGroup.position.set(-0.2, 0, 12.2); domeGroup.rotation.y = SOUTH_TILT;
    const dFloor = new THREE.Mesh(new THREE.BoxGeometry(36.8, 0.34, 13.6), new THREE.MeshStandardMaterial({ color: 0x2b7bbb }));
    dFloor.position.y = 0.17; domeGroup.add(dFloor);
    const domeArch = createBarrelRoof(38.2, 15.4, 4.8, 0.45, roofRed);
    domeArch.position.y = 4.6; domeGroup.add(domeArch);
    [-16, -8, 0, 8, 16].forEach((cx) => {
      [-6.3, 6.3].forEach((cz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 4.6, 8), steelWhite);
        col.position.set(cx, 2.3, cz); domeGroup.add(col);
      });
    });
    // Mounted Dome Signboard "โดม พระธรรมวชิรานุวัตร" directly under front North beam facing Football Field
    {
      const dBacking = new THREE.Mesh(new THREE.BoxGeometry(13.84, 2.35, 0.22), new THREE.MeshStandardMaterial({ color: 0xe6d39c, roughness: 0.65 }));
      dBacking.position.set(0, 3.5, -6.56); domeGroup.add(dBacking);
      const dc = document.createElement('canvas'); dc.width = 1024; dc.height = 192;
      const dctx = dc.getContext('2d');
      dctx.fillStyle = '#f6edc0'; dctx.fillRect(0, 0, 1024, 192);
      dctx.strokeStyle = '#d6bf77'; dctx.lineWidth = 10; dctx.strokeRect(5, 5, 1014, 182);
      dctx.textAlign = 'center'; dctx.textBaseline = 'middle';
      dctx.font = 'bold 74px "Prompt", sans-serif';
      dctx.lineWidth = 5; dctx.strokeStyle = '#5c1414';
      dctx.strokeText('โดม พระธรรมวชิรานุวัตร', 512, 84, 968);
      dctx.fillStyle = '#c82333'; dctx.fillText('โดม พระธรรมวชิรานุวัตร', 512, 84, 968);
      dctx.font = 'bold 34px "Prompt", sans-serif'; dctx.fillStyle = '#9e1c24';
      dctx.fillText('(แย้ม กิตฺตินฺธโร)', 512, 152, 944);
      const dTex = new THREE.CanvasTexture(dc); dTex.colorSpace = THREE.SRGBColorSpace;
      const dPlane = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 2.15), new THREE.MeshStandardMaterial({ map: dTex, roughness: 0.5 }));
      dPlane.position.set(0, 3.5, -6.68); dPlane.rotation.y = Math.PI; domeGroup.add(dPlane);
      const bracketMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
      [-5.2, -1.8, 1.8, 5.2].forEach((bx) => {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.9, 0.18), bracketMat);
        h.position.set(bx, 4.45, -6.42); domeGroup.add(h);
      });
    }
    // Thai Flagpole INSIDE the Dome
    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.9, 0.5, 8), whiteMat);
    pBase.position.set(0, 0.59, -2.0); domeGroup.add(pBase);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.8, 8), steelWhite);
    pole.position.set(0, 3.99, -2.0); domeGroup.add(pole);
    const flagC = document.createElement('canvas'); flagC.width = 128; flagC.height = 80;
    const flx = flagC.getContext('2d');
    flx.fillStyle = '#d92626'; flx.fillRect(0, 0, 128, 80);
    flx.fillStyle = '#ffffff'; flx.fillRect(0, 13, 128, 54);
    flx.fillStyle = '#1e3a8a'; flx.fillRect(0, 26, 128, 28);
    const flagTex = new THREE.CanvasTexture(flagC); flagTex.colorSpace = THREE.SRGBColorSpace;
    const thaiFlag = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.55), new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide }));
    thaiFlag.position.set(1.3, 6.55, -2.0); domeGroup.add(thaiFlag);
    scene.add(domeGroup);
    addNightLight(-0.2, 7.5, 12.2, 70, 36);

    // Entrance Gate (Photo 1 accurate: blue/gold signboard, white steel truss, iron gate, guard booth, white/pink wing, curved white canopy, Thai & yellow flags!)
    {
      const g = new THREE.Group();
      g.position.set(28.4, 0, -29.2); g.rotation.y = Math.PI / 2 + eastRoadAngle;
      const drive = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.14, 16.0), new THREE.MeshStandardMaterial({ color: 0xc9c3b8 }));
      drive.position.set(0, 0.07, -6.5); drive.receiveShadow = true; g.add(drive);
      [-4.6, -4.0, 4.0, 4.6].forEach((px) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 8), whiteMat);
        p.position.set(px, 2.6, 0.4); p.castShadow = true; g.add(p);
        const fin = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), goldMat);
        fin.position.set(px, 5.38, 0.4); g.add(fin);
      });
      [3.85, 4.4, 4.95].forEach((hy) => {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 0.12), whiteMat);
        bar.position.set(0, hy, 0.4); g.add(bar);
      });
      [-4.8, 4.8].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.4, 0.95), roofTerra);
        pier.position.set(px, 1.2, 0.4); g.add(pier);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), lampMat);
        l.position.set(px, 2.65, 0.4); g.add(l);
      });
      const signFrame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.78, 0.28), new THREE.MeshStandardMaterial({ color: 0x1e4d8c, roughness: 0.42 }));
      signFrame.position.set(0, 4.42, 0.46); signFrame.castShadow = true; g.add(signFrame);
      const entTex = makeSignTex(768, 176, '#1e4d8c', '#ffffff', 'โรงเรียนสามพรานวิทยา', 'สถานศึกษาที่ได้รับรางวัลพระราชทาน ปีการศึกษา ๒๕๔๒', '#fcd34d');
      const entMat = new THREE.MeshStandardMaterial({ map: entTex, roughness: 0.42 });
      const sf = new THREE.Mesh(new THREE.PlaneGeometry(7.45, 1.65), entMat);
      sf.position.set(0, 4.42, 0.62); g.add(sf);
      const sb = sf.clone(); sb.rotation.y = Math.PI; sb.position.z = 0.30; g.add(sb);
      // Iron fence gate
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x3a2d28, roughness: 0.55, metalness: 0.6 });
      const rTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.09, 0.09), ironMat);
      rTop.position.set(3.2, 1.85, 0.4); g.add(rTop);
      const rBot = rTop.clone(); rBot.position.y = 0.35; g.add(rBot);
      for (let i = 0; i < 10; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.06), ironMat);
        bar.position.set(1.75 + i * 0.32, 1.1, 0.4); g.add(bar);
      }
      // Boom barrier
      const boom = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 0.14), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
      boom.position.set(-1.3, 1.68, 0.1); boom.rotation.z = 0.28; g.add(boom);
      // Guard booth with red awning on Left (-X)
      const booth = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.35, 2.0), whiteMat);
      booth.position.set(-5.0, 1.18, -0.35); booth.castShadow = true; g.add(booth);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.2, 2.8), coralMat);
      awning.position.set(-4.65, 2.42, -0.35); awning.rotation.z = -0.18; g.add(awning);
      // White & pastel-pink Building 1 wing + curved white canopy on Right (+X)
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 6.2, 8.6), whiteMat);
      wing.position.set(6.0, 3.1, -3.8); wing.castShadow = true; g.add(wing);
      [2.2, 4.4, 6.0].forEach((py) => {
        const pb = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.45, 8.8), pinkTrim);
        pb.position.set(6.0, py, -3.8); g.add(pb);
      });
      const whiteCanopy = createBarrelRoof(4.2, 2.6, 0.75, 0.14, whiteMat);
      whiteCanopy.rotation.y = Math.PI / 2; whiteCanopy.position.set(4.5, 2.35, -0.8); g.add(whiteCanopy);
      // Alternating Thai national & royal yellow flags
      const fRed = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
      const fBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8 });
      const fYel = new THREE.MeshStandardMaterial({ color: 0xfacc15 });
      [0.1, -1.5, -3.1, -4.7].forEach((fz, idx) => {
        const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6), whiteMat);
        fp.position.set(3.55, 1.3, fz); g.add(fp);
        if (idx % 2 === 0) {
          const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.75), fRed); t1.position.set(3.55, 2.45, fz - 0.36);
          const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.18, 0.75), fBlue); t2.position.set(3.55, 2.26, fz - 0.36);
          const t3 = t1.clone(); t3.position.y = 2.08;
          g.add(t1, t2, t3);
        } else {
          const yf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.75), fYel);
          yf.position.set(3.55, 2.28, fz - 0.36); g.add(yf);
        }
      });
      // Hedge planters
      [-2.5, -5.8].forEach((hz) => {
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.65, 2.4), new THREE.MeshStandardMaterial({ color: 0x3f9142, flatShading: true }));
        h.position.set(3.75, 0.32, hz); g.add(h);
      });
      // Standing Golden Buddha Statue on tiered red-and-gold pedestal (Left side of Entrance Gate)
      {
        const shrine = new THREE.Group();
        shrine.position.set(-8.6, 0, -1.35);
        const sRed = new THREE.MeshStandardMaterial({ color: 0xa83232, roughness: 0.62 });
        const bGold = new THREE.MeshStandardMaterial({ color: 0xf2bd30, roughness: 0.3, metalness: 0.72 });
        const b1p = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.55, 2.3), sRed); b1p.position.y = 0.28; shrine.add(b1p);
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.16, 2.48), bGold); r1.position.y = 0.62; shrine.add(r1);
        const b2p = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 1.7), sRed); b2p.position.y = 1.04; shrine.add(b2p);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 1.85), bGold); r2.position.y = 1.48; shrine.add(r2);
        [[-1.08, -0.98], [1.08, -0.98], [-1.08, 0.98], [1.08, 0.98]].forEach(([ox, oz]) => {
          const post = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 6), bGold); post.position.set(ox, 0.92, oz); shrine.add(post);
        });
        const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 0.28, 10), bGold); lotus.position.y = 1.7; shrine.add(lotus);
        const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, 1.95, 10), bGold); robe.position.y = 2.8; shrine.add(robe);
        const chest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.38), bGold); chest.position.y = 3.5; shrine.add(chest);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), bGold); head.position.y = 4.06; shrine.add(head);
        const ush = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.42, 8), bGold); ush.position.y = 4.44; shrine.add(ush);
        const fHedge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.72, 1.05), new THREE.MeshStandardMaterial({ color: 0x3f9142, flatShading: true }));
        fHedge.position.set(0.2, 0.36, 2.25); shrine.add(fHedge);
        [[-2.5, -0.5, 0.95], [0.4, -2.0, 0.85]].forEach(([tx, tz, ts]) => {
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.9 * ts, 6), new THREE.MeshStandardMaterial({ color: 0x6e472f }));
          tr.position.set(tx, 0.95 * ts, tz); shrine.add(tr);
          const cn = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45 * ts, 1), new THREE.MeshStandardMaterial({ color: 0x47a846, flatShading: true }));
          cn.position.set(tx, 2.65 * ts, tz); shrine.add(cn);
        });
        g.add(shrine);
        addNightLight(26.6, 5.0, -20.8, 26, 16);
      }
      scene.add(g);
      addNightLight(28.4, 5.4, -29.2, 42, 24);
    }

    // Exit Gate (Aligned squarely with South Concrete Road at z = 23.35)
    {
      const g = new THREE.Group();
      g.position.set(eastRoadX(23.35) - 4.8, 0, 23.35); g.rotation.y = Math.PI / 2 + eastRoadAngle;
      [-3.4, 3.4].forEach((px) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.8, 1.05), whiteMat);
        p.position.set(px, 1.9, 0); g.add(p);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), lampMat);
        l.position.set(px, 4.4, 0); g.add(l);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.35, 0.85), roofTerra);
      beam.position.y = 4.15; g.add(beam);
      scene.add(g);
      addNightLight(eastRoadX(23.35) - 4.8, 4.8, 23.35, 34, 20);
    }

    // Brown-roofed house & Creators Diorama (ผู้จัดทำ)
    {
      const hx = eastRoadX(25) + 16.5;
      const hg = new THREE.Group();
      hg.position.set(hx, 0, 25);
      const hBody = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.0, 6.8), cream);
      hBody.position.y = 2.0; hBody.castShadow = true; hBody.receiveShadow = true; hg.add(hBody);
      const hRoof = createHippedRoof(9.6, 1.8, 7.8, 1.1, new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.72, flatShading: true }));
      hRoof.position.y = 4.0; hg.add(hRoof);
      const hDoor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.2, 0.14), new THREE.MeshStandardMaterial({ color: 0x6e472f }));
      hDoor.position.set(0, 1.1, 3.45); hg.add(hDoor);
      [-2.2, 2.2].forEach((wx) => {
        const hw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 0.14), winMat);
        hw.position.set(wx, 2.2, 3.45); hg.add(hw);
      });
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.9), new THREE.MeshStandardMaterial({ color: 0x854d0e }));
      canopy.position.set(0, 2.38, 3.8); canopy.rotation.x = 0.18; hg.add(canopy);
      scene.add(hg);

      const cg = new THREE.Group();
      cg.position.set(hx, 0, 30.8);
      const patio = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 4.0), new THREE.MeshStandardMaterial({ color: 0xe6dfd3 }));
      patio.position.y = 0.08; patio.receiveShadow = true; cg.add(patio);
      const mSkin = new THREE.MeshStandardMaterial({ color: 0xffd7ba });
      const mHair = new THREE.MeshStandardMaterial({ color: 0x1f1b24 });
      const mNavy = new THREE.MeshStandardMaterial({ color: 0x1e3a8a });
      const mShort = new THREE.MeshStandardMaterial({ color: 0x1f2937 });
      const mShoe = new THREE.MeshStandardMaterial({ color: 0x111827 });
      const mPink = new THREE.MeshStandardMaterial({ color: 0xec4899 });
      const addLegs = (p) => [-0.16, 0.16].forEach((lx) => {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), mShoe); sh.position.set(lx, 0.23, 0.05); p.add(sh);
        const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.18, 8), whiteMat); sk.position.set(lx, 0.39, 0); p.add(sk);
        const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.38, 8), mSkin); lg.position.set(lx, 0.66, 0); p.add(lg);
      });
      const addEyes = (p, hy) => {
        [-0.14, 0.14].forEach((ex) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.048, 6, 6), mShoe); e.position.set(ex, hy + 0.04, 0.41); p.add(e); });
        const sm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.04), mPink); sm.position.set(0, hy - 0.13, 0.42); p.add(sm);
      };
      // Girl
      const girl = new THREE.Group(); girl.position.set(-1.95, 0, -0.55); addLegs(girl);
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 0.62, 12), mNavy); skirt.position.y = 1.06; girl.add(skirt);
      const gt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.44), whiteMat); gt.position.y = 1.66; girl.add(gt);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), mNavy); rib.position.set(0, 1.88, 0.24); girl.add(rib);
      const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.58, 8), mSkin); gr.position.set(0.46, 1.6, 0); gr.rotation.z = 0.22; girl.add(gr);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.58, 8), mSkin); gl.position.set(-0.5, 1.98, 0.08); gl.rotation.z = 2.4; girl.add(gl);
      const gh = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 10), mSkin); gh.position.y = 2.42; girl.add(gh);
      const ght = new THREE.Mesh(new THREE.SphereGeometry(0.47, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), mHair); ght.position.set(0, 2.45, -0.02); girl.add(ght);
      const ghb = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.34), mHair); ghb.position.set(0, 2.18, -0.24); girl.add(ghb);
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.14), mPink); bow.position.set(0.24, 2.8, 0.1); bow.rotation.z = -0.35; girl.add(bow);
      addEyes(girl, 2.42); cg.add(girl);
      // Boy
      const boy = new THREE.Group(); boy.position.set(1.95, 0, -0.55); addLegs(boy);
      const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.46), mShort); shorts.position.y = 1.04; boy.add(shorts);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.1, 0.49), new THREE.MeshStandardMaterial({ color: 0x92400e })); belt.position.y = 1.29; boy.add(belt);
      const bt = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.78, 0.48), whiteMat); bt.position.y = 1.68; boy.add(bt);
      const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.6, 8), mSkin); bl.position.set(-0.48, 1.62, 0); bl.rotation.z = -0.22; boy.add(bl);
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.6, 8), mSkin); br.position.set(0.52, 2.0, 0.08); br.rotation.z = -2.4; boy.add(br);
      const bh = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), mSkin); bh.position.y = 2.46; boy.add(bh);
      const bht = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), mHair); bht.position.set(0, 2.5, -0.04); boy.add(bht);
      const bhb = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.24), mHair); bhb.position.set(0, 2.38, -0.28); boy.add(bhb);
      addEyes(boy, 2.46); cg.add(boy);
      // Standing Creators Signboard
      const pMat = new THREE.MeshStandardMaterial({ color: 0x475569 });
      [-1.45, 1.45].forEach((px) => { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 0.12), pMat); leg.position.set(px, 0.85, 0.92); cg.add(leg); });
      const sb = new THREE.Mesh(new THREE.BoxGeometry(3.65, 1.58, 0.14), pMat); sb.position.set(0, 1.05, 0.92); cg.add(sb);
      const sc = document.createElement('canvas'); sc.width = 1024; sc.height = 440;
      const sctx = sc.getContext('2d');
      sctx.fillStyle = '#fffdf7'; sctx.fillRect(0, 0, 1024, 440);
      sctx.fillStyle = '#1e4d8c'; sctx.fillRect(0, 0, 1024, 128);
      sctx.fillStyle = '#fcd34d'; sctx.fillRect(0, 124, 1024, 8);
      sctx.strokeStyle = '#1e4d8c'; sctx.lineWidth = 14; sctx.strokeRect(7, 7, 1010, 426);
      sctx.fillStyle = '#fcd34d'; sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
      sctx.font = 'bold 62px "Prompt", sans-serif'; sctx.fillText('ผู้จัดทำ', 512, 66);
      sctx.fillStyle = '#ec4899'; sctx.beginPath(); sctx.arc(82, 224, 18, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = '#1f2937'; sctx.textAlign = 'left'; sctx.font = 'bold 46px "Prompt", sans-serif';
      sctx.fillText('น.ส.กวินตรา ปองตี เลขที่ 14 ม.6/4', 120, 226, 870);
      sctx.strokeStyle = 'rgba(30,77,140,0.16)'; sctx.lineWidth = 3; sctx.beginPath(); sctx.moveTo(80, 286); sctx.lineTo(944, 286); sctx.stroke();
      sctx.fillStyle = '#2563eb'; sctx.beginPath(); sctx.arc(82, 348, 18, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = '#1f2937'; sctx.fillText('นายคมกริช ใจกล้า เลขที่ 6 ม.6/4', 120, 350, 870);
      const sTex = new THREE.CanvasTexture(sc); sTex.colorSpace = THREE.SRGBColorSpace;
      const sf = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 1.5), new THREE.MeshStandardMaterial({ map: sTex }));
      sf.position.set(0, 1.05, 1.0); cg.add(sf);
      const sBack = sf.clone(); sBack.rotation.y = Math.PI; sBack.position.z = 0.84; cg.add(sBack);
      scene.add(cg);
      addNightLight(hx, 3.8, 32.0, 22, 14);
    }

    // Lush trees, Flame trees (ต้นหางนกยูง), bushes & flowerbed gardens!
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5338 });
    const leafMats = [
      new THREE.MeshStandardMaterial({ color: 0x47a846, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x57be4e, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x3b9140, flatShading: true }),
    ];
    const addTree = (x, z, s = 1.0, idx = 0) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 2.2, 6), trunkMat);
      t.position.set(x, 1.1 * s, z); t.scale.setScalar(s); t.castShadow = true; scene.add(t);
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.75, 1), leafMats[idx % leafMats.length]);
      c.position.set(x, 3.05 * s, z); c.scale.set(s, s * 0.88, s); c.castShadow = true; scene.add(c);
    };
    const treeList = [];
    for (let x = -34; x <= 16; x += 5.0) {
      if (Math.abs(x - 6) < 2.8) continue;
      treeList.push([x, 35.4 + (x + 10) * 0.04, 0.95]);
    }
    for (let z = -22; z <= 18; z += 6.5) treeList.push([eastRoadX(z) + 5.6, z, 0.96]);
    [
      [-18.2, 4.4, 0.92], [12.2, -24.2, 0.96], [4.8, -24.1, 1.0],
      [-3.2, -24.2, 1.02], [-10.8, -24.3, 0.95],
      [-50.5, -24.5, 1.15], [-50.5, -34.5, 1.12], [-49.5, -17.2, 0.98],
      [19.8, 10.6, 0.88], [19.8, 16.5, 0.88],
    ].forEach((t) => treeList.push(t));
    treeList.forEach(([tx, tz, sc], i) => addTree(tx, tz, sc, i));

    // Shaded seating pavilions (ซุ้มนั่งเล่น) beside Discipline Office north of football field
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5a3b, roughness: 0.82 });
    [[8.6, -24.0], [0.8, -24.0], [-7.0, -24.2]].forEach(([px, pz]) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, pz); pg.rotation.y = SOUTH_TILT * 0.6;
      const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 2.8), concreteMat);
      base.position.y = 0.12; base.receiveShadow = true; pg.add(base);
      [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]].forEach(([cx, cz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.25, 6), woodMat);
        post.position.set(cx, 1.32, cz); post.castShadow = true; pg.add(post);
      });
      const r = createGableRoof(4.1, 1.15, 3.5, roofTerra, true);
      r.position.y = 2.38; pg.add(r);
      const tTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.85), woodMat);
      tTop.position.y = 0.78; pg.add(tTop);
      const tLeg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.56, 0.45), concreteMat);
      tLeg.position.y = 0.48; pg.add(tLeg);
      [-0.78, 0.78].forEach((bz) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.32), woodMat);
        b.position.set(0, 0.48, bz); pg.add(b);
      });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), lampMat);
      bulb.position.y = 2.18; pg.add(bulb);
      scene.add(pg);
    });

    // Red-orange Flame Trees (ต้นหางนกยูง) matching Photo 2 foreground!
    const flameMat = new THREE.MeshStandardMaterial({ color: 0xf94c10, flatShading: true });
    [[18.8, 4.2, 1.08], [12.2, 4.2, 0.9], [-18.2, 4.2, 0.92]].forEach(([fx, fz, sc]) => {
      addTree(fx, fz, sc, 2);
      [[-0.8, 3.3, 0.5, 0.95], [0.85, 3.4, -0.35, 0.85], [0.15, 3.6, 0.65, 0.78]].forEach(([bx, by, bz, br]) => {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(br * sc, 0), flameMat);
        b.position.set(fx + bx * sc, by * sc, fz + bz * sc); scene.add(b);
      });
    });

    // Trimmed bushes & flowerbed gardens clear of internal roads
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x3da34d, flatShading: true });
    const flColors = [0xf43f5e, 0xfbbf24, 0xfb7185, 0xc084fc, 0xf97316];
    [
      [-18.2, -14.8, 1.0, 2.2], [-18.2, -8.4, 1.0, 2.2], [10.2, -31.6, 3.6, 1.0],
      [1.8, -31.6, 3.0, 1.0], [8.6, -21.9, 2.6, 0.8], [0.8, -21.9, 2.6, 0.8],
      [-7.0, -22.0, 2.6, 0.8], [21.2, -16.5, 1.0, 3.6], [20.4, 1.2, 1.1, 3.8],
      [-18.2, 2.8, 1.0, 2.0],
    ].forEach(([gx, gz, gw, gd], idx) => {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(gw, 0.24, gd), concreteMat);
      bed.position.set(gx, 0.12, gz); scene.add(bed);
      const bush = new THREE.Mesh(new THREE.BoxGeometry(gw - 0.22, 0.56, gd - 0.22), bushMat);
      bush.position.set(gx, 0.44, gz); scene.add(bush);
      const n = Math.max(2, Math.floor((gw + gd) * 0.7));
      for (let f = 0; f < n; f++) {
        const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: flColors[(idx + f) % flColors.length], flatShading: true }));
        const t = (f + 0.5) / n - 0.5;
        fl.position.set(gw > gd ? gx + t * (gw - 0.5) : gx + ((f % 2) - 0.5) * 0.35, 0.78, gd >= gw ? gz + t * (gd - 0.5) : gz + ((f % 2) - 0.5) * 0.35);
        scene.add(fl);
      }
    });

    // UI + Flying camera
    let selectedId = null;
    let fly = null;
    const labelsWrap = document.getElementById('labels');
    const menuEl = document.getElementById('menu');
    const labelMap = new Map();

    const selectLoc = (id) => {
      selectedId = id;
      const loc = LOCATIONS.find((l) => l.id === id);
      if (!loc) return;
      const [lx, ly, lz] = loc.position;
      const [ox, oy, oz] = loc.cameraOffset;
      fly = { pos: new THREE.Vector3(lx + ox, ly + oy, lz + oz), tgt: new THREE.Vector3(lx, ly + 2, lz) };
      document.getElementById('detail-title').textContent = loc.name;
      document.getElementById('detail-pos').textContent = loc.categoryLabel + ' · ' + loc.positionNote;
      document.getElementById('detail-desc').textContent = loc.description;
      const ul = document.getElementById('detail-list');
      ul.innerHTML = loc.highlights.map((h) => '<li>' + h + '</li>').join('');
      document.getElementById('detail').classList.add('open');
      menuEl.querySelectorAll('.menu-btn').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
      labelMap.forEach((btn, key) => btn.classList.toggle('active', key === id));
    };

    document.getElementById('detail-close').onclick = () => {
      selectedId = null;
      document.getElementById('detail').classList.remove('open');
      menuEl.querySelectorAll('.menu-btn').forEach((b) => b.classList.remove('active'));
      labelMap.forEach((btn) => btn.classList.remove('active'));
    };

    LOCATIONS.forEach((loc) => {
      const mb = document.createElement('button');
      mb.className = 'menu-btn';
      mb.dataset.id = loc.id;
      mb.innerHTML = '<span class="dot" style="background:' + loc.accentColor + '"></span><span>' + loc.name + '</span>';
      mb.onclick = () => selectLoc(loc.id);
      menuEl.appendChild(mb);

      if (loc.showFloatingLabel) {
        const lb = document.createElement('button');
        lb.className = 'label-btn';
        lb.innerHTML = '<span class="dot" style="background:' + loc.accentColor + '"></span><span>' + loc.shortName + '</span>';
        lb.onclick = () => selectLoc(loc.id);
        labelsWrap.appendChild(lb);
        labelMap.set(loc.id, lb);
      }
    });

    const resetBtn = document.createElement('button');
    resetBtn.className = 'menu-btn';
    resetBtn.style.marginTop = '6px';
    resetBtn.style.borderTop = '1px solid rgba(148,163,184,0.3)';
    resetBtn.textContent = 'กลับภาพรวมทั้งหมด';
    resetBtn.onclick = () => {
      fly = { pos: new THREE.Vector3(4, 72, 74), tgt: new THREE.Vector3(-3, 0, -2) };
    };
    menuEl.appendChild(resetBtn);

    // Day/Night slider
    const slider = document.getElementById('time-slider');
    const timeLabel = document.getElementById('time-label');
    const applyTime = (h) => {
      const hh = Math.floor(h) % 24;
      const mm = Math.floor((h % 1) * 60);
      timeLabel.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ' น.';
      const elev = Math.sin(((h - 6) / 12) * Math.PI);
      const day = Math.max(0, Math.min(1, (elev + 0.15) / 0.55));
      const night = 1 - day;
      const isNight = night > 0.55;
      document.body.classList.toggle('night', isNight);
      labelMap.forEach((btn) => btn.classList.toggle('night', isNight));
      const sky = new THREE.Color(0x0f1a33).lerp(new THREE.Color(0xbce4ff), day);
      scene.background.copy(sky);
      scene.fog.color.copy(sky);
      sun.intensity = 0.55 + day * 1.55;
      hemi.intensity = 0.45 + day * 0.55;
      winMat.emissiveIntensity = night * 2.1;
      lampMat.emissiveIntensity = 0.1 + night * 3.0;
      nightLights.forEach((n) => n.light.intensity = n.maxI * night);
    };
    slider.oninput = (e) => applyTime(parseFloat(e.target.value));
    document.querySelectorAll('.preset-btn').forEach((b) => {
      b.onclick = () => { slider.value = b.dataset.hour; applyTime(parseFloat(b.dataset.hour)); };
    });
    applyTime(10.5);

    controls.addEventListener('start', () => { fly = null; });
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    const tmp = new THREE.Vector3();
    function animate() {
      requestAnimationFrame(animate);
      if (fly) {
        camera.position.lerp(fly.pos, 0.08);
        controls.target.lerp(fly.tgt, 0.08);
        if (camera.position.distanceTo(fly.pos) < 0.3) fly = null;
      }
      controls.update();
      renderer.render(scene, camera);

      const w = window.innerWidth, h = window.innerHeight;
      LOCATIONS.forEach((loc) => {
        const btn = labelMap.get(loc.id);
        if (!btn) return;
        tmp.set(loc.position[0], loc.labelHeight, loc.position[2]).project(camera);
        if (tmp.z >= -1 && tmp.z <= 1) {
          btn.style.opacity = '1';
          btn.style.transform = 'translate3d(' + ((tmp.x * 0.5 + 0.5) * w) + 'px,' + ((-tmp.y * 0.5 + 0.5) * h) + 'px,0) translate(-50%,-100%)';
        } else {
          btn.style.opacity = '0';
        }
      });
    }
    animate();
  </script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'sampran-witthaya-3d-map.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
