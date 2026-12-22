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
    addPad(6.5, 6.5, -21.2, -28.0); addPad(6.5, 6.5, -21.2, 22.4); addPad(6.5, 6.5, 22.2, 22.2);
    addPad(6.2, 7.6, 22.5, 25.4, eastRoadAngle); addPad(9.6, 6.2, 25.4, -29.2, eastRoadAngle);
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
    addFenceWall(75.0, -16.0, 33.8, SOUTH_TILT);
    addFenceWall(78.4, -53.4, -5.2, Math.PI / 2);
    addFenceWall(9.0, eastRoadX(-39.6) - 4.8, -39.6, Math.PI / 2 + eastRoadAngle);
    addFenceWall(48.6, eastRoadX(1.0) - 4.8, 1.0, Math.PI / 2 + eastRoadAngle);
    addFenceWall(4.2, eastRoadX(33.4) - 4.8, 33.4, Math.PI / 2 + eastRoadAngle);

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

    // อาคาร 1 (North side of Concrete Entrance Road — White & Pastel Pink)
    const b1 = addBoxBuilding(4.2, -35.8, 30.0, 7.4, 7.2, SOUTH_TILT, whiteMat, roofDark, 3, pinkTrim);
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

    // อาคาร 3 (with Jay Chanathip "The Inspiration" mural on North end wall!)
    const b3G = addBoxBuilding(-29.4, 1.5, 9.2, 34.4, 6.8, EAST_TILT, cream, roofRed, 3);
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
    addBoxBuilding(-8.5, 29.0, 55.2, 7.4, 7.4, SOUTH_TILT, cream, roofTerra, 3, roofTerra); // อาคาร 2 (คั่นด้วยถนนกับโดม)

    // Curved Red Multipurpose Dome (with Thai Flagpole INSIDE!)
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
      scene.add(g);
      addNightLight(28.4, 5.4, -29.2, 42, 24);
    }

    // Exit Gate (Lower Right near Building 2)
    {
      const g = new THREE.Group();
      g.position.set(22.8, 0, 27.6); g.rotation.y = Math.PI / 2 + eastRoadAngle;
      [-3.4, 3.4].forEach((px) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.05, 3.8, 1.05), whiteMat);
        p.position.set(px, 1.9, 0); g.add(p);
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), lampMat);
        l.position.set(px, 4.4, 0); g.add(l);
      });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.35, 0.85), roofTerra);
      beam.position.y = 4.15; g.add(beam);
      scene.add(g);
      addNightLight(22.8, 4.8, 27.6, 34, 20);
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
    for (let x = -34; x <= 16; x += 5.0) treeList.push([x, 35.4 + (x + 10) * 0.04, 0.95]);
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
