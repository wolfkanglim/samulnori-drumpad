/* 국악 타악기 패드 24 · 왼쪽 단음 12 + 오른쪽 장단 12 */
const audio = new DrumAudio();

const KEYS = [
  '1', '2', '3', '4', 'q', 'w', 'e', 'r', 'a', 's', 'd', 'f',
  'z', 'x', 'c', 'v', '5', '6', '7', '8', 't', 'y', 'u', 'i'
];
/* 기본은 어두운 파란색 · intensity 0.2, 터치 순간 밝은 파란색(intensity 1)으로 전환 */
const INTENSITY_IDLE = 0.2;
const INTENSITY_ACTIVE = 1;
const PAD_COLOR_IDLE = '#12224d';   /* 기본 어두운 파란색 */
const PAD_COLOR_ACTIVE = '#2f9bff'; /* 눌렀을 때 밝은 파란색 */
const PAD_COUNT = 24;

/* 악기별 연주법 (단음 패드에는 연타/흔들기를 제외한 3종씩 사용) */
const GROUPS = [
  {
    name: '장구',
    sounds: [
      { id: 'jangguHead', name: '머리', color: '#22d3ee' },
      { id: 'jangguTail', name: '꼬리', color: '#38bdf8' },
      { id: 'jangguBoth', name: '동시', color: '#5eead4' },
      { id: 'jangguRoll', name: '연타', color: '#0ea5e9' }
    ]
  },
  {
    name: '북',
    sounds: [
      { id: 'bukStrong', name: '강타', color: '#a78bfa' },
      { id: 'bukSoft', name: '약타', color: '#8b5cf6' },
      { id: 'bukSmall', name: '작은북', color: '#c084fc' },
      { id: 'bukRoll', name: '연타', color: '#7c3aed' }
    ]
  },
  {
    name: '징',
    sounds: [
      { id: 'jingBig', name: '큰울림', color: '#ffd166' },
      { id: 'jingShort', name: '짧음', color: '#ffb84d' },
      { id: 'jingSmall', name: '소징', color: '#ffe08a' },
      { id: 'jingShake', name: '흔들기', color: '#f5a623' }
    ]
  },
  {
    name: '꽹과리',
    sounds: [
      { id: 'gwangHigh', name: '높음', color: '#ff5c7a' },
      { id: 'gwangLow', name: '낮음', color: '#ff7a90' },
      { id: 'gwangMute', name: '막음', color: '#ff4d6d' },
      { id: 'gwangRoll', name: '연타', color: '#ff94a8' }
    ]
  }
];
const SOUNDS = GROUPS.flatMap((g) => g.sounds.map((s) => ({ ...s, group: g.name })));
const SINGLE_SOUNDS = SOUNDS.filter((s) => !/Roll$|Shake$/.test(s.id));
const SOUND_IDS = SOUNDS.map((s) => s.id);

