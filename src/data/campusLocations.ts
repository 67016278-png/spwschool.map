export type LocationCategory = 'building' | 'facility' | 'sport' | 'gate';

export interface CampusLocation {
  id: string;
  name: string;
  shortName: string;
  category: LocationCategory;
  categoryLabel: string;
  accentColor: string;
  position: [number, number, number];
  labelHeight: number;
  cameraOffset: [number, number, number];
  targetOffset?: [number, number, number];
  description: string;
  highlights: string[];
  showFloatingLabel: boolean;
  floors?: string;
  positionNote: string;
}

/**
 * Coordinates derived directly from the aerial reference photo of Sampran Witthaya School
 * (140 x 80 world area matching the 16:9 aerial frame):
 * - North (Top of photo)  = -Z
 * - South (Bottom)        = +Z
 * - West (Left)           = -X
 * - East (Right)          = +X
 */
export const CAMPUS_OVERVIEW_CAMERA = {
  position: [4, 72, 74] as [number, number, number],
  target: [-3, 0, -2] as [number, number, number],
};

export const CAMPUS_TOP_DOWN_CAMERA = {
  position: [-3, 108, 12] as [number, number, number],
  target: [-3, 0, -2] as [number, number, number],
};

export const CAMPUS_AXIS_TILT = -0.095; // East public road gentle slant (~-5.5 deg) matching aerial photo
export const SOUTH_EDGE_TILT = -0.045; // Subtle tilt of Dome and Building 2 parallel to south road

/**
 * Center X of the vertical East public road at any world Z coordinate.
 * At z = -40 (top), x = 34.3; at z = +40 (bottom), x = 25.9.
 */
export function eastRoadCenterX(z: number): number {
  const t = (z + 40) / 80;
  return 34.3 + t * (25.9 - 34.3);
}

/**
 * Center Z of the horizontal South public road at any world X coordinate.
 */
export function southRoadCenterZ(x: number): number {
  return 38.6 + x * 0.028;
}

