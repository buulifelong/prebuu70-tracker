import fs from 'fs';
import path from 'path';
import { kv } from '@vercel/kv';

const DB_PATH = path.join(process.cwd(), 'db.json');
const CSV_URL = 'https://docs.google.com/spreadsheets/d/17ElyItTI16nYdhCoXc2xa5gbSeAxE3pzraNl3Az152M/export?format=csv&gid=0';
const KV_KEY = 'prebuu_db';

// Helper to determine if we should use Vercel KV (Online) or local file
function isOnline() {
  return !!process.env.KV_REST_API_URL;
}

// Initial faculty list mapping
const DEFAULT_FACULTIES = [
  { id: 1, faculty: "คณะมนุษยศาสตร์และสังคมศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/10iX1kWNU8q_k4JKyKcmhyfZc4FwfnSQN/view?usp=sharing" },
  { id: 2, faculty: "คณะรัฐศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/19G7WwsAu3n9yKLrLcRwvV_5ZETHDLih8/view?usp=sharing" },
  { id: 3, faculty: "คณะนิติศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1HCZC4aGCdNGUWGqIJFkOMfDpshhUssk7/view?usp=sharing" },
  { id: 4, faculty: "คณะศิลปกรรมศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1Yhz7QLJcthaUEs4gn0R5BYzSjYEhzodO/view?usp=sharing" },
  { id: 5, faculty: "คณะดนตรีและการแสดง", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1KZLX1i9mJQb9Dmi0hviZblyfxBAkZJfv/view?usp=sharing" },
  { id: 6, faculty: "วิทยาลัยนานาชาติ", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1a1Tw4FXjwz94FlQdLdet-U-chejTSKI8/view?usp=sharing" },
  { id: 7, faculty: "คณะวิทยาศาสตร์และสังคมศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/161WlmwGksj_cY9MwhXxZnYM7MjywzPIc/view?usp=sharing" },
  { id: 8, faculty: "คณะวิทยาศาสตร์การกีฬา", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1AECpHZioTtsipO76G-QyrZsIXrafdB2Z/view?usp=sharing" },
  { id: 9, faculty: "คณะสหเวชศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1Kjcbe4IQpOro4V_nf81vqmkCn_4K_yhU/view?usp=sharing" },
  { id: 10, faculty: "คณะเภสัชศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/10Mvgsma1QfwLsi7V1-eH4d_gQ5U7d9vQ/view?usp=sharing" },
  { id: 11, faculty: "คณะวิทยาศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1c8ldTlhx5SRGHmG5XSCQWKZlBhGIKbb7/view?usp=sharing" },
  { id: 12, faculty: "คณะวิทยาการสารสนเทศ", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1WBEeBcMwccEHAD6016JWKxT2dNJ86DCR/view?usp=sharing" },
  { id: 13, faculty: "คณะวิศวกรรมศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/11zn4JIYpxK66SeuzeIhh9-2Nxmb4jeMK/view?usp=sharing" },
  { id: 14, faculty: "คณะวิทยาศาสตร์และศิลปศาสตร์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1GgeA9M6RgLub5HVJyj9ZYb-3e77X8dWH/view?usp=sharing" },
  { id: 15, faculty: "คณะเทคโนโลยีทางทะเล", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1h_XcWsN_frKU92LPME7Iac3cJHiQAs9z/view?usp=sharing" },
  { id: 16, faculty: "คณะอัญมณี", clickCount: 0, targetUrl: "https://drive.google.com/file/d/15s3BuEN3d8OyxWLAPoAux09fBJvKnUv4/view?usp=sharing" },
  { id: 17, faculty: "คณะเทคโนโลยีการเกษตร", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1CRVK6Z27TKPJW0fyxJp_BlxgQxlQIJ02/view?usp=sharing" },
  { id: 18, faculty: "คณะโลจิสติกส์", clickCount: 0, targetUrl: "https://drive.google.com/file/d/1Z38LTOD96drzIdUE40lLDlSMhQKsuoq7/view?usp=sharing" }
];

// Simple CSV parser that handles quotes
function parseCSV(csvText) {
  const lines = csvText.split(/\r?\n/);
  const result = [];
  
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
    
    if (matches.length >= 3) {
      const faculty = matches[0].replace(/^"|"$/g, '').trim();
      const clickCount = parseInt(matches[1]) || 0;
      const targetUrl = matches[2].replace(/^"|"$/g, '').trim();
      
      result.push({
        faculty,
        clickCount,
        targetUrl
      });
    }
  }
  return result;
}

export async function getDb() {
  if (isOnline()) {
    try {
      const data = await kv.get(KV_KEY);
      if (data) return data;
    } catch (error) {
      console.error('Error reading from Vercel KV:', error);
    }
  } else {
    try {
      if (fs.existsSync(DB_PATH)) {
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Error reading from local file database:', error);
    }
  }
  
  // If database doesn't exist, initialize it
  return await initDb();
}

async function initDb() {
  const initialData = {
    lastSync: new Date().toISOString(),
    faculties: DEFAULT_FACULTIES
  };
  
  await saveDb(initialData);
  
  // Try to async fetch updated links in the background immediately
  syncFromSheet().catch(err => console.error('Failed to run initial background sync:', err));
  
  return initialData;
}

export async function saveDb(data) {
  if (isOnline()) {
    try {
      await kv.set(KV_KEY, data);
      return true;
    } catch (error) {
      console.error('Error saving to Vercel KV:', error);
      return false;
    }
  } else {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
      return true;
    } catch (error) {
      console.error('Error saving to local file database:', error);
      return false;
    }
  }
}

export async function syncFromSheet() {
  try {
    const res = await fetch(CSV_URL);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const csvText = await res.text();
    const sheetData = parseCSV(csvText);
    
    if (sheetData.length === 0) return false;
    
    const db = await getDb();
    
    sheetData.forEach((sheetItem) => {
      const existing = db.faculties.find(
        f => f.faculty.trim() === sheetItem.faculty.trim()
      );
      
      if (existing) {
        existing.targetUrl = sheetItem.targetUrl;
      } else {
        const nextId = db.faculties.reduce((max, f) => Math.max(max, f.id), 0) + 1;
        db.faculties.push({
          id: nextId,
          faculty: sheetItem.faculty,
          clickCount: 0,
          targetUrl: sheetItem.targetUrl
        });
      }
    });
    
    db.lastSync = new Date().toISOString();
    await saveDb(db);
    return true;
  } catch (error) {
    console.error('Failed to sync from Google Sheet:', error);
    return false;
  }
}

export async function incrementClick(id) {
  const db = await getDb();
  const numericId = parseInt(id);
  
  const faculty = db.faculties.find(
    f => f.id === numericId || f.faculty === id
  );
  
  if (faculty) {
    faculty.clickCount += 1;
    await saveDb(db);
    return faculty;
  }
  
  return null;
}

export async function resetClicks() {
  const db = await getDb();
  db.faculties.forEach(f => f.clickCount = 0);
  await saveDb(db);
  return db;
}
