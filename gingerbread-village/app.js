(() => {
  const canvas = document.getElementById("snow-canvas");
  const ctx = canvas.getContext("2d");
  const toast = document.getElementById("toast");
  const fill = document.getElementById("warm-fill");
  const pctEl = document.getElementById("warm-pct");
  const statsEl = document.getElementById("stats");
  const matchStats = document.getElementById("match-stats");
  const board = document.getElementById("board");
  const btnNew = document.getElementById("btn-new");
  const btnSound = document.getElementById("btn-sound");
  const cabins = document.querySelectorAll(".cabin");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ICONS = ["🎁", "🍪", "🔔", "⭐", "🧦", "🦌", "🕯️", "🍬"];
  let soundOn = true;
  let warmth = 0;
  let gamesWon = 0;
  let moves = 0;
  let pairs = 0;
  let first = null;
  let locked = false;
  const warmCabins = new Set();

  let audioCtx = null;
  function chime(freq = 523.25, dur = 0.2) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch (_) {}
  }

  function updateHUD() {
    const pct = Math.min(100, Math.round(warmth));
    fill.style.width = `${pct}%`;
    pctEl.textContent = `${pct}%`;
    statsEl.textContent = `Warm: ${warmCabins.size}/${cabins.length} · Games Won: ${gamesWon}`;
    matchStats.textContent = `Moves: ${moves} · Pairs: ${pairs}/${ICONS.length}`;
  }

  function addWarmth(n) {
    const before = warmth;
    warmth = Math.min(100, warmth + n);
    updateHUD();
    if (before < 100 && warmth >= 100) {
      toast.textContent = "100% Yule Warmth! The whole valley glows!";
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => chime(f, 0.28), i * 100));
    }
  }

  cabins.forEach((el, idx) => {
    const activate = () => {
      const isNew = !el.classList.contains("lit");
      el.classList.add("lit");
      warmCabins.add(el.dataset.name);
      chime([440, 523.25, 659.25][idx % 3]);
      toast.textContent = `${el.dataset.name}: ${el.dataset.note}`;
      addWarmth(isNew ? 15 : 2);
    };
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.addEventListener("click", activate);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function newGame() {
    board.innerHTML = "";
    moves = 0;
    pairs = 0;
    first = null;
    locked = false;
    shuffle([...ICONS, ...ICONS]).forEach((icon) => {
      const b = document.createElement("button");
      b.className = "card";
      b.dataset.icon = icon;
      b.setAttribute("aria-label", "Hidden gift card");
      b.textContent = icon;
      b.addEventListener("click", () => flip(b));
      board.appendChild(b);
    });
    updateHUD();
  }

  function flip(card) {
    if (locked || card.classList.contains("flipped") || card.classList.contains("matched")) return;
    card.classList.add("flipped");
    card.setAttribute("aria-label", `Gift card ${card.dataset.icon}`);
    chime(660, 0.1);
    if (!first) {
      first = card;
      return;
    }
    moves += 1;
    const second = card;
    if (first.dataset.icon === second.dataset.icon) {
      first.classList.add("matched");
      second.classList.add("matched");
      first.disabled = second.disabled = true;
      pairs += 1;
      first = null;
      chime(880, 0.2);
      addWarmth(6);
      if (pairs === ICONS.length) {
        gamesWon += 1;
        toast.textContent = `You matched every gift in ${moves} moves! The Yule Log is lit!`;
        addWarmth(25);
      }
    } else {
      locked = true;
      const a = first;
      first = null;
      setTimeout(() => {
        a.classList.remove("flipped");
        second.classList.remove("flipped");
        a.setAttribute("aria-label", "Hidden gift card");
        second.setAttribute("aria-label", "Hidden gift card");
        locked = false;
      }, 700);
    }
    updateHUD();
  }

  btnNew.addEventListener("click", () => {
    newGame();
    toast.textContent = "New Gift Match game shuffled!";
  });
  btnSound.addEventListener("click", () => {
    soundOn = !soundOn;
    btnSound.textContent = soundOn ? "Sound: On" : "Sound: Off";
  });

  let width = 0;
  let height = 0;
  let flakes = [];
  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    flakes = Array.from({ length: Math.min(120, Math.floor(width / 10)) }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2,
      s: 0.5 + Math.random() * 1.0,
    }));
  }

  function tick() {
    ctx.clearRect(0, 0, width, height);
    if (reduceMotion) return;
    ctx.fillStyle = "rgba(255, 243, 224, 0.7)";
    for (const f of flakes) {
      f.y += f.s;
      f.x += 0.2;
      if (f.y > height) { f.y = -4; f.x = Math.random() * width; }
      if (f.x > width) f.x = 0;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }

  window.addEventListener("resize", resize);
  resize();
  tick();
  newGame();
})();
