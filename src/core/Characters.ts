export interface CharacterConfig {
  id: string;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  roleEn: string;
  price: number;
  accent: string;
  jacket: number;
  jacketEm: number;
  neon: number;
  neonEm: number;
  scarf: number;
  scarfEm: number;
  pants: number;
  skin: number;
  hair: number;
  trait: 'rider' | 'nova' | 'zero' | 'luna' | 'shadow' | 'titan' | 'pixel' | 'rex' | 'ace' | 'zara' | 'neo' | 'skygirl' | 'cyberboy' | 'cyberqueen' | 'ninja' | 'robo' | 'cat' | 'panda' | 'astro';
}

export const CHARACTERS: CharacterConfig[] = [
  {
    id: 'rider', nameAr: 'نيو رانر', nameEn: 'Neo Runner',
    roleAr: 'العداء النيوني', roleEn: 'Neon Street Runner',
    price: 0, accent: '#22d3ee',
    jacket: 0x0b0f1a, jacketEm: 0x06304a, neon: 0x22d3ee, neonEm: 0x0891b2,
    scarf: 0x0891b2, scarfEm: 0x063a4a, pants: 0x0a0a12,
    skin: 0xd9a77f, hair: 0x2b1d14, trait: 'neo',
  },
  {
    id: 'skygirl', nameAr: 'سكاي جيرل', nameEn: 'Sky Girl',
    roleAr: 'فتاة السماء', roleEn: 'Sky Dancer',
    price: 150, accent: '#c084fc',
    jacket: 0x1a1027, jacketEm: 0x2e1065, neon: 0xc084fc, neonEm: 0x7e22ce,
    scarf: 0xa855f7, scarfEm: 0x6b21a8, pants: 0x120a1f,
    skin: 0xe8b999, hair: 0x1c1013, trait: 'skygirl',
  },
  {
    id: 'shadow', nameAr: 'شادو', nameEn: 'Shadow',
    roleAr: 'شبح المدينة المظلمة', roleEn: 'Phantom Cyber Ghost',
    price: 500, accent: '#8b5cf6',
    jacket: 0x090712, jacketEm: 0x1b0b33, neon: 0x8b5cf6, neonEm: 0x4c1d95,
    scarf: 0x7c3aed, scarfEm: 0x3b0764, pants: 0x07050e,
    skin: 0x1e1b2e, hair: 0x090712, trait: 'shadow',
  },
  {
    id: 'cyberboy', nameAr: 'سايبر بوي', nameEn: 'Cyber Boy',
    roleAr: 'فتى السماعات', roleEn: 'Headphone Hacker',
    price: 250, accent: '#facc15',
    jacket: 0xeab308, jacketEm: 0x4d3a05, neon: 0x22d3ee, neonEm: 0x0e7490,
    scarf: 0x111827, scarfEm: 0x0b1220, pants: 0x111827,
    skin: 0xe0ac86, hair: 0x4a3222, trait: 'cyberboy',
  },
  {
    id: 'cyberqueen', nameAr: 'سايبر كوين', nameEn: 'Cyber Queen',
    roleAr: 'ملكة الشبكة', roleEn: 'Grid Queen',
    price: 350, accent: '#e879f9',
    jacket: 0x16102a, jacketEm: 0x2a1060, neon: 0xe879f9, neonEm: 0x86198f,
    scarf: 0x38bdf8, scarfEm: 0x0369a1, pants: 0x0d0a1a,
    skin: 0xeac0a4, hair: 0x38bdf8, trait: 'cyberqueen',
  },
  {
    id: 'panda', nameAr: 'باندا رن', nameEn: 'Panda Run',
    roleAr: 'الباندا الكول', roleEn: 'Shades Panda',
    price: 1100, accent: '#ef4444',
    jacket: 0x1a1215, jacketEm: 0x3b0a0a, neon: 0xdc2626, neonEm: 0x7f1d1d,
    scarf: 0xdc2626, scarfEm: 0x7f1d1d, pants: 0x111114,
    skin: 0xf5f5f5, hair: 0x0a0a0a, trait: 'panda',
  },
  {
    id: 'cat', nameAr: 'كات رانر', nameEn: 'Cat Runner',
    roleAr: 'القط الرشيق', roleEn: 'Cool Cat',
    price: 950, accent: '#fbbf24',
    jacket: 0xca8a04, jacketEm: 0x422006, neon: 0xfbbf24, neonEm: 0x92400e,
    scarf: 0x111827, scarfEm: 0x0b1220, pants: 0x111114,
    skin: 0xe9d8bd, hair: 0xc08457, trait: 'cat',
  },
  {
    id: 'robo', nameAr: 'روبو رانر', nameEn: 'Robo Runner',
    roleAr: 'العداء الآلي', roleEn: 'Chrome Android',
    price: 800, accent: '#38bdf8',
    jacket: 0xe2e8f0, jacketEm: 0x1e3a5f, neon: 0x38bdf8, neonEm: 0x0369a1,
    scarf: 0x94a3b8, scarfEm: 0x1e293b, pants: 0xcbd5e1,
    skin: 0xcfd8e3, hair: 0x94a3b8, trait: 'robo',
  },
  {
    id: 'ninja', nameAr: 'نينجا', nameEn: 'Ninja',
    roleAr: 'ظل الأسطح', roleEn: 'Rooftop Ninja',
    price: 650, accent: '#ef4444',
    jacket: 0x0a0a0f, jacketEm: 0x1a0505, neon: 0xef4444, neonEm: 0x7f1d1d,
    scarf: 0xdc2626, scarfEm: 0x7f1d1d, pants: 0x0a0a0a,
    skin: 0xd9a77f, hair: 0x050505, trait: 'ninja',
  },
  {
    id: 'astro', nameAr: 'رائد الفضاء', nameEn: 'Astronaut',
    roleAr: 'متسلق النجوم', roleEn: 'Star Climber',
    price: 1500, accent: '#38bdf8',
    jacket: 0xf1f5f9, jacketEm: 0x1e293b, neon: 0x38bdf8, neonEm: 0x0369a1,
    scarf: 0xef4444, scarfEm: 0x7f1d1d, pants: 0xe2e8f0,
    skin: 0xdba380, hair: 0x3b281c, trait: 'astro',
  },
];

export function getCharacter(id: string): CharacterConfig {
  return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
}
