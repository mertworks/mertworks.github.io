/* After hours: a slow minor blues, made note by note with Web Audio. No recordings.
   Each cat is one part. Nothing makes a sound until somebody wakes one. */
{
  const players = [...document.querySelectorAll('.player')], all = document.querySelector('.wake'), room = document.querySelector('.late-room');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const on = new Set(), hz = m => 440 * 2 ** ((m - 69) / 12), any = a => a[Math.floor(Math.random() * a.length)];
  // [root, chord notes] for the twelve bars
  const C = [36, [58, 63, 67, 74]], Fm = [41, [56, 60, 63, 67]], Ab = [44, [54, 60, 63, 70]], G7 = [43, [53, 59, 63, 68]];
  const MINOR = [C, C, C, C, Fm, Fm, C, C, Ab, G7, C, G7], BLUES = [72, 75, 77, 78, 79, 82, 84];
  // The brighter chords of a jump blues, for the lively version
  const C7 = [36, [58, 64, 67, 74]], F7 = [41, [57, 63, 67, 72]], A7 = [45, [55, 61, 64, 70]], D7 = [38, [54, 60, 64, 69]], G9 = [43, [53, 59, 64, 69]];
  const JUMP = [C7, F7, C7, C7, F7, F7, C7, A7, D7, G9, C7, G9];
  // Which one plays is set by data-mood on the section. bpm: speed. loud: volume. tune: how much the piano wanders.
  const MOODS = {
    now: { bpm: 84, loud: .55, form: MINOR, tune: 1, hold: 1, kick: .5 },
    livelier: { bpm: 144, loud: .5, form: JUMP, tune: 1.2, hold: .8, kick: .5, jump: true },
    slower: { bpm: 60, loud: .55, form: MINOR, tune: .6, hold: 1.25, kick: .4 },
    softer: { bpm: 76, loud: .38, form: MINOR, tune: .75, hold: 1.3, kick: 0, soft: true },
  };
  let mood = MOODS.now, FORM = MINOR, BEAT = 60 / 84, ctx, out, hiss, timer, beat = 0, next = 0, step = 3;
  const choose = () => { const m = MOODS[room.dataset.mood] || MOODS.now; if (m === mood) return; mood = m; FORM = m.form; BEAT = 60 / m.bpm; beat = 0; if (ctx) { out.gain.setTargetAtTime(m.loud, ctx.currentTime, .05); next = Math.max(next, ctx.currentTime + .25); } };
  // The lively tune moves by small steps, so it sounds like a phrase and not like dice
  const wander = () => { step += any([-2, -1, -1, 1, 1, 2]); if (step < 0) step = 1; if (step >= BLUES.length) step = BLUES.length - 2; return BLUES[step]; };

  function start() {
    ctx = new AudioContext();
    const squeeze = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = mood.loud; out.connect(squeeze).connect(ctx.destination);
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  // One note: a level that jumps up and dies away
  function level(t, peak, length, attack = .006) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + length); g.connect(out); return g; }
  function tone(type, f, t, length, to) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(t + length + .05); return o; }
  function noise(t, length, peak, kind, f) { const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(); s.buffer = hiss; q.type = kind; q.frequency.value = f; s.connect(q).connect(level(t, peak, length, .003)); s.start(t, Math.random() * .5); s.stop(t + length + .05); }

  const pluck = (m, t, peak = .5) => { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(1100, t); q.frequency.exponentialRampToValueAtTime(260, t + .35); q.connect(level(t, peak, BEAT * 1.05)); tone('triangle', hz(m), t, BEAT * 1.05, q); tone('sawtooth', hz(m), t, BEAT * 1.05, q).detune.value = 4; };
  const chime = (m, t, length, peak) => { const g = level(t, peak, length), f = hz(m), depth = ctx.createGain(); depth.gain.setValueAtTime(f * 1.1, t); depth.gain.exponentialRampToValueAtTime(f * .05, t + length * .6); const o = tone('sine', f, t, length, g); depth.connect(o.frequency); tone('sine', f * 2, t, length, depth); };

  // The saxophone, worked out sample by sample, one breath per phrase. What makes it a horn and not a buzzer:
  // blowing harder adds high overtones, the body favours certain pitches, the jaw makes the vibrato, and nothing is perfectly steady.
  /* sax:start */
  const BODY = f => (f < 170 ? (f / 170) ** .7 : 1) * (f < 1050 ? 1 : (1050 / f) ** 1.55) * (1 + .75 * Math.exp(-(((f - 560) / 260) ** 2)) + .9 * Math.exp(-(((f - 1450) / 330) ** 2)) + 1.5 * Math.exp(-(((f - 2750) / 520) ** 2)));
  function* horn(notes, beat, rate) {
    const N = 26, last = notes[notes.length - 1], top = Math.max(...notes.map(n => n[1])), size = Math.ceil(((last[0] + last[2]) * beat + .35) * rate), data = new Float32Array(size), a = new Float32Array(N + 2), STEP = 32, dt = STEP / rate;
    const plan = notes.map(([b, m, l], i) => { const p = notes[i - 1], q = notes[i + 1], tied = !!p && b - p[0] - p[2] < .12, long = l * beat > .34;
      return { on: b * beat, off: (q && q[0] - b - l < .12 ? q[0] : b + l) * beat, m, tied, held: !!q && q[0] - b - l < .12, long, end: !q,
        // Long notes and the top of the phrase are leaned on, quick ones between are nearly swallowed
        push: (long ? .8 : l > .5 ? .7 : .52) + (m === top ? .14 : 0) + (Math.random() - .5) * .08, scoop: tied ? 0 : long || !p ? 90 : 35 }; });
    let k = 0, pitch = plan[0].m - plan[0].scoop / 100, blow = 0, phase = 0, wob = 0, drift = 0, flutter = 0, lp = 0, bp = 0, dc = 0, puff = 0;
    for (let i = 0; i < size; i += STEP) {
      if (i && i % 12288 === 0) yield; // a breather for the page
      const t = i / rate; while (k < plan.length - 1 && t >= plan[k + 1].on) k++;
      const n = plan[k], age = t - n.on, sounding = age >= 0 && t < n.off, len = n.off - n.on;
      // Pitch: ties slip across quickly, fresh notes bend up from below, the last one sags as the air runs out
      let aim = n.m - n.scoop / 100 * Math.exp(-Math.max(0, age) / .045); if (n.end && t > n.off - .09) aim -= (t - n.off + .09) * 5;
      pitch += (aim - pitch) * (1 - Math.exp(-dt / (n.tied && age < .05 ? .009 : .004)));
      drift += (Math.random() - .5) * .012 - drift * .012; flutter += ((Math.random() - .5) - flutter) * .25;
      const swell = n.long ? Math.min(1, Math.max(0, (age - .2) / .28)) : 0; wob += 2 * Math.PI * (4.9 + swell * .5) * dt; const shake = Math.sin(wob) * swell;
      // Breath: tongue the start, dip a little between tied notes, swell into the long ones
      let want = sounding ? n.push * (n.long ? .86 + .2 * Math.sin(Math.PI * Math.min(1, age / len)) : 1) : 0; if (n.tied && age < .022) want *= .62; if (!n.tied && age > .012 && age < .05) want *= 1.16;
      blow += (want - blow) * (1 - Math.exp(-dt / (want > blow ? .013 : n.end ? .06 : .02)));
      const p = Math.max(0, blow * (1 + shake * .09 + flutter * .07)), f = 440 * 2 ** ((pitch + shake * .17 + drift - 69) / 12), w = 2 * Math.PI * f / rate;
      const edge = .5 + .43 * Math.min(1, p); let bank = 1; for (let h = 1; h <= N; h++) { a[h] = f * h < rate * .45 ? BODY(f * h) * bank : 0; bank *= edge + (1 - edge) * .25; }
      puff = !n.tied && sounding && age < .03 ? .05 : 0;
      for (let j = i, z = Math.min(size, i + STEP); j < z; j++) {
        phase += w * (1 + flutter * .006); if (phase > 6.283185307) phase -= 6.283185307;
        const c = 2 * Math.cos(phase); let b1 = 0, b2 = 0; for (let h = N; h > 0; h--) { const b0 = a[h] + c * b1 - b2; b2 = b1; b1 = b0; }
        // Air hiss rides on the reed: it puffs out each time the reed opens
        const x = Math.random() * 2 - 1; lp += (x - lp) * .42; bp += (lp - bp) * .1; const air = (lp - bp) * (p * .05 * (1 + .8 * Math.cos(phase)) + puff);
        const y = Math.tanh((b1 * Math.sin(phase) * .26 * p ** 1.25 + air) * 1.5); dc += (y - dc) * .002; data[j] = (y - dc) * .5;
      }
    }
    return data;
  }
  /* sax:end */
  let saxOut; const ready = new Map();
  function buildSax() {
    saxOut = ctx.createGain(); saxOut.gain.value = SAX; saxOut.connect(out);
    const n = Math.floor(ctx.sampleRate * 1.3), wet = ctx.createGain(), room = ctx.createConvolver(), echo = ctx.createBuffer(2, n, ctx.sampleRate), wait = ctx.createDelay(); wait.delayTime.value = .018;
    for (const c of [0, 1]) { const d = echo.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += ((Math.random() * 2 - 1) - low) * .28; d[i] = low * (1 - i / n) ** 3.6; } }
    room.buffer = echo; wet.gain.value = .3; saxOut.connect(wait).connect(room).connect(wet).connect(out);
  }
  const SAX = .6;
  // Worked out ahead of time while nothing is due, so the beat never waits for it
  function rehearse(notes, now) {
    if (ready.get(notes)?.[0] === BEAT) return; const work = horn(notes, BEAT, ctx.sampleRate), tempo = BEAT;
    const more = () => { let part; do part = work.next(); while (now && !part.done); if (!part.done) return setTimeout(more, 6); const b = ctx.createBuffer(1, part.value.length, ctx.sampleRate); b.copyToChannel(part.value, 0); ready.set(notes, [tempo, b]); };
    more();
  }
  function blow(notes, t) {
    if (!saxOut) buildSax();
    rehearse(notes, true); const s = ctx.createBufferSource(); s.buffer = ready.get(notes)[1]; s.connect(saxOut); s.start(t); ready.delete(notes);
  }
  // Written by hand: [beat, note, length]. A blues says a line, says it again, then answers it.
  const LINES = [
    [[.667, 67, .33], [1, 70, .6], [1.667, 67, .33], [2, 65, .66], [2.667, 63, .33], [3, 60, 1.2], [5, 63, .66], [5.667, 65, .33], [6, 67, 1.6]],
    [[0, 60, .66], [.667, 63, .33], [1, 65, .66], [1.667, 67, .95], [3, 70, .66], [3.667, 67, .33], [4, 67, .5], [4.667, 65, .33], [5, 63, .66], [5.667, 60, 1.8]],
    [[1, 72, .95], [2, 70, .66], [2.667, 67, .8], [4, 70, .66], [4.667, 67, .33], [5, 65, .66], [5.667, 63, .33], [6, 60, 1.6]],
    [[0, 67, .4], [.667, 67, .3], [1.667, 67, .95], [3, 65, .66], [3.667, 63, .33], [4, 65, .66], [4.667, 67, 1.9]],
  ];
  const ANSWERS = [
    [[0, 69, .66], [.667, 66, .33], [1, 62, .66], [1.667, 66, .33], [2, 69, .66], [2.667, 72, .33], [3, 69, .66], [3.667, 67, .33], [4, 65, .66], [4.667, 62, .33], [5, 59, .66], [5.667, 62, .33], [6, 65, .66], [6.667, 64, .33], [7, 62, .66], [7.667, 60, 2]],
    [[0, 72, .95], [1, 69, .66], [1.667, 66, .33], [2, 69, 1.2], [4, 71, .66], [4.667, 69, .33], [5, 67, .66], [5.667, 65, .33], [6, 62, .66], [6.667, 63, .33], [7, 64, .66], [7.667, 60, 2]],
  ];
  let line, last, coming, reply, late = false;
  const pick = () => { const x = any(LINES.filter(l => l !== last)); last = x; return x; };
  const saxIsUp = () => [...on].some(p => p.dataset.part === 'sax');

  const parts = {
    sax(n, t) { const verse = n % 48, spot = verse % 16, slot = verse - spot;
      // Normally in on every fourth bar. Woken in between, it joins at the next bar that leaves room for a phrase
      if (spot && !(late && spot % 4 === 0 && spot <= 8)) return; late = false;
      if (slot === 0 || !line) { line = coming || pick(); coming = null; }
      blow(slot === 32 && mood.jump ? reply || any(ANSWERS) : line, t);
      // Get the next phrase ready while this one plays
      setTimeout(() => { if (slot === 32) coming = pick(); if (slot === 16) reply = any(ANSWERS); rehearse(slot === 0 ? line : slot === 16 && mood.jump ? reply : slot === 32 ? coming : line); }, BEAT * 3000); },
    bass(n, t) { const bar = Math.floor(n / 4), [root] = FORM[bar % 12], [then] = FORM[(bar + 1) % 12], b = n % 4;
      pluck([root, root + any([3, 7]), root + any([7, 10, 12]), then + any([-1, 1])][b], t, b % 2 ? .42 : .5);
      if (b === 3 && Math.random() < .3) pluck(root + 7, t + BEAT * 2 / 3, .22); },
    keys(n, t) { const bar = Math.floor(n / 4), [, chord] = FORM[bar % 12], b = n % 4, late = t + BEAT * 2 / 3;
      const hit = (at, length, peak) => chord.forEach((m, i) => chime(m, at + i * .006, length, peak));
      if (mood.jump) {
        // Short stabs off the beat, and two bars of tune out of every four
        if (b === 0 && bar % 2 === 0) hit(t, BEAT * .9, .075); if (b === 1) hit(late, BEAT * .7, .085); if (b === 3 && Math.random() < .5) hit(late, BEAT * .6, .07);
        if (bar % 4 > 1 && !saxIsUp()) { if (Math.random() < .85) chime(wander(), t, BEAT * 1.1, .15); if (Math.random() < .75) chime(wander(), late, BEAT * .8, .13); }
        return;
      }
      if (b === 0 || (b === 2 && Math.random() < .35)) chord.forEach((m, i) => chime(m, (b ? late : t) + i * .012, BEAT * (b ? .9 : 1.9) * mood.hold, .075));
      if (bar % 2 && b > 0) { if (Math.random() < .75 * mood.tune) chime(any(BLUES), t, BEAT * 1.1 * mood.hold, .12); if (Math.random() < .6 * mood.tune) chime(any(BLUES), late, BEAT * .8 * mood.hold, .1); } },
    drums(n, t) { const b = n % 4, late = t + BEAT * 2 / 3;
      const thump = (at, peak) => { const o = tone('sine', 110, at, .24, level(at, peak, .24)); o.frequency.exponentialRampToValueAtTime(45, at + .12); };
      const snare = (at, peak) => { noise(at, .15, peak, 'bandpass', 2100); tone('triangle', 185, at, .09, level(at, peak * .7, .09)); };
      if (mood.soft) { noise(t, BEAT * .9, .05, 'bandpass', 3200); if (b % 2) noise(t, .16, .08, 'highpass', 5200); return; }
      if (mood.jump) {
        // Ding, ding-a, ding, ding-a on the cymbal; a fill to close each verse
        const last = Math.floor(n / 4) % 12 === 11;
        noise(t, .3, .12, 'highpass', 7200); if (b % 2) { noise(late, .2, .09, 'highpass', 7600); noise(t, .06, .16, 'highpass', 9000); }
        if (b === 0 || b === 2) thump(t, .5); if (b === 3 && Math.random() < .35) thump(late, .35);
        if (last && b > 1) [0, 1 / 3, 2 / 3].forEach((k, i) => snare(t + BEAT * k, .16 + i * .05)); else if (b % 2) snare(t, .2); else if (Math.random() < .3) snare(late, .07);
        if (n % 48 === 0) noise(t, 1.1, .2, 'highpass', 5000);
        return;
      }
      noise(t, .28, b % 2 ? .1 : .07, 'highpass', 6500); if (b % 2) { noise(t + BEAT * 2 / 3, .16, .06, 'highpass', 7000); noise(t, .2, .16, 'bandpass', 1900); }
      if (b === 0 || (b === 2 && Math.random() < .4)) { const o = tone('sine', 110, t, .24, level(t, mood.kick, .24)); o.frequency.exponentialRampToValueAtTime(45, t + .12); } },
  };

  // A short look ahead keeps time steady even when the page is busy
  function tick() {
    choose();
    if (next < ctx.currentTime - .2) next = ctx.currentTime + .06;
    while (next < ctx.currentTime + .18) {
      const n = beat++, t = next; next += BEAT;
      on.forEach(p => parts[p.dataset.part](n, t));
      if (!calm.matches) setTimeout(() => on.forEach(p => p.querySelectorAll('.arm').forEach(a => { if (p.dataset.part === 'bass' || a.classList.contains('late') === !!(n % 2)) a.animate({ transform: ['none', `rotate(${{ bass: a.classList.contains('fret') ? 0 : 5, sax: 2.5, keys: 6 }[p.dataset.part] ?? 9}deg)`, 'none'] }, { duration: 240, easing: 'ease-out' }); })), Math.max(0, (t - ctx.currentTime) * 1000));
    }
  }
  function set(p, awake) {
    if (awake) on.add(p); else on.delete(p);
    if (p.dataset.part === 'sax' && saxOut) saxOut.gain.setTargetAtTime(awake ? SAX : 0, ctx.currentTime, .05);
    if (p.dataset.part === 'sax') late = awake;
    p.setAttribute('aria-pressed', awake); p.classList.toggle('up', awake); p.classList.toggle('nap', !awake);
    const full = on.size === players.length; all.textContent = full ? all.dataset.sleep : all.dataset.wake;
    if (on.size && !timer) { if (!ctx) start(); ctx.resume(); out.gain.cancelScheduledValues(0); choose(); out.gain.value = mood.loud; beat = 0; timer = setInterval(tick, 40);
      queueMicrotask(() => { if (!timer) return; if ([...on].some(q => q.dataset.part === 'sax')) { coming ||= pick(); rehearse(coming, true); } next = ctx.currentTime + .08; tick(); }); }
    if (!on.size && timer) { clearInterval(timer); timer = 0; out.gain.setTargetAtTime(0, ctx.currentTime, .08); setTimeout(() => { if (!timer) ctx.suspend(); }, 600); }
  }
  const hush = () => players.forEach(p => set(p, false));
  players.forEach(p => p.addEventListener('click', () => set(p, !on.has(p))));
  all.addEventListener('click', () => { const wake = on.size < players.length; players.forEach(p => set(p, wake)); });
  // The music stays in the room: leave the section or the tab and they go back to sleep
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && on.size) hush(); }).observe(room);
  document.addEventListener('visibilitychange', () => { if (document.hidden && on.size) hush(); });
}
