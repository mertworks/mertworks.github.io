{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  /* The ears on the name flick. */
  $$('.ear').forEach(e => {
    const flick = () => { if (!calm.matches) e.animate({ transform: ['none', 'rotate(-14deg) scaleY(.8)', 'rotate(7deg)', 'none'] }, { duration: 260, easing: 'ease-out' }); };
    e.addEventListener('pointerenter', flick);
    e.addEventListener('pointerdown', flick);
  });

  /* The red fold first screen: it follows the pointer. Only transforms, so it stays quick. */
  const fold = $('span.fold');
  if (fold && !calm.matches) {
    const head = $('header'), h1 = $('h1'), wine = $('.wine'); let x = -innerWidth * .5, x2 = x, want = null, running = 0;
    const rest = () => h1.clientWidth * (innerWidth > 820 ? .43 : .84);
    const draw = () => {
      const goal = want === null ? rest() : want; x += (goal - x) * .16; x2 += (goal - x2) * .085;
      fold.style.transform = `translateX(${x}px) skewX(-13deg)`; fold.firstChild.style.transform = `skewX(13deg) translateX(${-x}px)`; wine.style.transform = `translateX(${x2 + fold.offsetWidth * .8}px) skewX(-13deg)`;
      running = Math.abs(goal - x2) > .3 ? requestAnimationFrame(draw) : 0;
    };
    const go = v => { want = v; if (!running) running = requestAnimationFrame(draw); };
    head.addEventListener('pointermove', e => { const r = h1.getBoundingClientRect(); go(e.clientX - r.left - fold.offsetWidth / 2 + (e.clientY - r.top - innerHeight / 2) * .231); });
    head.addEventListener('pointerleave', () => go(null)); addEventListener('resize', () => go(null)); go(null);
  }

  /* The black cat on the moon screen: now and then it looks at you, now and then it has a good stretch. */
  const gaze = $('.gaze');
  if (gaze && !calm.matches) {
    // Each part has a resting shape plus a stretched one and a face-on one; any mix of the two can be drawn
    const nums = /-?(?:\d+\.?\d*|\.\d+)/g, read = t => t && t.match(nums).map(Number), now = { to: 0, dip: 0 };
    const parts = $$('[data-to],[data-look]', gaze).map(e => { const key = e.hasAttribute('transform') ? 'transform' : 'd', text = e.getAttribute(key); return { e, key, text, from: read(text), to: read(e.dataset.to), look: read(e.dataset.look), lag: +(e.dataset.lag ?? .08), k: 0, skull: e.matches('.skull') }; });
    const draw = () => parts.forEach(({ e, key, text, from, to, look, k, skull }) => { let i = 0; e.setAttribute(key, text.replace(nums, () => { const n = i++, a = from[n]; return ' ' + (a + (to ? (to[n] - a) * now.to : 0) + (look ? (look[n] - a) * k : 0) + (skull && n === 1 ? now.dip : 0)).toFixed(1); })); });
    const wait = ms => new Promise(r => setTimeout(r, ms)), ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, soft = t => .5 - Math.cos(Math.PI * t) / 2;
    const glide = (what, b, ms, curve = ease) => new Promise(done => { const a = now[what], t0 = performance.now(), f = time => { const t = Math.min(1, Math.max(0, (time - t0) / ms)); now[what] = a + (b - a) * curve(t); draw(); t < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    let busy = false;
    // A head turn. Eyes go first, then the head dips and comes round, then shoulders, collar and tag catch up.
    // Each starts with a hint of the other way and goes a touch too far before it settles.
    const round = t => { const c = .62; return t < .5 ? ((2 * t) ** 2 * ((c + 1) * 2 * t - c)) / 2 : ((2 * t - 2) ** 2 * ((c + 1) * (2 * t - 2) + c) + 2) / 2; };
    const swing = (b, ms = 1050) => new Promise(done => { parts.forEach(p => p.was = p.k); const t0 = performance.now();
      setTimeout(() => gaze.classList.add('blinking'), ms * .2); setTimeout(() => gaze.classList.remove('blinking'), ms * .46);
      const f = time => { const t = Math.min(1, Math.max(0, (time - t0) / ms)); parts.forEach(p => p.k = p.was + (b - p.was) * round(Math.min(1, Math.max(0, (t - p.lag) / .74)))); now.dip = 11 * Math.sin(Math.PI * Math.min(1, t / .85)) ** 2; draw(); t < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); });
    const look = async ms => { await swing(1); await wait(ms); await swing(0, 1200); };
    const stretch = async () => { gaze.classList.add('reaching'); await glide('to', 1, 950); await glide('to', .93, 420, soft); await glide('to', 1.03, 520, soft); await wait(260); gaze.classList.remove('reaching'); await glide('to', 0, 900); };
    const act = async f => { if (busy) return; busy = true; await f(); busy = false; };
    let turn = 0; const next = () => setTimeout(async () => { if (!document.hidden && gaze.getBoundingClientRect().bottom > 0) await act(turn++ % 2 ? () => look(2600) : stretch); next(); }, 5200);
    next(); gaze.addEventListener('click', () => act(stretch)); gaze.addEventListener('pointerenter', () => act(() => look(1500)));
  }

  /* The gray cat hanging from the E: grab him and swing him, or brush past him. His paws never let go. */
  const dangle = $('.dangle');
  if (dangle && !calm.matches) {
    const body = $('.sway', dangle), arms = $('.reach', dangle), legs = $$('.kick', dangle), rear = $('.trail', dangle), MAX = .68, LONG = 250;
    // Numbers for one spring: where it is, how fast it goes, how stiff it is, how quickly it calms down
    const spring = (k, c) => ({ x: 0, v: 0, k, c }), pull = (s, goal, dt) => { s.v += (s.k * (goal - s.x) - s.c * s.v) * dt; s.x += s.v * dt; };
    const lean = spring(330, 31), long = spring(260, 13), lag = [spring(70, 5), spring(54, 4.4), spring(38, 4)];
    const clamp = (v, m) => Math.min(m, Math.max(-m, v)), deg = r => r * 180 / Math.PI;
    let held = null, goal = 0, reach = 0, last = 0, frame = 0, clock = 0, brush = null;
    body.classList.remove('sway'); legs.forEach(l => l.classList.remove('kick')); dangle.classList.add('live');
    const draw = () => {
      const a = lean.x, turn = -a * .8, x = 150 + (LONG + long.x) * Math.sin(a), y = (LONG + long.x) * Math.cos(a), cos = Math.cos(-turn), sin = Math.sin(-turn);
      body.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${deg(turn).toFixed(2)}) translate(-150 -${LONG})`);
      // The arms run from shoulders that move to paws that don't, so the paws are worked out from the body's side
      arms.setAttribute('d', [[106, 62, -1], [194, 238, 1]].map(([sx, px, side]) => {
        const dx = px - x, dy = 6 - y, hx = 150 + dx * cos - dy * sin, hy = LONG + dx * sin + dy * cos;
        return `M${sx} ${LONG}C${sx + side * 36} 190 ${(hx + (sx - hx) * .34 + side * 19).toFixed(1)} ${(hy + (LONG - hy) * .34).toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`;
      }).join(''));
      const behind = i => clamp(-deg(lag[i].x - a), 38), kick = t => 1 - 8 * Math.cos(t * Math.PI / 1.1);
      legs.forEach((l, i) => l.setAttribute('transform', `rotate(${(kick(clock + i * .7) + behind(i)).toFixed(2)} ${i ? 182 : 116} 430)`));
      rear.setAttribute('transform', `rotate(${behind(2).toFixed(2)} 170 436)`);
    };
    const step = dt => {
      clock += dt;
      if (held) pull(lean, goal, dt);
      else { lean.v += (-13.7 * (Math.sin(lean.x) - .038 * Math.sin(clock * 1.12)) - .8 * lean.v) * dt; lean.x += lean.v * dt; if (Math.abs(lean.x) > MAX) { lean.x = clamp(lean.x, MAX); lean.v *= -.3; } }
      pull(long, held ? reach : 0, dt); lag.forEach(l => pull(l, lean.x, dt));
    };
    const tick = now => { let t = Math.min(.05, (now - last) / 1000); last = now; for (; t > 0; t -= 1 / 240) step(Math.min(t, 1 / 240)); draw(); frame = requestAnimationFrame(tick); };
    new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); if (e.isIntersecting) { last = performance.now(); frame = requestAnimationFrame(tick); } }).observe(dangle);
    // The pointer as seen from the edge he hangs on: how far round, how far out
    const at = e => { const r = dangle.getBoundingClientRect(), u = r.width / 300, x = (e.clientX - r.left) / u - 150, y = (e.clientY - r.top) / u - 30; return { x, round: Math.atan2(x, Math.max(y, 60)), out: Math.hypot(x, y) }; };
    dangle.addEventListener('pointerdown', e => {
      if (e.button || held) return; e.preventDefault(); dangle.setPointerCapture(e.pointerId); const p = at(e);
      held = { id: e.pointerId, round: p.round - lean.x, out: p.out, x: p.x, far: 0, time: e.timeStamp }; goal = lean.x; reach = 0; dangle.classList.add('held');
    });
    dangle.addEventListener('pointermove', e => {
      const p = at(e);
      if (held) { if (e.pointerId !== held.id) return; goal = MAX * Math.tanh((p.round - held.round) / MAX); reach = 40 * Math.tanh((p.out - held.out) / 160); held.far = Math.max(held.far, Math.abs(p.x - held.x)); return; }
      if (e.pointerType === 'mouse' && brush && e.timeStamp - brush.time < 80) { const by = p.x - brush.x, speed = Math.abs(by) / Math.max(1, e.timeStamp - brush.time); lean.v = clamp(lean.v + by * .006 * Math.min(1, speed / .6), 2.4); }
      brush = { x: p.x, time: e.timeStamp };
    });
    dangle.addEventListener('pointerleave', () => { brush = null; });
    const drop = e => {
      if (!held || e.pointerId !== held.id) return;
      // A quick tap, not a pull: just give him a little push
      if (e.type === 'pointerup' && held.far < 8 && e.timeStamp - held.time < 300) lean.v += held.x > 0 ? -1.1 : 1.1;
      lean.v = clamp(lean.v, 2.6); held = brush = null; dangle.classList.remove('held');
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => dangle.addEventListener(n, drop));
  }

  /* Projects open out of their cat. */
  let from = null, pressed = null;
  const spot = link => { const c = link && $('.cast', link); if (!c) return [innerWidth / 2, innerHeight / 2]; const b = c.getBoundingClientRect(); const within = (v, max) => Math.min(max, Math.max(0, v)); return [within(b.x + b.width / 2, innerWidth), within(b.y + b.height / 2, innerHeight)]; };
  const circle = (r, [x, y]) => `circle(${r}px at ${x}px ${y}px)`;
  const far = () => Math.hypot(innerWidth, innerHeight) * 1.05;
  const project = () => { const id = decodeURIComponent(location.hash.slice(1)); const d = id && document.getElementById(id); return d instanceof HTMLDialogElement ? d : null; };
  function show(d) {
    if (d.open) return; from = pressed?.dataset.open === d.id ? pressed : $(`[data-open="${d.id}"]`); d.showModal(); d.scrollTop = 0; $('h2', d).focus({ preventScroll: true });
    if (!calm.matches) { const o = spot(from); d.animate({ clipPath: [circle(0, o), circle(far(), o)] }, { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)' }); }
  }
  function hide(d) {
    if (!d.open || d.leaving) return; const link = from || $(`[data-open="${d.id}"]`);
    const end = () => { d.leaving = false; d.close(); link?.focus({ preventScroll: true }); };
    if (calm.matches) return end(); d.leaving = true; const o = spot(link);
    d.animate({ clipPath: [circle(far(), o), circle(0, o)] }, { duration: 340, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' }).finished.then(a => { end(); a.cancel(); });
  }
  const sync = () => { const p = project(); $$('dialog').forEach(d => { if (d !== p) hide(d); }); if (p) show(p); };
  let pushed = false;
  $$('[data-open]').forEach(a => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); pressed = a; history.pushState(null, '', a.getAttribute('href')); pushed = true; sync(); }));
  const leave = () => { if (pushed) { pushed = false; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); sync(); } };
  $$('dialog').forEach(d => { d.addEventListener('cancel', e => { e.preventDefault(); leave(); }); $('.x', d).addEventListener('click', leave); });
  addEventListener('popstate', sync); sync();
  /* The next project opens over this one, out of its cat. */
  $$('.next').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault();
    const old = a.closest('dialog'), o = spot(a); history.replaceState(null, '', a.getAttribute('href')); const d = project();
    pressed = null; from = $(`[data-open="${d.id}"]`); d.showModal(); d.scrollTop = 0;
    const done = () => { old.close(); $('h2', d).focus({ preventScroll: true }); };
    if (calm.matches) done(); else d.animate({ clipPath: [circle(0, o), circle(far(), o)] }, { duration: 520, easing: 'cubic-bezier(.5,0,.2,1)' }).finished.then(done);
  }));

  /* Headings land letter by letter when you reach them. */
  const land = new IntersectionObserver(seen => seen.forEach(s => { if (s.isIntersecting) { land.unobserve(s.target); s.target.classList.add('land'); } }), { threshold: .5 });
  $$('main h2').forEach(h => {
    const text = h.textContent, full = document.createElement('span'), show = document.createElement('span'); let i = 0;
    full.className = 'vh'; full.textContent = text; show.ariaHidden = 'true';
    text.split(' ').forEach((word, w) => { if (w) show.append(' '); const box = document.createElement('span'); box.className = 'wd'; for (const c of word) { const l = document.createElement('span'); l.textContent = c; l.style.setProperty('--i', i); l.style.setProperty('--r', [7, -9, 5, -6, 10, -7, 8, -10][i++ % 8]); box.append(l); } show.append(box); });
    h.replaceChildren(full, show); land.observe(h);
  });

  /* The office: the cat hops onto whatever you pick, and the line below says what I did with it. */
  $$('.desk').forEach(desk => {
    const cat = $('.hop', desk), all = $$('.row button', desk), at = b => [all.indexOf(b) * 20 + 4.5, b.dataset.y / 10];
    let on = all.at(-1);
    const hop = b => {
      if (b === on) return; const [x0, y0] = at(on), [x, y] = at(b), was = getComputedStyle(cat).translate, air = 300 + Math.abs(x - x0) * 2.5; on = b;
      all.forEach(o => o.setAttribute('aria-pressed', o === b)); $('.did', desk).textContent = b.dataset.say; cat.style.translate = `${x}cqw ${y}cqw`;
      if (calm.matches) return; desk.getAnimations({ subtree: true }).forEach(a => a.id === 'hop' && a.cancel());
      const go = (e, frames, options) => e.animate(frames, { id: 'hop', ...options });
      go(cat, [{ translate: was, easing: 'cubic-bezier(.3,.5,.6,1)' }, { translate: `${(x0 + x) / 2}cqw ${Math.min(y0, y) - 5}cqw`, easing: 'cubic-bezier(.4,0,.8,.6)' }, { translate: `${x}cqw ${y}cqw` }], { duration: air });
      go(cat.firstElementChild, { transform: ['scale(1.12,.86)', `rotate(${x > x0 ? 9 : -9}deg) scale(.95,1.06)`, 'none'] }, { duration: air });
      go(cat.firstElementChild, { transform: ['none', 'scale(1.1,.88)', 'scale(.98,1.03)', 'none'] }, { duration: 260, delay: air });
      go($('.obj', b), { transform: ['none', 'scale(1.02,.94)', 'none'] }, { duration: 220, delay: air });
    };
    all.forEach(b => { b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hop(b); }); b.addEventListener('click', () => hop(b)); });
  });

  /* Skills: the cats of the projects that used it stay, the others step back. */
  const tools = $$('[data-in]'), uses = $$('[data-use]'); let kept = null;
  const match = b => uses.forEach(a => a.classList.toggle('out', !!b && !b.dataset.in.split(' ').includes(a.dataset.use)));
  tools.forEach(b => {
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') match(b); }); b.addEventListener('pointerleave', () => match(kept));
    b.addEventListener('click', () => { kept = kept === b ? null : b; tools.forEach(x => x.setAttribute('aria-pressed', x === kept)); match(kept); });
  });

  /* One seat by the contact buttons goes to a different cat each visit, and to the next one on a tap. */
  const seat = $('.seat'), guests = $$('.guest'); let sits = Math.floor(Math.random() * guests.length);
  const sitDown = () => guests.forEach((g, i) => g.hidden = i !== sits); sitDown();
  seat.addEventListener('click', () => { sits = (sits + 1) % guests.length; sitDown(); if (!calm.matches) guests[sits].animate({ transform: ['translateY(45%)', 'translateY(-5%)', 'none'] }, { duration: 260, easing: 'ease-out' }); });

  /* Leave the page alone for a while and the cats fall asleep. */
  let doze; const awake = () => { document.documentElement.classList.remove('idle'); clearTimeout(doze); doze = setTimeout(() => document.documentElement.classList.add('idle'), 20000); };
  ['pointermove', 'pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, awake, { passive: true })); awake();

  /* The address is only put together here, so simple scrapers miss it. */
  const mail = $('.mail'), reach = $('.reach'), address = atob([...mail.dataset.m].reverse().join('')), to = encodeURIComponent(address);
  $('.addr').textContent = address;
  $('[data-via=gmail]').href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + to;
  $('[data-via=outlook]').href = 'https://outlook.live.com/mail/0/deeplink/compose?to=' + to;
  $('[data-via=app]').href = 'mailto:' + address;
  mail.addEventListener('click', () => { reach.hidden = !reach.hidden; mail.setAttribute('aria-expanded', !reach.hidden); if (!reach.hidden) reach.scrollIntoView({ block: 'nearest' }); });
  $('.copy').addEventListener('click', async e => { const b = e.currentTarget, was = b.dataset.was ??= b.textContent; try { await navigator.clipboard.writeText(address); b.textContent = b.dataset.ok; } catch { b.textContent = address; } clearTimeout(b.t); b.t = setTimeout(() => b.textContent = was, 4000); });
}