/* 장단 패드 12종: [박자(0~11), 음 ID, 세기] */
const JANGDAN = [
  {
    id: 'gutgeori', name: '굿거리장단', bpm: 96,
    notes: [[0, 'gwangHigh', 1], [6, 'gwangLow', .9], [0, 'jingBig', .9],
      [0, 'jangguHead', 1], [2, 'jangguTail', .8], [4, 'jangguHead', .9],
      [6, 'jangguTail', .8], [8, 'jangguHead', .9], [10, 'jangguBoth', .9], [0, 'bukStrong', .8]]
  },
  {
    id: 'jajinmori', name: '자진모리장단', bpm: 142,
    notes: [[0, 'gwangHigh', 1], [2, 'gwangLow', .8], [4, 'gwangHigh', .9], [6, 'gwangLow', .8],
      [8, 'gwangHigh', .9], [10, 'gwangLow', .8], [11, 'gwangMute', .8],
      [0, 'jangguHead', 1], [1, 'jangguTail', .8], [3, 'jangguHead', .9], [4, 'jangguTail', .8],
      [6, 'jangguHead', 1], [7, 'jangguTail', .8], [8, 'jangguHead', .9], [9, 'jangguTail', .8],
      [0, 'jingBig', .8], [6, 'jingBig', .7]]
  },
  {
    id: 'jungmori', name: '중모리장단', bpm: 84,
    notes: [[0, 'gwangHigh', 1], [3, 'gwangMute', .8], [6, 'gwangLow', .9], [9, 'gwangMute', .8],
      [0, 'jingBig', .8], [0, 'jangguHead', 1], [3, 'jangguTail', .8],
      [6, 'jangguHead', .9], [9, 'jangguTail', .8], [0, 'bukStrong', .8]]
  },
  {
    id: 'jungjungmori', name: '중중모리장단', bpm: 122,
    notes: [[0, 'gwangHigh', 1], [2, 'gwangMute', .8], [4, 'gwangLow', .9], [6, 'gwangHigh', 1],
      [8, 'gwangMute', .8], [10, 'gwangLow', .9],
      [0, 'jangguHead', 1], [2, 'jangguTail', .8], [4, 'jangguHead', .9], [6, 'jangguTail', .8],
      [8, 'jangguHead', .9], [10, 'jangguTail', .8], [0, 'jingSmall', .8]]
  },
  {
    id: 'jinyangjo', name: '진양조장단', bpm: 58,
    notes: [[0, 'gwangHigh', 1], [3, 'jangguTail', .8], [6, 'gwangLow', .9], [9, 'gwangHigh', .9],
      [0, 'jingBig', .9], [0, 'jangguHead', 1], [6, 'jangguHead', .9],
      [3, 'jangguTail', .8], [9, 'jangguTail', .8], [0, 'bukSoft', .8]]
  },
  {
    id: 'semachi', name: '세마치장단', bpm: 108,
    notes: [[0, 'gwangLow', 1], [3, 'gwangMute', .8], [6, 'gwangLow', .9], [9, 'gwangHigh', .9],
      [0, 'jingSmall', .8], [0, 'jangguHead', 1], [2, 'jangguTail', .7],
      [4, 'jangguHead', .9], [6, 'jangguHead', 1], [7, 'jangguTail', .7], [10, 'jangguHead', .9]]
  },
  {
    id: 'hwimori', name: '휘모리장단', bpm: 178,
    notes: [[0, 'gwangRoll', 1], [6, 'gwangRoll', .9], [3, 'gwangHigh', .9], [9, 'gwangLow', .9],
      [11, 'gwangMute', .8], [0, 'jangguRoll', 1], [6, 'jangguRoll', .9],
      [0, 'jingShake', .8], [6, 'jingShake', .8], [0, 'bukStrong', .8], [6, 'bukStrong', .8]]
  },
  {
    id: 'eotmori', name: '엇모리장단', bpm: 110,
    notes: [[0, 'gwangHigh', 1], [3, 'gwangMute', .8], [6, 'gwangLow', .9],
      [0, 'jangguHead', 1], [2, 'jangguTail', .8], [3, 'jangguHead', .9], [5, 'jangguTail', .8],
      [6, 'jangguHead', 1], [8, 'jangguTail', .8], [9, 'jangguHead', .9],
      [0, 'jingBig', .8], [6, 'bukSoft', .8]]
  },
  {
    id: 'dongsalpuri', name: '동살풀이장단', bpm: 76,
    notes: [[0, 'gwangHigh', 1], [6, 'gwangLow', .9], [0, 'jingSmall', .8], [6, 'jingBig', .8],
      [2, 'jangguTail', .8], [3, 'jangguHead', .9], [5, 'jangguTail', .8], [6, 'jangguHead', 1],
      [9, 'jangguTail', .8], [0, 'bukSoft', .8]]
  },
  {
    id: 'salpuri', name: '살풀이장단', bpm: 88,
    notes: [[0, 'gwangLow', 1], [4, 'gwangMute', .8], [8, 'gwangHigh', .9],
      [0, 'jingSmall', .8], [6, 'jingShort', .8], [0, 'jangguHead', 1], [2, 'jangguTail', .8],
      [4, 'jangguHead', .9], [6, 'jangguTail', .8], [8, 'jangguBoth', .9], [10, 'jangguTail', .8],
      [0, 'bukSoft', .8]]
  },
  {
    id: 'chilSemachi', name: '칠세마치장단', bpm: 120,
    notes: [[0, 'gwangLow', 1], [3, 'gwangHigh', .9], [6, 'gwangMute', .8], [9, 'gwangHigh', .9],
      [0, 'jingSmall', .8], [0, 'jangguHead', 1], [1, 'jangguTail', .7], [3, 'jangguHead', .9],
      [4, 'jangguTail', .7], [6, 'jangguHead', 1], [7, 'jangguTail', .7], [9, 'jangguHead', .9],
      [6, 'bukSmall', .8]]
  },
  {
    id: 'fastGutgeori', name: '빠른굿거리장단', bpm: 132,
    notes: [[0, 'gwangHigh', 1], [6, 'gwangLow', .9], [9, 'gwangMute', .8], [0, 'jingBig', .8],
      [0, 'jangguHead', 1], [2, 'jangguTail', .8], [4, 'jangguHead', .9], [6, 'jangguTail', .8],
      [8, 'jangguHead', .9], [10, 'jangguBoth', .9], [0, 'bukStrong', .8], [6, 'bukSmall', .7]]
  }
];

