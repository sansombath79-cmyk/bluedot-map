import type { VehiclePreset } from './types';

export const vehiclePresets: VehiclePreset[] = [
  {
    id: 'truck-jac-q7',
    brand: 'JAC',
    filterGroup: 'E-Truck',
    bodyType: 'truck',
    accent: '#0284c7',
    name: 'JAC Q7 E-Truck',
    subtitle: 'Heavy Electric Tractor • 282 kWh',
    batteryKwh: 282,
    motorKw: 360,
    maxDcKw: 240,
    rateKwhPerKm: 1.15,
    imageUrl: '/vehicles/ev-truck.jpg'
  },
  {
    id: 'truck-deepway',
    brand: 'Deepway',
    filterGroup: 'E-Truck',
    bodyType: 'truck',
    accent: '#0369a1',
    name: 'Deepway 49T Smart E-Truck',
    subtitle: '49-Ton Long-Haul • 466 kWh',
    batteryKwh: 466,
    motorKw: 492,
    maxDcKw: 350,
    rateKwhPerKm: 1.35,
    imageUrl: '/vehicles/ev-truck.jpg'
  },
  {
    id: 'truck-sany',
    brand: 'SANY',
    filterGroup: 'E-Truck',
    bodyType: 'truck',
    accent: '#dc2626',
    name: 'SANY EV490 E-Truck',
    subtitle: 'Heavy Cargo Tractor • 423 kWh',
    batteryKwh: 423,
    motorKw: 405,
    maxDcKw: 300,
    rateKwhPerKm: 1.3,
    imageUrl: '/vehicles/ev-truck.jpg'
  },
  {
    id: 'truck-skywell',
    brand: 'SKY WELL',
    filterGroup: 'E-Truck',
    bodyType: 'truck',
    accent: '#0ea5e9',
    name: 'SKY WELL E-Truck',
    subtitle: 'Commercial EV Fleet • 350 kWh',
    batteryKwh: 350,
    motorKw: 350,
    maxDcKw: 250,
    rateKwhPerKm: 1.2,
    imageUrl: '/vehicles/ev-truck.jpg'
  },
  {
    id: 'audi-q4-etron',
    brand: 'Audi',
    filterGroup: 'Audi',
    bodyType: 'suv',
    accent: '#334155',
    name: 'Audi Q4 e-tron 45',
    subtitle: 'Premium Compact SUV • 82 kWh',
    batteryKwh: 82,
    motorKw: 210,
    maxDcKw: 175,
    rateKwhPerKm: 0.175,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'audi-q6-etron',
    brand: 'Audi',
    filterGroup: 'Audi',
    bodyType: 'suv',
    accent: '#1e293b',
    name: 'Audi Q6 e-tron quattro',
    subtitle: '800V Performance SUV • 100 kWh',
    batteryKwh: 100,
    motorKw: 285,
    maxDcKw: 270,
    rateKwhPerKm: 0.185,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'audi-q8-etron',
    brand: 'Audi',
    filterGroup: 'Audi',
    bodyType: 'suv',
    accent: '#0f172a',
    name: 'Audi Q8 e-tron 55',
    subtitle: 'Flagship Luxury SUV • 114 kWh',
    batteryKwh: 114,
    motorKw: 300,
    maxDcKw: 170,
    rateKwhPerKm: 0.215,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'vw-id4',
    brand: 'Volkswagen',
    filterGroup: 'Volkswagen',
    bodyType: 'suv',
    accent: '#1d4ed8',
    name: 'Volkswagen ID.4 Pro',
    subtitle: 'All-Electric Crossover • 82 kWh',
    batteryKwh: 82,
    motorKw: 210,
    maxDcKw: 175,
    rateKwhPerKm: 0.17,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'vw-id6',
    brand: 'Volkswagen',
    filterGroup: 'Volkswagen',
    bodyType: 'suv',
    accent: '#2563eb',
    name: 'Volkswagen ID.6 Crozz',
    subtitle: '7-Seater Family SUV • 84.8 kWh',
    batteryKwh: 84.8,
    motorKw: 150,
    maxDcKw: 135,
    rateKwhPerKm: 0.185,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'vw-id3',
    brand: 'Volkswagen',
    filterGroup: 'Volkswagen',
    bodyType: 'hatchback',
    accent: '#0284c7',
    name: 'Volkswagen ID.3 Pro',
    subtitle: 'Compact Hatchback • 62 kWh',
    batteryKwh: 62,
    motorKw: 150,
    maxDcKw: 120,
    rateKwhPerKm: 0.155,
    imageUrl: '/vehicles/ev-hatchback.jpg'
  },
  {
    id: 'toyota-bz4x',
    brand: 'Toyota',
    filterGroup: 'Toyota',
    bodyType: 'suv',
    accent: '#dc2626',
    name: 'Toyota bZ4X AWD',
    subtitle: 'Electric Crossover SUV • 71.4 kWh',
    batteryKwh: 71.4,
    motorKw: 160,
    maxDcKw: 150,
    rateKwhPerKm: 0.175,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'toyota-bz3',
    brand: 'Toyota',
    filterGroup: 'Toyota',
    bodyType: 'sedan',
    accent: '#b91c1c',
    name: 'Toyota bZ3 Long Range',
    subtitle: 'Electric Fastback Sedan • 65.3 kWh',
    batteryKwh: 65.3,
    motorKw: 180,
    maxDcKw: 90,
    rateKwhPerKm: 0.145,
    imageUrl: '/vehicles/ev-sedan.jpg'
  },
  {
    id: 'byd-atto3',
    brand: 'BYD',
    filterGroup: 'BYD',
    bodyType: 'suv',
    accent: '#0ea5e9',
    name: 'BYD Atto 3 Extended',
    subtitle: 'Popular Compact SUV • 60.5 kWh',
    batteryKwh: 60.5,
    motorKw: 150,
    maxDcKw: 88,
    rateKwhPerKm: 0.16,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'byd-seal',
    brand: 'BYD',
    filterGroup: 'BYD',
    bodyType: 'sedan',
    accent: '#0369a1',
    name: 'BYD Seal Performance AWD',
    subtitle: 'Sport Electric Sedan • 82.5 kWh',
    batteryKwh: 82.5,
    motorKw: 390,
    maxDcKw: 150,
    rateKwhPerKm: 0.165,
    imageUrl: '/vehicles/ev-sedan.jpg'
  },
  {
    id: 'byd-dolphin',
    brand: 'BYD',
    filterGroup: 'BYD',
    bodyType: 'hatchback',
    accent: '#38bdf8',
    name: 'BYD Dolphin Standard',
    subtitle: 'City Hatchback • 44.9 kWh',
    batteryKwh: 44.9,
    motorKw: 70,
    maxDcKw: 60,
    rateKwhPerKm: 0.14,
    imageUrl: '/vehicles/ev-hatchback.jpg'
  },
  {
    id: 'byd-m6',
    brand: 'BYD',
    filterGroup: 'BYD',
    bodyType: 'suv',
    accent: '#0284c7',
    name: 'BYD M6 (7-Seater MPV)',
    subtitle: 'Family Electric MPV • 71.8 kWh',
    batteryKwh: 71.8,
    motorKw: 150,
    maxDcKw: 115,
    rateKwhPerKm: 0.175,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'tesla-model-y',
    brand: 'Tesla',
    filterGroup: 'Tesla',
    bodyType: 'suv',
    accent: '#e11d48',
    name: 'Tesla Model Y Long Range',
    subtitle: 'Dual Motor AWD SUV • 75 kWh',
    batteryKwh: 75,
    motorKw: 331,
    maxDcKw: 250,
    rateKwhPerKm: 0.165,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'tesla-model-3',
    brand: 'Tesla',
    filterGroup: 'Tesla',
    bodyType: 'sedan',
    accent: '#be123c',
    name: 'Tesla Model 3 Highland',
    subtitle: 'Aerodynamic Sedan • 60 kWh',
    batteryKwh: 60,
    motorKw: 194,
    maxDcKw: 170,
    rateKwhPerKm: 0.14,
    imageUrl: '/vehicles/ev-sedan.jpg'
  },
  {
    id: 'zeekr-001',
    brand: 'Zeekr',
    filterGroup: 'Zeekr / Geely',
    bodyType: 'sedan',
    accent: '#f97316',
    name: 'Zeekr 001 YOU (100 kWh)',
    subtitle: 'Shooting Brake EV • 100 kWh',
    batteryKwh: 100,
    motorKw: 400,
    maxDcKw: 360,
    rateKwhPerKm: 0.18,
    imageUrl: '/vehicles/ev-sedan.jpg'
  },
  {
    id: 'zeekr-x',
    brand: 'Zeekr',
    filterGroup: 'Zeekr / Geely',
    bodyType: 'suv',
    accent: '#ea580c',
    name: 'Zeekr X Flagship AWD',
    subtitle: 'Urban Luxury SUV • 66 kWh',
    batteryKwh: 66,
    motorKw: 315,
    maxDcKw: 150,
    rateKwhPerKm: 0.168,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'geely-galaxy-e5',
    brand: 'Geely',
    filterGroup: 'Zeekr / Geely',
    bodyType: 'suv',
    accent: '#0284c7',
    name: 'Geely Galaxy E5',
    subtitle: 'Smart Electric SUV • 60.2 kWh',
    batteryKwh: 60.2,
    motorKw: 160,
    maxDcKw: 100,
    rateKwhPerKm: 0.155,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'hyundai-ioniq5',
    brand: 'Hyundai',
    filterGroup: 'Hyundai / Kia',
    bodyType: 'suv',
    accent: '#0284c7',
    name: 'Hyundai IONIQ 5 Long Range',
    subtitle: '800V Ultra-Fast EV • 77.4 kWh',
    batteryKwh: 77.4,
    motorKw: 168,
    maxDcKw: 235,
    rateKwhPerKm: 0.17,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'kia-ev6',
    brand: 'Kia',
    filterGroup: 'Hyundai / Kia',
    bodyType: 'suv',
    accent: '#1e293b',
    name: 'Kia EV6 GT-Line',
    subtitle: '800V Crossover • 77.4 kWh',
    batteryKwh: 77.4,
    motorKw: 239,
    maxDcKw: 235,
    rateKwhPerKm: 0.172,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'kia-ev9',
    brand: 'Kia',
    filterGroup: 'Hyundai / Kia',
    bodyType: 'suv',
    accent: '#0f172a',
    name: 'Kia EV9 Earth (7-Seater)',
    subtitle: 'Full-Size 3-Row SUV • 99.8 kWh',
    batteryKwh: 99.8,
    motorKw: 150,
    maxDcKw: 210,
    rateKwhPerKm: 0.21,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'deepal-s07',
    brand: 'Deepal',
    filterGroup: 'More EVs',
    bodyType: 'suv',
    accent: '#0ea5e9',
    name: 'Deepal S07',
    subtitle: 'Changan Sport SUV • 66.8 kWh',
    batteryKwh: 66.8,
    motorKw: 190,
    maxDcKw: 92,
    rateKwhPerKm: 0.17,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'neta-vii',
    brand: 'NETA',
    filterGroup: 'More EVs',
    bodyType: 'hatchback',
    accent: '#0284c7',
    name: 'NETA V-II',
    subtitle: 'Compact City EV • 36.1 kWh',
    batteryKwh: 36.1,
    motorKw: 70,
    maxDcKw: 45,
    rateKwhPerKm: 0.13,
    imageUrl: '/vehicles/ev-hatchback.jpg'
  },
  {
    id: 'neta-x',
    brand: 'NETA',
    filterGroup: 'More EVs',
    bodyType: 'suv',
    accent: '#0369a1',
    name: 'NETA X Comfort',
    subtitle: 'Compact Crossover • 62 kWh',
    batteryKwh: 62,
    motorKw: 120,
    maxDcKw: 65,
    rateKwhPerKm: 0.162,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'mg4-ev',
    brand: 'MG',
    filterGroup: 'More EVs',
    bodyType: 'hatchback',
    accent: '#dc2626',
    name: 'MG4 EV Long Range',
    subtitle: 'RWD Sport Hatchback • 64 kWh',
    batteryKwh: 64,
    motorKw: 150,
    maxDcKw: 140,
    rateKwhPerKm: 0.16,
    imageUrl: '/vehicles/ev-hatchback.jpg'
  },
  {
    id: 'volvo-ex30',
    brand: 'Volvo',
    filterGroup: 'More EVs',
    bodyType: 'suv',
    accent: '#334155',
    name: 'Volvo EX30 Twin Motor',
    subtitle: 'Nordic Compact SUV • 69 kWh',
    batteryKwh: 69,
    motorKw: 315,
    maxDcKw: 153,
    rateKwhPerKm: 0.168,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'leapmotor-c11',
    brand: 'Leapmotor',
    filterGroup: 'More EVs',
    bodyType: 'suv',
    accent: '#0284c7',
    name: 'Leapmotor C11',
    subtitle: 'Mid-Size Smart SUV • 78.5 kWh',
    batteryKwh: 78.5,
    motorKw: 200,
    maxDcKw: 100,
    rateKwhPerKm: 0.17,
    imageUrl: '/vehicles/ev-suv.jpg'
  },
  {
    id: 'custom',
    brand: 'Custom',
    filterGroup: 'Custom',
    bodyType: 'suv',
    accent: '#0ea5e9',
    name: 'Custom Vehicle Specs',
    subtitle: 'กำหนดค่า kWh / kW / อัตราสิ้นเปลืองเอง',
    batteryKwh: 100,
    motorKw: 150,
    maxDcKw: 150,
    rateKwhPerKm: 0.18,
    imageUrl: '/vehicles/ev-suv.jpg'
  }
];