export const CAMPUS_LOCATIONS: CampusLocation[] = [
  {
    id: 'building1',
    name: 'อาคาร 1',
    shortName: 'อาคาร 1',
    category: 'building',
    categoryLabel: 'อาคารเรียน',
    accentColor: '#64748b',
    position: [4.2, 0, -35.8],
    labelHeight: 10.6,
    cameraOffset: [-2, 18, 28],
    targetOffset: [0, 3.2, 0],
    description:
      'อาคารเรียนหลักสีขาวตัดแถบชมพูตั้งอยู่ฝั่งขวา (ด้านเหนือ) ของถนนคอนกรีตทางเข้า โดยมีถนนคอนกรีตคั่นกลางระหว่างอาคาร 1 กับห้องปกครองอย่างชัดเจน และติดกับตึกเชื่อม 2 ชั้นฝั่งซ้ายเชื่อมไปยังห้องดนตรี ห้องการงาน และโรงอาหาร',
    highlights: [
      'อาคารสีขาวตัดชมพูฝั่งเหนือของถนนคอนกรีตทางเข้า',
      'มีถนนคอนกรีตคั่นกลางแยกจากห้องปกครองฝั่งตรงข้ามอย่างชัดเจน',
      'ติดกับตึกเชื่อม 2 ชั้นฝั่งซ้ายเชื่อมไปยังห้องดนตรีและห้องการงาน',
    ],
    showFloatingLabel: true,
    floors: '3 ชั้น',
    positionNote: 'ฝั่งเหนือของถนนทางเข้า',
  },
  {
    id: 'skybridge',
    name: 'ตึกเชื่อมอาคาร 1 (ห้องดนตรี/ห้องการงาน)',
    shortName: 'ตึกเชื่อมอาคาร 1',
    category: 'building',
    categoryLabel: 'อาคารเชื่อมระหว่างอาคาร',
    accentColor: '#0d9488',
    position: [-16.0, 0, -34.0],
    labelHeight: 9.6,
    cameraOffset: [-2, 15, 24],
    targetOffset: [0, 3.0, 0],
    description:
      'อาคารเชื่อม 2 ชั้นที่ตั้งติดกับฝั่งซ้ายของอาคาร 1 และติดกับโรงอาหารเป็นแนวเดียวกัน ชั้นล่างเป็นโถงทางเดินโปร่งเชื่อมกับถนนหน้าอาคาร ส่วนชั้น 2 เป็นห้องดนตรีและห้องการงานที่เดินเชื่อมจากชั้น 2 อาคาร 1 ได้โดยตรง',
    highlights: [
      'เป็นตึกเชื่อม 2 ชั้นติดกับอาคาร 1 และติดกับโรงอาหารโดยตรง',
      'ชั้นบนมีห้องดนตรีและห้องการงาน เดินเชื่อมจากชั้น 2 ของอาคาร 1 ได้ทันที',
      'ชั้นล่างมีทางเดินโปร่งติดกับถนนภายในหน้าอาคาร',
    ],
    showFloatingLabel: true,
    floors: '2 ชั้น',
    positionNote: 'เชื่อมติดอาคาร 1 และโรงอาหาร',
  },
  {
    id: 'discipline',
    name: 'ห้องปกครอง',
    shortName: 'ห้องปกครอง',
    category: 'facility',
    categoryLabel: 'สำนักงาน',
    accentColor: '#b91c1c',
    position: [18.6, 0, -24.0],
    labelHeight: 6.4,
    cameraOffset: [12, 13, 18],
    targetOffset: [0, 2.0, 0],
    description:
      'อาคารสำนักงานฝ่ายปกครองผนังชมพูอ่อนหลังคาสีแดงอิฐพร้อมกันสาดสีแดงด้านหน้า ตั้งอยู่ฝั่งซ้ายเมื่อเข้าจากประตูทางเข้า มีถนนคอนกรีตทางเข้าคั่นกลางระหว่างห้องปกครองกับอาคาร 1 ตามภาพถ่ายจริง',
    highlights: [
      'ตั้งอยู่ฝั่งตรงข้ามอาคาร 1 โดยมีถนนคอนกรีตทางเข้าคั่นกลาง',
      'ตัวอาคารสีชมพูอ่อน หลังคาสีแดง และกันสาดสีแดงด้านหน้าตามภาพจริง',
      'อยู่ใกล้ประตูทางเข้าหลักและขอบด้านเหนือของสนามฟุตบอล',
    ],
    showFloatingLabel: true,
    floors: '1 ชั้น',
    positionNote: 'ฝั่งใต้ของถนนทางเข้า (ตรงข้ามอาคาร 1)',
  },
  {
    id: 'canteen',
    name: 'โรงอาหาร 2 หลังติดกัน / ห้องดนตรีและห้องการงาน',
    shortName: 'โรงอาหาร',
    category: 'facility',
    categoryLabel: 'บริการนักเรียนและอาคารเรียน',
    accentColor: '#0284c7',
    position: [-33.2, 0, -31.2],
    labelHeight: 10.8,
    cameraOffset: [14, 18, 25],
    targetOffset: [0, 2.8, 0],
    description:
      'กลุ่มโรงอาหารขนาดใหญ่ที่ตั้งติดกับตึกเชื่อมอาคาร 1 และมีอาคารโรงอาหารด้านนอกหลังคาสีฟ้า 2 หลังตั้งติดกันอยู่ด้านหน้า ถัดลงมาเป็นลานจอดรถคอนกรีตโล่งกว้างติดกับด้านข้างอาคาร 3',
    highlights: [
      'มีโรงอาหารหลังคาสีฟ้า 2 หลังตั้งติดกันด้านหน้าโรงอาหารหลัก',
      'โรงอาหารหลักชั้นล่างมีกันสาดสีเขียว ชั้นบนเป็นห้องดนตรีและห้องการงาน',
      'ด้านข้างติดกับลานจอดรถคอนกรีตโล่งเชื่อมต่อไปยังอาคาร 3',
    ],
    showFloatingLabel: true,
    floors: 'โรงอาหารหลัก + 2 โรงอาหารติดกัน',
    positionNote: 'ซ้ายบนติดตึกเชื่อมและลานจอดรถ',
  },
  {
    id: 'football',
    name: 'สนามฟุตบอล',
    shortName: 'สนามฟุตบอล',
    category: 'sport',
    categoryLabel: 'พื้นที่กีฬา',
    accentColor: '#16a34a',
    position: [4.4, 0, -8.4],
    labelHeight: 5.5,
    cameraOffset: [0, 32, 34],
    targetOffset: [0, 0.5, 0],
    description:
      'สนามฟุตบอลขนาดใหญ่ใจกลางโรงเรียนสามพรานวิทยา เป็นพื้นที่สีเขียวเปิดโล่งพร้อมเส้นสนามครบถ้วนและประตูฟุตบอลทั้งสองด้าน รายล้อมด้วยแนวสแตนเชียร์และถนนภายในรอบอาคาร',
    highlights: [
      'พื้นที่เปิดโล่งขนาดใหญ่บริเวณกึ่งกลางโรงเรียน',
      'ครบด้วยเส้นสนามมาตรฐานและประตูฟุตบอล 2 ฝั่ง',
      'ขนาบข้างด้วยแนวยาวสแตนเชียร์ 4 ชุดและอาคารสามพรานรวมใจทางฝั่งซ้าย',
    ],
    showFloatingLabel: true,
    positionNote: 'กึ่งกลางโรงเรียน',
  },
  {
    id: 'building3',
    name: 'อาคาร 3',
    shortName: 'อาคาร 3',
    category: 'building',
    categoryLabel: 'อาคารเรียน',
    accentColor: '#dc2626',
    position: [-29.4, 0, 1.5],
    labelHeight: 11.2,
    cameraOffset: [16, 16, -32],
    targetOffset: [0, 3.8, -14],
    description:
      'อาคารเรียนแนวยาวหลังคาสีแดงวางตัวด้านซ้ายของสนามฟุตบอล ถัดจากลานจอดรถคอนกรีตและโรงอาหารทั้ง 2 หลัง โดยมีภาพวาดจิตรกรรมฝาผนัง "เจ ชนาธิป - The Inspiration" อยู่บริเวณผนังด้านข้างฝั่งเหนือเหนือกันสาดสีเหลือง',
    highlights: [
      'ผนังฝั่งเหนือมีภาพวาด "เจ ชนาธิป (The Inspiration)" พร้อมกันสาดสีเหลือง',
      'ตั้งติดกับลานจอดรถคอนกรีตโล่งคั่นไปยังโรงอาหารทั้ง 2 หลัง',
      'มีถนนภายในผ่านตลอดแนวหน้าอาคารคั่นระหว่างอาคาร 3 กับสแตนเชียร์',
    ],
    showFloatingLabel: true,
    floors: '3 ชั้น',
    positionNote: 'ด้านซ้ายสนามฟุตบอล (มีภาพวาดเจ ชนาธิป)',
  },
  {
    id: 'ruamjai',
    name: 'อาคารสามพรานรวมใจ',
    shortName: 'อาคารสามพรานรวมใจ',
    category: 'facility',
    categoryLabel: 'อาคารกิจกรรม',
    accentColor: '#0ea5e9',
    position: [-16.0, 0, -11.6],
    labelHeight: 7.4,
    cameraOffset: [18, 12, 16],
    targetOffset: [-1, 2.2, 0],
    description:
      'อาคารสามพรานรวมใจขนาดเล็ก 2 ชั้นหลังคาโค้งสีเหลืองขอบสีฟ้าพร้อมบันไดคู่ด้านข้าง ตั้งอยู่กึ่งกลางแนวยาวริมสนามฟุตบอลหน้าอาคาร 3 ขนาบข้างด้วยสแตนเชียร์สีเหลือง-เขียวทางฝั่งอาคาร 1 และสีฟ้า-ม่วงทางฝั่งโดม',
    highlights: [
      'หลังคาโค้งสีเหลืองตัดขอบสีฟ้าพร้อมบันไดขึ้นชมทั้งสองฝั่งตามภาพจริง',
      'ตั้งเรียงเป็นแนวยาวเดียวกันกับสแตนเชียร์ทั้ง 4 ชุดริมสนามฟุตบอล',
      'มีถนนภายในวิ่งผ่านด้านหลังคั่นกลางกับหน้าอาคาร 3',
    ],
    showFloatingLabel: true,
    floors: '2 ชั้น (ขนาดเล็ก)',
    positionNote: 'กึ่งกลางแนวสแตนเชียร์ หน้าอาคาร 3',
  },
  {
    id: 'stands-north',
    name: 'สแตนเชียร์ฝั่งอาคาร 1 (สีเหลือง · สีเขียว)',
    shortName: 'สแตนเหลือง-เขียว',
    category: 'sport',
    categoryLabel: 'อัฒจันทร์ชมกีฬา',
    accentColor: '#eab308',
    position: [-16.0, 0, -20.3],
    labelHeight: 5.0,
    cameraOffset: [20, 13, 14],
    targetOffset: [0, 1.4, 0],
    description:
      'สแตนเชียร์สีเหลืองและสีเขียวแบบขั้นบันได 4 ระดับพร้อมหลังคาโค้งบังแดด ตั้งเรียงเป็นแนวยาวอยู่ข้างอาคารสามพรานรวมใจทางฝั่งใกล้อาคาร 1 หันหน้าเข้าสู่สนามฟุตบอล',
    highlights: [
      'เรียงต่อเป็นแนวยาวข้างอาคารสามพรานรวมใจฝั่งอาคาร 1 (ไม่ได้ตั้งหน้าอาคาร 1)',
      'ลักษณะเป็นขั้นบันได 4 ระดับพร้อมหลังคาโค้งกันแดดและราวจับด้านข้าง',
      'หันหน้าตรงเข้าสู่สนามฟุตบอลคู่กับสแตนเชียร์สีฟ้าและสีม่วง',
    ],
    showFloatingLabel: true,
    positionNote: 'ข้างอาคารสามพรานรวมใจ ฝั่งอาคาร 1',
  },
  {
    id: 'stands-south',
    name: 'สแตนเชียร์ฝั่งโดม (สีฟ้า · สีม่วง)',
    shortName: 'สแตนฟ้า-ม่วง',
    category: 'sport',
    categoryLabel: 'อัฒจันทร์ชมกีฬา',
    accentColor: '#9333ea',
    position: [-16.0, 0, -2.9],
    labelHeight: 5.0,
    cameraOffset: [20, 14, 14],
    targetOffset: [0, 1.2, 0],
    description:
      'สแตนเชียร์สีฟ้าและสีม่วงแบบขั้นบันได 4 ระดับพร้อมหลังคาโค้งบังแดด ตั้งเรียงต่อเป็นแนวยาวข้างอาคารสามพรานรวมใจทางฝั่งใกล้โดมอเนกประสงค์ หันหน้าเข้าสู่สนามฟุตบอล',
    highlights: [
      'สแตนเชียร์สีฟ้าตั้งติดข้างอาคารสามพรานรวมใจต่อเนื่องเป็นแนวยาวเดียว',
      'สแตนเชียร์สีม่วงอยู่ฝั่งใกล้โดมอเนกประสงค์โดยมีระยะห่างชัดเจน',
      'ออกแบบเป็นขั้นบันได 4 ระดับพร้อมหลังคากันแดดขนาดเล็ก',
    ],
    showFloatingLabel: true,
    positionNote: 'ข้างอาคารสามพรานรวมใจ ฝั่งโดม',
  },
  {
    id: 'yellow-buildings',
    name: 'กลุ่มอาคารหลังคาสีเหลือง',
    shortName: 'อาคารหลังคาสีเหลือง',
    category: 'building',
    categoryLabel: 'อาคารประกอบ',
    accentColor: '#eab308',
    position: [-42.4, 0, 0.2],
    labelHeight: 7.4,
    cameraOffset: [-22, 18, 22],
    targetOffset: [0, 2.0, 0],
    description:
      'กลุ่มอาคารชั้นเดียวและอาคารปฏิบัติการหลังคาสีเหลืองสด ตั้งอยู่เรียงตัวใกล้เคียงด้านซ้ายของอาคาร 3 เพิ่มสีสันและความอบอุ่นให้กับฝั่งตะวันตกของโรงเรียน',
    highlights: [
      'วางตัวขนานติดกับอาคาร 3 ทางฝั่งตะวันตก',
      'ประกอบด้วยอาคารหลังคาสีเหลือง 3 หลังเชื่อมต่อกัน',
      'อยู่ใกล้เส้นทางเดินจากโรงอาหารลงมาอาคาร 3',
    ],
    showFloatingLabel: false,
    floors: '1–2 ชั้น',
    positionNote: 'ด้านซ้ายใกล้เคียงอาคาร 3',
  },
  {
    id: 'dome',
    name: 'โดมอเนกประสงค์',
    shortName: 'โดมอเนกประสงค์',
    category: 'sport',
    categoryLabel: 'อาคารกีฬาและกิจกรรม',
    accentColor: '#e11d48',
    position: [-0.2, 0, 12.2],
    labelHeight: 11.4,
    cameraOffset: [16, 14, 28],
    targetOffset: [0, 3.0, 0],
    description:
      'โดมอเนกประสงค์ขนาดใหญ่หลังคาโค้งสีแดงสด ตั้งอยู่ด้านล่างของสนามฟุตบอล ภายในโดมเป็นที่ตั้งของเสาธงชาติไทย และมีถนนภายในคั่นระหว่างโดมกับด้านหน้าอาคาร 2 อย่างชัดเจน',
    highlights: [
      'เสาธงชาติไทยตั้งอยู่ภายในโดมอเนกประสงค์พร้อมธงโบกสะบัด',
      'มีถนนภายในวิ่งผ่านหน้าอาคาร 2 คั่นกลาง ไม่ได้ติดกับตัวโดม',
      'มีไฟส่องสว่างภายในเปิดสว่างอัตโนมัติในเวลากลางคืน',
    ],
    showFloatingLabel: true,
    floors: 'โถงสูงหลังคาโค้ง',
    positionNote: 'ด้านล่างสนามฟุตบอล (มีเสาธงด้านใน)',
  },
  {
    id: 'building2',
    name: 'อาคาร 2',
    shortName: 'อาคาร 2',
    category: 'building',
    categoryLabel: 'อาคารเรียน',
    accentColor: '#c2410c',
    position: [-8.5, 0, 29.0],
    labelHeight: 11.2,
    cameraOffset: [8, 19, 32],
    targetOffset: [0, 3.2, 0],
    description:
      'อาคารเรียนแนวยาวขนาดใหญ่หลังคาสีแดงอิฐ ตั้งอยู่ช่วงล่างสุดของพื้นที่โรงเรียน มีถนนภายในสายหลักวิ่งผ่านด้านหน้าอาคารคั่นระหว่างอาคาร 2 กับโดมอเนกประสงค์ และเชื่อมตรงสู่ประตูทางออก',
    highlights: [
      'มีถนนภายในผ่านตลอดแนวหน้าอาคาร 2 ไม่ได้ตั้งติดกับโดม',
      'อาคารเรียน 3 ชั้นหลังคาปั้นหยาสีแดงอิฐเข้ากับผนังสีครีมส้ม',
      'มีแนวต้นไม้ร่มรื่นตลอดรั้วด้านหลังติดถนนสาธารณะ',
    ],
    showFloatingLabel: true,
    floors: '3 ชั้น',
    positionNote: 'ใต้ถนนหน้าอาคาร 2 และโดม',
  },
  {
    id: 'gate-in',
    name: 'ประตูทางเข้า',
    shortName: 'ประตูทางเข้า',
    category: 'gate',
    categoryLabel: 'ทางเข้า-ออก',
    accentColor: '#0f766e',
    position: [28.4, 0, -29.2],
    labelHeight: 7.4,
    cameraOffset: [20, 10, 4],
    targetOffset: [-6, 2.2, 0],
    description:
      'ประตูทางเข้าหลักของโรงเรียนสามพรานวิทยาตามภาพถ่ายจริง มีป้ายพื้นสีน้ำเงินตัวอักษรสีทองบนโครงเหล็กสีขาว มองตรงเข้าไปเป็นถนนคอนกรีตคั่นกลางระหว่างอาคาร 1 ด้านขวา กับห้องปกครองสีชมพูอ่อนหลังคาแดงด้านซ้าย',
    highlights: [
      'ป้ายสีน้ำเงินตัวอักษรสีทอง "โรงเรียนสามพรานวิทยา" บนโครงเหล็กสีขาว',
      'มีประตูรั้วเหล็ก หลังคาทางเดินโค้งสีขาว และอาคารสีขาวตัดชมพูด้านขวา',
      'ประดับธงชาติไทยและธงสีเหลือง พร้อมถนนคอนกรีตเชื่อมตรงเข้าสู่โรงเรียน',
    ],
    showFloatingLabel: true,
    positionNote: 'ขวาบนติดถนนสาธารณะ',
  },
  {
    id: 'gate-out',
    name: 'ประตูทางออก',
    shortName: 'ประตูทางออก',
    category: 'gate',
    categoryLabel: 'ทางเข้า-ออก',
    accentColor: '#ea580c',
    position: [22.8, 0, 27.6],
    labelHeight: 7.0,
    cameraOffset: [20, 12, 16],
    targetOffset: [-2, 1.8, 0],
    description:
      'ประตูทางออกของโรงเรียน ตั้งอยู่บริเวณด้านล่างของถนนสาธารณะฝั่งขวา ติดกับปลายด้านตะวันออกของอาคาร 2 และใกล้ทางแยกเชื่อมต่อกับถนนด้านล่าง',
    highlights: [
      'ติดถนนสาธารณะฝั่งขวาตอนล่างใกล้อาคาร 2',
      'มีไม้กั้นทางออก ป้ายบอกทาง และไฟส่องสว่าง',
      'เชื่อมต่อสู่ทางแยกถนนด้านล่างได้อย่างสะดวก',
    ],
    showFloatingLabel: true,
    positionNote: 'ขวาล่างใกล้อาคาร 2',
  },
];

export const LOCATION_BY_ID = Object.fromEntries(
  CAMPUS_LOCATIONS.map((loc) => [loc.id, loc]),
) as Record<string, CampusLocation>;