/* 장단 1 사이클 = 4박자 · 패턴의 12구간(0~11)을 4박자에 균등하게 배치(1구간 = 1/3박) */
const BEATS_PER_CYCLE = 4;
const JANGDAN_STEPS = 12;

/* 4박자 한 사이클의 길이와 구간 길이(초)를 현재 BPM으로 계산 */
function jangdanTiming() {
  const cycleDur = (60 / state.bpm) * BEATS_PER_CYCLE;
  return { cycleDur, stepDur: cycleDur / JANGDAN_STEPS };
}

const STORAGE_KEY = 'drumPad24.v1';

const state = {
  pads: [],
  volume: 75,
  fx: { reverb: false, delay: false, amount: 40 },
  bpm: 96,
  editing: false,
  editPad: null,
  rec: { recording: false, data: [], start: 0, timer: null, playing: false, loop: false, timers: [] },
  metro: { on: false, step: 0, nextTime: 0, timer: null },
  jangdan: { timers: [], playing: -1, timer: null }
};

const $ = (id) => document.getElementById(id);
const els = {
  app: document.querySelector('.app'),
  pads: $('pads'), volume: $('volume'), volumeValue: $('volumeValue'),
  bpm: $('bpm'), bpmValue: $('bpmValue'), metroBtn: $('metroBtn'),
  reverbBtn: $('reverbBtn'), delayBtn: $('delayBtn'), fxAmount: $('fxAmount'),
  recBtn: $('recBtn'), playRecBtn: $('playRecBtn'), loopBtn: $('loopBtn'),
  clearRecBtn: $('clearRecBtn'), recStatus: $('recStatus'),
  editBtn: $('editBtn'), resetBtn: $('resetBtn'),
  modal: $('editModal'), editTitle: $('editTitle'), editClose: $('editClose'),
  padLabel: $('padLabel'), soundField: $('soundField'), jangdanField: $('jangdanField'),
  padSound: $('padSound'), padJangdan: $('padJangdan'), colorNote: $('colorNote'),
  uploadField: $('uploadField'), padFile: $('padFile'), removeSample: $('removeSample'),
  fileNote: $('fileNote'), padPreview: $('padPreview'), padSave: $('padSave'),
  toast: $('toast')
};

const padTimers = new Array(PAD_COUNT).fill(null);
const flashUntil = new Array(PAD_COUNT).fill(0);

function defaultPads() {
  const pads = SINGLE_SOUNDS.map((s) => ({
    kind: 'sound', id: s.id, label: s.name, group: s.group,
    color: PAD_COLOR_ACTIVE, custom: false
  }));
  JANGDAN.forEach((p) => pads.push({
    kind: 'jangdan', presetId: p.id, label: p.name.replace('장단', ''),
    group: '장단', color: PAD_COLOR_ACTIVE
  }));
  return pads;
}

function presetById(id) { return JANGDAN.find((p) => p.id === id) || JANGDAN[0]; }
function soundById(id) { return SOUNDS.find((s) => s.id === id); }

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      pads: state.pads, volume: state.volume, fx: state.fx, bpm: state.bpm
    }));
  } catch (e) { /* 저장 공간 부족 등은 무시 */ }
}

function load() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (e) { saved = null; }
  state.pads = defaultPads();
  if (!saved) return;

  if (Array.isArray(saved.pads)) {
    saved.pads.slice(0, PAD_COUNT).forEach((p, i) => {
      const def = state.pads[i];
      if (!p || p.kind !== def.kind) return;
      const label = typeof p.label === 'string' ? p.label : def.label;
      if (def.kind === 'sound') {
        if (!SOUND_IDS.includes(p.id) && !(p.custom && audio.hasSample(p.id))) return;
        state.pads[i] = {
          kind: 'sound', id: p.id, label, group: p.group || def.group,
          color: PAD_COLOR_ACTIVE, custom: !!p.custom
        };
      } else {
        if (!JANGDAN.some((j) => j.id === p.presetId)) return;
        state.pads[i] = { kind: 'jangdan', presetId: p.presetId, label, group: '장단', color: PAD_COLOR_ACTIVE };
      }
    });
  }
  state.volume = Number.isFinite(saved.volume) ? saved.volume : 75;
  if (saved.fx) state.fx = {
    reverb: !!saved.fx.reverb, delay: !!saved.fx.delay,
    amount: Number.isFinite(saved.fx.amount) ? saved.fx.amount : 40
  };
  state.bpm = Number.isFinite(saved.bpm) ? Math.max(40, Math.min(240, saved.bpm)) : 96;
}

