// Survey-accurate geographic India silhouette, internal state borders, islands,
// and major rivers projected from real [lat, lng] coordinates into [-180..180] game meters.
// North = -Z, South = +Z, West = -X, East = +X.

export function latLngToXZ(lat: number, lng: number): readonly [number, number] {
  const x = Number(((lng - 82.0) * 10.8).toFixed(2));
  const z = Number(((22.4 - lat) * 11.6).toFixed(2));
  return [x, z] as const;
}

export function xzToLatLng(x: number, z: number): { lat: number; lng: number } {
  return {
    lat: Number((22.4 - z / 11.6).toFixed(5)),
    lng: Number((82.0 + x / 10.8).toFixed(5)),
  };
}

const INDIA_BOUNDARY_LATLNG: ReadonlyArray<readonly [number, number]> = [
  [35.7, 76.8],   // Siachen / Karakoram North
  [35.2, 78.2],   // Karakoram Pass
  [34.5, 79.4],   // Pangong / Aksai
  [33.1, 79.2],   // Demchok / Ladakh East
  [32.1, 78.7],   // Spiti / Kinnaur
  [31.2, 79.1],   // Garhwal / Uttarakhand
  [30.2, 80.3],   // Pithoragarh / Nepal Tri-junction
  [28.8, 80.1],   // Terai / Dudhwa
  [27.5, 83.2],   // UP Nepal Border
  [26.8, 85.4],   // Sitamarhi / Bihar North
  [26.4, 87.9],   // Kishanganj
  [27.1, 88.1],   // Darjeeling West
  [28.1, 88.6],   // Sikkim North (Kanchenjunga)
  [27.2, 88.9],   // Nathu La / Sikkim East
  [26.7, 89.8],   // Alipurduar / Bhutan Border
  [27.6, 91.6],   // Tawang / Arunachal West
  [28.8, 93.8],   // Upper Subansiri
  [29.3, 95.8],   // Dibang Valley
  [28.2, 97.3],   // Kibithu / Easternmost Tip
  [27.2, 96.2],   // Tirap / Changlang
  [26.2, 95.2],   // Nagaland East
  [25.0, 94.7],   // Manipur East
  [23.8, 93.9],   // Mizoram North
  [22.1, 93.3],   // Saiha / Mizoram South
  [22.8, 92.2],   // Mizoram West
  [23.1, 91.3],   // South Tripura
  [24.1, 91.2],   // Agartala / Tripura West
  [24.9, 92.4],   // Silchar / Barak Valley
  [25.2, 91.6],   // Meghalaya South
  [25.6, 89.9],   // Dhubri / Garo Hills
  [26.3, 89.6],   // Cooch Behar
  [26.3, 88.5],   // Jalpaiguri / Siliguri Corridor
  [25.2, 88.8],   // Balurghat / Malda
  [24.2, 88.8],   // Murshidabad
  [22.9, 88.9],   // North 24 Parganas
  [21.65, 88.9],  // Sundarbans Delta
  [21.6, 87.6],   // Haldia / Digha Coast
  [20.7, 87.0],   // Paradip / Odisha Coast
  [19.8, 85.9],   // Puri Coast
  [19.2, 84.9],   // Chilika South
  [17.7, 83.3],   // Visakhapatnam Coast
  [16.6, 82.3],   // Kakinada / Godavari Delta
  [15.8, 80.9],   // Krishna Delta
  [14.4, 80.2],   // Nellore Coast
  [13.05, 80.34], // Chennai Marina Coast
  [11.9, 79.85],  // Puducherry Coast
  [10.3, 79.9],   // Point Calimere
  [9.28, 79.31],  // Rameswaram / Palk Strait
  [8.08, 77.55],  // Kanyakumari Cape (Southernmost Tip)
  [8.5, 76.9],    // Thiruvananthapuram Coast
  [9.95, 76.22],  // Kochi / Malabar Coast
  [11.25, 75.77], // Kozhikode
  [12.87, 74.82], // Mangalore
  [15.4, 73.78],  // Goa Coast
  [16.99, 73.28], // Ratnagiri
  [18.90, 72.72], // Mumbai / Konkan Coast
  [20.4, 72.83],  // Daman
  [21.15, 72.62], // Surat Coast
  [21.7, 72.65],  // Bharuch / Gulf of Khambhat East
  [21.75, 72.15], // Bhavnagar / Saurashtra
  [20.71, 70.98], // Diu Coast
  [20.9, 70.36],  // Veraval / Somnath
  [21.64, 69.6],  // Porbandar
  [22.24, 68.96], // Dwarka Tip
  [22.55, 70.15], // Jamnagar / Gulf of Kutch South
  [23.02, 70.25], // Kandla / Gulf of Kutch Head
  [22.85, 69.35], // Mandvi Coast
  [23.7, 68.15],  // Guhar Moti / Sir Creek (Westernmost Tip)
  [24.4, 69.2],   // Rann of Kutch North
  [24.6, 71.1],   // Barmer South
  [26.5, 70.2],   // Jaisalmer Thar West
  [27.9, 70.9],   // Bikaner Desert
  [29.9, 73.8],   // Sri Ganganagar
  [30.9, 74.5],   // Ferozepur
  [31.65, 74.55], // Attari / Amritsar Border
  [32.6, 74.6],   // Jammu / Samba
  [33.8, 73.9],   // Poonch / Uri
  [34.6, 73.8],   // Kupwara / Kashmir West
  [35.2, 74.9],   // Gilgit / Nanga Parbat
];