export const GARAGE_BRAND_GROUPS = [
  'All',
  'E-Truck',
  'Audi',
  'Volkswagen',
  'Toyota',
  'BYD',
  'Tesla',
  'Zeekr / Geely',
  'Hyundai / Kia',
  'More EVs',
  'Custom'
] as const;

export function getVehiclePresetById(id: string): VehiclePreset {
  return vehiclePresets.find((v) => v.id === id) ?? vehiclePresets[0];
}

export function buildStudioVehicleSVG(vehicle?: Pick<VehiclePreset, 'bodyType' | 'accent'> | null, compact = false): string {
  const body = vehicle ? vehicle.bodyType : 'suv';
  const accent = vehicle ? vehicle.accent : '#0284c7';
  const w = compact ? 92 : 240;
  const h = compact ? 44 : 104;

  if (body === 'truck') {
    return `<svg viewBox="0 0 280 115" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="cabGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#cbd5e1"/>
        </linearGradient>
        <linearGradient id="trailerGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#f8fafc"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <ellipse cx="140" cy="104" rx="125" ry="7" fill="rgba(0,0,0,0.45)"/>
      <rect x="14" y="18" width="168" height="64" rx="6" fill="url(#trailerGrad)" stroke="#e2e8f0" stroke-width="1.5"/>
      <rect x="24" y="34" width="148" height="10" rx="3" fill="${accent}"/>
      <path d="M186 30 H232 L254 56 V84 H186 Z" fill="url(#cabGrad)" stroke="#ffffff" stroke-width="1.5"/>
      <path d="M214 35 H230 L247 55 H214 Z" fill="#0f172a"/>
      <rect x="248" y="68" width="7" height="9" rx="2" fill="#38bdf8"/>
      <circle cx="46" cy="88" r="14" fill="#0f172a" stroke="#64748b" stroke-width="3"/><circle cx="46" cy="88" r="6" fill="#cbd5e1"/>
      <circle cx="82" cy="88" r="14" fill="#0f172a" stroke="#64748b" stroke-width="3"/><circle cx="82" cy="88" r="6" fill="#cbd5e1"/>
      <circle cx="156" cy="88" r="14" fill="#0f172a" stroke="#64748b" stroke-width="3"/><circle cx="156" cy="88" r="6" fill="#cbd5e1"/>
      <circle cx="228" cy="88" r="14" fill="#0f172a" stroke="#64748b" stroke-width="3"/><circle cx="228" cy="88" r="6" fill="#cbd5e1"/>
    </svg>`;
  }

  if (body === 'sedan') {
    return `<svg viewBox="0 0 260 105" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sedanPaint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="65%" stop-color="#e2e8f0"/>
          <stop offset="100%" stop-color="#94a3b8"/>
        </linearGradient>
      </defs>
      <ellipse cx="130" cy="94" rx="112" ry="7" fill="rgba(0,0,0,0.45)"/>
      <path d="M22 66 Q26 48 64 44 L106 24 Q146 20 184 42 L232 50 Q246 54 244 68 L236 76 H24 Z" fill="url(#sedanPaint)" stroke="#ffffff" stroke-width="1.5"/>
      <path d="M74 44 L108 27 Q142 24 174 43 Z" fill="#0f172a"/>
      <path d="M234 55 L243 58 L236 62 Z" fill="#38bdf8"/>
      <rect x="24" y="54" width="12" height="4" rx="2" fill="#f43f5e"/>
      <circle cx="66" cy="76" r="16" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/><circle cx="66" cy="76" r="7" fill="${accent}"/>
      <circle cx="198" cy="76" r="16" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/><circle cx="198" cy="76" r="7" fill="${accent}"/>
    </svg>`;
  }

  if (body === 'hatchback') {
    return `<svg viewBox="0 0 250 105" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="hatchPaint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#cbd5e1"/>
        </linearGradient>
      </defs>
      <ellipse cx="125" cy="94" rx="102" ry="7" fill="rgba(0,0,0,0.45)"/>
      <path d="M30 68 L38 34 Q76 22 146 25 L192 46 L224 54 Q234 58 230 74 H30 Z" fill="url(#hatchPaint)" stroke="#ffffff" stroke-width="1.5"/>
      <path d="M46 38 Q78 27 142 29 L180 46 H46 Z" fill="#0f172a"/>
      <path d="M220 56 L229 60 L221 64 Z" fill="#38bdf8"/>
      <circle cx="68" cy="75" r="15" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/><circle cx="68" cy="75" r="6.5" fill="${accent}"/>
      <circle cx="188" cy="75" r="15" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/><circle cx="188" cy="75" r="6.5" fill="${accent}"/>
    </svg>`;
  }

  return `<svg viewBox="0 0 260 105" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="suvPaint" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="65%" stop-color="#e2e8f0"/>
        <stop offset="100%" stop-color="#94a3b8"/>
      </linearGradient>
    </defs>
    <ellipse cx="130" cy="95" rx="110" ry="7" fill="rgba(0,0,0,0.45)"/>
    <path d="M24 66 L32 34 Q78 20 156 23 L196 44 L234 50 Q244 54 242 74 H24 Z" fill="url(#suvPaint)" stroke="#ffffff" stroke-width="1.5"/>
    <path d="M42 38 Q80 25 152 27 L186 44 H42 Z" fill="#0f172a"/>
    <path d="M232 54 L241 58 L233 62 Z" fill="#38bdf8"/>
    <rect x="25" y="48" width="10" height="5" rx="2" fill="#f43f5e"/>
    <circle cx="66" cy="75" r="16" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/><circle cx="66" cy="75" r="7" fill="${accent}"/>
    <circle cx="196" cy="75" r="16" fill="#0f172a" stroke="#94a3b8" stroke-width="3"/><circle cx="196" cy="75" r="7" fill="${accent}"/>
  </svg>`;
}