let toastTimer = null;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 1900);
}

/* ---------- 화면 크기 대응: 패드·버튼 배치는 고정, 글씨만 방향에 맞게 정렬 ---------- */
/* 화면 방향·크기와 무관하게 항상 4열 × 6행 (왼쪽 단음 12개 · 오른쪽 장단 12개) */
function padGridPosition(i) {
  return { col: Math.floor(i / 6) + 1, row: (i % 6) + 1 };
}

/* 앱 전체를 균등하게 축소해 화면에 맞춤 · 패드/버튼의 상대 위치와 크기는 그대로 */
function fitToScreen() {
  const app = els.app;
  if (!app) return;
  const bodyStyle = getComputedStyle(document.body);
  const padX = parseFloat(bodyStyle.paddingLeft) + parseFloat(bodyStyle.paddingRight);
  const padY = parseFloat(bodyStyle.paddingTop) + parseFloat(bodyStyle.paddingBottom);
  const w = app.offsetWidth;
  const h = app.offsetHeight;
  if (!w || !h) return;
  const availW = document.documentElement.clientWidth - padX;
  const availH = document.documentElement.clientHeight - padY;
  const scale = Math.min(1, availW / w, availH / h);
  app.style.transform = `scale(${Math.max(0.25, scale)})`;
}

/* 가로 방향의 작은 화면에서는 패드·버튼은 그대로 두고 라벨 글씨만 90° 회전 */
function updateTextRotation() {
  const landscape = window.innerWidth > window.innerHeight;
  const smallScreen = window.innerWidth <= 900;
  document.documentElement.classList.toggle('text-rotated', landscape && smallScreen);
}

function updateViewport() {
  updateTextRotation();
  requestAnimationFrame(fitToScreen);
}

/* ---------- 패드 렌더 ---------- */
function padEl(index) { return els.pads.querySelector(`.pad[data-index="${index}"]`); }

function renderPads() {
  els.pads.innerHTML = '';
  state.pads.forEach((cfg, i) => {
    const pad = document.createElement('button');
    const isJangdan = cfg.kind === 'jangdan';
    pad.className = 'pad' + (isJangdan ? ' jangdan-pad' : '');
    pad.type = 'button';
    pad.dataset.index = i;
    pad.style.setProperty('--pad-color', PAD_COLOR_ACTIVE);
    pad.style.setProperty('--pad-color-idle', PAD_COLOR_IDLE);
    pad.style.setProperty('--intensity', String(INTENSITY_IDLE));
    const pos = padGridPosition(i);
    pad.style.gridColumn = String(pos.col);
    pad.style.gridRow = String(pos.row);
    pad.setAttribute('aria-label', `${i + 1}번 패드 ${isJangdan ? presetById(cfg.presetId).name : cfg.group + ' ' + cfg.label}`);

    const group = document.createElement('span');
    group.className = 'pad-group';
    group.textContent = isJangdan ? '장단' : cfg.group;
    const key = document.createElement('span');
    key.className = 'pad-key';
    key.textContent = KEYS[i].toUpperCase();
    const label = document.createElement('span');
    label.className = 'pad-label';
    label.textContent = cfg.label;
    const num = document.createElement('span');
    num.className = 'pad-num';
    num.textContent = String(i + 1).padStart(2, '0');
    pad.append(group, key, label, num);

    if (isJangdan) {
      const sub = document.createElement('span');
      sub.className = 'pad-sub';
      sub.textContent = `♩${state.bpm}`;
      pad.appendChild(sub);
    }
    els.pads.appendChild(pad);
  });
  requestAnimationFrame(fitToScreen);
}

function setIntensity(pad, value) {
  pad?.style.setProperty('--intensity', String(value));
}

/* 기본 어두운 파란색 · intensity 0.2로 복귀 */
function clearFlash(index) {
  const pad = padEl(index);
  clearTimeout(padTimers[index]);
  padTimers[index] = null;
  flashUntil[index] = 0;
  pad?.classList.remove('active');
  setIntensity(pad, INTENSITY_IDLE);
}

