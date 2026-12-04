// Sound cues for the interactive toys. Off by default; the visitor turns it on with the
// speaker button in the nav, and the choice is remembered on this device.
//
//   import { sound } from '../../core/sound.js';
//   sound.play('call-ring');                 // one-shot
//   const s = sound.loop('tune-static');     // looping; s.stop() / s.volume(0.3)
//   sound.preload(['call-ring', 'call-pickup']);
//
// Files live at /audio/<name>.mp3 and are listed in /audio/manifest.json
// ({ "call-ring": { "file": "call-ring.mp3" }, ... }). Until that manifest exists every
// call is a silent no-op and the speaker button stays hidden, so scenes can wire their
// cues now and the audio simply starts working when the files arrive.

let list = null;          // name -> { file }
let ready = null;         // Promise
let ctx = null;           // AudioContext, created on the first user gesture
const buffers = new Map();
const playing = new Set();  // live handles, so turning sound off silences them
const KEY = 'saransh.sound';
let enabled = false;
try { enabled = localStorage.getItem(KEY) === 'on'; } catch { /* private mode */ }

function load() {
  ready ??= fetch('/audio/manifest.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((m) => { list = m || {}; return list; });
  return ready;
}

function audioCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

async function buffer(name) {
  await load();
  const item = list[name];
  if (!item) return null;
  if (!buffers.has(name)) {
    buffers.set(name, fetch(`/audio/${item.file}`)
      .then((r) => r.arrayBuffer())
      .then((b) => audioCtx()?.decodeAudioData(b))
      .catch(() => null));
  }
  return buffers.get(name);
}

function start(name, { volume = 1, loop = false } = {}) {
  const handle = { stopped: false, node: null, gain: null, stop() {}, volume() {} };
  if (!enabled) return handle;
  buffer(name).then((buf) => {
    const ac = audioCtx();
    if (!buf || !ac || handle.stopped || !enabled) return;
    const src = ac.createBufferSource();
    const gain = ac.createGain();
    gain.gain.value = volume;
    src.buffer = buf; src.loop = loop;
    src.connect(gain).connect(ac.destination);
    src.start();
    handle.node = src; handle.gain = gain;
    playing.add(handle);
    src.onended = () => playing.delete(handle);
  });
  handle.stop = () => { handle.stopped = true; try { handle.node?.stop(); } catch { /* already stopped */ } playing.delete(handle); };
  handle.volume = (v) => { if (handle.gain) handle.gain.gain.value = v; };
  return handle;
}

export const sound = {
  /** Play a one-shot cue. Returns a handle with stop(). Silent if sound is off or the file is missing. */
  play: (name, opts) => start(name, opts),
  /** Start a looping cue. Returns a handle with stop() and volume(v). */
  loop: (name, opts) => start(name, { ...opts, loop: true }),
  /** Fetch and decode cues ahead of time (only when sound is on). */
  preload(names) { if (enabled) names.forEach((n) => buffer(n)); },
  get enabled() { return enabled; },
  setEnabled(on) {
    enabled = !!on;
    try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch { /* private mode */ }
    if (enabled) audioCtx();
    else for (const h of [...playing]) h.stop();
    dispatchEvent(new CustomEvent('sound:change', { detail: { enabled } }));
  },
  /** Resolves to true when at least one cue exists. */
  async available() { await load(); return Object.keys(list).length > 0; },
};

/** Wire the nav's speaker button ([data-sound-btn]); it appears only once audio exists. */
export async function createSoundToggle() {
  const btn = document.querySelector('[data-sound-btn]');
  if (!btn) return;
  if (!(await sound.available())) { btn.hidden = true; return; }
  const sync = () => {
    btn.setAttribute('aria-pressed', String(sound.enabled));
    btn.classList.toggle('is-on', sound.enabled);
    btn.setAttribute('aria-label', sound.enabled ? 'Sound on: turn it off' : 'Sound off: turn it on');
  };
  btn.hidden = false;
  sync();
  btn.addEventListener('click', () => { sound.setEnabled(!sound.enabled); sync(); });
}
