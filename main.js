import * as THREE from 'three';
import { CLASSROOMS, LIBRARY_PORTAL, LIBRARY_BOOKS, ALL_ITEMS, TOTAL_ALL_QUESTIONS } from './questions.js';

// =========================================================
// 2. 音效合成
// =========================================================
let audioCtx = null, isMuted = false;
let bgmMasterGain = null, bgmTimer = null, bgmStep = 0;
function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      audioCtx = new AC();
      bgmMasterGain = audioCtx.createGain();
      bgmMasterGain.gain.value = isMuted ? 0 : 0.22;
      bgmMasterGain.connect(audioCtx.destination);
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  startBGM();
}

// 輕快校園背景音樂（純 Web Audio 合成，免外部 MP3，支援離線與圖書館柔和音量）
const NOTE_HZ = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00
};
// 32 拍輕快八分音符循環旋律（C → G → Am → F → C → G → F → G）
const BGM_MELODY = [
  'E5', null, 'G5', 'A5', 'G5', null, 'E5', 'D5',
  'C5', null, 'D5', 'E5', 'D5', null, null, null,
  'E5', null, 'G5', 'A5', 'G5', 'E5', 'C5', 'D5',
  'E5', 'D5', 'C5', 'D5', 'C5', null, null, null,
  'A5', null, 'G5', 'E5', 'F5', null, 'E5', 'D5',
  'E5', null, 'G5', 'A5', 'G5', null, null, null,
  'F5', null, 'E5', 'D5', 'E5', null, 'C5', 'D5',
  'E5', 'G5', 'D5', 'E5', 'C5', null, null, null
];
const BGM_BASS = [
  'C3', null, null, null, 'G3', null, null, null,
  'G3', null, null, null, 'D3', null, null, null,
  'A3', null, null, null, 'E3', null, null, null,
  'F3', null, null, null, 'C3', null, null, null,
  'F3', null, null, null, 'C3', null, null, null,
  'C3', null, null, null, 'G3', null, null, null,
  'F3', null, null, null, 'C3', null, null, null,
  'G3', null, null, null, 'C3', null, null, null
];
const BGM_ARP = [
  'G4', 'E4', 'C4', 'E4', 'B4', 'G4', 'D4', 'G4',
  'B4', 'G4', 'D4', 'G4', 'A4', 'F4', 'D4', 'F4',
  'C5', 'A4', 'E4', 'A4', 'G4', 'E4', 'C4', 'E4',
  'A4', 'F4', 'C4', 'F4', 'G4', 'E4', 'C4', 'E4',
  'A4', 'F4', 'C4', 'F4', 'G4', 'E4', 'C4', 'E4',
  'G4', 'E4', 'C4', 'E4', 'B4', 'G4', 'D4', 'G4',
  'A4', 'F4', 'C4', 'F4', 'G4', 'E4', 'C4', 'E4',
  'B4', 'G4', 'D4', 'G4', 'G4', 'E4', 'C4', 'E4'
];
function playBgmNote(noteName, dur, wave, vol, t) {
  if (!noteName || !audioCtx || !bgmMasterGain) return;
  const freq = NOTE_HZ[noteName];
  if (!freq) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(bgmMasterGain);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}
function startBGM() {
  if (bgmTimer || !audioCtx) return;
  const stepMs = 230; // 約 130 BPM 輕快校園節奏
  bgmTimer = setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running') return;
    if (bgmMasterGain) {
      const inLib = typeof player !== 'undefined' && player && player.location === 'library';
      const targetVol = isMuted ? 0 : (inLib ? 0.14 : 0.24);
      bgmMasterGain.gain.setTargetAtTime(targetVol, audioCtx.currentTime, 0.15);
    }
    if (isMuted) return;
    const t = audioCtx.currentTime + 0.02;
    const i = bgmStep % BGM_MELODY.length;
    const inLib = typeof player !== 'undefined' && player && player.location === 'library';
    playBgmNote(BGM_MELODY[i], inLib ? 0.34 : 0.24, inLib ? 'sine' : 'triangle', inLib ? 0.16 : 0.2, t);
    if (i % 4 === 0) playBgmNote(BGM_BASS[i], 0.65, 'sine', 0.18, t);
    playBgmNote(BGM_ARP[i], 0.18, 'triangle', inLib ? 0.04 : 0.065, t);
    bgmStep++;
  }, stepMs);
}
function playTone(freq, duration = 0.16, type = 'sine', vol = 0.11, delay = 0) {
  if (isMuted || !audioCtx) return;
  const t = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(t); osc.stop(t + duration + 0.02);
}
function playSchoolBell() { ensureAudio(); playTone(523.25,0.42,'triangle',0.13,0); playTone(659.25,0.42,'triangle',0.12,0.34); playTone(587.33,0.42,'triangle',0.12,0.68); playTone(392,0.65,'triangle',0.14,1.02); }
function playCorrectSound() { ensureAudio(); playTone(587.33,0.12,'sine',0.12,0); playTone(880,0.24,'sine',0.13,0.1); }
function playWrongSound() { ensureAudio(); playTone(260,0.18,'sawtooth',0.08,0); playTone(200,0.25,'sawtooth',0.08,0.14); }
function playDoorSound() { ensureAudio(); playTone(190,0.18,'triangle',0.1,0); playTone(260,0.14,'triangle',0.07,0.09); }
function playPageFlipSound() { ensureAudio(); playTone(440,0.08,'sine',0.06,0); playTone(520,0.08,'sine',0.05,0.15); playTone(600,0.08,'sine',0.05,0.3); }
function playFanfare() { ensureAudio(); [523.25,659.25,783.99,1046.5].forEach((n,i)=>playTone(n,0.28,'triangle',0.12,i*0.11)); }

// =========================================================
// 3. 進度儲存
// =========================================================
const STORAGE_KEY = 'youth_academy_cap_v1';
let progress = {};
try { const saved = localStorage.getItem(STORAGE_KEY); if (saved) progress = JSON.parse(saved) || {}; } catch (e) { progress = {}; }
function saveProgress() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch (e) {} }
function getTotalScore() { return Object.values(progress).reduce((s, v) => s + (Number(v) || 0), 0); }
function getCompletedCount() { return ALL_ITEMS.filter((i) => typeof progress[i.id] === 'number').length; }

// =========================================================
// 4. DOM 參考
// =========================================================
const container = document.getElementById('scene-container');
const coverOverlay = document.getElementById('cover-overlay');
const startBtn = document.getElementById('start-btn');
const hud = document.getElementById('hud');
const hudFloor = document.getElementById('hud-floor');
const hudScore = document.getElementById('hud-score');
const hudDotsClass = document.getElementById('hud-dots-class');
const hudDotsLib = document.getElementById('hud-dots-lib');
const hintBox = document.getElementById('hint-box');
const clearBanner = document.getElementById('clear-banner');
const fadeOverlay = document.getElementById('fade-overlay');
const mobileControls = document.getElementById('mobile-controls');
const btnAction = document.getElementById('btn-action');
const btnExitRoom = document.getElementById('btn-exit-room');
const btnMap = document.getElementById('btn-map');
const btnMute = document.getElementById('btn-mute');
const btnCover = document.getElementById('btn-cover');

const dialogueOverlay = document.getElementById('dialogue-overlay');
const speakerAvatar = document.getElementById('speaker-avatar');
const speakerName = document.getElementById('speaker-name');
const speakerRole = document.getElementById('speaker-role');
const speakerProgress = document.getElementById('speaker-progress');
const dialogueText = document.getElementById('dialogue-text');
const dlgCloseBtn = document.getElementById('dlg-close-btn');
const dlgNextBtn = document.getElementById('dlg-next-btn');
const dlgStartQuizBtn = document.getElementById('dlg-start-quiz-btn');

const quizOverlay = document.getElementById('quiz-overlay');
const bookStage = document.getElementById('book-stage');
const bookLoadingText = document.getElementById('book-loading-text');
const quizCard = document.getElementById('quiz-card');
const quizRoomBadge = document.getElementById('quiz-room-badge');
const quizDiffBadge = document.getElementById('quiz-diff-badge');
const quizProgress = document.getElementById('quiz-progress');
const quizQuestion = document.getElementById('quiz-question');
const quizOptions = document.getElementById('quiz-options');
const quizFeedback = document.getElementById('quiz-feedback');
const quizAbortBtn = document.getElementById('quiz-abort-btn');
const quizNextBtn = document.getElementById('quiz-next-btn');
const quizLeaveBtn = document.getElementById('quiz-leave-btn');

const mapModal = document.getElementById('map-modal');
const mapGridClass = document.getElementById('map-grid-class');
const mapGridLib = document.getElementById('map-grid-lib');
const mapCloseBtn = document.getElementById('map-close-btn');
const mapSummaryBtn = document.getElementById('map-summary-btn');

const summaryModal = document.getElementById('summary-modal');
const summaryGrade = document.getElementById('summary-grade');
const summaryTotal = document.getElementById('summary-total');
const summaryGridClass = document.getElementById('summary-grid-class');
const summaryGridLib = document.getElementById('summary-grid-lib');
const summaryCloseBtn = document.getElementById('summary-close-btn');
const summaryOkBtn = document.getElementById('summary-ok-btn');
const resetProgressBtn = document.getElementById('reset-progress-btn');