/* 터치 순간 intensity 1로 전환, 음원이 지속되는 동안 유지 후 기본값으로 복귀 */
function flashPad(index, durationMs = 130) {
  const pad = padEl(index);
  if (!pad) return;
  const now = performance.now();
  const next = Number.isFinite(durationMs) ? now + Math.max(60, durationMs) : Infinity;
  flashUntil[index] = Math.max(flashUntil[index], next);
  pad.classList.add('active');
  setIntensity(pad, INTENSITY_ACTIVE);
  clearTimeout(padTimers[index]);
  padTimers[index] = null;
  /* 장단 패드는 무한 유지: 타이머 없이 다음 장단이 켜질 때까지 유지 */
  if (!Number.isFinite(flashUntil[index])) return;
  padTimers[index] = setTimeout(() => {
    pad.classList.remove('active');
    setIntensity(pad, INTENSITY_IDLE);
    padTimers[index] = null;
    flashUntil[index] = 0;
  }, flashUntil[index] - now);
}

function soundPadIndex(id) {
  return state.pads.findIndex((p) => p.kind === 'sound' && p.id === id);
}

/* ---------- 장단 재생: 4박자 사이클을 오디오 시간 기준으로 이어 붙여 무한 루프 ---------- */
let tempoRestartTimer = null;

function stopJangdan() {
  state.jangdan.timers.forEach(clearTimeout);
  state.jangdan.timers = [];
  clearTimeout(state.jangdan.timer);
  state.jangdan.timer = null;
  clearTimeout(tempoRestartTimer);
  state.jangdan.playing = -1;
  /* 이전 장단 패드를 기본 어두운 파란색 · intensity 0.2로 복귀 */
  state.pads.forEach((cfg, i) => { if (cfg.kind === 'jangdan') clearFlash(i); });
}

/* startAt(오디오 시간)이 지정되면 그 시점을 4박자 사이클의 시작으로 사용 */
function runJangdanCycle(preset, padIndex = -1, loop = false, startAt = null) {
  audio.resume();
  const { cycleDur, stepDur } = jangdanTiming();
  const start = Number.isFinite(startAt) ? startAt : audio.now + 0.05;

  preset.notes.forEach(([step, id, velocity = 0.9]) => {
    const when = start + step * stepDur;
    audio.trigger(id, when, velocity);
    const dur = audio.durationOf(id);
    const target = soundPadIndex(id);
    if (target < 0) return;
    const delay = Math.max(0, (when - audio.now) * 1000);
    const timer = setTimeout(() => {
      flashPad(target, dur * 1000);
      const i = state.jangdan.timers.indexOf(timer);
      if (i >= 0) state.jangdan.timers.splice(i, 1);
    }, delay);
    state.jangdan.timers.push(timer);
  });

  if (!loop || padIndex < 0) return;
  /* 징·북의 울림 길이와 무관하게 정확히 4박자 뒤에 다음 사이클 시작 */
  const nextStart = start + cycleDur;
  /* 타이머 지연으로 음이 밀리지 않도록 시작 직전에 다음 사이클을 미리 예약 */
  const lead = 0.12;
  const delay = Math.max(0, (nextStart - audio.now - lead) * 1000);
  state.jangdan.timer = setTimeout(() => {
    if (state.jangdan.playing === padIndex) runJangdanCycle(preset, padIndex, true, nextStart);
  }, delay);
}

function previewJangdan(preset) { runJangdanCycle(preset); }

function playJangdan(index) {
  stopJangdan();
  const cfg = state.pads[index];
  state.jangdan.playing = index;
  /* 울리는 동안 intensity 1 유지, 다른 장단이 켜질 때까지 무한 */
  flashPad(index, Infinity);
  runJangdanCycle(presetById(cfg.presetId), index, true);
}

/* 속도 변경 시 4박자 길이를 다시 계산해 다음 루프부터 어긋남 없이 이어감 */
function restartJangdanForTempo() {
  const idx = state.jangdan.playing;
  if (idx < 0) return;
  clearTimeout(tempoRestartTimer);
  tempoRestartTimer = setTimeout(() => {
    if (state.jangdan.playing === idx) playJangdan(idx);
  }, 150);
}

/* ---------- 패드 트리거 ---------- */
function triggerPad(index) {
  const cfg = state.pads[index];
  if (!cfg) return;
  audio.resume();

  if (cfg.kind === 'jangdan') {
    if (state.jangdan.playing === index) {
      /* 재생 중인 장단 패드를 다시 누르면 정지 */
      stopJangdan();
    } else {
      playJangdan(index);
      recordHit(cfg.presetId, index, 'jangdan');
    }
  } else {
    const duration = audio.durationOf(cfg.id);
    audio.trigger(cfg.id, 0, 1);
    flashPad(index, duration * 1000 + 40);
    recordHit(cfg.id, index, 'sound');
  }
  if (navigator.vibrate) navigator.vibrate(12);
}