export const INDIA_OUTLINE_XZ: ReadonlyArray<readonly [number, number]> =
  INDIA_BOUNDARY_LATLNG.map(([lat, lng]) => latLngToXZ(lat, lng));

export const INDIA_OUTLINE_LATLNG: ReadonlyArray<{ lat: number; lng: number }> = [
  ...INDIA_BOUNDARY_LATLNG.map(([lat, lng]) => ({ lat, lng })),
  { lat: INDIA_BOUNDARY_LATLNG[0][0], lng: INDIA_BOUNDARY_LATLNG[0][1] },
];

// Complete internal Indian state & UT boundary polylines (real lat/lng)
const STATE_BORDERS_LATLNG: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  // J&K vs Ladakh line
  [[34.6, 75.8], [34.1, 76.2], [33.4, 76.7], [32.9, 77.5]],
  // J&K / Ladakh southern border with Punjab & Himachal Pradesh
  [[32.6, 74.6], [32.3, 75.8], [32.9, 77.5], [32.1, 78.7]],
  // Punjab - Himachal - Haryana - Rajasthan borders
  [[32.3, 75.8], [31.3, 76.7], [30.4, 76.9], [29.8, 75.4], [29.9, 73.8]],
  // Himachal - Uttarakhand - Haryana - UP border
  [[31.3, 76.7], [30.4, 77.5], [31.2, 79.1]],
  [[30.4, 77.5], [29.8, 78.2], [28.8, 80.1]],
  // Haryana - Rajasthan - Delhi NCR - UP borders
  [[29.8, 75.4], [28.4, 77.2], [27.9, 77.5], [26.8, 77.8]],
  // Rajasthan - Gujarat - MP border
  [[24.6, 71.1], [24.4, 72.6], [23.5, 74.1], [24.6, 76.6], [26.8, 77.8]],
  // Gujarat - Maharashtra - MP border
  [[20.4, 72.83], [21.3, 73.8], [22.0, 74.4], [23.5, 74.1]],
  // UP - MP - Chhattisgarh - Jharkhand - Bihar borders
  [[26.8, 77.8], [25.2, 78.6], [24.2, 82.8], [25.2, 84.0], [26.8, 84.3], [27.5, 83.2]],
  // Bihar - Jharkhand - West Bengal border
  [[25.2, 84.0], [24.4, 85.4], [24.8, 87.8], [26.4, 87.9]],
  // Jharkhand - Chhattisgarh - Odisha - West Bengal borders
  [[24.2, 82.8], [22.5, 84.0], [22.0, 86.7], [21.6, 87.6]],
  [[22.5, 84.0], [21.1, 83.4], [19.4, 82.2], [18.1, 81.4], [19.2, 84.9]],
  // MP - Chhattisgarh - Maharashtra border
  [[24.2, 82.8], [22.8, 81.6], [21.2, 80.2], [21.5, 77.0], [21.3, 73.8]],
  // Maharashtra - Telangana - Chhattisgarh - Odisha - Andhra
  [[21.2, 80.2], [18.9, 80.2], [17.7, 77.6], [16.2, 74.2], [15.4, 73.78]],
  [[18.9, 80.2], [17.3, 81.4], [16.6, 82.3]],
  // Telangana - Andhra Pradesh border (Krishna River line)
  [[17.7, 77.6], [16.4, 78.2], [16.6, 80.6], [17.3, 81.4]],
  // Goa - Maharashtra - Karnataka border
  [[15.8, 73.7], [15.4, 74.3], [14.9, 74.1]],
  // Karnataka - Andhra - Tamil Nadu - Kerala borders
  [[16.2, 74.2], [15.2, 77.0], [13.2, 78.5], [12.4, 77.2], [11.5, 76.3], [12.87, 74.82]],
  [[11.5, 76.3], [10.2, 77.2], [8.3, 77.3]],
  [[13.2, 78.5], [13.5, 80.2]],
  // Sikkim - West Bengal border
  [[27.1, 88.1], [27.2, 88.9]],
  // Northeast India: Assam, Arunachal, Meghalaya, Nagaland, Manipur, Mizoram, Tripura
  [[26.7, 89.8], [26.8, 92.2], [27.5, 95.6], [27.2, 96.2]],
  [[26.0, 89.9], [25.9, 92.4], [25.2, 91.6]],
  [[27.2, 95.5], [26.2, 93.7], [25.6, 93.8], [26.2, 95.2]],
  [[25.6, 93.8], [24.8, 93.1], [25.0, 94.7]],
  [[24.8, 93.1], [23.9, 92.6], [23.8, 93.9]],
  [[24.8, 92.4], [24.0, 92.3], [23.1, 91.3]],
];