// =========================================================
// 5. Three.js 場景與高品質程序化材質（磁磚、外牆、草地、屋瓦）
// =========================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x88ccf1);
scene.fog = new THREE.Fog(0x88ccf1, 44, 110);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 180);
camera.rotation.order = 'YXZ';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// 色彩管理與電影感色調，讓材質不再灰暗扁平
if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
else if ('outputEncoding' in renderer && THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
if ('toneMapping' in renderer) renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.setClearColor(0x9bdcff, 1);
container.appendChild(renderer.domElement);

const hemiLight = new THREE.HemisphereLight(0xffffff, 0x5c8a52, 0.92);
hemiLight.position.set(0, 34, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5db, 1.15);
sunLight.position.set(28, 38, 30);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 110;
sunLight.shadow.camera.left = -40;
sunLight.shadow.camera.right = 40;
sunLight.shadow.camera.top = 40;
sunLight.shadow.camera.bottom = -40;
scene.add(sunLight);

const campusGroup = new THREE.Group();
const classroomGroup = new THREE.Group();
const libraryGroup = new THREE.Group();
classroomGroup.visible = false;
libraryGroup.visible = false;
scene.add(campusGroup, classroomGroup, libraryGroup);

function setSRGB(tex) {
  if (tex.colorSpace !== undefined && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
  else if (tex.encoding !== undefined && THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
  return tex;
}

// 程序化磁磚地板貼圖
function createTileTexture(baseColor, lineColor, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseColor; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = lineColor; ctx.lineWidth = 4;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(i * 64, 0); ctx.lineTo(i * 64, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * 64); ctx.lineTo(256, i * 64); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(4, 4, 56, 56); ctx.fillRect(132, 132, 56, 56);
  const tex = setSRGB(new THREE.CanvasTexture(c));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// 台灣國中常見二丁掛外牆磚紋理
function createBrickWallTexture(baseColor, accentColor, repeatX = 4, repeatY = 2) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d6cfc2'; ctx.fillRect(0, 0, 256, 256);
  const rows = 16, cols = 4, bh = 256 / rows, bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw / 2);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = (r + col) % 5 === 0 ? accentColor : baseColor;
      ctx.fillRect(col * bw + offset + 2, r * bh + 2, bw - 4, bh - 3);
    }
  }
  const tex = setSRGB(new THREE.CanvasTexture(c));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// 屋頂紅瓦紋理
function createRoofTileTexture(repeatX = 10, repeatY = 3) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9a3412'; ctx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = ((x + y) / 32) % 2 === 0 ? '#b45309' : '#9a3412';
      ctx.fillRect(x + 2, y + 2, 28, 28);
    }
  }
  const tex = setSRGB(new THREE.CanvasTexture(c));
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// 招牌 CanvasTexture
function createSignTexture(text, bgColor, borderColor, textColor, glowColor = null, w = 512, h = 160, fontSize = 52) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgColor; ctx.fillRect(0, 0, w, h);
  if (borderColor) { ctx.strokeStyle = borderColor; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16); }
  ctx.font = `bold ${fontSize}px "Microsoft JhengHei", "PingFang TC", sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (glowColor) { ctx.shadowColor = glowColor; ctx.shadowBlur = 16; }
  ctx.fillStyle = textColor;
  const lines = String(text).split('\n');
  const lineH = fontSize * 1.25;
  const startY = h / 2 - ((lines.length - 1) * lineH) / 2;
  lines.forEach((line, i) => ctx.fillText(line, w / 2, startY + i * lineH));
  return setSRGB(new THREE.CanvasTexture(canvas));
}

// 立體 3D 窗框 + 微透明玻璃厚度工具
function create3DWindow(width, height, isWarm = false) {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.35 });
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: isWarm ? 0xfef3c7 : 0xbae6fd,
    emissive: new THREE.Color(isWarm ? 0xf59e0b : 0x0ea5e9),
    emissiveIntensity: isWarm ? 0.32 : 0.08,
    roughness: 0.15, metalness: 0.2,
    transparent: true, opacity: 0.78
  });
  // 四邊厚窗框 + 中央橫直窗格
  const t = 0.09, d = 0.18;
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, t, d), frameMat); top.position.y = height / 2; g.add(top);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, t + 0.05, d + 0.12), sillMat); bot.position.y = -height / 2; g.add(bot);
  const left = new THREE.Mesh(new THREE.BoxGeometry(t, height, d), frameMat); left.position.x = -width / 2; g.add(left);
  const right = new THREE.Mesh(new THREE.BoxGeometry(t, height, d), frameMat); right.position.x = width / 2; g.add(right);
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.06, height - t, 0.14), frameMat); g.add(midV);
  const midH = new THREE.Mesh(new THREE.BoxGeometry(width - t, 0.06, 0.14), frameMat); midH.position.y = 0.15; g.add(midH);
  // 有厚度的玻璃層
  const glass = new THREE.Mesh(new THREE.BoxGeometry(width - t, height - t, 0.05), glassMat);
  g.add(glass);
  return g;
}

// 真實 3D 樹木（多層圓球 + 圓錐卡通樹冠，非平面圖）
function createCartoonTree(x, z, scale = 1, parent = campusGroup) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.36 * scale, 2.0 * scale, 10), new THREE.MeshStandardMaterial({ color: 0x7c4a22, roughness: 0.9 }));
  trunk.position.y = 1.0 * scale; trunk.castShadow = true; tree.add(trunk);
  const greens = [0x16a34a, 0x22c55e, 0x4ade80];
  const puffs = [[0, 2.55, 0, 1.25], [-0.7, 2.25, 0.4, 0.85], [0.7, 2.3, -0.35, 0.9], [0, 3.35, 0, 0.95], [0.4, 2.9, 0.55, 0.72]];
  puffs.forEach(([px, py, pz, r], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r * scale, 12, 10), new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.82 }));
    m.position.set(px * scale, py * scale, pz * scale); m.castShadow = true; tree.add(m);
  });
  parent.add(tree);
  return tree;
}

// 3D 花圃與立體小花
function createFlowerBed(x, z, w, d) {
  const fb = new THREE.Group(); fb.position.set(x, 0, z);
  const borderMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
  const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.3, 0.32, d - 0.3), new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 }));
  soil.position.y = 0.16; fb.add(soil);
  const bFrame = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, 0.2), borderMat);
  const f1 = bFrame.clone(); f1.position.set(0, 0.18, d / 2); fb.add(f1);
  const f2 = bFrame.clone(); f2.position.set(0, 0.18, -d / 2); fb.add(f2);
  const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.36, d), borderMat);
  const s1 = sFrame.clone(); s1.position.set(-w / 2, 0.18, 0); fb.add(s1);
  const s2 = sFrame.clone(); s2.position.set(w / 2, 0.18, 0); fb.add(s2);

  // 立體灌木與小花朵
  const flowerColors = [0xf43f5e, 0xfacc15, 0xfb923c, 0xa855f7, 0x38bdf8];
  const countX = Math.max(2, Math.floor(w / 0.85));
  for (let i = 0; i < countX; i++) {
    const fx = -w / 2 + 0.55 + (i / (countX - 1 || 1)) * (w - 1.1);
    const fz = (i % 2 === 0 ? 0.22 : -0.22);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 }));
    bush.position.set(fx, 0.44, fz); fb.add(bush);
    const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length] }));
    blossom.position.set(fx + (i % 2 ? 0.08 : -0.08), 0.72, fz); fb.add(blossom);
  }
  campusGroup.add(fb);
}

// 3D 校園長椅
function createBench(x, z, rotY = 0) {
  const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = rotY;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.7 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 0.52), woodMat); seat.position.y = 0.48; seat.castShadow = true; b.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.48, 0.08), woodMat); back.position.set(0, 0.82, -0.22); back.rotation.x = -0.15; back.castShadow = true; b.add(back);
  [-0.75, 0.75].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.46), metalMat);
    leg.position.set(lx, 0.23, 0); b.add(leg);
  });
  campusGroup.add(b);
}

// 3D 戶外雙色垃圾分類桶
function createTrashCanPair(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const colors = [[0x1e293b, -0.32], [0x2563eb, 0.32]]; // 一般 / 資源回收
  colors.forEach(([col, ox]) => {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.82, 0.48), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 }));
    body.position.set(ox, 0.41, 0); body.castShadow = true; g.add(body);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.54), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    lid.position.set(ox, 0.86, 0); g.add(lid);
  });
  campusGroup.add(g);
}

// 3D 公告欄
function createBulletinBoard(x, z, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.7 });
  [-1.3, 1.3].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.5, 10), frameMat);
    post.position.set(px, 1.25, 0); post.castShadow = true; g.add(post);
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.55, 0.14), frameMat);
  board.position.set(0, 1.75, 0); board.castShadow = true; g.add(board);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.28),
    new THREE.MeshBasicMaterial({ map: createSignTexture('青春學園 公告欄\n會考倒數・2F 圖書館秘典開放！\n請維持校園整潔・多走樓梯健康加分', '#fef9eb', '#16a34a', '#1e293b', null, 640, 320, 34) })
  );
  face.position.set(0, 1.75, 0.08); g.add(face);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, 0.7), new THREE.MeshStandardMaterial({ color: 0x9a3412 }));
  roof.position.set(0, 2.65, 0.05); roof.rotation.x = 0.15; g.add(roof);
  campusGroup.add(g);
}

// 3D 校園指示牌
function createSignPost(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.9, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4 }));
  pole.position.y = 1.45; pole.castShadow = true; g.add(pole);
  const signs = [
    ['↑ 教學大樓・5間教室', 2.65, 0, '#1e3a8a'],
    ['→ 東側樓梯・2F 圖書館', 2.25, -0.2, '#92400e'],
    ['← 籃球場・花圃休憩區', 1.85, 0.2, '#065f46']
  ];
  signs.forEach(([txt, sy, ry, bg]) => {
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 0.08), new THREE.MeshStandardMaterial({ map: createSignTexture(txt, bg, '#fef3c7', '#ffffff', null, 512, 96, 38) }));
    board.position.set(0, sy, 0.05); board.rotation.y = ry; g.add(board);
  });
  campusGroup.add(g);
}

// 3D 樓層導覽圖立牌
function createFloorGuideStand(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 0.65), new THREE.MeshStandardMaterial({ color: 0x475569 }));
  base.position.y = 0.125; g.add(base);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.85, 0.14), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
  panel.position.set(0, 1.35, 0); panel.castShadow = true; g.add(panel);
  const mapTex = createSignTexture(
    '青春學園 樓層導覽圖\n2F：圖書館（國/英/數/自/社 秘典）\n1F：國文｜英文｜數學｜自然｜社會\n右側樓梯可往返 1F ↔ 2F・前後雙門可通行',
    '#0f172a', '#fbbf24', '#fef3c7', null, 768, 512, 34
  );
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.65), new THREE.MeshBasicMaterial({ map: mapTex }));
  face.position.set(0, 1.35, 0.08); g.add(face);
  campusGroup.add(g);
}

const colliders1F = [], colliders2F = [];
function addCollider(list, x, z, width, depth, pad = 0.42) {
  list.push({ minX: x - width / 2 - pad, maxX: x + width / 2 + pad, minZ: z - depth / 2 - pad, maxZ: z + depth / 2 + pad });
}

// =========================================================
// 共用細節工具：圓角視覺、木質桌腳、裝飾線與柔和小物
function addBox(parent, w, h, d, color, x, y, z, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: opts.roughness ?? 0.72, metalness: opts.metalness ?? 0 });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow !== false; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function addCylinder(parent, rTop, rBottom, height, color, x, y, z, radial = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, height, radial), new THREE.MeshStandardMaterial({ color, roughness: 0.72 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function addWallTrim(parent, x, y, z, w, d, color = 0xffffff) {
  return addBox(parent, w, 0.12, d, color, x, y, z, { roughness: 0.55 });
}

// 6. 建立「青春學園」完整室外校園（含前後出入口）
// =========================================================
const grassTex = createTileTexture('#6ab04c', '#5ba03d', 26, 26);
const grass = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 }));
grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; campusGroup.add(grass);

// 校門前柏油路、人行步道與斑馬線
const frontRoad = new THREE.Mesh(new THREE.BoxGeometry(100, 0.05, 11), new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.9 }));
frontRoad.position.set(0, 0.025, 31.5); frontRoad.receiveShadow = true; campusGroup.add(frontRoad);
const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(80, 0.08, 3.2), new THREE.MeshStandardMaterial({ map: createTileTexture('#e2e8f0', '#cbd5e1', 20, 2), roughness: 0.85 }));
sidewalk.position.set(0, 0.04, 24.8); sidewalk.receiveShadow = true; campusGroup.add(sidewalk);
for (let i = -3; i <= 3; i++) {
  const zStripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 4.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
  zStripe.position.set(i * 1.2, 0.03, 29.0); campusGroup.add(zStripe);
}

// 中央校園磁磚大道 + 廣場 + 通往後門通道
const plazaTex = createTileTexture('#e9e2d0', '#cfc5ac', 14, 4);
const walkTex = createTileTexture('#ebe5d5', '#d4cbb5', 4, 14);
const mainWalk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.06, 31), new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.82 }));
mainWalk.position.set(0, 0.03, 10.5); mainWalk.receiveShadow = true; campusGroup.add(mainWalk);

const plaza = new THREE.Mesh(new THREE.BoxGeometry(50, 0.06, 11), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.82 }));
plaza.position.set(0, 0.03, -2.5); plaza.receiveShadow = true; campusGroup.add(plaza);

// 後院通道與後門出口（可繞過兩側走到校園後方）
const backWalk = new THREE.Mesh(new THREE.BoxGeometry(50, 0.05, 6), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.85 }));
backWalk.position.set(0, 0.025, -20.5); backWalk.receiveShadow = true; campusGroup.add(backWalk);
const sidePathL = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.05, 22), new THREE.MeshStandardMaterial({ map: walkTex }));
sidePathL.position.set(-22.5, 0.025, -11.5); campusGroup.add(sidePathL);
const sidePathR = sidePathL.clone(); sidePathR.position.x = 22.5; campusGroup.add(sidePathR);

// 中央升旗台 + 校旗
const flagBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.36, 2.6), new THREE.MeshStandardMaterial({ color: 0xd6d3d1 }));
flagBase.position.set(0, 0.18, 6.2); flagBase.castShadow = true; flagBase.receiveShadow = true; campusGroup.add(flagBase);
const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.6, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55 }));
flagPole.position.set(0, 3.4, 6.2); campusGroup.add(flagPole);
const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.0), new THREE.MeshStandardMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
flagMesh.position.set(0.9, 6.0, 6.2); campusGroup.add(flagMesh);
addCollider(colliders1F, 0, 6.2, 3.6, 2.6, 0.2);

// 籃球場
const court = new THREE.Group(); court.position.set(-14.5, 0.05, 10.5);
court.add(new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.04, 15.2), new THREE.MeshStandardMaterial({ color: 0x2563eb })));
const innerC = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.05, 14.2), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
innerC.position.y = 0.008; court.add(innerC);
const cRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.56, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
cRing.rotation.x = -Math.PI / 2; cRing.position.y = 0.04; court.add(cRing);
campusGroup.add(court);

// 圍牆（前後左右，均有厚度與壓頂磚）
const fenceWallMat = new THREE.MeshStandardMaterial({ map: createBrickWallTexture('#f3e8d2', '#e5d4b3', 6, 1), roughness: 0.85 });
const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 });
function buildWallSeg(x, z, w, d) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.0, d), fenceWallMat);
  m.position.set(x, 1.0, z); m.castShadow = true; m.receiveShadow = true; campusGroup.add(m);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, 0.22, d + 0.18), wallCapMat);
  cap.position.set(x, 2.1, z); campusGroup.add(cap);
  addCollider(colliders1F, x, z, w, d, 0.25);
}
// 正門兩側圍牆 + 左右圍牆 + 後門兩側圍牆
buildWallSeg(-16.0, 23.0, 20.5, 0.65);
buildWallSeg(16.0, 23.0, 20.5, 0.65);
buildWallSeg(-26.3, -1.0, 0.65, 48.0);
buildWallSeg(26.3, -1.0, 0.65, 48.0);
buildWallSeg(-15.5, -24.5, 21.5, 0.65);
buildWallSeg(15.5, -24.5, 21.5, 0.65);

// ★ 正門：「青春學園」大型拱門 + 金屬柵欄雙開門 + 警衛室 + 公告欄
const gateGroup = new THREE.Group(); gateGroup.position.set(0, 0, 23.0);
const pillarMat = new THREE.MeshStandardMaterial({ map: createBrickWallTexture('#b45309', '#92400e', 1, 3), roughness: 0.7 });
const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.55 });
[-5.1, 5.1].forEach((px) => {
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.65, 5.5, 1.65), pillarMat);
  p.position.set(px, 2.75, 0); p.castShadow = true; gateGroup.add(p);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.38, 2.05), trimMat);
  cap.position.set(px, 5.65, 0); gateGroup.add(cap);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 16), new THREE.MeshStandardMaterial({ color: 0xfff7cc, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0.6 }));
  globe.position.set(px, 6.18, 0); gateGroup.add(globe);
});
const archBeam = new THREE.Mesh(new THREE.BoxGeometry(12.4, 1.7, 1.3), trimMat);
archBeam.position.set(0, 5.75, 0); archBeam.castShadow = true; gateGroup.add(archBeam);
const gateSignTex = createSignTexture('青春學園', '#1e3a8a', '#fbbf24', '#fef3c7', '#fbbf24', 768, 168, 78);
const gateSignF = new THREE.Mesh(new THREE.PlaneGeometry(10.0, 1.4), new THREE.MeshStandardMaterial({ map: gateSignTex }));
gateSignF.position.set(0, 5.75, 0.68); gateGroup.add(gateSignF);
const gateSignB = gateSignF.clone(); gateSignB.rotation.y = Math.PI; gateSignB.position.z = -0.68; gateGroup.add(gateSignB);

function createIronGateLeaf(pivotX, dir) {
  const pivot = new THREE.Group(); pivot.position.set(pivotX, 0, 0);
  const leafW = 4.25;
  const barMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
  [0.35, 1.48, 2.65].forEach((ry) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.14, 0.14), barMat);
    rail.position.set(dir * leafW / 2, ry, 0); pivot.add(rail);
  });
  for (let i = 0; i <= 9; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 2.8, 8), barMat);
    bar.position.set(dir * (i * (leafW / 9)), 1.48, 0); pivot.add(bar);
  }
  gateGroup.add(pivot);
  return pivot;
}
const leftGatePivot = createIronGateLeaf(-4.25, 1);
const rightGatePivot = createIronGateLeaf(4.25, -1);
campusGroup.add(gateGroup);

// 後門拱門
const backGate = new THREE.Group(); backGate.position.set(0, 0, -24.5);
[-4.6, 4.6].forEach((px) => {
  const bp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.8, 1.1), pillarMat);
  bp.position.set(px, 1.9, 0); backGate.add(bp);
});
const backSign = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.85, 0.6), new THREE.MeshStandardMaterial({ map: createSignTexture('青春學園 後門', '#1e293b', '#fbbf24', '#fef3c7', null, 512, 112, 48) }));
backSign.position.set(0, 4.1, 0); backGate.add(backSign);
campusGroup.add(backGate);

// 門口精緻 3D 警衛室
const guardRoom = new THREE.Group(); guardRoom.position.set(8.4, 0, 20.6);
const gBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.0, 2.6), new THREE.MeshStandardMaterial({ map: createBrickWallTexture('#fef3c7', '#fde68a', 2, 2) }));
gBody.position.y = 1.5; gBody.castShadow = true; guardRoom.add(gBody);
const gRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 3.2), new THREE.MeshStandardMaterial({ color: 0xb45309 }));
gRoof.position.y = 3.18; guardRoom.add(gRoof);
const gWin = create3DWindow(1.8, 1.15, true); gWin.position.set(0, 1.85, 1.32); guardRoom.add(gWin);
const gSign = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: createSignTexture('警衛室', '#1e3a8a', '#fbbf24', '#ffffff', null, 256, 80, 42) }));
gSign.position.set(0, 2.65, 1.32); guardRoom.add(gSign);
campusGroup.add(guardRoom);
addCollider(colliders1F, 8.4, 20.6, 3.2, 2.6, 0.3);

// 戶外設施：公告欄、花圃、長椅、垃圾分類桶、指示牌、樓層導覽圖
createBulletinBoard(-8.2, 20.6, 0.12);
createFloorGuideStand(5.6, 13.8);
createSignPost(-5.6, 13.8);
createFlowerBed(-9.5, 25.4, 4.4, 1.2);
createFlowerBed(9.5, 25.4, 4.4, 1.2);
createFlowerBed(-10.5, 1.5, 5.2, 1.6);
createFlowerBed(10.5, 1.5, 5.2, 1.6);
createBench(11.5, 10.0, -Math.PI / 2);
createBench(11.5, 14.5, -Math.PI / 2);
createBench(-6.2, 3.6, 0);
createBench(6.2, 3.6, 0);
createTrashCanPair(12.2, 17.5);
createTrashCanPair(-5.2, 1.5);

// 校園細節升級：路燈、球場籃框、花台邊緣與校園導引地磚
[-18.8, 18.8].forEach((x) => {
  addCylinder(campusGroup, 0.075, 0.11, 4.1, 0x475569, x, 2.05, 7.2, 12);
  const lampHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshStandardMaterial({ color: 0xfff7cc, emissive: 0xffd166, emissiveIntensity: 0.45 }));
  lampHead.position.set(x, 4.15, 7.2); campusGroup.add(lampHead);
});
// 籃球場兩端的籃架
[-1, 1].forEach((side) => {
  const z = 10.5 + side * 6.4;
  addCylinder(court, 0.07, 0.09, 3.1, 0x475569, 0, 1.55, side * 6.7, 10);
  addBox(court, 1.55, 1.05, 0.12, 0xf8fafc, 0, 3.05, side * 6.65, { roughness: 0.4 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 8, 24), new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.35 }));
  rim.position.set(0, 2.62, side * 6.45); rim.rotation.x = Math.PI / 2; court.add(rim);
});

// =========================================================
// 7. 兩層樓現代化教學大樓（磁磚外牆、紅瓦屋頂、立體窗框、柱子、陽台）
// =========================================================
const extWallTex = createBrickWallTexture('#fcf4e1', '#f3e5c3', 10, 3);
const extWallMat = new THREE.MeshStandardMaterial({ map: extWallTex, roughness: 0.8 });
const corridorFloorTex = createTileTexture('#cbd5e1', '#94a3b8', 16, 2);
const corridorMat = new THREE.MeshStandardMaterial({ map: corridorFloorTex, roughness: 0.82 });
const roofTex = createRoofTileTexture(12, 4);
const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.35 });

// 主體 1F & 2F（厚實立體牆身）
const f1Body = new THREE.Mesh(new THREE.BoxGeometry(36.4, 4.8, 7.6), extWallMat);
f1Body.position.set(0, 2.4, -13.3); f1Body.castShadow = true; f1Body.receiveShadow = true; campusGroup.add(f1Body);
const f2Body = new THREE.Mesh(new THREE.BoxGeometry(36.4, 4.8, 7.6), extWallMat);
f2Body.position.set(0, 7.2, -13.3); f2Body.castShadow = true; f2Body.receiveShadow = true; campusGroup.add(f2Body);
// 外牆腰線、樓層分界與窗台裝飾，增加建築層次
addWallTrim(campusGroup, 0, 4.82, -13.3, 37.0, 8.0, 0xf8fafc);
addWallTrim(campusGroup, 0, 0.34, -9.35, 36.8, 0.18, 0xd6b98c);
addWallTrim(campusGroup, 0, 9.55, -13.3, 38.0, 8.0, 0x8b4513);


// 屋頂紅瓦斜簷
const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(38.2, 0.75, 11.8), new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.7 }));
roofSlab.position.set(0, 9.95, -11.6); roofSlab.castShadow = true; campusGroup.add(roofSlab);

// 2F 陽台走廊地板（一路延伸至東側樓梯平台最底端，不再留空）+ 兩側與後方圍牆
const f2Balcony = new THREE.Mesh(new THREE.BoxGeometry(41.4, 0.36, 3.55), corridorMat);
f2Balcony.position.set(1.0, 4.62, -7.88); f2Balcony.castShadow = true; f2Balcony.receiveShadow = true; campusGroup.add(f2Balcony);

// 2F 前緣護欄（保留東側 x=18.2~21.4 樓梯上下口）
const fRail = new THREE.Mesh(new THREE.BoxGeometry(37.8, 0.98, 0.14), railMat);
fRail.position.set(-0.7, 5.29, -6.18); campusGroup.add(fRail);

// 2F 走廊西端圍牆 + 紅棕壓頂
const parapetWallMat = new THREE.MeshStandardMaterial({ map: createBrickWallTexture('#f3e8d2', '#e5d4b3', 2, 1), roughness: 0.85 });
const wEndWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 3.55), parapetWallMat);
wEndWall.position.set(-19.58, 5.36, -7.88); wEndWall.castShadow = true; campusGroup.add(wEndWall);
const wEndCap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 3.68), wallCapMat);
wEndCap.position.set(-19.58, 5.98, -7.88); campusGroup.add(wEndCap);

// 2F 走廊東端平台圍牆（包圍樓梯上來右側到底的空隙，附紅棕壓頂與北側封牆）
const eEndWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 3.65), parapetWallMat);
eEndWall.position.set(21.58, 5.42, -7.88); eEndWall.castShadow = true; eEndWall.receiveShadow = true; campusGroup.add(eEndWall);
const eEndCap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 3.78), wallCapMat);
eEndCap.position.set(21.58, 6.08, -7.88); campusGroup.add(eEndCap);

// 2F 走廊東端北側（教學大樓牆延伸到底）
const nEndWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.25, 0.34), parapetWallMat);
nEndWall.position.set(19.9, 5.42, -9.55); nEndWall.castShadow = true; campusGroup.add(nEndWall);
const nEndCap = new THREE.Mesh(new THREE.BoxGeometry(3.95, 0.18, 0.44), wallCapMat);
nEndCap.position.set(19.9, 6.08, -9.55); campusGroup.add(nEndCap);

// 走廊結構立柱
for (let px = -18; px <= 18; px += 6) {
  const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, 9.6, 0.46), new THREE.MeshStandardMaterial({ color: 0xfef9eb }));
  col.position.set(px, 4.8, -6.35); col.castShadow = true; campusGroup.add(col);
}

// 教學大樓頂部大招牌
const bldgSign = new THREE.Mesh(
  new THREE.PlaneGeometry(24, 2.1),
  new THREE.MeshStandardMaterial({ map: createSignTexture('青春學園教學大樓｜1F 五科教室・2F 圖書館秘典', '#1e293b', '#f59e0b', '#fef3c7', null, 1024, 128, 36) })
);
bldgSign.position.set(0, 11.4, -6.25); campusGroup.add(bldgSign);
const bldgSignBack = new THREE.Mesh(new THREE.BoxGeometry(24.4, 2.4, 0.35), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
bldgSignBack.position.set(0, 11.4, -6.45); campusGroup.add(bldgSignBack);

// 後側立體窗戶（繞到後門也看得到完整 3D 建築）
[-14, -7, 0, 7, 14].forEach((wx) => {
  const w1 = create3DWindow(2.0, 1.5, false); w1.position.set(wx, 2.2, -17.15); campusGroup.add(w1);
  const w2 = create3DWindow(2.0, 1.5, true); w2.position.set(wx, 7.0, -17.15); campusGroup.add(w2);
});

// 東側實體 3D 樓梯（連接 1F z=1.8 → 2F z=-6.2, y=0 → 4.8）
const stairX = 19.8;
const stepMat = new THREE.MeshStandardMaterial({ map: createTileTexture('#94a3b8', '#64748b', 2, 1), roughness: 0.78 });
for (let i = 0; i < 16; i++) {
  const sh = ((i + 1) / 16) * 4.8;
  const sz = 1.8 - (i / 16) * 8.0 - 0.25;
  const step = new THREE.Mesh(new THREE.BoxGeometry(3.2, sh, 0.54), stepMat);
  step.position.set(stairX, sh / 2, sz); step.castShadow = true; step.receiveShadow = true; campusGroup.add(step);
}
const stairSlopeAngle = Math.atan2(4.8, 8.0);
const stairLen = Math.hypot(4.8, 8.0);
const railOrangeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 });
[stairX - 1.62, stairX + 1.62].forEach((rx) => {
  const hr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, stairLen), railOrangeMat);
  hr.position.set(rx, 2.4 + 0.88, -2.2); hr.rotation.x = stairSlopeAngle; campusGroup.add(hr);
  // 扶手垂直支撐柱（穩穩接在每一段階梯上）
  [0, 4, 8, 12, 16].forEach((si) => {
    const t = si / 16;
    const py = t * 4.8;
    const pz = 1.8 - t * 8.0;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 0.1), railMat);
    post.position.set(rx, py + 0.44, pz);
    campusGroup.add(post);
  });
});

// 補種東北側後院樹木與花草（從 2F 樓梯平台往外看不再空蕩）
createCartoonTree(23.5, -14.5, 1.3);
createCartoonTree(24.0, -4.5, 1.15);
createCartoonTree(19.5, -21.2, 1.1);
const stairSign = new THREE.Mesh(
  new THREE.BoxGeometry(3.2, 1.25, 0.2),
  new THREE.MeshStandardMaterial({ map: createSignTexture('↑ 2F 圖書館\n五大秘典考古題', '#422006', '#f6c453', '#fef3c7', '#f6c453', 512, 192, 46) })
);
stairSign.position.set(stairX, 3.1, 2.2); campusGroup.add(stairSign);
[-1.35, 1.35].forEach((ox) => {
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.1, 8), railMat);
  p.position.set(stairX + ox, 1.55, 2.2); campusGroup.add(p);
});

addCollider(colliders1F, 0, -13.3, 36.4, 7.6, 0.35);
addCollider(colliders2F, 0, -13.3, 36.4, 7.6, 0.35);

// 5 間 1F 教室門 + 2F 圖書館大門（含完整立體門框、把手與 3D 窗戶）
const campusDoors = [];
function addCampusDoor({ x, y, z, label, colorHex, cssColor, isLibrary, roomObj }) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const dw = isLibrary ? 2.5 : 1.55, dh = isLibrary ? 2.85 : 2.4;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 });

  // 門洞黑底 + 立體門框（左、右、上）
  const hole = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.16), new THREE.MeshBasicMaterial({ color: isLibrary ? 0x1c0f06 : 0x0f172a }));
  hole.position.set(0, dh / 2, 0.02); g.add(hole);
  const fL = new THREE.Mesh(new THREE.BoxGeometry(0.14, dh + 0.14, 0.28), frameMat); fL.position.set(-dw / 2 - 0.06, dh / 2, 0.08); g.add(fL);
  const fR = fL.clone(); fR.position.x = dw / 2 + 0.06; g.add(fR);
  const fT = new THREE.Mesh(new THREE.BoxGeometry(dw + 0.28, 0.14, 0.28), frameMat); fT.position.set(0, dh + 0.06, 0.08); g.add(fT);

  const pivots = [];
  if (isLibrary) {
    const lp = new THREE.Group(); lp.position.set(-dw / 2, 0, 0.12);
    const lm = new THREE.Mesh(new THREE.BoxGeometry(dw / 2 - 0.02, dh, 0.12), new THREE.MeshStandardMaterial({ color: 0x6f4518 }));
    lm.position.set(dw / 4, dh / 2, 0); lp.add(lm); g.add(lp);
    const rp = new THREE.Group(); rp.position.set(dw / 2, 0, 0.12);
    const rm = new THREE.Mesh(new THREE.BoxGeometry(dw / 2 - 0.02, dh, 0.12), new THREE.MeshStandardMaterial({ color: 0x6f4518 }));
    rm.position.set(-dw / 4, dh / 2, 0); rp.add(rm); g.add(rp);
    pivots.push(lp, rp);
  } else {
    const p = new THREE.Group(); p.position.set(-dw / 2, 0, 0.12);
    const m = new THREE.Mesh(new THREE.BoxGeometry(dw, dh, 0.12), new THREE.MeshStandardMaterial({ color: colorHex }));
    m.position.set(dw / 2, dh / 2, 0); p.add(m);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfef08a, metalness: 0.7 }));
    knob.position.set(dw - 0.22, dh * 0.48, 0.1); p.add(knob);
    g.add(p); pivots.push(p);
  }

  // 招牌與完成狀態燈
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(isLibrary ? 5.9 : 3.25, isLibrary ? 1.15 : 0.9, 0.2),
    new THREE.MeshStandardMaterial({
      map: isLibrary
        ? createSignTexture('2F 圖書館｜五大秘典', '#2c1b12', '#f6c453', '#fff3c4', '#f6c453', 640, 144, 48)
        : createSignTexture(label, '#0f172a', cssColor, '#ffffff', cssColor, 512, 144, 62)
    })
  );
  sign.position.set(0, dh + (isLibrary ? 0.88 : 0.72), 0.15); g.add(sign);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0.65 }));
  lamp.position.set(isLibrary ? 2.6 : 1.38, dh + 0.25, 0.22); g.add(lamp);

  // 3D 立體窗戶
  (isLibrary ? [-7.2, -4.5, 4.5, 7.2] : [-1.95, 1.95]).forEach((wx) => {
    const win = create3DWindow(isLibrary ? 1.85 : 1.4, 1.55, isLibrary);
    win.position.set(wx, 1.85, 0.08);
    g.add(win);
  });

  campusGroup.add(g);
  campusDoors.push({ isLibrary, roomObj, label, pivots, lamp, worldPos: new THREE.Vector3(x, y, z + 1.15) });
}
CLASSROOMS.forEach((r) => addCampusDoor({ x: r.x, y: 0, z: r.z, label: r.name, colorHex: r.colorHex, cssColor: r.cssColor, isLibrary: false, roomObj: r }));
addCampusDoor({ x: LIBRARY_PORTAL.x, y: LIBRARY_PORTAL.y, z: LIBRARY_PORTAL.z, label: LIBRARY_PORTAL.name, isLibrary: true, roomObj: null });

// 校門兩側與校園內真正的 3D 景觀樹木
[
  [-6.5, 20.4, 1.1], [6.5, 26.8, 1.15], [-6.5, 26.8, 1.1],
  [-5.6, 17.5, 1.05], [5.6, 17.5, 1.05],
  [-21.2, 18.0, 1.25], [21.5, 16.5, 1.2],
  [-21.5, 4.5, 1.1], [21.5, 6.5, 1.1],
  [-18.0, -21.0, 1.15], [18.0, -21.0, 1.15]
].forEach(([tx, tz, ts]) => {
  createCartoonTree(tx, tz, ts);
  addCollider(colliders1F, tx, tz, 0.7 * ts, 0.7 * ts, 0.3);
});

// 卡通雲朵
const clouds = [];
for (let i = 0; i < 8; i++) {
  const c = new THREE.Group();
  for (let j = 0; j < 3; j++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1.9 + (j % 2) * 0.6, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    p.position.set((j - 1) * 1.9, (j % 2) * 0.4, 0); c.add(p);
  }
  c.position.set(-42 + i * 13, 19 + (i % 3) * 2.5, -28 - (i % 2) * 8);
  campusGroup.add(c); clouds.push(c);
}

// =========================================================
// 8. 高品質 3D 動畫電影風格全身人物建模系統（完整關節・五官・服裝細節）
// =========================================================
function createFabricTexture(baseHex, accentHex, hasButtons = true, isPlaid = false) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex; ctx.fillRect(0, 0, 256, 256);

  // 自然布料皺褶漸層（柔和垂直陰影）
  for (let i = 0; i < 6; i++) {
    const x = i * 44 + 8;
    const grad = ctx.createLinearGradient(x, 0, x + 26, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, 'rgba(0,0,0,0.065)');
    grad.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = grad; ctx.fillRect(x, 0, 26, 256);
  }

  // 細微縫線
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.strokeRect(12, 12, 232, 232);
  ctx.beginPath(); ctx.moveTo(128, 12); ctx.lineTo(128, 244); ctx.stroke();
  ctx.setLineDash([]);

  // 格紋選項
  if (isPlaid) {
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 4;
    for (let y = 32; y < 256; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }
  }

  // 胸前口袋
  ctx.strokeStyle = accentHex; ctx.lineWidth = 3;
  ctx.strokeRect(156, 74, 48, 42);
  ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(156, 74, 48, 10);

  // 鈕扣
  if (hasButtons) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath(); ctx.arc(128, 66 + i * 44, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
  }
  return setSRGB(new THREE.CanvasTexture(c));
}

function buildHandWithFingers(skinMat) {
  const hand = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.125, 0.065), skinMat);
  palm.position.y = -0.05; hand.add(palm);
  // 四根立體手指
  [-0.038, -0.013, 0.013, 0.038].forEach((fx, idx) => {
    const fl = idx === 1 || idx === 2 ? 0.088 : 0.072;
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.011, fl, 6), skinMat);
    finger.position.set(fx, -0.11 - fl / 2, 0);
    hand.add(finger);
  });
  // 大拇指
  const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.065, 6), skinMat);
  thumb.position.set(-0.066, -0.065, 0.018);
  thumb.rotation.z = 0.65;
  hand.add(thumb);
  return hand;
}

function buildShoe(shoeColor = 0x1e293b, soleColor = 0xf8fafc, isFemale = false) {
  const shoe = new THREE.Group();
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.29), new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.75 }));
  sole.position.set(0, 0.022, 0.04); shoe.add(sole);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.095, 0.26), new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.45 }));
  upper.position.set(0, 0.088, 0.032); upper.castShadow = true; shoe.add(upper);
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.42 }));
  toe.scale.set(1, 0.65, 1.05); toe.position.set(0, 0.078, 0.145); shoe.add(toe);
  // 鞋帶細節
  if (!isFemale) {
    const laceMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    [0.05, 0.095].forEach((lz) => {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.014, 0.016), laceMat);
      lace.position.set(0, 0.138, lz); shoe.add(lace);
    });
  } else {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.018, 0.026), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    strap.position.set(0, 0.136, 0.05); shoe.add(strap);
  }
  return shoe;
}

function buildDetailedCharacter(cfg) {
  const g = new THREE.Group();
  const hScale = cfg.heightScale || 1.0;
  const wScale = cfg.widthScale || 1.0;
  g.scale.set(wScale * hScale, hScale, wScale * hScale);

  const skinMat = new THREE.MeshStandardMaterial({ color: cfg.skinColor || 0xffdfc4, roughness: 0.56 });
  const hairMat = new THREE.MeshStandardMaterial({ color: cfg.hairColor || 0x1f1d24, roughness: 0.72 });
  const outfitHex = '#' + (cfg.outfitColor || 0x1d4ed8).toString(16).padStart(6, '0');
  const accentHex = '#' + (cfg.accentColor || 0xfef3c7).toString(16).padStart(6, '0');
  const outfitTex = createFabricTexture(outfitHex, accentHex, cfg.hasButtons !== false, Boolean(cfg.isPlaid));
  const outfitMat = new THREE.MeshStandardMaterial({ map: outfitTex, roughness: 0.68 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: cfg.sleeveColor || cfg.outfitColor || 0xf8fafc, roughness: 0.68 });
  const accentMat = new THREE.MeshStandardMaterial({ color: cfg.accentColor || 0xfef08a, roughness: 0.55 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: cfg.pantsColor || 0x1e293b, roughness: 0.78 });
  const sockMat = new THREE.MeshStandardMaterial({ color: cfg.sockColor || 0xf8fafc, roughness: 0.85 });

  // ===== 雙腿（大腿 + 膝蓋關節 + 小腿 + 襪子 + 立體鞋） =====
  const hipY = 0.82;
  const legs = [];
  [-0.145, 0.145].forEach((lx) => {
    const legRoot = new THREE.Group(); legRoot.position.set(lx, hipY, 0);
    // 大腿
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.075, 0.36, 12), cfg.isSkirt ? skinMat : bottomMat);
    thigh.position.y = -0.18; thigh.castShadow = true; legRoot.add(thigh);
    // 膝蓋關節
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 10), cfg.isSkirt ? skinMat : bottomMat);
    knee.position.y = -0.36; legRoot.add(knee);
    // 小腿 + 襪子
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.34, 12), cfg.isSkirt ? skinMat : bottomMat);
    calf.position.y = -0.53; calf.castShadow = true; legRoot.add(calf);
    if (cfg.isSkirt || cfg.showSocks) {
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.063, 0.19, 10), sockMat);
      sock.position.y = -0.62; legRoot.add(sock);
    }
    const shoe = buildShoe(cfg.shoeColor || (cfg.isSkirt ? 0x3b2314 : 0x1e293b), cfg.soleColor || 0xf8fafc, Boolean(cfg.isSkirt));
    shoe.position.y = -0.82; legRoot.add(shoe);
    g.add(legRoot);
    legs.push(legRoot);
  });

  // 裙子（百褶立體裙）
  if (cfg.isSkirt) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.37, 0.38, 16), bottomMat);
    skirt.position.set(0, 0.84, 0); skirt.castShadow = true; g.add(skirt);
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.015, 6, 20), accentMat);
    hem.rotation.x = Math.PI / 2; hem.position.y = 0.655; g.add(hem);
  }

  // ===== 軀幹（立體襯衫/外套 + 衣領 + 領帶/絲巾 + 背心） =====
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.32), outfitMat);
  torso.position.y = 1.2; torso.castShadow = true; g.add(torso);
  // 圓潤雙肩襯墊（防穿模過渡）
  const chestRound = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.56, 12), outfitMat);
  chestRound.rotation.z = Math.PI / 2; chestRound.position.set(0, 1.5, 0); g.add(chestRound);
  // 立體衣領
  [-0.085, 0.085].forEach((cx) => {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.34), sleeveMat);
    collar.position.set(cx, 1.54, 0.01); collar.rotation.z = cx < 0 ? 0.38 : -0.38; g.add(collar);
  });
  // 領帶 / 領巾 / 蝴蝶結
  if (cfg.neckStyle === 'bow') {
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.05), accentMat);
    bow.position.set(0, 1.48, 0.18); g.add(bow);
  } else {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.34, 0.045), accentMat);
    tie.position.set(0, 1.32, 0.175); g.add(tie);
  }

  // 背後立體書包（學生專屬，含雙肩帶）
  if (cfg.hasBag) {
    const bagMat = new THREE.MeshStandardMaterial({ color: cfg.bagColor || 0x1d4ed8, roughness: 0.68 });
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.22), bagMat);
    bag.position.set(0, 1.2, -0.27); bag.castShadow = true; g.add(bag);
    const bagPocket = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.06), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
    bagPocket.position.set(0, 1.1, -0.39); g.add(bagPocket);
    [-0.17, 0.17].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.58, 0.04), bagMat);
      strap.position.set(sx, 1.26, 0.16); g.add(strap);
    });
  }

  // ===== 雙臂（肩膀關節 + 上臂 + 手肘關節 + 前臂 + 袖口 + 手錶 + 手掌手指） =====
  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.36, 1.46, 0);
    const sJoint = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 10), sleeveMat);
    shoulder.add(sJoint);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.064, 0.3, 10), sleeveMat);
    upper.position.y = -0.15; upper.castShadow = true; shoulder.add(upper);

    const elbow = new THREE.Group(); elbow.position.y = -0.3;
    const eJoint = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), sleeveMat);
    elbow.add(eJoint);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.28, 10), skinMat);
    forearm.position.y = -0.14; forearm.castShadow = true; elbow.add(forearm);
    // 袖口邊
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.05, 10), sleeveMat);
    cuff.position.y = -0.02; elbow.add(cuff);
    // 手錶（左腕）
    if (side === -1 && cfg.hasWatch !== false) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      band.rotation.x = Math.PI / 2; band.position.y = -0.23; elbow.add(band);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 10), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4 }));
      face.rotation.x = Math.PI / 2; face.position.set(0, -0.23, 0.055); elbow.add(face);
    }
    const hand = buildHandWithFingers(skinMat);
    hand.position.y = -0.28; elbow.add(hand);
    shoulder.add(elbow);
    g.add(shoulder);
    return { shoulder, elbow, hand };
  }
  const armL = makeArm(-1);
  const armR = makeArm(1);
  armL.shoulder.rotation.z = -0.1;
  armR.shoulder.rotation.z = 0.1;

  // 手持立體道具（課本/資料夾/粉筆/三角板/燒瓶/地球儀）
  if (cfg.prop === 'scroll' || cfg.prop === 'book') {
    armR.shoulder.rotation.x = -0.45; armR.elbow.rotation.x = -0.45;
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.065), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
    book.position.set(0, -0.12, 0.1); armR.hand.add(book);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.33, 0.05), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
    pages.position.set(0.02, -0.12, 0.1); armR.hand.add(pages);
  } else if (cfg.prop === 'folder') {
    armR.shoulder.rotation.x = -0.4; armR.elbow.rotation.x = -0.4;
    const folder = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.03), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
    folder.position.set(0, -0.12, 0.08); armR.hand.add(folder);
  } else if (cfg.prop === 'ruler') {
    armR.shoulder.rotation.x = -0.45; armR.elbow.rotation.x = -0.5;
    const tri = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 3), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    tri.position.set(0, -0.1, 0.12); armR.hand.add(tri);
    const chalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    chalk.position.set(0, -0.06, 0.08); armL.hand.add(chalk);
  } else if (cfg.prop === 'flask') {
    armR.shoulder.rotation.x = -0.48; armR.elbow.rotation.x = -0.52;
    const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.3, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, transparent: true, opacity: 0.85 }));
    flask.position.set(0, -0.1, 0.12); armR.hand.add(flask);
  } else if (cfg.prop === 'globe') {
    armR.shoulder.rotation.x = -0.45; armR.elbow.rotation.x = -0.45;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 14), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 }));
    globe.position.set(0, -0.12, 0.14); armR.hand.add(globe);
  } else if (cfg.prop === 'tie') {
    armR.shoulder.rotation.x = -0.4; armR.elbow.rotation.x = -0.4;
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.03), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    card.position.set(0, -0.1, 0.1); armR.hand.add(card);
  }

  // ===== 頸部 + 頭部（自然比例 + 完整五官：眼白/虹膜/瞳孔/高光/眉毛/鼻子/嘴巴/耳朵） =====
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.16, 12), skinMat);
  neck.position.y = 1.62; g.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.96, 0);
  const faceShape = cfg.faceRoundness || 1.0;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.285, 22, 20), skinMat);
  head.scale.set(faceShape, 1.04, 0.96); head.castShadow = true; headGroup.add(head);

  // 雙耳
  [-0.275 * faceShape, 0.275 * faceShape].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), skinMat);
    ear.scale.set(0.55, 1.0, 0.78); ear.position.set(ex, -0.01, -0.02); headGroup.add(ear);
  });

  // 精緻雙眼（眼白 + 虹膜 + 瞳孔 + 高光 + 眉毛）
  const irisHex = cfg.irisColor || 0x451a03;
  [-0.105, 0.105].forEach((ex) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sclera.scale.set(1.0, 1.08, 0.55); sclera.position.set(ex, 0.025, 0.252); headGroup.add(sclera);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), new THREE.MeshBasicMaterial({ color: irisHex }));
    iris.scale.set(1, 1.08, 0.5); iris.position.set(ex, 0.023, 0.272); headGroup.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), new THREE.MeshBasicMaterial({ color: 0x09090b }));
    pupil.scale.set(1, 1, 0.45); pupil.position.set(ex, 0.023, 0.285); headGroup.add(pupil);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    shine.position.set(ex + 0.012, 0.038, 0.292); headGroup.add(shine);
    // 眉毛
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.018, 0.02), hairMat);
    brow.position.set(ex, 0.105, 0.262);
    brow.rotation.z = ex < 0 ? 0.1 : -0.1;
    headGroup.add(brow);
    // 淡淡腮紅
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.042, 10), new THREE.MeshBasicMaterial({ color: 0xfca5a5, transparent: true, opacity: 0.45 }));
    blush.position.set(ex * 1.35, -0.04, 0.242); blush.rotation.y = ex < 0 ? -0.35 : 0.35; headGroup.add(blush);
  });

  // 立體小鼻子
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42; nose.position.set(0, -0.02, 0.282); headGroup.add(nose);

  // 可愛微笑嘴巴
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: 0xb91c1c }));
  mouth.rotation.x = Math.PI; mouth.position.set(0, -0.075, 0.258); headGroup.add(mouth);

  // 眼鏡（選配）
  if (cfg.glasses) {
    const gMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
    [-0.105, 0.105].forEach((gx) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.011, 8, 18), gMat);
      rim.position.set(gx, 0.025, 0.288); headGroup.add(rim);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.011, 0.011), gMat);
    bridge.position.set(0, 0.032, 0.292); headGroup.add(bridge);
  }

  // ===== 分層立體頭髮造型（瀏海拉高至眉毛與眼睛上方） =====
  const hairCrown = new THREE.Mesh(new THREE.SphereGeometry(0.302, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hairMat);
  hairCrown.scale.set(faceShape * 1.02, 1.03, 1.0);
  hairCrown.rotation.x = -0.18;
  hairCrown.position.set(0, 0.035, -0.01);
  headGroup.add(hairCrown);
  // 後腦勺補滿髮量，避免從背面看到皮膚
  const hairBackCap = new THREE.Mesh(new THREE.SphereGeometry(0.296, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairBackCap.scale.set(faceShape * 1.01, 0.98, 0.92);
  hairBackCap.rotation.x = -Math.PI * 0.52;
  hairBackCap.position.set(0, 0.02, -0.04);
  headGroup.add(hairBackCap);
  // 前額分層瀏海（高於眉毛 y=0.105 與眼睛 y=0.025）
  [-0.145, -0.048, 0.048, 0.145].forEach((bx, i) => {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.12, 8), hairMat);
    bang.rotation.x = Math.PI - 0.28;
    bang.rotation.z = (i - 1.5) * 0.08;
    bang.position.set(bx, 0.225, 0.205);
    headGroup.add(bang);
  });
  // 兩側鬢角
  [-0.255, 0.255].forEach((sx) => {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.26, 0.14), hairMat);
    side.position.set(sx, -0.02, 0.04); headGroup.add(side);
  });
  if (cfg.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), hairMat);
    bun.position.set(0, 0.28, -0.2); headGroup.add(bun);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
    pin.rotation.z = 1.05; pin.position.set(0, 0.28, -0.2); headGroup.add(pin);
  } else if (cfg.hairStyle === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 10), hairMat);
    tail.rotation.x = -0.68; tail.position.set(0, -0.04, -0.36); headGroup.add(tail);
  } else if (cfg.hairStyle === 'long') {
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.6, 0.2), hairMat);
    backHair.position.set(0, -0.24, -0.21); headGroup.add(backHair);
  }
  if (cfg.goggles) {
    const gog = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.15), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: new THREE.Color(0x0284c7), emissiveIntensity: 0.35 }));
    gog.position.set(0, 0.22, 0.215); headGroup.add(gog);
  }
  if (cfg.hat) {
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.11, 18), new THREE.MeshStandardMaterial({ color: 0x4c1d95 }));
    beret.position.set(0.05, 0.32, -0.02); beret.rotation.z = -0.15; headGroup.add(beret);
  }

  g.add(headGroup);

  // 頭頂浮動姓名牌
  const tagBorder = cfg.tagColor || '#fbbf24';
  const nameTag = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 0.56),
    new THREE.MeshBasicMaterial({ map: createSignTexture(cfg.tagText || `${cfg.name}\n按 E 對話`, 'rgba(15,23,42,0.88)', tagBorder, '#fef3c7', null, 512, 160, 42), transparent: true })
  );
  nameTag.position.y = 2.86;
  g.add(nameTag);

  g.userData = { rightArm: armR.shoulder, leftArm: armL.shoulder, rightElbow: armR.elbow, leftElbow: armL.elbow, leftLeg: legs[0], rightLeg: legs[1], nameTag };
  return g;
}

function buildTeacherNPC(t) {
  return buildDetailedCharacter({
    name: t.name,
    tagText: `${t.name}\n按 E 對話答題`,
    tagColor: '#fbbf24',
    heightScale: t.hairStyle === 'short' || t.hairStyle === 'flat' ? 1.04 : 0.98,
    widthScale: t.hairStyle === 'short' || t.hairStyle === 'flat' ? 1.04 : 0.96,
    skinColor: t.skinColor,
    hairColor: t.hairColor,
    hairStyle: t.hairStyle,
    outfitColor: t.outfitColor,
    sleeveColor: t.outfitColor,
    accentColor: t.accentColor,
    pantsColor: t.pantsColor,
    isSkirt: t.hairStyle === 'long',
    hasButtons: true,
    hasWatch: true,
    glasses: t.glasses,
    goggles: t.goggles,
    hat: t.hat,
    prop: t.prop,
    irisColor: 0x3b2314
  });
}

let currentTeacherNPC = null;
const teacherInteractPos = new THREE.Vector3(0, 0, -2.5);
const classroomExitPos = new THREE.Vector3(0, 0, 5.7);

function buildClassroomInterior(room) {
  while (classroomGroup.children.length > 0) classroomGroup.remove(classroomGroup.children[0]);
  const roomLight = new THREE.PointLight(0xfffbeb, 1.15, 26); roomLight.position.set(0, 4.2, 0); classroomGroup.add(roomLight);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: createTileTexture('#d6d3d1', '#a8a29e', 8, 8), roughness: 0.85 }));
  floor.rotation.x = -Math.PI / 2; classroomGroup.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 4.6; classroomGroup.add(ceil);

  const wMat = new THREE.MeshStandardMaterial({ color: room.wallTint, roughness: 0.85 });
  const frontW = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 0.35), wMat); frontW.position.set(0, 2.3, -5.6); classroomGroup.add(frontW);
  const backW = new THREE.Mesh(new THREE.BoxGeometry(14, 4.6, 0.35), wMat); backW.position.set(0, 2.3, 6.6); classroomGroup.add(backW);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.6, 12.6), wMat); leftW.position.set(-6.4, 2.3, 0.5); classroomGroup.add(leftW);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.6, 12.6), wMat); rightW.position.set(6.4, 2.3, 0.5); classroomGroup.add(rightW);

  const bFrame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 2.5, 0.16), new THREE.MeshStandardMaterial({ color: 0x7c4d2b }));
  bFrame.position.set(0, 2.35, -5.4); classroomGroup.add(bFrame);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.15), new THREE.MeshStandardMaterial({ map: createSignTexture(room.chalkText, '#1b4332', '#95d5b2', '#f8fafc', null, 1024, 300, 44) }));
  board.position.set(0, 2.35, -5.3); classroomGroup.add(board);

  const podium = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.22, 1.9), new THREE.MeshStandardMaterial({ color: 0x9c6644 }));
  podium.position.set(0, 0.11, -4.1); classroomGroup.add(podium);
  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 0.8), new THREE.MeshStandardMaterial({ color: 0x7f4f24 }));
  tDesk.position.set(0, 0.67, -3.2); classroomGroup.add(tDesk);

  const deskMat = new THREE.MeshStandardMaterial({ color: 0xd4a373 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.35 });
  [-3.2, 3.2].forEach((dx) => {
    [-0.2, 2.4].forEach((dz) => {
      const dTop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.85), deskMat); dTop.position.set(dx, 0.78, dz); classroomGroup.add(dTop);
      [-0.65, 0.65].forEach((lx) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.76, 8), legMat); leg.position.set(dx + lx, 0.38, dz); classroomGroup.add(leg); });
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 0.5), deskMat); chair.position.set(dx, 0.225, dz + 0.72); classroomGroup.add(chair);
    });
  });

  [-1.5, 2.0].forEach((wz) => {
    const win = create3DWindow(2.3, 1.9, false); win.rotation.y = Math.PI / 2; win.position.set(-6.18, 2.4, wz); classroomGroup.add(win);
  });

  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.45, 0.16), new THREE.MeshStandardMaterial({ color: room.colorHex }));
  exitDoor.position.set(0, 1.225, 6.38); classroomGroup.add(exitDoor);
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.62), new THREE.MeshBasicMaterial({ map: createSignTexture('離開教室 → 校園', '#0f172a', '#fde047', '#fef08a', null, 512, 128, 44) }));
  exitSign.rotation.y = Math.PI; exitSign.position.set(0, 2.95, 6.36); classroomGroup.add(exitSign);

  // 教室裝潢細節：踢腳板、天花板燈具、窗簾、置物櫃與完整學生座位
  addWallTrim(classroomGroup, 0, 0.18, -5.38, 13.8, 0.08, 0x9a7655);
  addWallTrim(classroomGroup, 0, 0.18, 6.38, 13.8, 0.08, 0x9a7655);
  [-3.8, 0, 3.8].forEach((x) => {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.09, 0.72), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1c2, emissiveIntensity: 0.42 }));
    panel.position.set(x, 4.48, 0.2); classroomGroup.add(panel);
    const light = new THREE.PointLight(0xfff2cc, 0.22, 7); light.position.set(x, 4.25, 0.2); classroomGroup.add(light);
  });
  // 後排置物櫃與科目展示架
  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x9b7653, roughness: 0.68 });
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, 0.62), cabinetMat); cabinet.position.set(4.75, 0.63, -4.65); classroomGroup.add(cabinet);
  for (let i = 0; i < 4; i++) {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48 + (i % 2) * 0.08, 0.32), new THREE.MeshStandardMaterial({ color: [0xdc6b4e, 0x3b82f6, 0x16a34a, 0xeab308][i], roughness: 0.8 }));
    book.position.set(4.05 + i * 0.34, 1.48, -4.62); classroomGroup.add(book);
  }
  // 增加中間座位，形成較完整的教室排列
  [-1.6, 1.6].forEach((dx) => {
    [-0.1, 2.1, 4.0].forEach((dz) => {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.09, 0.78), deskMat); top.position.set(dx, 0.78, dz); top.castShadow = true; classroomGroup.add(top);
      [-0.55, 0.55].forEach((lx) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.74, 8), legMat); leg.position.set(dx + lx, 0.38, dz); classroomGroup.add(leg); });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.55), deskMat); seat.position.set(dx, 0.55, dz + 0.7); classroomGroup.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.55, 0.09), deskMat); back.position.set(dx, 0.83, dz + 0.98); classroomGroup.add(back);
      const notebook = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.28), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 })); notebook.position.set(dx - 0.18, 0.845, dz - 0.04); classroomGroup.add(notebook);
    });
  });

  currentTeacherNPC = buildTeacherNPC(room.teacher);
  currentTeacherNPC.position.set(0, 0.22, -4.15);
  classroomGroup.add(currentTeacherNPC);
}

// =========================================================
// 9. 2F 圖書館室內空間（5 本秘典書架）
// =========================================================
const libraryBookMeshes = [];
const libraryExitPos = new THREE.Vector3(0, 0, 5.7);

function buildLibraryInterior() {
  const libLight = new THREE.PointLight(0xffedd5, 2.0, 34); libLight.position.set(0, 4.4, -1.2); libraryGroup.add(libLight);
  const shelfLight = new THREE.PointLight(0xfbbf24, 1.35, 16); shelfLight.position.set(0, 3.0, -3.0); libraryGroup.add(shelfLight);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.MeshStandardMaterial({ map: createTileTexture('#5c3a21', '#422815', 10, 8), roughness: 0.78 }));
  floor.rotation.x = -Math.PI / 2; libraryGroup.add(floor);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 6.5), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9 }));
  carpet.rotation.x = -Math.PI / 2; carpet.position.set(0, 0.015, -1.0); libraryGroup.add(carpet);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(18, 14), new THREE.MeshStandardMaterial({ color: 0x3b2718 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 5.0; libraryGroup.add(ceil);

  const libWallMat = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.85 });
  const frontW = new THREE.Mesh(new THREE.BoxGeometry(18, 5.0, 0.35), libWallMat); frontW.position.set(0, 2.5, -5.6); libraryGroup.add(frontW);
  const backW = new THREE.Mesh(new THREE.BoxGeometry(18, 5.0, 0.35), libWallMat); backW.position.set(0, 2.5, 6.6); libraryGroup.add(backW);
  const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.0, 12.6), libWallMat); leftW.position.set(-8.6, 2.5, 0.5); libraryGroup.add(leftW);
  const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.35, 5.0, 12.6), libWallMat); rightW.position.set(8.6, 2.5, 0.5); libraryGroup.add(rightW);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4518, roughness: 0.55 });
  const shelfGroup = new THREE.Group(); shelfGroup.position.set(0, 0, -4.4);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(11.2, 4.1, 0.28), new THREE.MeshStandardMaterial({ color: 0x3b2210 })); sBack.position.y = 2.05; shelfGroup.add(sBack);
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.0, 1.45), woodMat); sBase.position.set(0, 0.5, 0.5); shelfGroup.add(sBase);
  const sTop = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.32, 1.55), woodMat); sTop.position.set(0, 4.15, 0.45); shelfGroup.add(sTop);
  [-5.6, 5.6].forEach((sx) => { const side = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.2, 1.45), woodMat); side.position.set(sx, 2.1, 0.45); shelfGroup.add(side); });
  const midShelf = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.16, 1.35), woodMat); midShelf.position.set(0, 1.25, 0.45); shelfGroup.add(midShelf);
  const libHeader = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.95, 0.22), new THREE.MeshStandardMaterial({ map: createSignTexture('五大秘典書架｜會考較難考古題', '#2c1b12', '#f6c453', '#fef3c7', '#f6c453', 768, 128, 46) }));
  libHeader.position.set(0, 3.62, 0.55); shelfGroup.add(libHeader);

  LIBRARY_BOOKS.forEach((book) => {
    const bGroup = new THREE.Group(); bGroup.position.set(book.shelfX, 1.95, 0.58);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.22, 0.24), new THREE.MeshStandardMaterial({ color: book.colorHex, roughness: 0.4, metalness: 0.15 }));
    cover.castShadow = true; bGroup.add(cover);
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.14, 0.2), new THREE.MeshStandardMaterial({ color: 0xfef3c7 })); pages.position.set(0.05, 0, 0.01); bGroup.add(pages);
    const titlePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.08), new THREE.MeshBasicMaterial({ map: createSignTexture(`${book.name.slice(0, 2)}\n秘典`, book.cssColor, '#fef08a', '#ffffff', '#fef08a', 256, 320, 68) }));
    titlePlane.position.z = 0.125; bGroup.add(titlePlane);
    const glowRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 24), new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }));
    glowRing.rotation.x = -Math.PI / 2; glowRing.position.y = -0.6; bGroup.add(glowRing);
    const statusOrb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0.8 }));
    statusOrb.position.set(0, 0.84, 0.05); bGroup.add(statusOrb);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 0.42), new THREE.MeshBasicMaterial({ map: createSignTexture(book.name, '#2c1b12', '#f6c453', '#fef3c7', null, 384, 96, 46), transparent: true }));
    tag.position.set(0, 1.18, 0.05); bGroup.add(tag);
    shelfGroup.add(bGroup);
    libraryBookMeshes.push({ book, group: bGroup, statusOrb, glowRing, worldPos: new THREE.Vector3(book.shelfX, 0, -2.55) });
  });
  libraryGroup.add(shelfGroup);

  [-6.8, 6.8].forEach((tx) => {
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 3.0), woodMat); table.position.set(tx, 0.82, 1.2); libraryGroup.add(table);
    const lamp = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0.35 }));
    lamp.position.set(tx, 1.32, 1.2); libraryGroup.add(lamp);
  });

  // 圖書館升級：側牆書架、落地窗、吊燈與閱讀桌椅細節
  [-7.9, 7.9].forEach((x) => {
    const sideShelf = new THREE.Group(); sideShelf.position.set(x, 0, -1.2);
    const sideWood = new THREE.MeshStandardMaterial({ color: 0x80552e, roughness: 0.62 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 4.8), sideWood); back.position.y = 1.4; sideShelf.add(back);
    [0.45, 1.35, 2.25].forEach((y) => { const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 4.8), sideWood); shelf.position.set(x < 0 ? 0.35 : -0.35, y, 0); sideShelf.add(shelf); });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) {
      const book = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.22), new THREE.MeshStandardMaterial({ color: [0x2563eb, 0xb91c1c, 0x15803d, 0xd97706, 0x6d28d9][(i + row) % 5], roughness: 0.8 }));
      book.position.set(x < 0 ? 0.34 : -0.34, 0.78 + row * 0.9, -2.0 + i * 0.55); sideShelf.add(book);
    }
    libraryGroup.add(sideShelf);
  });
  [-5.5, 0, 5.5].forEach((x) => {
    const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.12, 20), new THREE.MeshStandardMaterial({ color: 0xfde7a1, emissive: 0xffc857, emissiveIntensity: 0.5 }));
    fixture.position.set(x, 4.78, 1.2); libraryGroup.add(fixture);
    const glow = new THREE.PointLight(0xffd98a, 0.42, 8); glow.position.set(x, 4.2, 1.2); libraryGroup.add(glow);
  });
  // 閱讀桌加上桌腳、椅子與桌面書本
  [-6.8, 6.8].forEach((tx) => {
    [-0.78, 0.78].forEach((dx) => [-0.95, 0.95].forEach((dz) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 8), woodMat); leg.position.set(tx + dx, 0.39, 1.2 + dz); libraryGroup.add(leg); }));
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x9a6a3a, roughness: 0.7 });
    [-1.0, 1.0].forEach((dz) => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.12, 0.72), chairMat); seat.position.set(tx, 0.48, 1.2 + dz); libraryGroup.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.78, 0.12), chairMat); back.position.set(tx, 0.88, 1.2 + dz + (dz > 0 ? 0.3 : -0.3)); libraryGroup.add(back);
    });
    const openBook = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.035, 0.48), new THREE.MeshStandardMaterial({ color: 0xfff7df, roughness: 0.95 })); openBook.position.set(tx - 0.3, 0.91, 1.2); libraryGroup.add(openBook);
  });

  // ★ 圖書管理員服務櫃台 + 可聊天圖書管理員 NPC（許書涵）
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-3.9, 0, 2.2);
  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.02, 0.85), new THREE.MeshStandardMaterial({ color: 0x6f4518, roughness: 0.55 }));
  counterBody.position.y = 0.51; counterBody.castShadow = true; deskGroup.add(counterBody);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.02), new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.45 }));
  counterTop.position.y = 1.05; deskGroup.add(counterTop);
  const deskSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.46),
    new THREE.MeshBasicMaterial({ map: createSignTexture('圖書服務台', '#2c1b12', '#f6c453', '#fef3c7', null, 384, 96, 46) })
  );
  deskSign.position.set(0, 0.62, 0.435); deskGroup.add(deskSign);
  const regBook = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.34), new THREE.MeshStandardMaterial({ color: 0x0f766e }));
  regBook.position.set(-0.55, 1.14, 0.05); deskGroup.add(regBook);
  const deskLamp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0.5 }));
  deskLamp.position.set(0.85, 1.28, -0.05); deskGroup.add(deskLamp);
  libraryGroup.add(deskGroup);

  librarianNPC = buildTeacherNPC({
    name: '圖書管理員 許小姐',
    skinColor: 0xffdfc4,
    hairColor: 0x3b2314,
    hairStyle: 'bun',
    outfitColor: 0x0f766e,
    accentColor: 0xfef3c7,
    pantsColor: 0x1e293b,
    glasses: true,
    prop: 'scroll'
  });
  librarianNPC.userData.nameTag.material.map = createSignTexture('圖書管理員 許小姐\n按 E 聊天', 'rgba(44,27,18,0.92)', '#f6c453', '#fef3c7', null, 512, 160, 42);
  librarianNPC.userData.nameTag.material.needsUpdate = true;
  librarianNPC.position.set(-3.9, 0, 1.25);
  libraryGroup.add(librarianNPC);

  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.65, 0.16), woodMat); exitDoor.position.set(0, 1.325, 6.38); libraryGroup.add(exitDoor);
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.65), new THREE.MeshBasicMaterial({ map: createSignTexture('離開圖書館 → 2F 走廊', '#2c1b12', '#f6c453', '#fef3c7', null, 512, 128, 40) }));
  exitSign.rotation.y = Math.PI; exitSign.position.set(0, 3.15, 6.36); libraryGroup.add(exitSign);
}
let librarianNPC = null;
const librarianInteractPos = new THREE.Vector3(-3.9, 0, 3.05);
buildLibraryInterior();

// =========================================================
// 學生 NPC 群組（校園 1F、2F 走廊、2F 圖書館內）
// =========================================================
const STUDENT_DATA = [
  {
    id: 'st_ming', walkZone: { minX: -12.5, maxX: -5.5, minZ: 4.5, maxZ: 12.5, speed: 1.55 },  name: '阿明', role: '九年一班・籃球社', avatar: '明', avatarBg: '#2563eb',
    location: 'campus', x: -8.2, y: 0, z: 8.8, rotY: 0.75,
    hairColor: 0x111827, hairStyle: 'short', shirtColor: 0x3b82f6, vestColor: 0xf8fafc, pantsColor: 0x1e3a8a, bagColor: 0x0f172a, glasses: false,
    dialogue: [
      '嗨！剛打完一節籃球超爽的，讀書讀累了真的要出來透透氣！',
      '我覺得數學教室陳老師的口訣超好用，先把已知條件列出來就不容易卡住。',
      '會考加油啦！我們一起朝第一志願衝刺！'
    ]
  },
  {
    id: 'st_yun', walkZone: { minX: -13.5, maxX: -7.0, minZ: -5.0, maxZ: 2.5, speed: 1.2 },  name: '小芸', role: '九年二班・文藝股長', avatar: '芸', avatarBg: '#e11d48',
    location: 'campus', x: -10.5, y: 0, z: -3.2, rotY: 0.25,
    hairColor: 0x3b2314, hairStyle: 'ponytail', shirtColor: 0xf8fafc, vestColor: 0xbe123c, pantsColor: 0x1e293b, bagColor: 0x7c2d12, glasses: true,
    dialogue: [
      '你去過國文教室了嗎？林文華老師講字音字形超清楚，剛剛我一次全對喔！',
      '如果你也想挑戰更難的題目，2F 圖書館書架上有《國文秘典》，記得去看看！'
    ]
  },
  {
    id: 'st_yu', walkZone: { minX: 12.5, maxX: 18.0, minZ: -1.0, maxZ: 5.5, speed: 1.3 },  name: '小宇', role: '九年三班・學藝股長', avatar: '宇', avatarBg: '#d97706',
    location: 'campus', x: 16.5, y: 0, z: 1.8, rotY: -0.5,
    hairColor: 0x5c3a21, hairStyle: 'short', shirtColor: 0xf8fafc, vestColor: 0x047857, pantsColor: 0x78716c, bagColor: 0x1d4ed8, glasses: false,
    dialogue: [
      '往我右邊這條樓梯走上去，就是青春學園的 2F 陽台走廊和圖書館囉！',
      '聽說圖書館左邊服務台還有位很親切的許小姐，可以跟她聊聊會考秘訣喔！'
    ]
  },
  {
    id: 'st_ting', walkZone: { minX: -7.5, maxX: 6.5, minZ: 14.5, maxZ: 18.5, speed: 1.25 },  name: '雅婷', role: '九年五班・風紀股長', avatar: '婷', avatarBg: '#7c3aed',
    location: 'campus', x: -4.4, y: 0, z: 17.5, rotY: 0.35,
    hairColor: 0x1f1d24, hairStyle: 'long', shirtColor: 0xe0f2fe, vestColor: 0x4338ca, pantsColor: 0x1e1b4b, bagColor: 0x6d28d9, glasses: false,
    dialogue: [
      '歡迎來到青春學園！公告欄就在旁邊，記得留意會考倒數日期。',
      '1F 五間教室都已經開門了，逛完校園就趕快進去找老師暖身吧！'
    ]
  },
  {
    id: 'st_kevin', walkZone: { minX: -10.5, maxX: 13.0, minZ: -8.25, maxZ: -7.25, speed: 1.15 },  name: '凱文', role: '八年級學弟', avatar: '凱', avatarBg: '#0d9488',
    location: 'campus', x: 8.2, y: 4.8, z: -7.9, rotY: -0.6,
    hairColor: 0x27272a, hairStyle: 'short', shirtColor: 0xf8fafc, vestColor: 0x0f766e, pantsColor: 0x1e293b, bagColor: 0x334155, glasses: true,
    dialogue: [
      '學長姐好！我剛在 2F 走廊吹風，新延伸出來的平台和圍牆超有安全感的！',
      '再往中間走就是圖書館大門，聽說裡面的五大秘典題目都很硬派，加油喔！'
    ]
  },
  {
    id: 'st_qing', walkZone: { minX: 2.8, maxX: 6.2, minZ: -1.0, maxZ: 4.0, speed: 1.0 },  name: '子晴', role: '九年一班・圖書志工', avatar: '晴', avatarBg: '#059669',
    location: 'library', x: 4.4, y: 0, z: 1.5, rotY: -2.2,
    hairColor: 0x451a03, hairStyle: 'long', shirtColor: 0xfef9c3, vestColor: 0x15803d, pantsColor: 0x1e293b, bagColor: 0x92400e, glasses: true,
    dialogue: [
      '噓——歡迎來到 2F 圖書館！我是今天輪值的圖書志工子晴。',
      '前方大書架上五本會發光的秘典，分別是國、英、數、自、社的進階考古題，翻完上方燈泡會變綠色喔！'
    ]
  }
];

function buildStudentNPC(st) {
  const isGirl = st.hairStyle === 'ponytail' || st.hairStyle === 'long';
  return buildDetailedCharacter({
    name: st.name,
    tagText: `${st.name}\n按 E 聊天`,
    tagColor: st.avatarBg,
    heightScale: isGirl ? 0.87 : 0.91,
    widthScale: isGirl ? 0.92 : 0.98,
    skinColor: 0xffdfc4,
    hairColor: st.hairColor,
    hairStyle: st.hairStyle,
    outfitColor: st.vestColor,
    sleeveColor: st.shirtColor,
    accentColor: isGirl ? 0xef4444 : 0x1e3a8a,
    pantsColor: st.pantsColor,
    isSkirt: isGirl,
    showSocks: true,
    hasButtons: true,
    hasBag: true,
    bagColor: st.bagColor,
    hasWatch: !isGirl,
    neckStyle: isGirl ? 'bow' : 'tie',
    glasses: st.glasses,
    faceRoundness: isGirl ? 1.02 : 0.96,
    irisColor: isGirl ? 0x451a03 : 0x1e293b
  });
}

const studentNPCs = [];
STUDENT_DATA.forEach((st, idx) => {
  const mesh = buildStudentNPC(st);
  mesh.position.set(st.x, st.y, st.z);
  mesh.rotation.y = st.rotY;
  if (st.location === 'library') libraryGroup.add(mesh);
  else campusGroup.add(mesh);
  studentNPCs.push({
    data: st, mesh, phase: idx * 1.1,
    targetX: st.x, targetZ: st.z,
    waitTimer: 0.6 + idx * 0.45,
    walkPhase: idx * 1.7,
    isWalking: false
  });
});

function updateStatusLights() {
  campusDoors.forEach((d) => {
    const done = d.isLibrary ? LIBRARY_BOOKS.every((b) => typeof progress[b.id] === 'number') : typeof progress[d.roomObj.id] === 'number';
    d.lamp.material.color.setHex(done ? 0x22c55e : 0xfbbf24);
    d.lamp.material.emissive.setHex(done ? 0x22c55e : 0xfbbf24);
  });
  libraryBookMeshes.forEach((item) => {
    const done = typeof progress[item.book.id] === 'number';
    item.statusOrb.material.color.setHex(done ? 0x22c55e : 0xfbbf24);
    item.statusOrb.material.emissive.setHex(done ? 0x22c55e : 0xfbbf24);
    item.glowRing.material.color.setHex(done ? 0x22c55e : 0xfbbf24);
  });
}
updateStatusLights();

// =========================================================
// 10. 玩家狀態、輸入與碰撞
// =========================================================
const player = { location: 'campus', activeRoom: null, x: 0, y: 0, z: 35.0, yaw: 0, pitch: 0.04, eyeHeight: 1.72, floor: 1 };
const input = { forward: false, backward: false, left: false, right: false };
let gameState = 'cover', stateTimer = 0, activePromptTarget = null, bobPhase = 0;

window.addEventListener('keydown', (e) => {
  if (gameState !== 'exploring') return;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') input.forward = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') input.backward = true;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if (e.code === 'KeyE' || e.code === 'Enter') handleInteract();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') input.forward = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') input.backward = false;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
});

let isDragging = false, lastDragX = 0, lastDragY = 0;
renderer.domElement.addEventListener('pointerdown', (e) => { if (gameState !== 'exploring') return; isDragging = true; lastDragX = e.clientX; lastDragY = e.clientY; });
window.addEventListener('pointermove', (e) => {
  if (!isDragging || gameState !== 'exploring') return;
  const dx = e.clientX - lastDragX, dy = e.clientY - lastDragY;
  lastDragX = e.clientX; lastDragY = e.clientY;
  player.yaw -= dx * 0.0046; player.pitch = Math.max(-0.52, Math.min(0.52, player.pitch - dy * 0.0036));
});
window.addEventListener('pointerup', () => { isDragging = false; });

function bindHoldButton(id, key) {
  const el = document.getElementById(id);
  const down = (e) => { e.preventDefault(); input[key] = true; el.classList.add('pressed'); };
  const up = (e) => { e.preventDefault(); input[key] = false; el.classList.remove('pressed'); };
  el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up); el.addEventListener('pointercancel', up);
}
bindHoldButton('btn-up', 'forward'); bindHoldButton('btn-down', 'backward');
bindHoldButton('btn-left', 'left'); bindHoldButton('btn-right', 'right');
btnAction.addEventListener('pointerdown', (e) => { e.preventDefault(); if (gameState === 'exploring') handleInteract(); });
hintBox.addEventListener('click', () => { if (gameState === 'exploring' && activePromptTarget) handleInteract(); });

function getWalkableHeight(x, z) {
  if (player.location !== 'campus') return 0;
  if (x >= 17.9 && x <= 21.7 && z <= 2.0 && z >= -6.3) return Math.max(0, Math.min(4.8, ((1.8 - z) / 8.0) * 4.8));
  if (player.y > 2.8 && z <= -6.1 && z >= -9.6 && x >= -19.5 && x <= 21.7) return 4.8;
  return 0;
}

function isBlocked(x, z) {
  if (player.location === 'classroom') {
    if (x < -5.5 || x > 5.5 || z < -2.35 || z > 5.95) return true;
    if (Math.abs(x) > 2.0 && Math.abs(x) < 4.4 && z > -0.9 && z < 3.6) return true;
    return false;
  }
  if (player.location === 'library') {
    if (x < -7.7 || x > 7.7 || z < -2.85 || z > 5.95) return true;
    if (Math.abs(x) > 5.3 && z > -0.6 && z < 3.0) return true;
    if (x > -5.5 && x < -2.3 && z > 1.55 && z < 2.85) return true; // 圖書管理員櫃台
    return false;
  }
  if (player.y > 2.8) {
    if (x < -19.1 || x > 21.15 || z < -9.05) return true;
    if (z > -6.5 && !(x >= 17.9 && x <= 21.5)) return true;
    for (const box of colliders2F) if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) return true;
    return false;
  }
  if (x < -25.2 || x > 25.2 || z < -23.6 || z > 22.0) return true;
  for (const box of colliders1F) if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) return true;
  return false;
}

// =========================================================
// 11. 室內外切換、對話、答題與 UI 更新
// =========================================================
function setOutdoorAtmosphere() { scene.background.setHex(0x88ccf1); scene.fog.color.setHex(0x88ccf1); scene.fog.near = 44; scene.fog.far = 110; sunLight.intensity = 1.15; hemiLight.intensity = 0.92; }
function setClassroomAtmosphere() { scene.background.setHex(0x1e293b); scene.fog.color.setHex(0x1e293b); scene.fog.near = 14; scene.fog.far = 30; sunLight.intensity = 0.35; hemiLight.intensity = 0.95; }
function setLibraryAtmosphere() { scene.background.setHex(0x342719); scene.fog.color.setHex(0x342719); scene.fog.near = 18; scene.fog.far = 36; sunLight.intensity = 0.42; hemiLight.intensity = 0.9; }

function enterClassroom(room) {
  buildClassroomInterior(room);
  campusGroup.visible = false; libraryGroup.visible = false; classroomGroup.visible = true;
  setClassroomAtmosphere();
  player.location = 'classroom'; player.activeRoom = room;
  player.x = 0; player.y = 0; player.z = 3.8; player.yaw = 0; player.pitch = 0.04;
  updateHUD(); fadeOverlay.classList.remove('active'); gameState = 'exploring';
  showBanner(`進入【${room.name}】・往前找「${room.teacher.name}」對話答題！`);
}
function enterLibrary() {
  campusGroup.visible = false; classroomGroup.visible = false; libraryGroup.visible = true;
  setLibraryAtmosphere();
  player.location = 'library'; player.activeRoom = null;
  player.x = 0; player.y = 0; player.z = 4.0; player.yaw = 0; player.pitch = 0.05;
  updateHUD(); fadeOverlay.classList.remove('active'); gameState = 'exploring';
  showBanner('歡迎來到 2F 圖書館！書架上依序放著 5 本秘典！');
}
function returnToCampus() {
  const fromLib = player.location === 'library', fromRoom = player.activeRoom;
  campusGroup.visible = true; classroomGroup.visible = false; libraryGroup.visible = false;
  setOutdoorAtmosphere();
  campusDoors.forEach((d) => d.pivots.forEach((p) => (p.rotation.y = 0)));
  player.location = 'campus'; player.activeRoom = null;
  if (fromLib) { player.x = LIBRARY_PORTAL.x; player.y = LIBRARY_PORTAL.y; player.z = LIBRARY_PORTAL.z + 2.3; }
  else if (fromRoom) { player.x = fromRoom.x; player.y = 0; player.z = fromRoom.z + 2.3; }
  player.yaw = 0; player.pitch = 0.02;
  updateHUD(); updateStatusLights(); fadeOverlay.classList.remove('active'); gameState = 'exploring';
}
btnExitRoom.addEventListener('click', () => { if (gameState !== 'exploring' || player.location === 'campus') return; playDoorSound(); fadeOverlay.classList.add('active'); setTimeout(returnToCampus, 320); });

let pendingDoor = null;
function handleInteract() {
  if (!activePromptTarget || gameState !== 'exploring') return;
  input.forward = input.backward = input.left = input.right = false;
  if (activePromptTarget.type === 'door') {
    pendingDoor = activePromptTarget.data; playDoorSound(); gameState = 'enteringDoor'; stateTimer = 0;
    hintBox.classList.remove('interactive', 'interactive-library'); hintBox.textContent = `正在進入【${pendingDoor.label}】...`;
  } else if (activePromptTarget.type === 'teacher') openTeacherDialogue(activePromptTarget.data);
  else if (activePromptTarget.type === 'librarian') openLibrarianDialogue();
  else if (activePromptTarget.type === 'student') openStudentDialogue(activePromptTarget.data);
  else if (activePromptTarget.type === 'book') openQuiz(activePromptTarget.data, true);
  else if (activePromptTarget.type === 'exit') { playDoorSound(); fadeOverlay.classList.add('active'); setTimeout(returnToCampus, 320); }
}

let dlgRoom = null, dlgIndex = 0, dlgCustomLines = null;
function openTeacherDialogue(room) {
  gameState = 'inDialogue'; dlgRoom = room; dlgCustomLines = null; dlgIndex = 0;
  const t = room.teacher;
  speakerAvatar.textContent = t.avatarChar; speakerAvatar.style.background = room.cssColor;
  speakerName.textContent = t.name; speakerRole.textContent = `${room.name}｜${t.role}`;
  const best = progress[room.id];
  speakerProgress.textContent = typeof best === 'number' ? `目前最佳：${best} / ${room.questions.length}` : '尚未作答';
  dlgCloseBtn.textContent = '先逛逛教室';
  dialogueOverlay.classList.add('open'); renderDialogueStep();
}
function openLibrarianDialogue() {
  gameState = 'inDialogue'; dlgRoom = null; dlgIndex = 0;
  const doneBooks = LIBRARY_BOOKS.filter((b) => typeof progress[b.id] === 'number').length;
  const remain = LIBRARY_BOOKS.length - doneBooks;
  dlgCustomLines = [
    '哈囉，歡迎來到青春學園 2F 圖書館！我是館長許小姐，準備衝刺會考了嗎？',
    '前方大書架上依序擺放著《國文秘典》、《英文秘典》、《數學秘典》、《自然秘典》、《社會秘典》，每本都收錄了較具挑戰性的考古題。',
    remain > 0
      ? `你目前已經翻閱了 ${doneBooks} 本秘典，還有 ${remain} 本等著你挑戰！累了隨時可以來找我聊聊天喔！`
      : '哇！你已經把 5 本秘典全部參透了！太厲害了，祝你在國中會考順利摘下 A++！'
  ];
  speakerAvatar.textContent = '許'; speakerAvatar.style.background = '#0f766e';
  speakerName.textContent = '圖書管理員 許小姐';
  speakerRole.textContent = '2F 圖書館｜館長';
  speakerProgress.textContent = `秘典進度：${doneBooks} / ${LIBRARY_BOOKS.length}`;
  dlgCloseBtn.textContent = '結束對話';
  dialogueOverlay.classList.add('open'); renderDialogueStep();
}
function openStudentDialogue(st) {
  gameState = 'inDialogue'; dlgRoom = null; dlgIndex = 0;
  dlgCustomLines = st.dialogue;
  speakerAvatar.textContent = st.avatar; speakerAvatar.style.background = st.avatarBg;
  speakerName.textContent = st.name;
  speakerRole.textContent = st.role;
  speakerProgress.textContent = '校園聊天';
  dlgCloseBtn.textContent = '結束對話';
  dialogueOverlay.classList.add('open'); renderDialogueStep();
}
function renderDialogueStep() {
  const lines = dlgCustomLines || dlgRoom.teacher.dialogue;
  dialogueText.textContent = lines[dlgIndex];
  const isLast = dlgIndex >= lines.length - 1;
  dlgNextBtn.style.display = isLast ? 'none' : 'inline-block';
  dlgStartQuizBtn.style.display = (!dlgCustomLines && isLast) ? 'inline-block' : 'none';
}
dlgNextBtn.addEventListener('click', () => { dlgIndex++; renderDialogueStep(); });
dlgCloseBtn.addEventListener('click', () => { dialogueOverlay.classList.remove('open'); gameState = 'exploring'; });
dlgStartQuizBtn.addEventListener('click', () => { if (!dlgRoom) return; dialogueOverlay.classList.remove('open'); openQuiz(dlgRoom, false); });

let currentQuizItem = null, currentIsLibraryBook = false, qIndex = 0, qScore = 0, qLocked = false;
function openQuiz(item, isLibraryBook) {
  gameState = 'inQuiz'; currentQuizItem = item; currentIsLibraryBook = isLibraryBook;
  qIndex = 0; qScore = 0; qLocked = false;
  quizOverlay.classList.add('open'); quizOverlay.classList.toggle('library-theme', isLibraryBook);
  bookStage.classList.add('show');
  bookLoadingText.textContent = isLibraryBook ? `正在翻閱【${item.name}】...` : `正在打開【${item.name}】會考基礎題...`;
  quizCard.classList.remove('show'); quizNextBtn.style.display = 'none'; quizLeaveBtn.style.display = 'none'; quizAbortBtn.style.display = 'inline-block';
  playPageFlipSound();
  setTimeout(() => { bookStage.classList.remove('show'); quizCard.classList.add('show'); renderQuestion(); }, isLibraryBook ? 1400 : 750);
}
function renderQuestion() {
  const qObj = currentQuizItem.questions[qIndex];
  quizRoomBadge.textContent = currentQuizItem.name; quizRoomBadge.style.background = currentQuizItem.cssColor;
  quizDiffBadge.textContent = currentQuizItem.diff; quizDiffBadge.classList.toggle('hard', currentIsLibraryBook);
  quizProgress.textContent = `第 ${qIndex + 1} / ${currentQuizItem.questions.length} 題`;
  quizQuestion.textContent = qObj.q;
  quizFeedback.className = ''; quizFeedback.textContent = '';
  quizNextBtn.style.display = 'none'; quizNextBtn.textContent = '下一題 →'; quizLeaveBtn.style.display = 'none';
  quizOptions.innerHTML = ''; qLocked = false;
  qObj.opts.forEach((optText, idx) => {
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'quiz-opt-btn';
    btn.textContent = `${['A', 'B', 'C', 'D'][idx]}. ${optText}`;
    btn.addEventListener('click', () => handleAnswer(idx, btn));
    quizOptions.appendChild(btn);
  });
}
function handleAnswer(selectedIdx, clickedBtn) {
  if (qLocked) return; qLocked = true;
  const qObj = currentQuizItem.questions[qIndex];
  const buttons = quizOptions.querySelectorAll('.quiz-opt-btn'); buttons.forEach((b) => (b.disabled = true));
  if (selectedIdx === qObj.ans) {
    qScore++; clickedBtn.classList.add('correct'); playCorrectSound();
    quizFeedback.className = 'show good'; quizFeedback.textContent = `答對了！ ${qObj.exp}`;
  } else {
    clickedBtn.classList.add('wrong'); buttons[qObj.ans].classList.add('correct'); playWrongSound();
    quizFeedback.className = 'show bad'; quizFeedback.textContent = `答錯了（正解 ${['A', 'B', 'C', 'D'][qObj.ans]}）。 ${qObj.exp}`;
  }
  quizNextBtn.textContent = qIndex < currentQuizItem.questions.length - 1 ? '下一題 →' : '查看本區成績 →';
  quizNextBtn.style.display = 'inline-block';
}
quizNextBtn.addEventListener('click', () => { qIndex++; if (qIndex < currentQuizItem.questions.length) renderQuestion(); else finishQuiz(); });
function finishQuiz() {
  const total = currentQuizItem.questions.length, prev = progress[currentQuizItem.id];
  if (typeof prev !== 'number' || qScore > prev) { progress[currentQuizItem.id] = qScore; saveProgress(); }
  playFanfare(); updateStatusLights(); updateHUD();
  quizProgress.textContent = '測驗結束';
  quizQuestion.textContent = `恭喜完成【${currentQuizItem.name}】！\n本次得分：${qScore} / ${total}（歷史最佳：${progress[currentQuizItem.id]} / ${total}）`;
  quizOptions.innerHTML = ''; quizFeedback.className = 'show good';
  quizFeedback.textContent = !currentIsLibraryBook && currentQuizItem.teacher
    ? `${currentQuizItem.teacher.name}：「${qScore >= Math.ceil(total * 0.6) ? currentQuizItem.teacher.finishGood : currentQuizItem.teacher.finishTry}」`
    : '你已成功參透這本秘典！繼續翻閱其他秘典或返回校園查看成績單吧。';
  quizNextBtn.style.display = 'none'; quizAbortBtn.style.display = 'none'; quizLeaveBtn.style.display = 'inline-block';
}
function closeQuizOverlay() {
  quizOverlay.classList.remove('open'); gameState = 'exploring';
  if (getCompletedCount() === ALL_ITEMS.length) { renderSummaryModal(); summaryModal.classList.add('open'); }
  else if (currentQuizItem) showBanner(`已完成【${currentQuizItem.name}】・總分 ${getTotalScore()} / ${TOTAL_ALL_QUESTIONS}`);
}
quizLeaveBtn.addEventListener('click', closeQuizOverlay); quizAbortBtn.addEventListener('click', closeQuizOverlay);

function updateHUD() {
  hudScore.textContent = `總分 ${getTotalScore()} / ${TOTAL_ALL_QUESTIONS}`;
  if (player.location === 'classroom' && player.activeRoom) {
    hudFloor.textContent = `1F ${player.activeRoom.name}（室內）`; btnExitRoom.classList.add('show'); btnExitRoom.textContent = '離開教室';
  } else if (player.location === 'library') {
    hudFloor.textContent = '2F 圖書館（五大秘典）'; btnExitRoom.classList.add('show'); btnExitRoom.textContent = '離開圖書館';
  } else {
    hudFloor.textContent = player.y > 2.6 ? '2F 圖書館樓層' : '1F 校園廣場'; btnExitRoom.classList.remove('show');
  }
  hudDotsClass.innerHTML = '';
  CLASSROOMS.forEach((r) => { const d = document.createElement('span'); d.className = 'progress-dot' + (typeof progress[r.id] === 'number' ? ' done' : ''); d.textContent = r.short; d.title = r.name; hudDotsClass.appendChild(d); });
  hudDotsLib.innerHTML = '';
  LIBRARY_BOOKS.forEach((b) => { const d = document.createElement('span'); d.className = 'progress-dot lib-dot' + (typeof progress[b.id] === 'number' ? ' done' : ''); d.textContent = b.short; d.title = b.name; hudDotsLib.appendChild(d); });
}
let bannerTimer = null;
function showBanner(text) { clearBanner.textContent = text; clearBanner.classList.add('show'); if (bannerTimer) clearTimeout(bannerTimer); bannerTimer = setTimeout(() => clearBanner.classList.remove('show'), 4200); }
function computeGrade(score, total) {
  const pct = total > 0 ? score / total : 0;
  if (pct >= 0.92) return 'A++ (精熟)'; if (pct >= 0.85) return 'A+ (精熟)'; if (pct >= 0.78) return 'A (精熟)';
  if (pct >= 0.68) return 'B++ (基礎)'; if (pct >= 0.55) return 'B+ (基礎)'; if (pct >= 0.40) return 'B (基礎)';
  return 'C (待加強)';
}
function renderMapModal() {
  mapGridClass.innerHTML = '';
  CLASSROOMS.forEach((room) => {
    const best = progress[room.id], done = typeof best === 'number';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'map-room-btn' + (done ? ' done' : '');
    btn.innerHTML = `<div class="map-room-name" style="color:${room.cssColor}">${room.name}</div><div class="map-room-meta">${room.teacher.name}<br>${done ? `最佳 ${best} / ${room.questions.length}` : '尚未挑戰'}</div>`;
    btn.addEventListener('click', () => { mapModal.classList.remove('open'); enterClassroom(room); });
    mapGridClass.appendChild(btn);
  });
  mapGridLib.innerHTML = '';
  LIBRARY_BOOKS.forEach((book) => {
    const best = progress[book.id], done = typeof best === 'number';
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'map-room-btn' + (done ? ' done' : '');
    btn.innerHTML = `<div class="map-room-name" style="color:${book.cssColor}">${book.name}</div><div class="map-room-meta">2F 圖書館書架<br>${done ? `最佳 ${best} / ${book.questions.length}` : '尚未翻閱'}</div>`;
    btn.addEventListener('click', () => { mapModal.classList.remove('open'); enterLibrary(); player.x = book.shelfX; player.z = -0.7; player.yaw = 0; });
    mapGridLib.appendChild(btn);
  });
}
function renderSummaryModal() {
  summaryGrade.textContent = computeGrade(getTotalScore(), TOTAL_ALL_QUESTIONS);
  summaryTotal.textContent = `總分 ${getTotalScore()} / ${TOTAL_ALL_QUESTIONS}（已完成 ${getCompletedCount()} / ${ALL_ITEMS.length} 項）`;
  const fill = (target, list) => {
    target.innerHTML = '';
    list.forEach((item) => {
      const best = progress[item.id], done = typeof best === 'number';
      const div = document.createElement('div'); div.className = 'map-room-btn' + (done ? ' done' : ''); div.style.cursor = 'default';
      div.innerHTML = `<div class="map-room-name" style="color:${item.cssColor}">${item.name}</div><div class="map-room-meta">${done ? `${best} / ${item.questions.length} 題` : '未作答'}</div>`;
      target.appendChild(div);
    });
  };
  fill(summaryGridClass, CLASSROOMS); fill(summaryGridLib, LIBRARY_BOOKS);
}

startBtn.addEventListener('click', () => {
  ensureAudio(); playSchoolBell();
  coverOverlay.classList.add('hidden'); hud.classList.add('show'); mobileControls.classList.add('active');
  gameState = 'introWalk'; stateTimer = 0;
  player.location = 'campus'; campusGroup.visible = true; classroomGroup.visible = false; libraryGroup.visible = false; setOutdoorAtmosphere();
  player.x = 0; player.y = 0; player.z = 34.5; player.yaw = 0; player.pitch = 0.05;
  updateHUD(); showBanner('歡迎來到青春學園！走進正門開啟你的會考大冒險！');
});
btnCover.addEventListener('click', () => {
  gameState = 'cover'; coverOverlay.classList.remove('hidden'); hud.classList.remove('show'); mobileControls.classList.remove('active');
  dialogueOverlay.classList.remove('open'); quizOverlay.classList.remove('open');
  campusGroup.visible = true; classroomGroup.visible = false; libraryGroup.visible = false; setOutdoorAtmosphere();
  leftGatePivot.rotation.y = 0; rightGatePivot.rotation.y = 0;
  player.location = 'campus'; player.x = 0; player.y = 0; player.z = 35.0; player.yaw = 0; player.pitch = 0.04;
});
btnMute.addEventListener('click', () => {
  isMuted = !isMuted;
  btnMute.textContent = isMuted ? '音效：關' : '音效：開';
  if (!isMuted) ensureAudio();
  if (bgmMasterGain && audioCtx) {
    bgmMasterGain.gain.setTargetAtTime(isMuted ? 0 : 0.24, audioCtx.currentTime, 0.08);
  }
});
btnMap.addEventListener('click', () => { renderMapModal(); mapModal.classList.add('open'); });
mapCloseBtn.addEventListener('click', () => mapModal.classList.remove('open'));
mapSummaryBtn.addEventListener('click', () => { mapModal.classList.remove('open'); renderSummaryModal(); summaryModal.classList.add('open'); });
summaryCloseBtn.addEventListener('click', () => summaryModal.classList.remove('open'));
summaryOkBtn.addEventListener('click', () => summaryModal.classList.remove('open'));
resetProgressBtn.addEventListener('click', () => { progress = {}; saveProgress(); updateStatusLights(); updateHUD(); renderSummaryModal(); showBanner('已清除所有紀錄，歡迎重新挑戰！'); });

// =========================================================
// 12. 主動畫迴圈
// =========================================================
const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  if (campusGroup.visible) {
    clouds.forEach((c, i) => { c.position.x += (0.55 + (i % 3) * 0.18) * dt; if (c.position.x > 54) c.position.x = -54; });
    flagMesh.rotation.y = Math.sin(t * 2.8) * 0.18;
  }
  studentNPCs.forEach((item) => {
    const visibleNow = (item.data.location === 'library' && libraryGroup.visible) || (item.data.location === 'campus' && campusGroup.visible);
    if (!visibleNow) return;
    const st = item.data;
    const ud = item.mesh.userData;
    const zone = st.walkZone;
    const distToPlayer = Math.hypot(player.x - st.x, player.z - st.z);
    const sameFloor = Math.abs(player.y - st.y) < 2.2;
    const playerNear = (gameState === 'exploring' || gameState === 'dialogue') && distToPlayer < 2.8 && sameFloor;

    const lerpAngle = (cur, target, alpha) => {
      let diff = ((target - cur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      return cur + diff * Math.min(1, alpha);
    };

    if (playerNear) {
      // 玩家靠近或對話時自然停下轉向玩家
      item.isWalking = false;
      const faceAngle = Math.atan2(player.x - st.x, player.z - st.z);
      item.mesh.rotation.y = lerpAngle(item.mesh.rotation.y, faceAngle, dt * 6.5);
    } else if (zone) {
      const dx = item.targetX - st.x;
      const dz = item.targetZ - st.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.25) {
        item.isWalking = false;
        item.waitTimer -= dt;
        if (item.waitTimer <= 0) {
          item.targetX = zone.minX + Math.random() * (zone.maxX - zone.minX);
          item.targetZ = zone.minZ + Math.random() * (zone.maxZ - zone.minZ);
          item.waitTimer = 1.4 + Math.random() * 2.8;
        }
      } else {
        item.isWalking = true;
        const speed = zone.speed;
        const step = Math.min(dist, speed * dt);
        st.x += (dx / dist) * step;
        st.z += (dz / dist) * step;
        item.mesh.position.x = st.x;
        item.mesh.position.z = st.z;
        const moveAngle = Math.atan2(dx, dz);
        item.mesh.rotation.y = lerpAngle(item.mesh.rotation.y, moveAngle, dt * 4.8);
      }
    }

    if (item.isWalking) {
      item.walkPhase += dt * (zone ? zone.speed * 5.2 : 6.0);
      const swing = Math.sin(item.walkPhase);
      if (ud.leftLeg && ud.rightLeg) {
        ud.leftLeg.rotation.x = swing * 0.48;
        ud.rightLeg.rotation.x = -swing * 0.48;
      }
      ud.leftArm.rotation.x = -swing * 0.42;
      ud.rightArm.rotation.x = swing * 0.42;
      if (ud.leftElbow && ud.rightElbow) {
        ud.leftElbow.rotation.x = -0.18 - Math.max(0, -swing) * 0.25;
        ud.rightElbow.rotation.x = -0.18 - Math.max(0, swing) * 0.25;
      }
      item.mesh.position.y = st.y + Math.abs(Math.sin(item.walkPhase)) * 0.05;
    } else {
      const relax = Math.min(1, dt * 8);
      if (ud.leftLeg && ud.rightLeg) {
        ud.leftLeg.rotation.x *= (1 - relax);
        ud.rightLeg.rotation.x *= (1 - relax);
      }
      ud.leftArm.rotation.x *= (1 - relax);
      ud.rightArm.rotation.x = Math.sin(t * 2.8 + item.phase) * 0.16;
      if (ud.leftElbow && ud.rightElbow) {
        ud.leftElbow.rotation.x *= (1 - relax);
        ud.rightElbow.rotation.x *= (1 - relax);
      }
      item.mesh.position.y = st.y + Math.sin(t * 2.6 + item.phase) * 0.025;
    }
    ud.nameTag.lookAt(camera.position);
  });
  if (classroomGroup.visible && currentTeacherNPC) {
    currentTeacherNPC.position.y = 0.22 + Math.sin(t * 2.4) * 0.03;
    currentTeacherNPC.userData.rightArm.rotation.x = -0.45 + Math.sin(t * 3.0) * 0.12;
    currentTeacherNPC.userData.nameTag.lookAt(camera.position);
  }
  if (libraryGroup.visible) {
    libraryBookMeshes.forEach((item, i) => {
      item.group.position.y = 1.95 + Math.sin(t * 2.4 + i * 0.9) * 0.06;
      item.group.rotation.y = Math.sin(t * 1.4 + i) * 0.08;
    });
    if (librarianNPC) {
      librarianNPC.position.y = Math.sin(t * 2.2) * 0.025;
      librarianNPC.userData.rightArm.rotation.x = -0.42 + Math.sin(t * 2.6) * 0.1;
      librarianNPC.userData.nameTag.lookAt(camera.position);
    }
  }

  if (gameState === 'cover') {
    camera.position.set(Math.sin(t * 0.45) * 1.0, 3.2 + Math.sin(t * 0.7) * 0.12, 36.2);
    camera.lookAt(0, 3.3, 21.5);
  } else if (gameState === 'introWalk') {
    stateTimer += dt;
    const gateT = Math.min(stateTimer / 1.15, 1), easedG = 1 - Math.pow(1 - gateT, 3);
    leftGatePivot.rotation.y = Math.PI * 0.52 * easedG;
    rightGatePivot.rotation.y = -Math.PI * 0.52 * easedG;
    const wt = Math.min(stateTimer / 3.4, 1), easedW = wt < 0.5 ? 2 * wt * wt : 1 - Math.pow(-2 * wt + 2, 2) / 2;
    player.z = 34.5 + (12.0 - 34.5) * easedW;
    camera.position.set(0, player.eyeHeight + Math.sin(stateTimer * 8.2) * 0.055 * (1 - wt), player.z);
    camera.rotation.set(0.03, Math.sin(stateTimer * 1.1) * 0.04, 0);
    if (stateTimer >= 3.4) { player.yaw = 0; player.pitch = 0.02; gameState = 'exploring'; }
  } else if (gameState === 'exploring') {
    const turnSpeed = 2.05;
    if (input.left) player.yaw += turnSpeed * dt;
    if (input.right) player.yaw -= turnSpeed * dt;
    const moveSpeed = player.location === 'campus' ? 6.4 : 4.8;
    let moveDir = 0; if (input.forward) moveDir += 1; if (input.backward) moveDir -= 0.72;
    let moved = false;
    if (moveDir !== 0) {
      const dx = -Math.sin(player.yaw) * moveSpeed * moveDir * dt;
      const dz = -Math.cos(player.yaw) * moveSpeed * moveDir * dt;
      if (!isBlocked(player.x + dx, player.z)) { player.x += dx; moved = true; }
      if (!isBlocked(player.x, player.z + dz)) { player.z += dz; moved = true; }
    }
    const targetY = getWalkableHeight(player.x, player.z);
    player.y += (targetY - player.y) * Math.min(1, dt * 10);
    if (player.location === 'campus') {
      const nf = player.y > 2.6 ? 2 : 1;
      if (nf !== player.floor) { player.floor = nf; updateHUD(); }
    }
    camera.position.set(player.x, player.y + player.eyeHeight + (moved ? Math.sin((bobPhase += dt * 10)) * 0.045 : 0), player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);

    activePromptTarget = null;
    if (player.location === 'campus') {
      let nearest = null, minDist = 2.85;
      campusDoors.forEach((d) => {
        const dist = Math.hypot(player.x - d.worldPos.x, player.z - d.worldPos.z, (player.y - d.worldPos.y) * 1.4);
        if (dist < minDist) { nearest = d; minDist = dist; }
      });
      let nearestSt = null, minStDist = 2.6;
      studentNPCs.forEach((item) => {
        if (item.data.location !== 'campus') return;
        const sd = Math.hypot(player.x - item.data.x, player.z - item.data.z, (player.y - item.data.y) * 1.4);
        if (sd < minStDist) { nearestSt = item.data; minStDist = sd; }
      });
      if (nearest) {
        activePromptTarget = { type: 'door', data: nearest };
        hintBox.textContent = `按 E（或點此）進入【${nearest.label}】`;
        hintBox.classList.toggle('interactive', !nearest.isLibrary);
        hintBox.classList.toggle('interactive-library', nearest.isLibrary);
        btnAction.classList.add('ready');
      } else if (nearestSt) {
        activePromptTarget = { type: 'student', data: nearestSt };
        hintBox.textContent = `按 E（或點此）與【${nearestSt.name}】聊天`;
        hintBox.classList.add('interactive'); hintBox.classList.remove('interactive-library');
        btnAction.classList.add('ready');
      } else {
        hintBox.classList.remove('interactive', 'interactive-library'); btnAction.classList.remove('ready');
        hintBox.textContent = player.y > 2.6 ? '2F 陽台走廊：走向中央進入【2F 圖書館】' : 'WASD 移動・拖曳環視・東側樓梯上 2F 圖書館';
      }
    } else if (player.location === 'classroom' && player.activeRoom) {
      const dT = Math.hypot(player.x - teacherInteractPos.x, player.z - teacherInteractPos.z);
      const dE = Math.hypot(player.x - classroomExitPos.x, player.z - classroomExitPos.z);
      if (dT < 2.6) {
        activePromptTarget = { type: 'teacher', data: player.activeRoom };
        hintBox.textContent = `按 E（或點此）與【${player.activeRoom.teacher.name}】對話答題`;
        hintBox.classList.add('interactive'); hintBox.classList.remove('interactive-library'); btnAction.classList.add('ready');
      } else if (dE < 2.0) {
        activePromptTarget = { type: 'exit', data: null };
        hintBox.textContent = '按 E（或點此）離開教室回到校園';
        hintBox.classList.add('interactive'); hintBox.classList.remove('interactive-library'); btnAction.classList.add('ready');
      } else {
        hintBox.classList.remove('interactive', 'interactive-library'); btnAction.classList.remove('ready');
        hintBox.textContent = `往前走到講桌找【${player.activeRoom.teacher.name}】聊天答題`;
      }
    } else if (player.location === 'library') {
      let nb = null, minB = 1.65;
      libraryBookMeshes.forEach((item) => {
        const d = Math.hypot(player.x - item.worldPos.x, player.z - item.worldPos.z);
        if (d < minB) { nb = item; minB = d; }
      });
      const dLibNPC = Math.hypot(player.x - librarianInteractPos.x, player.z - librarianInteractPos.z);
      const dE = Math.hypot(player.x - libraryExitPos.x, player.z - libraryExitPos.z);
      if (nb) {
        activePromptTarget = { type: 'book', data: nb.book };
        hintBox.textContent = `按 E（或點此）翻閱【${nb.book.name}】挑戰較難考古題`;
        hintBox.classList.add('interactive-library'); hintBox.classList.remove('interactive'); btnAction.classList.add('ready');
      } else if (dLibNPC < 2.3) {
        activePromptTarget = { type: 'librarian', data: null };
        hintBox.textContent = '按 E（或點此）與【圖書管理員 許小姐】聊天';
        hintBox.classList.add('interactive-library'); hintBox.classList.remove('interactive'); btnAction.classList.add('ready');
      } else {
        let libSt = null;
        studentNPCs.forEach((item) => {
          if (item.data.location !== 'library') return;
          if (Math.hypot(player.x - item.data.x, player.z - item.data.z) < 2.4) libSt = item.data;
        });
        if (libSt) {
          activePromptTarget = { type: 'student', data: libSt };
          hintBox.textContent = `按 E（或點此）與【${libSt.name}】聊天`;
          hintBox.classList.add('interactive-library'); hintBox.classList.remove('interactive'); btnAction.classList.add('ready');
        } else if (dE < 2.1) {
        activePromptTarget = { type: 'exit', data: null };
          hintBox.textContent = '按 E（或點此）離開圖書館回到 2F 走廊';
          hintBox.classList.add('interactive-library'); hintBox.classList.remove('interactive'); btnAction.classList.add('ready');
        } else {
          hintBox.classList.remove('interactive', 'interactive-library'); btnAction.classList.remove('ready');
          hintBox.textContent = '走到前方書架，挑選國文／英文／數學／自然／社會秘典按 E 作答';
        }
      }
    }
  } else if (gameState === 'enteringDoor' && pendingDoor) {
    stateTimer += dt;
    const p = Math.min(stateTimer / 0.55, 1);
    if (pendingDoor.isLibrary) {
      pendingDoor.pivots[0].rotation.y = Math.PI * 0.55 * p;
      pendingDoor.pivots[1].rotation.y = -Math.PI * 0.55 * p;
    } else pendingDoor.pivots[0].rotation.y = -Math.PI * 0.58 * p;
    player.z -= 1.0 * dt;
    camera.position.set(player.x, player.y + player.eyeHeight, player.z);
    if (stateTimer > 0.35) fadeOverlay.classList.add('active');
    if (stateTimer > 0.78) { if (pendingDoor.isLibrary) enterLibrary(); else enterClassroom(pendingDoor.roomObj); }
  }
  renderer.render(scene, camera);
}
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
animate();
