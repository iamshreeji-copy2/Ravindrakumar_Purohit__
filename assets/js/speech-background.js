// Faint speech-processing animations behind the page.
// Switched off: no page loads this file unless _config.yml says `speech_background: true`.
// CHOSEN is the style the website shows. On localhost a small picker also switches between all of them: "waveform", "spectrogram", "diffusion", "formants", "mel", "landscape",
// "network", "sphere", "forensics", "phonemes", or "shuffle" (a different bold one every 18 seconds).
(() => {
  const CHOSEN = "sphere";
  const preview = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  if (!preview && !CHOSEN) return;

  const canvas = document.createElement("canvas");
  canvas.className = "speech-bg";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  let W = 0;
  let H = 0;
  const pointer = { x: 0, y: 0, on: false };
  const away = () => (pointer.on = false);
  for (const type of ["pointermove", "pointerdown"]) {
    window.addEventListener(type, (e) => Object.assign(pointer, { x: e.clientX, y: e.clientY, on: true }), { passive: true });
  }
  window.addEventListener("pointercancel", away);
  window.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && away());
  document.documentElement.addEventListener("pointerleave", away);
  let color = "#2698ba";
  let second = "#a78bfa";
  let alarm = "#fb7185";
  let paper = "#1c1c1d";
  let dark = true;
  let sprites = [];
  // A soft round light, drawn once and stamped wherever something should glow.
  const glow = (hex) => {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const g = sprite.getContext("2d");
    const fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, hex);
    fade.addColorStop(0.25, `${hex}99`);
    fade.addColorStop(1, `${hex}00`);
    g.fillStyle = fade;
    g.fillRect(0, 0, 64, 64);
    return sprite;
  };
  const readColor = () => {
    const css = getComputedStyle(document.documentElement);
    color = css.getPropertyValue("--global-theme-color").trim() || color;
    paper = css.getPropertyValue("--global-bg-color").trim() || paper;
    dark = document.documentElement.getAttribute("data-theme") === "dark";
    second = dark ? "#a78bfa" : "#2563eb";
    alarm = dark ? "#fb7185" : "#e11d48";
    sprites = [glow(color), glow(second)];
  };
  const seed = Math.floor(Math.random() * 10000); // a different "utterance" on every visit

  // A repeatable stand-in for speech: a chain of syllables, each a pause, a hiss (unvoiced) or a vowel.
  const rand = (n) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  const VOWELS = [
    [730, 1090, 2440], // a
    [270, 2290, 3010], // i
    [300, 870, 2240], // u
    [530, 1840, 2480], // e
    [570, 840, 2410], // o
  ];
  const speech = (n) => {
    const k = Math.floor(n / 22) + seed;
    const u = n / 22 - Math.floor(n / 22);
    const r = rand(k);
    const kind = r < 0.14 ? "pause" : r < 0.28 ? "hiss" : "voice";
    const env = kind === "pause" ? 0.04 : Math.pow(Math.sin(Math.PI * u), 0.7);
    const from = VOWELS[Math.floor(rand(k - 0.5) * 5)];
    const to = VOWELS[Math.floor(rand(k + 0.5) * 5)];
    const glide = Math.min(1, u / 0.35);
    const formants = to.map((f, i) => from[i] + (f - from[i]) * glide);
    const f0 = 125 + 22 * Math.sin(n / 23) + 10 * Math.sin(n / 7.3);
    return { kind, env, formants, f0 };
  };
  const resonance = (f, formants) => formants.reduce((sum, F, i) => sum + [1, 0.75, 0.45][i] * Math.exp(-(((f - F) / [140, 220, 300][i]) ** 2)), 0);

  // The spectrogram keeps its own picture and only paints the newest column each time.
  const CELL = 4;
  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d");
  let column = 0;
  const paintColumn = (x, n) => {
    const s = speech(n / 2);
    const rows = Math.floor(sheet.height / CELL);
    pen.fillStyle = color;
    for (let r = 0; r < rows; r++) {
      const f = ((rows - r) / rows) * 3600;
      let energy;
      if (s.kind === "voice") {
        const harmonic = Math.exp(-((Math.abs(f - Math.round(f / s.f0) * s.f0) / s.f0 / 0.2) ** 2));
        const res = resonance(f, s.formants);
        energy = s.env * (0.16 * harmonic + 0.75 * harmonic * res + 0.3 * res);
      } else {
        energy = s.env * rand(n * 97 + r) * (s.kind === "hiss" && f > 2200 ? 0.75 : 0.06);
      }
      if (energy < 0.06) continue;
      pen.globalAlpha = Math.min(1, energy);
      pen.fillRect(x, r * CELL, CELL - 1, CELL - 1);
    }
  };
  const freshSpectrogram = () => {
    sheet.width = Math.ceil(W / CELL) * CELL;
    sheet.height = Math.round(H * 0.4);
    const columns = sheet.width / CELL;
    for (let i = 0; i < columns; i++) paintColumn(i * CELL, column - columns + i);
  };

  let levels = [];
  let world = {}; // things that move on their own in the bolder styles
  const styles = {
    // A scrolling speech waveform, as in an audio editor.
    waveform(t) {
      const step = 5;
      const position = t * 16;
      const first = Math.floor(position);
      const shift = (position - first) * step;
      const middle = H * 0.74;
      const amplitude = Math.min(95, H * 0.12);
      ctx.globalAlpha = 0.24;
      for (let i = 0; i <= W / step + 1; i++) {
        const p = first + i;
        const body = 0.25 + 0.75 * Math.abs(Math.sin(p * 0.83) * Math.sin(p * 0.29)) + 0.2 * rand(p);
        const a = amplitude * speech(p / 1.6).env * body;
        ctx.fillRect(i * step - shift, middle - a, 2, a * 2 + 1);
      }
    },

    // A scrolling time-frequency picture: harmonics shaped by formants, with hissed sounds up high.
    spectrogram(t) {
      const target = Math.floor(t * 15);
      if (Math.abs(target - column) > 60) column = target;
      while (column < target) {
        pen.globalAlpha = 1;
        pen.globalCompositeOperation = "copy";
        pen.drawImage(sheet, -CELL, 0);
        pen.globalCompositeOperation = "source-over";
        paintColumn(sheet.width - CELL, column++);
      }
      ctx.globalAlpha = 0.3;
      ctx.drawImage(sheet, 0, H - sheet.height - 36);
    },

    // Random noise settling into a voice signal and dissolving again, as in a diffusion model.
    diffusion(t) {
      const cycle = Math.floor(t / 12);
      const u = t % 12;
      const ease = (x) => x * x * (3 - 2 * x);
      const p = u < 5 ? ease(u / 5) : u < 8 ? 1 : 1 - ease((u - 8) / 4);
      const middle = H * 0.68;
      const amplitude = Math.min(90, H * 0.12);
      const count = Math.min(1100, Math.round(W * 0.8));
      ctx.globalAlpha = 0.42;
      for (let i = 0; i < count; i++) {
        const x = (i / count) * W;
        const wave = Math.sin(x * 0.11) * 0.7 + Math.sin(x * 0.29 + cycle) * 0.3;
        const goal = middle + amplitude * speech(x / 9 + cycle * 211).env * wave;
        const startX = x + (rand(i + 0.1) - 0.5) * 160;
        const startY = middle + (rand(i * 1.7 + cycle) - 0.5) * H * 0.5;
        const drift = (1 - p) * 6;
        ctx.fillRect(startX + (x - startX) * p + Math.sin(t * 1.3 + i) * drift, startY + (goal - startY) * p + Math.cos(t * 1.7 + i) * drift, 2, 2);
      }
    },

    // Pitch (F0) and formant (F1 to F3) tracks, as drawn by speech analysis tools.
    formants(t) {
      const now = t * 20;
      const base = H - 56;
      const span = Math.min(330, H * 0.42);
      const y = (f) => base - (f / 3400) * span;
      for (let k = Math.floor(now / 3); k * 3 > now - W / 3; k--) {
        const s = speech((k * 3) / 1.2);
        if (s.kind !== "voice" || s.env < 0.15) continue;
        const x = W - 30 - (now - k * 3) * 3;
        ctx.globalAlpha = 0.14 + 0.34 * s.env;
        [s.f0, ...s.formants].forEach((f) => {
          ctx.beginPath();
          ctx.arc(x, y(f), 2.2, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
      const current = speech(now / 1.2);
      ctx.globalAlpha = 0.6;
      ctx.font = "11px Roboto, sans-serif";
      [current.f0, ...current.formants].forEach((f, i) => ctx.fillText(`F${i}`, W - 22, y(f) + 4));
    },

    // Mel-scale filters (narrow at low pitch, wide at high), each rising with the energy it picks up.
    mel(t) {
      const count = W < 600 ? 14 : 24;
      const top = 8000;
      const toMel = (f) => 2595 * Math.log10(1 + f / 700);
      const fromMel = (m) => 700 * (10 ** (m / 2595) - 1);
      const edges = Array.from({ length: count + 2 }, (_, i) => fromMel((i / (count + 1)) * toMel(top)));
      const base = H - 40;
      const tall = Math.min(170, H * 0.24);
      const s = speech(t * 9);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < count; i++) {
        const f = edges[i + 1];
        const goal = s.kind === "voice" ? s.env * Math.min(1, resonance(f, s.formants) + 0.12) : s.env * (s.kind === "hiss" && f > 2500 ? 0.7 : 0.08);
        levels[i] = (levels[i] || 0) + (goal - (levels[i] || 0)) * 0.12;
        ctx.beginPath();
        ctx.moveTo((edges[i] / top) * W, base);
        ctx.lineTo((f / top) * W, base - tall * (0.12 + levels[i]));
        ctx.lineTo((edges[i + 2] / top) * W, base);
        ctx.globalAlpha = 0.09;
        ctx.fill();
        ctx.globalAlpha = 0.34;
        ctx.stroke();
      }
    },
    // ---- bolder styles ----

    // A 3D landscape of spectra travelling towards the viewer, each ridge one moment of speech.
    landscape(t) {
      const rows = W < 600 ? 26 : 40;
      const points = W < 600 ? 64 : 130;
      const horizon = H * 0.34;
      const front = H - 44;
      const pace = t * 9;
      const newest = Math.floor(pace);
      const slide = pace - newest;
      const shade = ctx.createLinearGradient(0, 0, W, 0);
      shade.addColorStop(0, second);
      shade.addColorStop(0.5, color);
      shade.addColorStop(1, second);
      ctx.lineJoin = "round";
      for (let i = rows - 1; i >= 0; i--) {
        const depth = (i + slide) / rows; // 0 is near, 1 is far
        const scale = 1 / (1 + depth * 1.9);
        const ground = horizon + ((front - horizon) * (scale - 1 / 2.9)) / (1 - 1 / 2.9);
        const half = W * 0.7 * scale;
        const n = newest - i;
        const s = speech(n * 1.3);
        const ridge = [];
        for (let j = 0; j <= points; j++) {
          const x = j / points;
          const f = x * 3600;
          const ripple = 1 - 0.6 * Math.abs(Math.sin((Math.PI * f) / s.f0));
          let level = 0.02;
          if (s.kind === "voice") level = s.env * (resonance(f, s.formants) * ripple + 0.1 * ripple);
          else if (s.kind === "hiss") level = s.env * rand(j + n * 13) * Math.max(0, x - 0.5) * 1.5;
          const height = Math.min(1.15, level) * Math.sqrt(Math.sin(Math.PI * x)) * H * 0.27 + rand(j * 3 + n * 7) * 3;
          ridge.push([W / 2 + (x - 0.5) * 2 * half, ground - height * scale]);
        }
        ctx.beginPath();
        ridge.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.lineTo(W / 2 + half, ground + 30);
        ctx.lineTo(W / 2 - half, ground + 30);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = paper; // hides the ridges behind this one
        ctx.fill();
        ctx.beginPath();
        ridge.forEach(([x, y]) => ctx.lineTo(x, y));
        ctx.globalAlpha = 0.75 * (1 - depth) + 0.05;
        ctx.strokeStyle = shade;
        ctx.lineWidth = 1.8 * scale;
        ctx.stroke();
      }
    },

    // A neural vocoder at work: pulses cross the layers from mel features and come out as a waveform.
    network(t) {
      const sizes = [12, 9, 10, 9, 6];
      const middle = H * 0.56;
      if (!world.network) {
        world.network = {
          nodes: sizes.map((count, k) =>
            Array.from({ length: count }, (_, i) => ({
              x: W * (0.04 + k * 0.17) + (Math.random() - 0.5) * W * 0.03,
              y: middle + (i / (count - 1) - 0.5) * H * (k === sizes.length - 1 ? 0.32 : 0.62),
              heat: 0,
            }))
          ),
          pulses: [],
        };
      }
      const { nodes, pulses } = world.network;
      const pick = (layer) => nodes[layer][Math.floor(Math.random() * nodes[layer].length)];
      ctx.beginPath();
      for (let k = 0; k < nodes.length - 1; k++)
        for (const a of nodes[k])
          for (const b of nodes[k + 1]) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
      ctx.globalAlpha = dark ? 0.09 : 0.11;
      ctx.lineWidth = 0.8;
      ctx.stroke();
      const wanted = W < 600 ? 36 : 90;
      for (let added = 0; pulses.length < wanted && added < 3; added++)
        pulses.push({ layer: 0, from: pick(0), to: pick(1), p: 0, speed: 0.025 + Math.random() * 0.04, tone: Math.random() < 0.5 ? 0 : 1 });
      for (let i = pulses.length - 1; i >= 0; i--) {
        const q = pulses[i];
        q.p += q.speed;
        if (q.p >= 1) {
          q.to.heat = 1;
          q.layer += 1;
          if (q.layer >= nodes.length - 1) {
            pulses.splice(i, 1);
            continue;
          }
          q.from = q.to;
          q.to = pick(q.layer + 1);
          q.p = 0;
        }
        const x = q.from.x + (q.to.x - q.from.x) * q.p;
        const y = q.from.y + (q.to.y - q.from.y) * q.p;
        ctx.globalAlpha = 0.7;
        ctx.drawImage(sprites[q.tone], x - 7, y - 7, 14, 14);
      }
      for (const layer of nodes)
        for (const node of layer) {
          ctx.globalAlpha = node.heat * 0.45;
          ctx.drawImage(sprites[0], node.x - 18, node.y - 18, 36, 36);
          ctx.globalAlpha = 0.35 + node.heat * 0.6;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 3 + node.heat * 3, 0, 2 * Math.PI);
          ctx.fill();
          node.heat *= 0.88;
        }
      const start = W * 0.73;
      for (const [tone, lift, alpha] of [
        [color, 1, 0.85],
        [second, 0.6, 0.55],
      ]) {
        ctx.beginPath();
        for (let x = start; x <= W; x += 3) {
          const s = speech((x - start) / 9 - t * 14);
          const grow = Math.min(1, (x - start) / 90);
          ctx.lineTo(x, middle + Math.sin(x * 0.16 * lift - t * 11) * s.env * H * 0.11 * grow * lift);
        }
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = tone;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    },

    // A turning sphere of points that swells with the voice and sends out rings at every syllable.
    // It stays very faint; the pointer carries a soft spotlight, so the points near it show clearly.
    sphere(t) {
      const count = W < 600 ? 700 : 1500;
      const radius = Math.min(W, H) * (W < 600 ? 0.33 : 0.27);
      const cx = W >= 1100 ? W * 0.8 : W * 0.5;
      const cy = H * (W >= 1100 ? 0.52 : 0.66);
      const beat = t * 2.5; // the pace of the whole sphere: a new syllable about every nine seconds
      const s = speech(beat);
      if (!world.sphere) world.sphere = { env: 0, rings: [], syllable: 0, hover: 0, lit: 0, yaw: 0, leanX: 0, leanY: 0 };
      const state = world.sphere;
      state.env += (s.env - state.env) * 0.05;
      const over = pointer.on && Math.hypot(pointer.x - cx, pointer.y - cy) < radius * 1.35;
      state.hover += ((over ? 1 : 0) - state.hover) * 0.07; // eases in and out
      state.lit += ((pointer.on ? 1 : 0) - state.lit) * 0.1; // the spotlight fades in and out
      const faint = 0.17; // how strongly everything away from the pointer shows
      const spot = radius * 0.9; // how far the spotlight reaches
      const size = radius * (1 + 0.05 * state.hover);
      const syllable = Math.floor(beat / 22);
      if (syllable !== state.syllable) {
        state.syllable = syllable;
        state.rings.push(1);
      }
      state.rings = state.rings.map((r) => r + 0.006).filter((r) => r < 2.1);
      ctx.lineWidth = 1.5;
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, spot);
      halo.addColorStop(0, color);
      halo.addColorStop(1, `${color}00`);
      for (const r of state.rings) {
        const fade = 0.45 * (1 - (r - 1) / 1.1);
        ctx.beginPath();
        ctx.arc(cx, cy, size * r, 0, 2 * Math.PI);
        ctx.strokeStyle = color;
        ctx.globalAlpha = fade * faint;
        ctx.stroke();
        ctx.strokeStyle = halo; // the part of a ring near the pointer lights up too
        ctx.globalAlpha = fade * state.lit;
        ctx.stroke();
      }
      ctx.globalAlpha = (0.14 + state.env * 0.2) * faint;
      ctx.drawImage(sprites[1], cx - size * 1.1, cy - size * 1.1, size * 2.2, size * 2.2);
      state.yaw += 0.0045; // one turn in about three quarters of a minute
      const towards = (value) => (over ? Math.max(-1, Math.min(1, value / radius)) : 0);
      state.leanX += (towards(pointer.x - cx) - state.leanX) * 0.04;
      state.leanY += (towards(pointer.y - cy) - state.leanY) * 0.04;
      const yaw = state.yaw + 0.25 * state.leanX;
      const tilt = 0.4 - 0.3 * state.leanY;
      for (let i = 0; i < count; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i;
        const bump =
          Math.sin(3 * phi + beat * 0.36) * Math.cos(2 * theta + beat * 0.16) * 0.26 + Math.sin(7 * theta - beat * 0.5) * Math.sin(5 * phi) * 0.14;
        const r = size * (1 + state.env * bump * (0.6 + s.formants[0] / 900));
        const x0 = r * Math.sin(phi) * Math.cos(theta);
        const y0 = r * Math.cos(phi);
        const z0 = r * Math.sin(phi) * Math.sin(theta);
        const x = x0 * Math.cos(yaw) + z0 * Math.sin(yaw);
        const z1 = z0 * Math.cos(yaw) - x0 * Math.sin(yaw);
        const y = y0 * Math.cos(tilt) - z1 * Math.sin(tilt);
        const z = y0 * Math.sin(tilt) + z1 * Math.cos(tilt);
        const near = (radius * 3) / (radius * 3 + z);
        const px = cx + x * near;
        const py = cy + y * near;
        const close = Math.max(0, 1 - Math.hypot(px - pointer.x, py - pointer.y) / spot);
        const light = close * close * (3 - 2 * close) * state.lit; // 1 under the arrow, 0 far from it
        const depth = Math.max(0.25, Math.min(1, (near - 0.66) * 1.9)); // front points a little stronger than back ones
        const dot = 1.6 + 4 * Math.max(0, near - 0.75) + 1.4 * light;
        ctx.globalAlpha = depth * (faint + 0.5 * light) + 0.15 * light;
        ctx.fillStyle = bump * state.env > 0.04 ? second : color;
        ctx.fillRect(px, py, dot, dot);
      }
    },

    // Audio deepfake detection: a beam sweeps the signal and marks each stretch as bona fide or spoofed.
    forensics(t) {
      const round = Math.floor(t / 9);
      const beam = ((t % 9) / 7.5) * W;
      const parts = W < 600 ? 3 : 7;
      const width = W / parts;
      const middle = H * 0.64;
      const amplitude = Math.min(130, H * 0.15);
      const spoofed = (part) => rand(round * 31 + part * 7 + seed) < 0.4;
      for (let x = 0; x < W; x += 4) {
        const part = Math.floor(x / width);
        const s = speech(x / 7 + round * 137);
        let a = amplitude * s.env * (0.2 + 0.8 * Math.abs(Math.sin(x * 0.21 + round) * Math.sin(x * 0.057)) + 0.15 * rand(x + round));
        const scanned = x < beam;
        const fake = spoofed(part);
        if (scanned && fake) a *= 0.8 + 0.5 * rand(x + Math.floor(t * 14));
        const fresh = Math.max(0, 1 - (beam - x) / 160);
        ctx.fillStyle = !scanned ? color : fake ? alarm : color;
        ctx.globalAlpha = scanned ? 0.34 + 0.5 * fresh : 0.14;
        ctx.fillRect(x, middle - a, 2, a * 2 + 1);
      }
      ctx.font = "600 12px Roboto, sans-serif";
      ctx.textAlign = "center";
      for (let part = 0; part < parts; part++) {
        if (beam < (part + 1) * width) break;
        const fake = spoofed(part);
        const score = (0.9 + rand(round * 5 + part) * 0.09).toFixed(2);
        ctx.fillStyle = ctx.strokeStyle = fake ? alarm : color;
        ctx.globalAlpha = 0.9;
        ctx.fillText(`${fake ? "spoof" : "bona fide"} ${score}`, part * width + width / 2, middle + amplitude + 22);
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1;
        ctx.setLineDash(fake ? [6, 4] : []);
        ctx.strokeRect(part * width + 6, middle - amplitude - 6, width - 12, amplitude * 2 + 12);
        ctx.setLineDash([]);
      }
      ctx.textAlign = "start";
      if (beam <= W) {
        ctx.globalAlpha = 0.55;
        ctx.drawImage(sprites[0], beam - 26, middle - amplitude - 40, 52, amplitude * 2 + 80);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = color;
        ctx.fillRect(beam - 1, middle - amplitude - 24, 2, amplitude * 2 + 48);
      }
    },

    // Gujarati, Hindi and IPA sounds as a drifting network, lit up by waves of speech.
    phonemes() {
      if (!world.phonemes) {
        const glyphs =
          "અ આ ઇ ઉ એ ઓ ક ખ ગ ચ જ ટ ડ ત દ ન પ બ મ ર લ વ સ હ अ आ इ उ ए ओ क ख ग च ज ट ड त द न प ब म र ल व स ह ɑ ə ɪ ʊ ɛ ɔ ʃ ʒ ŋ ʈ ɖ ɳ ʂ".split(" ");
        world.phonemes = {
          waves: [],
          wait: 0,
          nodes: Array.from({ length: W < 600 ? 40 : 90 }, () => {
            const glyph = glyphs[Math.floor(Math.random() * glyphs.length)];
            return {
              glyph,
              x: Math.random() * W,
              y: Math.random() * H,
              vx: (Math.random() - 0.5) * 0.45,
              vy: (Math.random() - 0.5) * 0.45,
              size: 13 + Math.floor(Math.random() * 18),
              tone: glyph.charCodeAt(0) >= 0x0a80 ? 0 : 1, // Gujarati in the theme colour
              heat: 0,
            };
          }),
        };
      }
      const state = world.phonemes;
      if (--state.wait <= 0) {
        const origin = state.nodes[Math.floor(Math.random() * state.nodes.length)];
        state.waves.push({ x: origin.x, y: origin.y, r: 0 });
        state.wait = 45 + Math.floor(Math.random() * 45);
      }
      state.waves.forEach((wave) => (wave.r += 7));
      state.waves = state.waves.filter((wave) => wave.r < Math.max(W, H) * 0.7);
      for (const node of state.nodes) {
        node.x = (node.x + node.vx + W) % W;
        node.y = (node.y + node.vy + H) % H;
        for (const wave of state.waves) if (Math.abs(Math.hypot(node.x - wave.x, node.y - wave.y) - wave.r) < 10) node.heat = 1;
      }
      ctx.lineWidth = 1;
      const reach = W < 600 ? 90 : 140;
      for (let i = 0; i < state.nodes.length; i++)
        for (let j = i + 1; j < state.nodes.length; j++) {
          const a = state.nodes[i];
          const b = state.nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > reach) continue;
          ctx.globalAlpha = (1 - d / reach) * (0.22 + 0.6 * Math.max(a.heat, b.heat));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      for (const wave of state.waves) {
        ctx.globalAlpha = 0.3 * (1 - wave.r / (Math.max(W, H) * 0.7));
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.r, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const node of state.nodes) {
        if (node.heat > 0.15) {
          ctx.globalAlpha = node.heat * 0.4;
          ctx.drawImage(sprites[node.tone], node.x - node.size * 1.4, node.y - node.size * 1.4, node.size * 2.8, node.size * 2.8);
        }
        ctx.globalAlpha = 0.28 + 0.7 * node.heat;
        ctx.fillStyle = node.tone ? second : color;
        ctx.font = `${node.size}px "Noto Sans Gujarati", "Noto Sans Devanagari", Roboto, sans-serif`;
        ctx.fillText(node.glyph, node.x, node.y);
        node.heat *= 0.95;
      }
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    },
  };
  const NAMES = {
    waveform: "Waveform",
    spectrogram: "Spectrogram",
    diffusion: "Noise to voice",
    formants: "Formant tracks",
    mel: "Mel filters",
    landscape: "3D spectrum",
    network: "Neural vocoder",
    sphere: "Voice sphere",
    forensics: "Deepfake scan",
    phonemes: "Indic phonemes",
    shuffle: "Shuffle",
  };
  const BOLD = ["landscape", "network", "sphere", "forensics", "phonemes"];

  const saved = () => {
    try {
      return window.localStorage.getItem("speech-bg-choice");
    } catch {
      return null;
    }
  };
  let style = preview ? saved() || CHOSEN || "shuffle" : CHOSEN;
  if (!(style in styles) && style !== "off" && style !== "shuffle") style = "shuffle";

  // "Shuffle" moves to another bold style, at random, with a short fade.
  let mixed = BOLD[Math.floor(Math.random() * BOLD.length)];
  let mixedSince = 0;
  const current = (t) => {
    if (style !== "shuffle") return style;
    if (t - mixedSince > 18) {
      mixedSince = t;
      canvas.style.opacity = "0";
      setTimeout(() => {
        const others = BOLD.filter((name) => name !== mixed);
        mixed = others[Math.floor(Math.random() * others.length)];
        canvas.style.opacity = "1";
      }, 800);
    }
    return mixed;
  };

  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalCompositeOperation = "source-over";
    if (style !== "off") styles[current(t)](t);
    ctx.globalAlpha = 1;
  };
  let frame;
  let last = 0;
  const tick = (now) => {
    frame = window.requestAnimationFrame(tick);
    if (now - last < 31) return; // about 30 pictures a second is plenty for a background
    last = now;
    draw(now / 1000);
  };
  const run = () => {
    window.cancelAnimationFrame(frame);
    if (style === "off" || calm.matches) {
      column = 105; // a still picture for people who ask for reduced motion
      if (style === "spectrogram") freshSpectrogram();
      draw(7);
    } else {
      frame = window.requestAnimationFrame(tick);
    }
  };

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const reshape = width !== W || Math.abs(height - H) > 120; // phones change height as the address bar hides
    W = width;
    H = height;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (reshape) {
      freshSpectrogram();
      world = {};
    }
    run();
  };
  readColor();
  resize();
  window.addEventListener("resize", resize);
  new MutationObserver(() => {
    readColor();
    freshSpectrogram();
    run();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  calm.addEventListener("change", run);

  if (!preview) return;
  const picker = document.createElement("div");
  picker.className = "speech-bg-picker";
  picker.setAttribute("role", "group");
  picker.setAttribute("aria-label", "Background animation preview");
  const buttons = [...Object.entries(NAMES), ["off", "Off"]].map(([key, label], i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.title = label;
    button.innerHTML = key === "off" ? "Off" : key === "shuffle" ? "&#10536; <span>Shuffle</span>" : `<b>${i + 1}</b> <span>${label}</span>`;
    button.addEventListener("click", () => {
      style = key;
      canvas.style.opacity = "1";
      mixedSince = performance.now() / 1000;
      try {
        window.localStorage.setItem("speech-bg-choice", key);
      } catch {
        // private windows may refuse to remember the choice
      }
      mark();
      run();
    });
    picker.append(button);
    return [key, button];
  });
  const mark = () => buttons.forEach(([key, button]) => button.setAttribute("aria-pressed", String(key === style)));
  mark();
  document.body.append(picker);
})();
