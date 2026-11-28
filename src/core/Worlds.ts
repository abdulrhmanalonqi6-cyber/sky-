export interface WorldConfig {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  accent: string;
  horizon: number;
  grass: number;
  grassEm: number;
  wall: number;
  roofA: number;
  roofB: number;
  leafA: number;
  leafB: number;
  cloud: number;
  cloudEm: number;
  sun: number;
}

export const WORLDS: WorldConfig[] = [
  {
    id: 'cyber_neon',
    nameAr: 'سايبر نيون',
    nameEn: 'Cyber Neon',
    descAr: 'المدينة الرقمية الزرقاء بإضاءة النيون الكلاسيكية',
    descEn: 'Classic blue-cyan holographic cyber city',
    accent: '#00f0ff',
    horizon: 0x040718,
    grass: 0x0b1530,
    grassEm: 0x061024,
    wall: 0x101c38,
    roofA: 0xff00aa,
    roofB: 0x00f0ff,
    leafA: 0x00f0ff,
    leafB: 0x9d4edd,
    cloud: 0x1a1040,
    cloudEm: 0x220a55,
    sun: 0x88eeff,
  },
  {
    id: 'crimson_matrix',
    nameAr: 'الماتريكس القرمزي',
    nameEn: 'Crimson Matrix',
    descAr: 'عالم افتراضي عالي الخطورة بألوان الليزر الأحمر',
    descEn: 'High-voltage crimson laser virtual sector',
    accent: '#ff2a5f',
    horizon: 0x18040c,
    grass: 0x280a16,
    grassEm: 0x18050d,
    wall: 0x2c0e1c,
    roofA: 0xff2a5f,
    roofB: 0xff9900,
    leafA: 0xff2a5f,
    leafB: 0xff5500,
    cloud: 0x3a0a1e,
    cloudEm: 0x44081a,
    sun: 0xff88aa,
  },
  {
    id: 'emerald_grid',
    nameAr: 'الشبكة الزمردية',
    nameEn: 'Emerald Grid',
    descAr: 'مصفوفة بيانات خضراء متوهجة بسرعة فائقة',
    descEn: 'Hyper-speed emerald data matrix grid',
    accent: '#00ff88',
    horizon: 0x03140e,
    grass: 0x07261b,
    grassEm: 0x041a12,
    wall: 0x0a2e22,
    roofA: 0x00ff88,
    roofB: 0x00e5ff,
    leafA: 0x00ff88,
    leafB: 0x22ffaa,
    cloud: 0x0a3022,
    cloudEm: 0x063d28,
    sun: 0x88ffcc,
  },
  {
    id: 'solar_horizon',
    nameAr: 'أفق السولار',
    nameEn: 'Solar Horizon',
    descAr: 'شمس رقمية ذهبية فوق مسارات الطاقة الفائقة',
    descEn: 'Golden digital sun over plasma tracks',
    accent: '#ffb703',
    horizon: 0x1a0e04,
    grass: 0x2a1808,
    grassEm: 0x1c0f04,
    wall: 0x331d0a,
    roofA: 0xffb703,
    roofB: 0xff5400,
    leafA: 0xffb703,
    leafB: 0xfb8500,
    cloud: 0x3d220a,
    cloudEm: 0x4d2808,
    sun: 0xffdd88,
  },
  {
    id: 'quantum_void',
    nameAr: 'الفراغ الكمومي',
    nameEn: 'Quantum Void',
    descAr: 'بُعد بنفسجي عميق من الطاقة الكمومية النقية',
    descEn: 'Deep violet dimension of pure quantum energy',
    accent: '#c77dff',
    horizon: 0x0d041a,
    grass: 0x180a2e,
    grassEm: 0x100620,
    wall: 0x1f0e3a,
    roofA: 0xc77dff,
    roofB: 0x00f5d4,
    leafA: 0xc77dff,
    leafB: 0xe0aaff,
    cloud: 0x240b42,
    cloudEm: 0x320e5c,
    sun: 0xddb8ff,
  },
];

export function getWorld(id: string): WorldConfig {
  return WORLDS.find((w) => w.id === id) || WORLDS[0];
}