export const INDIAN_STATE_LINES_XZ: ReadonlyArray<ReadonlyArray<readonly [number, number]>> =
  STATE_BORDERS_LATLNG.map((line) => line.map(([lat, lng]) => latLngToXZ(lat, lng)));

export const INDIAN_STATE_LINES_LATLNG: ReadonlyArray<ReadonlyArray<{ lat: number; lng: number }>> =
  STATE_BORDERS_LATLNG.map((line) => line.map(([lat, lng]) => ({ lat, lng })));

// Neighboring island contours (non-playable sea landmarks)
export const SRI_LANKA_XZ: ReadonlyArray<readonly [number, number]> = [
  [9.8, 80.1],
  [8.6, 81.2],
  [7.0, 81.85],
  [5.95, 80.5],
  [7.2, 79.82],
  [8.9, 79.9],
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const ANDAMAN_ISLANDS_XZ: ReadonlyArray<readonly [number, number, number]> = [
  [13.3, 92.9, 2.4],
  [12.5, 92.8, 2.6],
  [11.7, 92.7, 2.5],
  [10.7, 92.5, 1.8],
  [9.1, 92.8, 1.8],
  [7.1, 93.8, 2.0],
].map(([lat, lng, r]) => {
  const [x, z] = latLngToXZ(lat, lng);
  return [x, z, r] as const;
});

export const LAKSHADWEEP_ISLANDS_XZ: ReadonlyArray<readonly [number, number, number]> = [
  [11.1, 72.7, 1.5],
  [10.6, 72.6, 1.6],
  [8.3, 73.0, 1.4],
].map(([lat, lng, r]) => {
  const [x, z] = latLngToXZ(lat, lng);
  return [x, z, r] as const;
});

export const GANGA_RIVER_XZ: ReadonlyArray<readonly [number, number]> = [
  [30.1, 78.3], // Rishikesh / Devprayag
  [27.4, 79.6], // Farrukhabad
  [26.4, 80.3], // Kanpur
  [25.4, 81.8], // Prayagraj
  [25.31, 83.01], // Varanasi
  [25.6, 85.1], // Patna
  [24.5, 87.9], // Farakka
  [22.59, 88.35], // Kolkata / Hooghly
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const YAMUNA_RIVER_XZ: ReadonlyArray<readonly [number, number]> = [
  [30.4, 77.6], // Yamunanagar
  [28.61, 77.23], // New Delhi
  [27.18, 78.02], // Agra
  [25.4, 81.8], // Prayagraj Sangam
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const BRAHMAPUTRA_RIVER_XZ: ReadonlyArray<readonly [number, number]> = [
  [28.1, 95.3], // Pasighat / Arunachal
  [26.9, 94.1], // Jorhat
  [26.18, 91.73], // Guwahati
  [26.0, 89.9], // Dhubri
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const GODAVARI_RIVER_XZ: ReadonlyArray<readonly [number, number]> = [
  [19.95, 73.78], // Nashik
  [19.15, 77.3],  // Nanded
  [18.8, 79.9],   // Sironcha
  [16.8, 82.0],   // Rajahmundry Delta
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const NARMADA_RIVER_XZ: ReadonlyArray<readonly [number, number]> = [
  [22.67, 81.75], // Amarkantak
  [23.1, 79.9],   // Jabalpur
  [22.2, 76.1],   // Omkareshwar
  [21.7, 72.9],   // Bharuch
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const KRISHNA_RIVER_XZ: ReadonlyArray<readonly [number, number]> = [
  [17.9, 73.7],  // Mahabaleshwar
  [16.8, 75.7],  // Bijapur
  [16.1, 77.9],  // Raichur
  [16.5, 80.6],  // Vijayawada
  [15.8, 80.9],  // Krishna Delta
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const KAVERI_RIVER_XZ: ReadonlyArray<readonly [number, number]> = [
  [12.4, 75.5],  // Talakaveri
  [12.4, 76.7],  // Mysuru
  [11.4, 77.7],  // Erode
  [10.8, 78.7],  // Tiruchirappalli
  [11.1, 79.8],  // Bay of Bengal
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const HIMALAYA_RIDGE_XZ: ReadonlyArray<readonly [number, number]> = [
  [35.7, 76.8],
  [35.2, 78.2],
  [34.5, 79.4],
  [33.1, 79.2],
  [31.8, 78.8],
  [30.5, 80.1],
  [30.9, 77.4],
  [32.4, 75.8],
  [33.8, 73.9],
  [35.2, 74.9],
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const THAR_DESERT_XZ: ReadonlyArray<readonly [number, number]> = [
  [29.6, 73.5],
  [28.4, 74.8],
  [26.5, 75.0],
  [24.9, 72.8],
  [23.8, 69.8],
  [23.7, 68.3],
  [24.6, 70.9],
  [26.5, 70.2],
  [27.9, 70.9],
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const DECCAN_PLATEAU_XZ: ReadonlyArray<readonly [number, number]> = [
  [21.5, 74.5],
  [21.8, 79.5],
  [19.5, 81.2],
  [16.4, 80.2],
  [12.5, 78.4],
  [12.8, 75.6],
  [16.2, 74.2],
  [19.2, 73.7],
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const NORTHEAST_FOREST_XZ: ReadonlyArray<readonly [number, number]> = [
  [26.7, 89.8],
  [28.5, 93.8],
  [28.2, 97.1],
  [25.5, 94.7],
  [22.4, 93.2],
  [23.3, 91.4],
  [25.5, 90.1],
].map(([lat, lng]) => latLngToXZ(lat, lng));

export const WESTERN_GHATS_XZ: ReadonlyArray<readonly [number, number]> = [
  [20.2, 73.4],
  [18.5, 73.4],
  [16.5, 73.8],
  [14.2, 74.7],
  [11.8, 76.0],
  [9.8, 76.9],
  [8.4, 77.4],
].map(([lat, lng]) => latLngToXZ(lat, lng));

export interface IndianRegionLabel {
  name: string;
  code: string;
  x: number;
  z: number;
}

// All 28 States + Jammu & Kashmir, Ladakh & Delhi (31 Indian States/UTs)
export const INDIAN_REGIONS: IndianRegionLabel[] = [
  ['LADAKH', 'LA', 34.2, 77.6],
  ['JAMMU & KASHMIR', 'JK', 33.7, 75.0],
  ['HIMACHAL', 'HP', 31.9, 77.2],
  ['PUNJAB', 'PB', 31.1, 75.4],
  ['UTTARAKHAND', 'UK', 30.2, 79.0],
  ['HARYANA', 'HR', 29.3, 76.3],
  ['DELHI', 'DL', 28.6, 77.2],
  ['RAJASTHAN', 'RJ', 26.6, 73.6],
  ['UTTAR PRADESH', 'UP', 27.1, 80.7],
  ['BIHAR', 'BR', 25.8, 85.6],
  ['SIKKIM', 'SK', 27.5, 88.5],
  ['ARUNACHAL', 'AR', 28.1, 94.5],
  ['ASSAM', 'AS', 26.3, 92.6],
  ['MEGHALAYA', 'ML', 25.5, 91.3],
  ['NAGALAND', 'NL', 26.0, 94.5],
  ['MANIPUR', 'MN', 24.8, 93.9],
  ['MIZORAM', 'MZ', 23.4, 92.8],
  ['TRIPURA', 'TR', 23.8, 91.6],
  ['WEST BENGAL', 'WB', 23.4, 87.8],
  ['JHARKHAND', 'JH', 23.6, 85.4],
  ['GUJARAT', 'GJ', 22.6, 71.4],
  ['MADHYA PRADESH', 'MP', 23.4, 78.0],
  ['CHHATTISGARH', 'CG', 21.4, 82.0],
  ['ODISHA', 'OD', 20.5, 84.6],
  ['MAHARASHTRA', 'MH', 19.4, 75.8],
  ['TELANGANA', 'TG', 17.9, 79.1],
  ['GOA', 'GA', 15.4, 74.0],
  ['ANDHRA PRADESH', 'AP', 15.8, 79.7],
  ['KARNATAKA', 'KA', 14.5, 75.8],
  ['KERALA', 'KL', 10.4, 76.5],
  ['TAMIL NADU', 'TN', 11.1, 78.6],
].map(([name, code, lat, lng]) => {
  const [x, z] = latLngToXZ(lat as number, lng as number);
  return { name: name as string, code: code as string, x, z };
});

export function pointInIndia(x: number, z: number): boolean {
  let inside = false;
  const pts = INDIA_OUTLINE_XZ;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const zi = pts[i][1];
    const xj = pts[j][0];
    const zj = pts[j][1];
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function distanceToIndiaBorder(x: number, z: number): number {
  const pts = INDIA_OUTLINE_XZ;
  let minD = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const d = distToSegment(x, z, a[0], a[1], b[0], b[1]);
    if (d < minD) minD = d;
  }
  return minD;
}

export function distanceToGanga(x: number, z: number): number {
  let minD = Infinity;
  for (let i = 0; i < GANGA_RIVER_XZ.length - 1; i++) {
    const a = GANGA_RIVER_XZ[i];
    const b = GANGA_RIVER_XZ[i + 1];
    const d = distToSegment(x, z, a[0], a[1], b[0], b[1]);
    if (d < minD) minD = d;
  }
  return minD;
}

const CENTRAL_INDIA_ANCHOR = latLngToXZ(22.6, 78.5);

export function clampInsideIndia(x: number, z: number): [number, number] {
  if (pointInIndia(x, z)) return [x, z];
  let cx = x;
  let cz = z;
  const [ax, az] = CENTRAL_INDIA_ANCHOR;
  for (let step = 0; step < 16; step++) {
    cx = ax + (cx - ax) * 0.85;
    cz = az + (cz - az) * 0.85;
    if (pointInIndia(cx, cz)) return [cx, cz];
  }
  return [ax, az];
}