/* ---------- 메트로놈 ---------- */
function toggleMetro() {
  state.metro.on = !state.metro.on;
  els.metroBtn.setAttribute('aria-pressed', String(state.metro.on));
  if (state.metro.on) {
    audio.resume();
    state.metro.step = 0;
    state.metro.nextTime = audio.now + 0.06;
    clearInterval(state.metro.timer);
    state.metro.timer = setInterval(scheduleMetro, 25);
    toast('메트로놈 켜짐');
  } else {
    clearInterval(state.metro.timer);
    state.metro.timer = null;
  }
}

function scheduleMetro() {
  const stepDur = 60 / state.bpm;
  while (state.metro.nextTime < audio.now + 0.12) {
    audio.playClick(state.metro.nextTime, state.metro.step % 4 === 0);
    state.metro.nextTime += stepDur;
    state.metro.step = (state.metro.step + 1) % 4;
  }
}

/* ---------- 녹음 ---------- */
function recordHit(id, index, kind) {
  if (!state.rec.recording) return;
  state.rec.data.push({ t: performance.now() - state.rec.start, id, index, kind });
}

function toggleRecording() {
  if (!state.rec.recording) {
    stopPlayback();
    audio.resume();
    state.rec.recording = true;
    state.rec.data = [];
    state.rec.start = performance.now();
    els.recBtn.setAttribute('aria-pressed', 'true');
    els.playRecBtn.disabled = true;
    state.rec.timer = setInterval(() => {
      els.recStatus.textContent = `녹음 중 ${((performance.now() - state.rec.start) / 1000).toFixed(1)}s`;
    }, 100);
  } else {
    state.rec.recording = false;
    clearInterval(state.rec.timer);
    els.recBtn.setAttribute('aria-pressed', 'false');
    els.playRecBtn.disabled = state.rec.data.length === 0;
    els.recStatus.textContent = state.rec.data.length ? `${state.rec.data.length}개 음 저장됨` : '녹음 없음';
    toast('녹음이 저장되었습니다');
  }
}

function stopPlayback() {
  state.rec.timers.forEach(clearTimeout);
  state.rec.timers = [];
  state.rec.playing = false;
  stopJangdan();
  els.playRecBtn.textContent = '▶ 연주';
}

function togglePlayback() {
  if (state.rec.playing) { stopPlayback(); return; }
  if (!state.rec.data.length) return;
  audio.resume();
  stopJangdan();
  state.rec.playing = true;
  els.playRecBtn.textContent = '■ 정지';
  const last = state.rec.data[state.rec.data.length - 1].t;

  const run = () => {
    state.rec.data.forEach((n) => {
      state.rec.timers.push(setTimeout(() => {
        if (n.kind === 'jangdan') {
          const idx = state.pads.findIndex((p) => p.kind === 'jangdan' && p.presetId === n.id);
          playJangdan(idx >= 0 ? idx : n.index);
        } else {
          const idx = soundPadIndex(n.id);
          audio.trigger(n.id, 0, 1);
          flashPad(idx >= 0 ? idx : n.index, audio.durationOf(n.id) * 1000 + 40);
        }
      }, n.t));
    });
    state.rec.timers.push(setTimeout(() => {
      if (state.rec.loop && state.rec.playing) run();
      else stopPlayback();
    }, last + 300));
  };
  run();
}

/* ---------- 편집 모달 ---------- */
function buildSoundOptions(select, selected) {
  select.innerHTML = '';
  GROUPS.forEach((g) => {
    const og = document.createElement('optgroup');
    og.label = g.name;
    g.sounds.forEach((s) => og.appendChild(new Option(s.name, s.id)));
    select.appendChild(og);
  });
  if (audio.samples.size) {
    const og = document.createElement('optgroup');
    og.label = '업로드 음원';
    audio.samples.forEach((_, key) => og.appendChild(new Option(`내 음원 · ${key.replace('custom-', '')}`, key)));
    select.appendChild(og);
  }
  select.value = selected || SOUNDS[0].id;
}

function buildJangdanOptions(select, selected) {
  select.innerHTML = '';
  JANGDAN.forEach((p) => select.appendChild(new Option(p.name.replace('장단', ''), p.id)));
  select.value = selected || JANGDAN[0].id;
}

