const TRACKS = [
  { title: "It's On Me (Booth Cut)", bpm: 92, key: "F Minor", note: "Heavy sub bounce + crisp snare pocket", root: 87.31 },
  { title: "Steady Smokin' (Tour Cut)", bpm: 86, key: "C Minor", note: "Dusty late-night highway tempo", root: 65.41 },
  { title: "Heavy Devil (Hallway Cut)", bpm: 138, key: "D Minor", note: "Half-time industrial trap energy", root: 73.42 },
  { title: "Fruits Of Labor (Signal Cut)", bpm: 96, key: "G Minor", note: "Warm chords + uplifting finale pulse", root: 98.00 }
];

const LYRICS = [
  {
    line: "\"I burn my bridges 'fore I cross 'em — now I build steel ones instead.\"",
    meta: "Track: Signal Cut · 96 BPM · G Minor — Written during the shift from old survival habits to building real structure."
  },
  {
    line: "\"Passenger seat of my own mind for fifteen years, now I'm back at the wheel.\"",
    meta: "Track: Booth Cut · 92 BPM · F Minor — One-take verse recorded right after stepping back into the studio sober."
  },
  {
    line: "\"Nobody gives a damn what you got to say until you live every bar out loud.\"",
    meta: "Track: Tour Cut · 86 BPM · C Minor — Inspired by late-night van drives across Western Canada."
  }
];

let currentTrack = 0;
let isPlaying = false;
let audioCtx = null;
let stepTimer = null;
let stepIdx = 0;
const foundStickers = new Set();

function goRoom(id) {
  document.querySelectorAll(".room").forEach(r => r.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  const room = document.getElementById(id);
  const btn = document.querySelector(`.nav-btn[data-room="${id}"]`);
  if (room) room.classList.add("active");
  if (btn) btn.classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => goRoom(btn.dataset.room));
});

// Keyboard shortcuts 1-8
document.addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  if (e.key >= "1" && e.key <= "8") goRoom("r" + e.key);
});

// Render Visualizer Bars
const viz = document.getElementById("viz");
for (let i = 0; i < 24; i++) {
  const b = document.createElement("div");
  b.className = "bar";
  viz.appendChild(b);
}
const bars = [...viz.querySelectorAll(".bar")];

function renderTracks() {
  const list = document.getElementById("trackList");
  list.innerHTML = TRACKS.map((t, i) => `
    <div class="track-row ${i === currentTrack ? "active" : ""}" onclick="playTrack(${i})">
      <div>
        <strong>${t.title}</strong>
        <div style="font-size:0.8rem;color:var(--muted)">${t.bpm} BPM · ${t.key} · ${t.note}</div>
      </div>
      <span style="color:var(--amber);font-weight:800">${i === currentTrack && isPlaying ? "PLAYING" : "LOAD"}</span>
    </div>
  `).join("");
  const cur = TRACKS[currentTrack];
  document.getElementById("dockTitle").textContent = cur.title;
  document.getElementById("dockSub").textContent = `Room 02 · ${cur.bpm} BPM · ${cur.key}`;
  document.getElementById("deckLabel").textContent = isPlaying ? `PLAYING · ${cur.bpm} BPM` : `READY · ${cur.key}`;
  document.getElementById("deckSub").textContent = cur.title;
}

function playStep() {
  if (!audioCtx) return;
  const t = TRACKS[currentTrack];
  const now = audioCtx.currentTime;
  const beat = stepIdx % 8;

  // Kick on 0, 3, 4
  if (beat === 0 || beat === 3 || beat === 4) {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
    g.gain.setValueAtTime(0.35, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.17);
  }
  // Snare snap on 2, 6
  if (beat === 2 || beat === 6) {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.08);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.1);
  }
  // Warm chord pulse on 0
  if (beat === 0 || beat === 4) {
    [1, 1.189, 1.498].forEach(mult => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(t.root * mult, now);
      g.gain.setValueAtTime(0.035, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(g).connect(audioCtx.destination);
      osc.start(now); osc.stop(now + 0.45);
    });
  }

  bars.forEach((b, idx) => {
    const h = (beat === 0 || beat === 2 || beat === 6)
      ? 30 + Math.random() * 68
      : 15 + Math.random() * 45;
    b.style.height = `${Math.round(h)}%`;
  });
  stepIdx++;
}

function togglePlay(forceOn) {
  isPlaying = forceOn !== undefined ? forceOn : !isPlaying;
  const deck = document.getElementById("cassetteDeck");
  const playBtn = document.getElementById("playBtn");
  if (isPlaying) {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    clearInterval(stepTimer);
    const stepMs = (60 / TRACKS[currentTrack].bpm / 2) * 1000;
    playStep();
    stepTimer = setInterval(playStep, stepMs);
    deck.classList.add("playing");
    playBtn.textContent = "Pause";
  } else {
    clearInterval(stepTimer);
    deck.classList.remove("playing");
    playBtn.textContent = "Play";
    bars.forEach(b => (b.style.height = "14%"));
  }
  renderTracks();
}

function playTrack(idx) {
  currentTrack = idx;
  togglePlay(true);
}
function nextTrack() { playTrack((currentTrack + 1) % TRACKS.length); }
function prevTrack() { playTrack((currentTrack - 1 + TRACKS.length) % TRACKS.length); }

// Lyric Book
document.getElementById("lyricLines").innerHTML = LYRICS.map(l => `
  <div class="lyric-line" onclick="this.classList.toggle('open')">
    <div><strong>${l.line}</strong></div>
    <div class="lyric-note">${l.meta}</div>
  </div>
`).join("");

// Scavenger Hunt
function findSticker(num, el) {
  if (foundStickers.has(num)) return;
  foundStickers.add(num);
  el.classList.add("found");
  el.textContent = `STICKER #${num} · FOUND`;
  const count = foundStickers.size;
  document.getElementById("huntPill").textContent = `Stickers: ${count} / 3`;
  document.getElementById("alleyTitle").textContent = `Street-Team Scavenger Hunt: ${count} / 3 Stickers Found`;
  if (count === 3) {
    document.getElementById("alleyReward").style.display = "block";
    document.getElementById("alleyBody").textContent = "You found every hidden backstage sticker. Secret Alley VIP code unlocked below:";
  }
}

// 1-Click EPK Download
function downloadEPK() {
  const text = [
    "TRIPPZ (NOEL WYSOCKI) — ELECTRONIC PRESS KIT",
    "Location: Edmonton, Alberta, Canada",
    "Domain: https://trippz.ca",
    "",
    "BIO:",
    "Born and raised in Edmonton, Alberta. Rapper, singer, and songwriter with relentless passion and a quality product.",
    "",
    "AUDIO & PRODUCTION CREDITS:",
    "- Pixel Blue College — Digital Audio Production (Top of Class, 100% Final Project)",
    "- Live set: High-energy hip-hop vocals, tight stem transitions, custom studio mixes",
    "",
    "TRACKLIST PREVIEW:",
    ...TRACKS.map(t => `- ${t.title} (${t.bpm} BPM, ${t.key})`),
    "",
    "BOOKING & PRESS INQUIRIES:",
    "Use the Booking Form in Room 07 (Press Lounge) at trippz.ca"
  ].join("\n");
  const blob = new Blob([text], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "Trippz_EPK_Press_Kit.txt";
  a.click();
}

renderTracks();
