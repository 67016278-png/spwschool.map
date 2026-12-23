import * as THREE from 'three';

export interface CampusTextureSet {
  footballField: THREE.CanvasTexture;
  domeCourt: THREE.CanvasTexture;
  roofRed: THREE.CanvasTexture;
  roofTerracotta: THREE.CanvasTexture;
  roofDarkMetal: THREE.CanvasTexture;
  roofYellow: THREE.CanvasTexture;
  roofDomeRed: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  entranceSign: THREE.CanvasTexture;
  exitSign: THREE.CanvasTexture;
  musicHomeEcSign: THREE.CanvasTexture;
  ruamjaiSign: THREE.CanvasTexture;
  building1Sign: THREE.CanvasTexture;
  domeSign: THREE.CanvasTexture;
  fieldMonument: THREE.CanvasTexture;
  creatorsSign: THREE.CanvasTexture;
  grassGround: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function createFootballFieldTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Base grass border
  ctx.fillStyle = '#5fae4e';
  ctx.fillRect(0, 0, w, h);

  // Mowed stripes (horizontal bands across the N-S pitch)
  const marginX = 72;
  const marginY = 64;
  const pitchW = w - marginX * 2;
  const pitchH = h - marginY * 2;
  const stripes = 10;
  const stripeH = pitchH / stripes;

  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#57b847' : '#65c452';
    ctx.fillRect(marginX - 18, marginY - 18 + i * stripeH, pitchW + 36, stripeH + 3.6);
  }

  // Subtle turf grain dots for rich low-poly warmth
  for (let i = 0; i < 4200; i++) {
    const gx = Math.random() * w;
    const gy = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(20,60,15,0.045)';
    ctx.fillRect(gx, gy, 3 + Math.random() * 4, 3 + Math.random() * 4);
  }

  // Lightly worn dirt patch near goals (matches real aerial photo authenticity)
  const addWear = (cx: number, cy: number, rx: number, ry: number) => {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    grad.addColorStop(0, 'rgba(182, 165, 118, 0.24)');
    grad.addColorStop(1, 'rgba(182, 165, 118, 0)');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  addWear(w / 2, marginY + 34, 88, 52);
  addWear(w / 2, h - marginY - 34, 96, 56);
  addWear(w / 2, h / 2, 74, 58);

  // Crisp white pitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer touchline
  ctx.strokeRect(marginX, marginY, pitchW, pitchH);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(marginX, h / 2);
  ctx.lineTo(w - marginX, h / 2);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 8, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas (North & South)
  const penW = 420;
  const penH = 148;
  const goalBoxW = 200;
  const goalBoxH = 58;

  // North penalty box
  ctx.strokeRect(w / 2 - penW / 2, marginY, penW, penH);
  ctx.strokeRect(w / 2 - goalBoxW / 2, marginY, goalBoxW, goalBoxH);
  ctx.beginPath();
  ctx.arc(w / 2, marginY + 104, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, marginY + 104, 72, Math.PI * 0.21, Math.PI * 0.79);
  ctx.stroke();

  // South penalty box
  ctx.strokeRect(w / 2 - penW / 2, h - marginY - penH, penW, penH);
  ctx.strokeRect(w / 2 - goalBoxW / 2, h - marginY - goalBoxH, goalBoxW, goalBoxH);
  ctx.beginPath();
  ctx.arc(w / 2, h - marginY - 104, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w / 2, h - marginY - 104, 72, Math.PI * 1.21, Math.PI * 1.79);
  ctx.stroke();

  // Corner arcs
  const cr = 24;
  ctx.beginPath();
  ctx.arc(marginX, marginY, cr, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - marginX, marginY, cr, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(marginX, h - marginY, cr, -Math.PI / 2, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w - marginX, h - marginY, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();

  return finalizeTexture(canvas, anisotropy);
}

function createDomeCourtTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm concrete apron around court
  ctx.fillStyle = '#d6d3cd';
  ctx.fillRect(0, 0, w, h);

  // Outer teal surround
  ctx.fillStyle = '#1f9d8f';
  ctx.fillRect(46, 36, w - 92, h - 72);

  // Main blue court
  ctx.fillStyle = '#2b7bbb';
  ctx.fillRect(88, 68, w - 176, h - 136);

  // White court markings
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(88, 68, w - 176, h - 136);

  ctx.beginPath();
  ctx.moveTo(w / 2, 68);
  ctx.lineTo(w / 2, h - 68);
  ctx.stroke();

  // Center circle
  ctx.fillStyle = '#e07a5f';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Basketball keys left & right
  ctx.fillStyle = '#f2a65a';
  ctx.fillRect(88, h / 2 - 58, 128, 116);
  ctx.strokeRect(88, h / 2 - 58, 128, 116);
  ctx.beginPath();
  ctx.arc(88 + 128, h / 2, 58, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();

  ctx.fillRect(w - 88 - 128, h / 2 - 58, 128, 116);
  ctx.strokeRect(w - 88 - 128, h / 2 - 58, 128, 116);
  ctx.beginPath();
  ctx.arc(w - 88 - 128, h / 2, 58, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();

  return finalizeTexture(canvas, anisotropy);
}

function createCorrugatedRoofTexture(
  baseHex: string,
  ribLight: string,
  ribDark: string,
  ribs: number,
  horizontal: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);

  const step = s / ribs;
  for (let i = 0; i < ribs; i++) {
    if (horizontal) {
      ctx.fillStyle = ribLight;
      ctx.fillRect(0, i * step, s, step * 0.35);
      ctx.fillStyle = ribDark;
      ctx.fillRect(0, i * step + step * 0.65, s, step * 0.35);
    } else {
      ctx.fillStyle = ribLight;
      ctx.fillRect(i * step, 0, step * 0.35, s);
      ctx.fillStyle = ribDark;
      ctx.fillRect(i * step + step * 0.65, 0, step * 0.35, s);
    }
  }

  // Subtle horizontal seam lines for tile roofs
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let j = 0; j < 6; j++) {
    const pos = (j + 1) * (s / 6);
    if (horizontal) {
      ctx.fillRect(pos, 0, 2, s);
    } else {
      ctx.fillRect(0, pos, s, 2);
    }
  }

  return finalizeTexture(canvas, anisotropy, repeatX, repeatY);
}

function createAsphaltTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#535a63';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Side shoulder lines
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.fillRect(10, 0, 5, h);
  ctx.fillRect(w - 15, 0, 5, h);

  // Dashed center line
  ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
  for (let y = 16; y < h; y += 64) {
    ctx.fillRect(w / 2 - 4, y, 8, 34);
  }

  return finalizeTexture(canvas, anisotropy, 1, 8);
}

function createGrassGroundTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 512;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8ac46c';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const r = 4 + Math.random() * 14;
    ctx.fillStyle =
      Math.random() > 0.5 ? 'rgba(116, 178, 86, 0.14)' : 'rgba(162, 212, 118, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, anisotropy, 16, 16);
}

function createSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  borderColor: string,
  textColor: string,
  anisotropy: number,
): THREE.CanvasTexture {
  const w = 512;
  const h = 144;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 42px "Prompt", "Tahoma", sans-serif';
  ctx.fillText(title, w / 2, subtitle ? h * 0.41 : h * 0.52, w - 44);

  if (subtitle) {
    ctx.fillStyle = '#fde68a';
    ctx.font = '600 22px "Prompt", "Tahoma", sans-serif';
    ctx.fillText(subtitle, w / 2, h * 0.75);
  }

  return finalizeTexture(canvas, anisotropy);
}

function createDomeSignTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Light warm cream/pale yellow signboard matching reference photo
  ctx.fillStyle = '#f6edc0';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d6bf77';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  // Subtle dark border shadow + bold red Thai lettering
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 74px "Prompt", "Tahoma", sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#5c1414';
  ctx.strokeText('โดม พระธรรมวชิรานุวัตร', w / 2, h * 0.44, w - 56);
  ctx.fillStyle = '#c82333';
  ctx.fillText('โดม พระธรรมวชิรานุวัตร', w / 2, h * 0.44, w - 56);

  ctx.font = 'bold 34px "Prompt", "Tahoma", sans-serif';
  ctx.fillStyle = '#9e1c24';
  ctx.fillText('(แย้ม กิตฺตินฺธโร)', w / 2, h * 0.8, w - 80);

  return finalizeTexture(canvas, anisotropy);
}