function openEditor(index) {
  const cfg = state.pads[index];
  if (!cfg) return;
  state.editPad = index;
  const isJangdan = cfg.kind === 'jangdan';
  els.editTitle.textContent = `${index + 1}번 패드 편집 (${isJangdan ? '장단' : cfg.group})`;
  els.padLabel.value = cfg.label;
  els.soundField.hidden = isJangdan;
  els.jangdanField.hidden = !isJangdan;
  els.uploadField.hidden = isJangdan;
  if (isJangdan) {
    buildJangdanOptions(els.padJangdan, cfg.presetId);
  } else {
    buildSoundOptions(els.padSound, cfg.id);
    els.removeSample.hidden = !(cfg.custom && audio.hasSample(cfg.id));
    els.fileNote.textContent = cfg.custom ? '업로드 음원이 배정되어 있습니다.' : '선택한 음원은 이 패드에 배정됩니다.';
    els.padFile.value = '';
  }
  els.colorNote.textContent = '기본은 어두운 파란색, 터치하면 밝은 파란색으로 켜집니다.';
  els.modal.hidden = false;
  els.padLabel.focus();
}

function closeEditor() {
  els.modal.hidden = true;
  state.editPad = null;
}

function sampleUsedElsewhere(key) {
  return state.pads.some((p) => p.kind === 'sound' && p.id === key);
}

/* ---------- 이벤트 연결 ---------- */
els.pads.addEventListener('pointerdown', (e) => {
  const pad = e.target.closest('.pad');
  if (!pad) return;
  e.preventDefault();
  const idx = Number(pad.dataset.index);
  if (state.editing) { openEditor(idx); return; }
  try { pad.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
  triggerPad(idx);
});
els.pads.addEventListener('contextmenu', (e) => { if (e.target.closest('.pad')) e.preventDefault(); });

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!els.modal.hidden) closeEditor();
    return;
  }
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
  if (!els.modal.hidden) return;
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
  const idx = KEYS.indexOf(e.key.toLowerCase());
  if (idx < 0) return;
  e.preventDefault();
  triggerPad(idx);
});

els.volume.addEventListener('input', () => {
  state.volume = Number(els.volume.value);
  els.volumeValue.textContent = state.volume;
  audio.setVolume(state.volume / 100);
  save();
});
els.fxAmount.addEventListener('input', () => {
  state.fx.amount = Number(els.fxAmount.value);
  audio.setEffects({ amount: state.fx.amount / 100 });
  save();
});
['reverb', 'delay'].forEach((fx) => {
  const btn = fx === 'reverb' ? els.reverbBtn : els.delayBtn;
  btn.addEventListener('click', () => {
    state.fx[fx] = !state.fx[fx];
    btn.setAttribute('aria-pressed', String(state.fx[fx]));
    audio.setEffects({ [fx]: state.fx[fx] });
    save();
  });
});
els.bpm.addEventListener('input', () => {
  state.bpm = Number(els.bpm.value);
  els.bpmValue.textContent = state.bpm;
  els.pads.querySelectorAll('.pad-sub').forEach((el) => { el.textContent = `♩${state.bpm}`; });
  restartJangdanForTempo();
  save();
});

window.addEventListener('resize', updateViewport);
window.addEventListener('orientationchange', () => {
  updateViewport();
  setTimeout(updateViewport, 150);
});

els.metroBtn.addEventListener('click', toggleMetro);
els.recBtn.addEventListener('click', toggleRecording);
els.playRecBtn.addEventListener('click', togglePlayback);
els.clearRecBtn.addEventListener('click', () => {
  stopPlayback();
  state.rec.data = [];
  els.playRecBtn.disabled = true;
  els.recStatus.textContent = '준비';
  toast('녹음 기록을 지웠습니다');
});
els.loopBtn.addEventListener('click', () => {
  state.rec.loop = !state.rec.loop;
  els.loopBtn.setAttribute('aria-pressed', String(state.rec.loop));
});

els.editBtn.addEventListener('click', () => {
  state.editing = !state.editing;
  els.pads.classList.toggle('editing', state.editing);
  els.editBtn.setAttribute('aria-pressed', String(state.editing));
  toast(state.editing ? '편집할 패드를 누르세요' : '연주 모드로 돌아왔습니다');
});

