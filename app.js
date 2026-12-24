// Everything on the stage is a pure function of p (0..1), so the journey runs backwards too.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const Q = new URLSearchParams(location.search), shot = Q.has('screenshot');
  const calm = Q.has('reducedMotion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  const seg = (p, a, b) => clamp((p - a) / (b - a)), smooth = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 2.4;
  const G = window.CIRO; // measured from the painted layers by work/build.mjs
  const STOPS = [0, .235, .318, .5, .66, .835, 1];
  const S = Object.fromEntries($$('.sc').map(e => [e.id, e]));
  const FX = { s1: .5, s2: .69, s3: .4, s4: .61, s5: .7, s6: .45, tun: .5, coach: .5, water: .5, cyp: .5 };
  const E = { rail: $('#rail'), title: $('#title'), sub: $('#sub'), amber: $('#amber'), deep: $('#deep'), dark: $('#dark'), lamp: $('#lamp'), wires: $('#wires'), diver: $('#diver'), splash: $('#splash'), top: $('#top') };
  const layer = n => $(`[data-l="${n}"]`);
  const L = Object.fromEntries($$('[data-l]').map(e => [e.dataset.l, e]));
  let door = null, vw, vh, W, H, tall, X = {}, Y, D = 0;

  // images: phones get the 2048 set
  const phone = matchMedia('(pointer: coarse)').matches;
  document.documentElement.classList.toggle('phone', phone);
  let enter = calm || shot || Q.has('p') ? 1 : -.12; // the train drives in once the page has loaded
  const size = phone ? 1600 : Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) > 2100 ? 3840 : 2048;
  const src = n => `${n}-${size}.webp`;
  const ready = i => i.complete && i.naturalWidth ? Promise.resolve() : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 15000); });

  $$('.train').forEach(t => {
    const n = t.classList.contains('night') ? '-night' : '';
    for (let i = 0; i < +t.dataset.coaches; i++) t.append(Object.assign(new Image(), { alt: '' }));
    t.append(Object.assign(new Image(), { alt: '' }));
    [...t.children].forEach((c, i, a) => c.dataset.s = (i === a.length - 1 ? 'loco' : 'car') + n);
  });
  const NP = 24;
  $$('.puffs').forEach(b => { for (let i = 0; i < NP; i++) { const m = new Image(); m.alt = ''; m.dataset.s = 'puff' + i % 3 + (b.closest('#s5') ? '-night' : ''); b.append(m); } });
  const load = root => { const a = $$('[data-l],[data-s]', root).filter(i => !i.src); a.forEach(i => i.decoding = 'sync'); a.forEach(i => i.src = i.dataset.l ? src(i.dataset.l) : `${i.dataset.s}.webp`); return Promise.all(a.map(ready)); };

  // telegraph wires: one repeating strip
  { let s = ''; for (const y of [236, 262, 300]) { s += `<path d="M0 ${y}`; for (let x = 0; x < 4000; x += 1000) s += `Q${x + 500} ${y + 130} ${x + 1000} ${y}`; s += '" fill="none" stroke="#1f2b2b" stroke-width="3.2"/>'; }
    for (let x = 0; x <= 4000; x += 1000) s += `<path d="M${x - 9} 190h18l5 560h-28z" fill="#2a1f1a"/><path d="M${x - 46} 229h92v11h-92zM${x - 46} 255h92v11h-92zM${x - 34} 293h68v11h-68z" fill="#2a1f1a"/>`;
    E.wires.innerHTML = s; }

  $$('.puffs').forEach(b => b.style.display = 'none');
  const T = {}; // trains: element, height, width
  function layout() {
    vw = innerWidth; vh = innerHeight; tall = vw < vh;
    H = Math.max(vh, vw * 9 / 16) * 1.08; W = H * 16 / 9; Y = (vh - H) / 2;
    for (const k in S) { X[k] = clamp(vw / 2 - (tall ? FX[k] : .5) * W, vw - W, 0); Object.assign(S[k].style, { left: X[k] + 'px', top: Y + 'px', width: W + 'px', height: H + 'px' }); }
    const hs = { s1: tall ? .34 : .4, s3: .12, s5: .115, s6: tall ? .19 : .25 };
    for (const k in hs) $$('.train', S[k]).forEach(t => { const h = hs[k] * H; t.style.height = h + 'px'; (T[k] ??= []).push(t); T[k + 'h'] = h; t._w = h * (G.loco + G.car * +t.dataset.coaches); t.style.width = t._w + 'px'; });
    for (const k in hs) T[k] = [...new Set(T[k])];
    const tw = tall ? vw * .86 : Math.min(vw * .7, vh * 1.32), tx = vw / 2 - tw / 2 - X.s1, ty = (tall ? .17 : .115) * vh - Y;
    Object.assign(E.title.style, { left: tx + 'px', top: ty + 'px', width: tw + 'px', height: tw * 330 / 960 + 'px' });
    Object.assign(E.sub.style, { left: vw / 2 - X.s1 + 'px', top: (tall ? vh - $('#go').offsetHeight - Math.max(20, vh * .035) - 20 : vh * .89) - Y + 'px' }); $$('.rail').forEach(r => r.style.height = .05 * H + 'px');
    E.diver.style.height = .085 * H + 'px'; E.splash.style.height = .13 * H + 'px';
  }

  const on = (el, v) => { const s = v ? 'visible' : 'hidden'; if (el._v !== s) { el.style.visibility = el._v = s; } return v; };
  const tf = (el, x, y, s = 1, r = 0) => { el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${r ? ` rotate(${r.toFixed(2)}deg)` : ''}${s !== 1 ? ` scale(${s.toFixed(4)})` : ''}`; };

  // the chimney keeps breathing while the page is still: clock adds to the puffs, not to the wheels
  let clock = 0, boost = 0;
  const lastRun = {};
  function train(k, nose, base, dist) {
    const h = T[k + 'h'], bob = Math.sin(dist * 9) * h * .004;
    const main = T[k][T[k].length - 1];
    tf(main, nose - main._w, base - h + bob);
    if (T[k].length > 1) T[k][0].style.transform = `translate3d(${nose - main._w}px,${base + h * .06}px,0) scaleY(-1)`;
    lastRun[k] = [nose, base, dist];
  }

  function smoke(k, nose, base, run) {
    const h = T[k + 'h'], dist = run + clock;
    const gap = .4, tail = { s1: 8, s3: 3.6, s5: 5, s6: 2 }[k], n = Math.floor(dist / gap), box = $('.puffs', S[k]).children;
    for (let j = 0; j < NP; j++) {
      // a puff keeps its own element for its whole life, so nothing pops
      const i = n - ((n - j) % NP + NP) % NP, age = dist - i * gap, life = age / tail, m = box[j];
      if (!on(m, i >= 0 && life < 1 && dist > 0)) continue;
      const wob = Math.sin(i * 12.9) , d = h * (.24 + .46 * age ** .62) * (1 - life ** 4);
      m.style.width = h * 1.2 + 'px';
      m.style.transformOrigin = '0 0';
      const cx = nose - h * G.chimX - age * h * .93 + wob * h * .05 * age, cy = base - h * (1 - G.chimY) - h * (.1 + .36 * age ** .66 + wob * .05 * Math.sqrt(age));
      const s = d / (h * 1.2);
      m.style.transform = `translate3d(${cx - d / 2}px,${cy - d / 2}px,0) scale(${s.toFixed(4)})`;
      m.style.opacity = (1 - life ** 2).toFixed(3);
    }
  }

  function render(p) {
    const A = 1.0;
    // 1. snow: the train crosses the title, then we go in through a window
    if (on(S.s1, p < .176)) {
      const h = T.s1h, t = seg(p, 0, .15), base = (tall ? .8 : .832) * H, z = smooth(seg(p, .122, .176));
      tf(E.rail, 0, base - h * .012);
      const n0 = vw * (tall ? .93 : .6) - X.s1, n1 = vw / 2 - X.s1 + h * G.winX;
      let nose = lerp(n0, n1, t ** 2.4);
      nose -= (1 - clamp(enter)) ** 2 * (nose + X.s1 + 12);
      const dist = .22 + (nose - n0) / h; D = dist;
      train('s1', nose, base, dist);
      tf(L['s1-scene'], -t * .022 * W, 0, 1.05);
      tf(E.title, -t * .05 * W, -t * .03 * H); E.title.style.opacity = 1 - seg(p, .07, .11);
      E.sub.style.opacity = 1 - seg(p, .03, .06);
      tf(L['s1-near'], -t * .13 * W, t * .03 * H + z * .25 * H, 1.14 + t * .12);
      const wx = nose - h * G.winX, wy = base - h * (1 - G.winY), s = 19 ** z;
      S.s1.style.transformOrigin = '0 0';
      const cx = lerp(X.s1 + wx, vw / 2, z), cy = lerp(Y + wy, vh / 2, z);
      tf(S.s1, z ? cx - s * wx - X.s1 : 0, z ? cy - s * wy - Y : 0, s);
      const g = seg(p, .16, .176) ** 2;
      // what the zoom has pushed off screen isn't drawn at 19 times its size
      const gone = (el, v) => { const d = v ? 'none' : ''; if (el._d !== d) el.style.display = el._d = d; };
      gone(E.title, p > .111); gone(E.sub, p > .061); for (const el of [E.rail, $('.puffs', S.s1), L['s1-near']]) gone(el, s > 3.2);
      S.s1.style.willChange = z ? 'transform' : 'auto';
      door = null;
      if (on(E.amber, z > .12)) {
        const ww = lerp(G.winW * h * s, vw * 1.001, g) / 2, hh = lerp(G.winH * h * s, vh * 1.001, g) / 2;
        if (z > .3) door = { cx, cy, ww, hh, r: 5 * s * (1 - g) };
        E.amber.style.opacity = seg(z, .12, .3) * (1 - .97 * seg(p, .15, .174));
        E.amber.style.clipPath = `inset(${cy - hh}px ${vw - cx - ww}px ${vh - cy - hh}px ${cx - ww}px round ${6 * s * (1 - g)}px)`;
      }
    } else { door = null; on(E.amber, false); }

    // 2. the compartment: wires go by, then the tunnel takes the window
    const warm = !door && p < .176; // drawn invisibly from the start, so the window opens without a hitch
    if (on(S.s2, p < .368)) {
      S.s2.style.opacity = warm ? .002 : 1;
      const t = seg(p, .13, .345), go = t * 3.4; D = 40 + go * 5;
      L['s2-far'].style.transformOrigin = '0 0'; tf(L['s2-far'], lerp(.42, .1, t) * W, .13 * H, .8);
      tf(E.wires, -((go * W) % (.375 * W)), Math.sin(go * 7) * .003 * H);
      const d = seg(p, .282, .296); tf(E.dark, lerp(1, .36, d) * W, 0); on(E.dark, d > 0); on(E.lamp, d > 0);
      E.lamp.style.opacity = smooth(seg(p, .286, .3));
      const z = seg(p, .338, .367), s = 3.1 ** (z * z * .4 + z * .6), [ax, ay] = G.win, e = smooth(z);
      S.s2.style.transformOrigin = '0 0';
      const cx = lerp(X.s2 + ax * W, vw / 2, e), cy = lerp(Y + ay * H, vh / 2, e);
      if (door) { // seen through the coach window, growing with it
        const k = Math.max(2 * door.ww / vw, 2 * door.hh / vh), lx = vw / 2 - X.s2, ly = vh / 2 - Y, a = door.ww / k, b = door.hh / k;
        S.s2.style.clipPath = `inset(${ly - b}px ${W - lx - a}px ${H - ly - b}px ${lx - a}px round ${door.r / k}px)`;
        tf(S.s2, door.cx - k * lx - X.s2, door.cy - k * ly - Y, k);
      } else { S.s2.style.clipPath = 'none'; tf(S.s2, z ? cx - s * ax * W - X.s2 : 0, z ? cy - s * ay * H - Y : 0, s); }
      tf(L['s2-near'], Math.sin(go * 11) * .0006 * W, Math.sin(go * 17) * .0009 * H, 1.015);
      tf(L['s2-mid'], lerp(.012, -.012, t) * W, Math.sin(go * 17 + 1) * .0017 * H + ((tall ? -.1 : .1) + z * .7) * H, 1.04);
    }

    // 3. out of the tunnel into the canyon
    const tz = seg(p, .358, .432), ts = .05 * 92 ** tz;
    if (on(S.tun, p >= .366 && p < .432)) { S.tun.style.transformOrigin = `${G.tun[0] * 100}% ${G.tun[1] * 100}%`; tf(S.tun, lerp(0, vw / 2 - X.tun - G.tun[0] * W, 1), lerp(0, vh / 2 - Y - G.tun[1] * H, 1), ts); }
    if (on(S.s3, p >= .366 && p < .612)) {
      const t = seg(p, .366, .61), h = T.s3h, tr = seg(p, .41, .6), nose = lerp(.2 * vw, .84 * vw, tr) + h * G.chimX - X.s3;
      if (ts < 3.4) { const w = W * ts * .17, hh = H * ts * .345; S.s3.style.clipPath = `inset(${vh / 2 - Y - hh}px ${W - (vw / 2 - X.s3) - w}px ${H - (vh / 2 - Y) - hh}px ${vw / 2 - X.s3 - w}px)`; } else S.s3.style.clipPath = 'none';
      tf(L['s3-scene'], lerp(.012, -.02, t) * W, 0, 1.05);
      tf(L.viaduct, lerp(.03, -.05, t) * W, .25 * H, 1.12);
      const deck = (.5 + (G.deck - .5) * 1.12 + .25) * H;
      train('s3', nose, deck + h * .13, 3 + tr * 16);
      tf(L['s3-near'], lerp(.05, -.06, t) * W + (tall ? -.1 * W : .06 * W), lerp(-.13, -.06, t) * H, 1.14);
      if (p > .43) D = 60 + tr * 16;
    }

    // 4. a coach goes past and it's Mostar
    const c = seg(p, .56, .612), ctx = lerp(-1, 1, c) * (W * .46 + vw * .5), edge = vw / 2 + ctx;
    if (on(S.coach, c > 0 && c < 1)) tf(S.coach, vw / 2 - X.coach - W / 2 + ctx, Math.sin(c * 40) * .002 * H);
    if (on(S.s4, c > 0 && p < .772)) {
      const t = seg(p, .56, .77), f = seg(p, .69, .728), z = smooth(seg(p, .685, .765)), s = 1 + z * .3;
      S.s4.style.clipPath = c < 1 ? `inset(0 ${Math.max(0, W - (edge - X.s4))}px 0 0)` : 'none';
      S.s4.style.transformOrigin = `${G.hit[0] * 100}% 62%`; tf(S.s4, 0, -z * .05 * H, s);
      const px = tall ? 0 : .045 * W * (1 - z); tf(L['s4-scene'], px, 0, tall ? 1 : 1.1); const sc = tall ? 1 : 1.1, at = ([x, y]) => [.5 * W + (x - .5) * W * sc + px, .5 * H + (y - .5) * H * sc], a0 = at(G.crown), a1 = at(G.hit);
      tf(L['s4-near'], lerp(.06, -.05, t) * W, lerp(.01, .03, t) * H + z * .16 * H, 1.1 + z * .2);
      if (on(E.diver, f > 0 && f < 1)) tf(E.diver, lerp(a0[0], a1[0], f) - .06 * H, lerp(a0[1], a1[1], f * f) - (.045 + .09 * f * (1 - f)) * H, 1, lerp(-58, 22, smooth(f)));
      const q = seg(p, .7265, .756);
      if (on(E.splash, q > 0 && q < 1)) { const k = Math.sin(Math.PI * q ** .6); E.splash.style.transformOrigin = '50% 100%'; tf(E.splash, a1[0] - .08 * H, a1[1] - .115 * H, .25 + k * .95); E.splash.style.opacity = 1 - q ** 4; }
    }
    // under we go
    const u = seg(p, .732, .772);
    if (on(S.water, u > 0 && p < .785)) tf(S.water, Math.sin(u * 5) * .008 * W, lerp(1, -.36, u) * H, 1.03);
    const dp = seg(p, .762, .774); if (on(E.deep, dp > 0 && p < .81)) E.deep.style.opacity = dp;

    // 5. up on the flooded field, at night
    if (on(S.s5, p >= .774 && p < .928)) {
      const t = seg(p, .774, .925), r = smooth(seg(p, .774, .806));
      S.s5.style.opacity = r; tf(S.s5, 0, (1 - r) * .035 * H);
      tf(L['s5-scene'], lerp(.015, -.02, t) * W, 0, 1.05);
      const tr = seg(p, .78, .925), nose = lerp(.22 * vw, .84 * vw, tr) + T.s5h * G.chimX - X.s5, by = (.5 + (G.cause - .5) * 1.05) * H;
      train('s5', nose, by + T.s5h * .02, 4 + tr * 13); D = 90 + tr * 13;
      tf(L['s5-near'], lerp(.05, -.07, t) * W, lerp(.015, .03, t) * H, 1.14);
    }

    // 6. past the cypresses, the sea
    const y = seg(p, .888, .93), cy = lerp(1, -1, y) * (W * .36 + vw * .5), e2 = vw / 2 + cy;
    if (on(S.cyp, y > 0 && y < 1)) tf(S.cyp, vw / 2 - X.cyp - W / 2 + cy, 0, 1.08);
    if (on(S.s6, y > 0)) {
      const t = seg(p, .888, 1), tr = out(seg(p, .905, .99)), h = T.s6h;
      S.s6.style.clipPath = y < 1 ? `inset(0 0 0 ${Math.max(0, e2 - X.s6)}px)` : 'none';
      tf(L['s6-scene'], lerp(.018, -.012, t) * W, 0, 1.05);
      const nose = lerp(-.1, tall ? .9 : .7, tr) * vw - X.s6; tf($('.rail', S.s6), 0, .922 * H); train('s6', nose, .925 * H, 1 + tr * 7); if (p > .93) D = 110 + tr * 7;
      tf(L['s6-near'], lerp(.13, .06, t) * W + (tall ? -.12 * W : 0), lerp(-.14, -.07, t) * H, 1.1);
    }

    for (const [id, a, b, e = .014] of [['c2a', .2, .278], ['c2b', .296, .34], ['c3', .435, .556], ['c4', .616, .692], ['c5', .8, .884], ['c6', .945, 2]]) {
      const el = document.getElementById(id), i = seg(p, a, a + e), o = seg(p, b - e, b), v = i * (1 - o);
      if (on(el, v > .01)) { el.style.opacity = v; el.style.transform = `translate3d(0,${((1 - smooth(i)) * 26 - smooth(o) * 26).toFixed(1)}px,0)`; }
    }
    const hd = p > .012; if (E.top._h !== hd) { E.top._h = hd; E.top.classList.toggle('on', hd); E.top.inert = !hd; }
  }

  // sound: synthesised, one chuff per quarter turn of the wheels
  let ac, bus, wet, noise, beat = 0, lastP = 0;
  function sound(v) {
    if (v && !ac) {
      ac = new (window.AudioContext || webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = .5; bus.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const ir = ac.createBuffer(2, ac.sampleRate * 1.8, ac.sampleRate); for (let k = 0; k < 2; k++) { const r = ir.getChannelData(k); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3; }
      const cv = ac.createConvolver(); cv.buffer = ir; wet = ac.createGain(); wet.gain.value = .05; wet.connect(cv); cv.connect(bus);
    }
    if (ac) v ? ac.resume() : ac.suspend();
    if (v) setTimeout(whistle, 80);
  }
  const live = () => ac && ac.state === 'running';
  function chuff(far) {
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise;
    f.type = 'bandpass'; f.frequency.setValueAtTime(beat % 4 ? 520 : 720, t); f.frequency.exponentialRampToValueAtTime(170, t + .2); f.Q.value = .7;
    const v = (beat % 4 ? .4 : .62) * far; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .018); g.gain.exponentialRampToValueAtTime(.0001, t + .24);
    s.connect(f).connect(g); g.connect(bus); g.connect(wet); s.start(t, Math.random() * .6, .3);
  }
  function whistle() {
    if (!live()) return; const t = ac.currentTime;
    for (const [hz, v] of [[523, .07], [659, .06], [784, .05]]) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hz * .94, t); o.frequency.linearRampToValueAtTime(hz, t + .12); o.frequency.setValueAtTime(hz, t + .8); o.frequency.linearRampToValueAtTime(hz * .92, t + 1.05); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .08); g.gain.setValueAtTime(v, t + .8); g.gain.linearRampToValueAtTime(.0001, t + 1.1); o.connect(g); g.connect(bus); g.connect(wet); o.start(t); o.stop(t + 1.15); }
  }
  function hear(p) {
    if (live()) {
      const b = Math.floor(D / .45); if (b !== beat) { const jump = Math.abs(b - beat) > 8; beat = b; const now = performance.now(); if (!jump && now - (hear.t || 0) > 85) { hear.t = now; chuff(p > .6 && p < .774 ? .12 : p > .43 && p < .9 ? .5 : 1); } }
      wet.gain.setTargetAtTime(p > .285 && p < .42 ? .8 : .05, ac.currentTime, .12);
      for (const w of [.405, .8, .96]) if (lastP < w && p >= w) whistle();
    }
    lastP = p;
  }

  // while the journey is moving, the funnel throws the same clouds a tap does
  let movingUntil = 0, nextPuff = 0;
  function chimney(now, p) {
    if (now > movingUntil || now < nextPuff || (phone && $$('.pop.live').length > 7)) return;
    const clear = () => $$('.pop.live').forEach(m => m.remove());
    // only where an engine is in plain view (not in the compartment, the tunnel or Mostar)
    const k = p < .12 ? 's1' : p > .4 && p < .565 ? 's3' : p > .79 && p < .895 ? 's5' : p > .925 ? 's6' : null;
    if (!k) return clear(); // don't let clouds drift into a scene with no engine
    const loco = $('.train:not(.mirror) img:last-child', S[k]), r = loco.getBoundingClientRect(), h = r.height;
    const x = r.right - h * G.chimX, y = r.top + h * G.chimY;
    if (x < 0 || x > vw + h) return;
    nextPuff = now + (phone ? 170 : 100);
    const size = Math.max(54, h * (.6 + Math.random() * .25));
    const m = puff(x, y - size * .15, size, Math.max(70, h * (.8 + Math.random() * .5)), k === 's5', Math.max(50, h * .7), 750 + Math.random() * 300);
    if (m) { m.classList.add('live'); m.style.zIndex = 'auto'; S[k].after(m); }
  }

  // micro interactions
  const engineAt = (x, y) => $$('.train:not(.mirror) img:last-child').find(e => {
    if (getComputedStyle(e).visibility !== 'visible') return false;
    const r = e.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom;
  });
  function puff(x, y, size, rise, night, back = 0, life = 900 + Math.random() * 500) {
    if (calm) return;
    const m = Object.assign(new Image(), { alt: '', className: 'pop', src: `puff${Math.random() * 3 | 0}${night ? '-night' : ''}.webp` });
    Object.assign(m.style, { left: x - size / 2 + 'px', top: y - size / 2 + 'px', width: size + 'px' });
    document.body.append(m);
    m.animate([{ transform: 'scale(.3)', opacity: .95 }, { transform: `translate(${(Math.random() - .7) * rise - back}px,${-rise}px) scale(1.25)`, opacity: 0 }], { duration: life, easing: 'ease-out' }).onfinish = () => m.remove();
    return m;
  }
  addEventListener('click', e => {
    if (e.target.closest('button,a,dialog')) return;
    const loco = engineAt(e.clientX, e.clientY);
    if (!loco) return puff(e.clientX, e.clientY, 46, 50, false);
    const r = loco.getBoundingClientRect(), h = r.height, x = r.right - h * G.chimX, y = r.top + h * G.chimY, night = !!loco.closest('#s5');
    for (let i = 0; i < 6; i++) setTimeout(() => puff(x, y - h * .1, h * (.45 + Math.random() * .3), h * (.6 + Math.random() * .5), night), i * 90);
    if (!calm) { boost = 3; loco.parentNode.animate([{ translate: '0 0' }, { translate: '0 -9px' }, { translate: '0 0' }, { translate: '0 -3px' }, { translate: '0 0' }], { duration: 520 }); }
    whistle();
  });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') document.body.classList.toggle('over', !!engineAt(e.clientX, e.clientY)); }, { passive: true });

  $('#copymail').onclick = async e => {
    const b = e.currentTarget, mail = 'rafatverse@gmail.com';
    let ok = false;
    try { await navigator.clipboard.writeText(mail); ok = true; } catch {
      const t = Object.assign(document.createElement('textarea'), { value: mail }); document.body.append(t); t.select();
      try { ok = document.execCommand('copy'); } catch {} t.remove();
    }
    b.textContent = ok ? 'Copied \u2713' : 'Select the email above to copy';
    clearTimeout(b._t); b._t = setTimeout(() => b.textContent = 'Copy email', 2200);
  };

  // driving
  const max = () => document.documentElement.scrollHeight - innerHeight;
  let cur = 0, last = -1, ride = 0, then = 0, pos = 0;
  const btn = $('#auto');
  const drive = v => { ride = v; pos = scrollY; btn.setAttribute('aria-pressed', v !== 0); btn.textContent = v ? 'Brake' : 'Full steam'; };
  const target = () => { const p = clamp(scrollY / max()); return calm ? STOPS.reduce((a, b) => Math.abs(b - p) < Math.abs(a - p) ? b : a) : p; };
  function tick(now) {
    const dt = Math.min(50, now - then); then = now;
    if (ride) { pos = clamp(pos + ride * dt * max() / 1000, 0, max()); scrollTo(0, pos); if (pos <= 0 || pos >= max()) drive(0); }
    if (enter < 1) { enter = Math.min(1, enter + dt / 3600 * (scrollY > 8 ? 6 : 1)); last = -1; if (enter > 0 && enter < .9) movingUntil = now + 120; }
    const t = target(); cur = calm ? t : Math.abs(t - cur) < 1e-5 ? t : cur + (t - cur) * (1 - Math.exp(-dt / 110));
    if (cur !== last) { if (last >= 0 && Math.abs(cur - last) > dt * 3e-6) movingUntil = now + 120; render(cur); hear(cur); last = cur; }
    go.classList.toggle('on', enter >= 1 && cur < .02 && !ride);
    if (!calm) {
      clock += dt / 1000 * boost; boost *= Math.exp(-dt / 600);
      chimney(now, cur);
    }
    requestAnimationFrame(tick);
  }
  for (const ev of ['wheel', 'touchstart', 'keydown']) addEventListener(ev, e => { if (ride && !(e.target.closest && e.target.closest('button'))) drive(0); }, { passive: true });
  btn.onclick = () => drive(ride ? 0 : scrollY >= max() - 2 ? -1 / 40 : 1 / 80);
  $('#back').onclick = () => calm ? scrollTo(0, 0) : drive(-1 / 30);
  $('#home').onclick = () => { drive(0); scrollTo({ top: 0 }); };
  $('#snd').onclick = e => { const v = e.target.getAttribute('aria-pressed') !== 'true'; e.target.setAttribute('aria-pressed', v); e.target.textContent = v ? 'Sound off' : 'Sound on'; sound(v); };
  $('#more').onclick = () => $('#dlg').showModal();
  const go = $('#go');
  go.onclick = () => calm ? scrollTo(0, STOPS[1] * max()) : drive(1 / 80);
  if (calm) btn.hidden = true;

  addEventListener('resize', () => { if (innerWidth === vw && Math.abs(innerHeight - vh) < 120 && tall) return; layout(); last = -1; });
  layout();
  (async () => {
    if (shot) { $('#loader').style.display = 'none'; $('#top').style.transition = 'none'; const p = +(Q.get('p') || 0); render(p); await load(document); await document.fonts.ready; render(p); go.classList.toggle('on', p < .02); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); document.body.id = 'screenshot-ready'; return; }
    if (Q.has('p')) scrollTo(0, Q.get('p') * max());
    cur = target(); render(cur);
    // everything is fetched and decoded before the curtain lifts, so no scene arrives in pieces
    const all = $$('[data-l],[data-s]'), bar = $('#loader b'), pct = $('#loader span');
    let done = 0;
    const step = () => { const v = Math.round(++done / all.length * 100); bar.style.width = v + '%'; pct.textContent = v + '%'; };
    const frame = () => new Promise(r => { requestAnimationFrame(r); setTimeout(r, 120); });
    const loading = load(document);
    const prepare = Promise.all(all.map(i => ready(i).then(() => i.decode?.().catch(() => {})).then(step)));
    await Promise.race([Promise.all([loading, prepare]), new Promise(r => setTimeout(r, 30000))]);
    for (const p of [.22, .33, .45, .62, .75, .85, .96]) { render(p); await frame(); await frame(); } // paint each scene once
    cur = target(); on(E.diver, false); on(E.splash, false); render(cur); await frame();
    $('#loader').classList.add('off'); requestAnimationFrame(t => { then = t; tick(t); });
  })();
})();