function createBuilding1FasciaTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e6a6ba';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 46px "Prompt", "Tahoma", sans-serif';
  ctx.fillStyle = '#1f2937';
  ctx.fillText('อาคารเฉลิมพระเกียรติ ๖ รอบ พระชนมพรรษา', w / 2, h * 0.52, w - 40);
  return finalizeTexture(canvas, anisotropy);
}

function createContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  grad.addColorStop(0.65, 'rgba(15, 23, 42, 0.14)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  return finalizeTexture(canvas, anisotropy);
}

function createFieldMonumentTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // White/cool-concrete base face
  ctx.fillStyle = '#e8edf2';
  ctx.fillRect(0, 0, w, h);

  // Red & white sunburst rays radiating outward from bottom center (matching Photo 2!)
  const ox = w / 2;
  const oy = h - 18;
  const rayColor = '#be3144';
  const rayAngles: [number, number][] = [
    [Math.PI * 0.94, Math.PI * 1.0],
    [Math.PI * 0.80, Math.PI * 0.88],
    [Math.PI * 0.66, Math.PI * 0.74],
    [Math.PI * 0.26, Math.PI * 0.34],
    [Math.PI * 0.12, Math.PI * 0.20],
    [Math.PI * 0.0, Math.PI * 0.06],
  ];
  ctx.fillStyle = rayColor;
  for (const [a0, a1] of rayAngles) {
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ox + Math.cos(a0) * w * 0.78, oy - Math.sin(a0) * w * 0.78);
    ctx.lineTo(ox + Math.cos(a1) * w * 0.78, oy - Math.sin(a1) * w * 0.78);
    ctx.closePath();
    ctx.fill();
  }

  // Soft golden-yellow shield/pentagon crest centered above origin
  ctx.beginPath();
  ctx.moveTo(ox - 178, 28);
  ctx.lineTo(ox + 178, 28);
  ctx.lineTo(ox + 178, 178);
  ctx.quadraticCurveTo(ox + 132, 290, ox, oy);
  ctx.quadraticCurveTo(ox - 132, 290, ox - 178, 178);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, 28, 0, oy);
  grad.addColorStop(0, '#dbd264');
  grad.addColorStop(1, '#ede27e');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = rayColor;
  ctx.stroke();

  // Subtle interlocking rings inside the yellow crest (matching Photo 2!)
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#5c584e';
  const ringCount = 6;
  const startX = ox - 110;
  for (let i = 0; i < ringCount; i++) {
    const rx = startX + i * 44;
    const ry = 188 + (i === 0 || i === 5 ? -10 : 8);
    ctx.beginPath();
    ctx.arc(rx, ry, 28, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Outer red border coping frame
  ctx.strokeStyle = rayColor;
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  return finalizeTexture(canvas, anisotropy);
}

function createCreatorsSignTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Soft warm cream card background with clean rounded border
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, w, h);

  // Header bar matching school blue & gold identity
  ctx.fillStyle = '#1e4d8c';
  ctx.fillRect(0, 0, w, 128);
  ctx.fillStyle = '#fcd34d';
  ctx.fillRect(0, 124, w, 8);

  // Outer border frame
  ctx.strokeStyle = '#1e4d8c';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, w - 14, h - 14);

  // Title
  ctx.fillStyle = '#fcd34d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 62px "Prompt", "Noto Sans Thai", system-ui, sans-serif';
  ctx.fillText('ผู้จัดทำ', w / 2, 66);

  // Row 1: Female creator
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.arc(82, 224, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.textAlign = 'left';
  ctx.font = 'bold 46px "Prompt", "Noto Sans Thai", system-ui, sans-serif';
  ctx.fillText('น.ส.กวินตรา ปองตี เลขที่ 14 ม.6/4', 120, 226, w - 150);

  // Subtle divider
  ctx.strokeStyle = 'rgba(30, 77, 140, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(80, 286);
  ctx.lineTo(w - 80, 286);
  ctx.stroke();

  // Row 2: Male creator
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.arc(82, 348, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1f2937';
  ctx.font = 'bold 46px "Prompt", "Noto Sans Thai", system-ui, sans-serif';
  ctx.fillText('นายคมกริช ใจกล้า เลขที่ 6 ม.6/4', 120, 350, w - 150);

  return finalizeTexture(canvas, anisotropy);
}

export function createCampusTextures(renderer: THREE.WebGLRenderer): CampusTextureSet {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const footballField = createFootballFieldTexture(anisotropy);
  const domeCourt = createDomeCourtTexture(anisotropy);
  const roofRed = createCorrugatedRoofTexture(
    '#e0473f',
    'rgba(255,210,200,0.18)',
    'rgba(120,20,18,0.22)',
    22,
    false,
    anisotropy,
    2,
    1,
  );
  const roofTerracotta = createCorrugatedRoofTexture(
    '#c85239',
    'rgba(255,216,195,0.16)',
    'rgba(98,28,16,0.22)',
    28,
    false,
    anisotropy,
    3,
    1,
  );
  const roofDomeRed = createCorrugatedRoofTexture(
    '#d9433d',
    'rgba(255,220,210,0.20)',
    'rgba(110,18,18,0.22)',
    32,
    false,
    anisotropy,
    1,
    1,
  );
  const roofDarkMetal = createCorrugatedRoofTexture(
    '#4f5a65',
    'rgba(220,230,240,0.12)',
    'rgba(18,24,30,0.24)',
    26,
    false,
    anisotropy,
    2,
    1,
  );
  const roofYellow = createCorrugatedRoofTexture(
    '#f4c63d',
    'rgba(255,250,210,0.26)',
    'rgba(155,105,10,0.18)',
    18,
    false,
    anisotropy,
    1,
    1,
  );
  const asphaltRoad = createAsphaltTexture(anisotropy);
  const grassGround = createGrassGroundTexture(anisotropy);
  const entranceSign = createSignTexture(
    'โรงเรียนสามพรานวิทยา',
    'สถานศึกษาที่ได้รับรางวัลพระราชทาน ปีการศึกษา ๒๕๔๒',
    '#1e4d8c',
    '#f8fafc',
    '#fcd34d',
    anisotropy,
  );
  const exitSign = createSignTexture(
    'ประตูทางออก',
    'EXIT',
    '#9a3412',
    '#fde68a',
    '#ffffff',
    anisotropy,
  );
  const musicHomeEcSign = createSignTexture(
    'ห้องดนตรี · ห้องการงาน',
    'ชั้น 2 (เหนือโรงอาหาร)',
    '#115e59',
    '#5eead4',
    '#ffffff',
    anisotropy,
  );
  const ruamjaiSign = createSignTexture(
    'อาคารสามพรานรวมใจ',
    '',
    '#0369a1',
    '#fde047',
    '#ffffff',
    anisotropy,
  );
  const building1Sign = createBuilding1FasciaTexture(anisotropy);
  const domeSign = createDomeSignTexture(anisotropy);
  const fieldMonument = createFieldMonumentTexture(anisotropy);
  const creatorsSign = createCreatorsSignTexture(anisotropy);
  const contactShadow = createContactShadowTexture(anisotropy);

  return {
    footballField,
    domeCourt,
    roofRed,
    roofTerracotta,
    roofDarkMetal,
    roofYellow,
    roofDomeRed,
    asphaltRoad,
    entranceSign,
    exitSign,
    musicHomeEcSign,
    ruamjaiSign,
    building1Sign,
    domeSign,
    fieldMonument,
    creatorsSign,
    grassGround,
    contactShadow,
    dispose: () => {
      [
        footballField,
        domeCourt,
        roofRed,
        roofTerracotta,
        roofDarkMetal,
        roofYellow,
        roofDomeRed,
        asphaltRoad,
        entranceSign,
        exitSign,
        musicHomeEcSign,
        ruamjaiSign,
        building1Sign,
        domeSign,
        fieldMonument,
        creatorsSign,
        grassGround,
        contactShadow,
      ].forEach((t) => t.dispose());
    },
  };
}