els.resetBtn.addEventListener('click', () => {
  if (!confirm('모든 패드, 녹음, 설정을 초기화할까요?')) return;
  stopJangdan();
  stopPlayback();
  for (let i = 0; i < PAD_COUNT; i++) clearFlash(i);
  clearInterval(state.rec.timer);
  clearInterval(state.metro.timer);
  state.rec = { recording: false, data: [], start: 0, timer: null, playing: false, loop: false, timers: [] };
  state.metro = { on: false, step: 0, nextTime: 0, timer: null };
  audio.samples.clear();
  state.pads = defaultPads();
  state.volume = 75;
  state.fx = { reverb: false, delay: false, amount: 40 };
  state.bpm = 96;
  state.editing = false;
  localStorage.removeItem(STORAGE_KEY);
  applyStateToUI();
  toast('초기화되었습니다');
});

/* 패드 편집 모달 이벤트 */
els.editClose.addEventListener('click', closeEditor);
els.modal.querySelector('.modal-backdrop').addEventListener('click', closeEditor);
els.padSound.addEventListener('change', () => {
  audio.trigger(els.padSound.value, 0, 1);
  els.removeSample.hidden = !(audio.hasSample(els.padSound.value) && state.pads[state.editPad]?.custom);
});
els.padJangdan.addEventListener('change', () => previewJangdan(presetById(els.padJangdan.value)));
els.padPreview.addEventListener('click', () => {
  if (els.jangdanField.hidden) audio.trigger(els.padSound.value, 0, 1);
  else previewJangdan(presetById(els.padJangdan.value));
});
els.padFile.addEventListener('change', async () => {
  const file = els.padFile.files?.[0];
  if (!file) return;
  try {
    const key = `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    await audio.loadSample(key, await file.arrayBuffer());
    buildSoundOptions(els.padSound, key);
    els.padLabel.value = file.name.replace(/\.[^.]+$/, '').slice(0, 16);
    els.removeSample.hidden = false;
    els.fileNote.textContent = `"${file.name}" 음원이 배정됩니다. 저장 후 사용할 수 있습니다.`;
    audio.trigger(key, 0, 1);
  } catch (err) {
    toast('음원을 읽을 수 없습니다. 다른 파일을 선택해 주세요.');
  }
});
els.removeSample.addEventListener('click', () => {
  const cfg = state.pads[state.editPad];
  if (!cfg?.custom) return;
  const key = cfg.id;
  const def = defaultPads()[state.editPad];
  cfg.id = def.id;
  cfg.label = def.label;
  cfg.group = def.group;
  cfg.color = def.color;
  cfg.custom = false;
  if (!sampleUsedElsewhere(key)) audio.removeSample(key);
  buildSoundOptions(els.padSound, cfg.id);
  els.padLabel.value = cfg.label;
  els.removeSample.hidden = true;
  els.fileNote.textContent = '업로드 음원이 제거되었습니다.';
});
els.padSave.addEventListener('click', () => {
  const cfg = state.pads[state.editPad];
  if (!cfg) return;
  const label = els.padLabel.value.trim() || '패드';
  if (cfg.kind === 'jangdan') {
    const preset = presetById(els.padJangdan.value);
    cfg.presetId = preset.id;
    cfg.label = label;
  } else {
    const id = els.padSound.value;
    const def = soundById(id);
    cfg.id = id;
    cfg.custom = audio.hasSample(id);
    cfg.label = label;
    cfg.group = def ? def.group : '내 음원';
  }
  cfg.color = PAD_COLOR_ACTIVE;
  renderPads();
  save();
  closeEditor();
  toast('패드가 저장되었습니다');
});

function applyStateToUI() {
  els.volume.value = state.volume;
  els.volumeValue.textContent = state.volume;
  audio.setVolume(state.volume / 100);
  els.fxAmount.value = state.fx.amount;
  audio.setEffects({ reverb: state.fx.reverb, delay: state.fx.delay, amount: state.fx.amount / 100 });
  els.reverbBtn.setAttribute('aria-pressed', String(state.fx.reverb));
  els.delayBtn.setAttribute('aria-pressed', String(state.fx.delay));
  els.bpm.value = state.bpm;
  els.bpmValue.textContent = state.bpm;
  els.recBtn.setAttribute('aria-pressed', 'false');
  els.playRecBtn.disabled = true;
  els.metroBtn.setAttribute('aria-pressed', 'false');
  els.loopBtn.setAttribute('aria-pressed', 'false');
  els.editBtn.setAttribute('aria-pressed', 'false');
  els.pads.classList.remove('editing');
  renderPads();
  updateViewport();
}

load();
applyStateToUI();
