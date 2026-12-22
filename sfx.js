// 배경음과 효과음: 파일 없이 브라우저에서 직접 만들어요 (저작권 걱정 없음)
// 브라우저 정책상 화면을 한 번 클릭하거나 키를 눌러야 소리가 나요.
(function () {
  let ctx = null, master = null, bgmBus = null, sfxBus = null, cur = null, timer = 0, step = 0, nextT = 0, lockedWarned = false;
  let on = true;
  try { on = localStorage.getItem('kq-sfx') !== '0'; } catch (e) {}
  const listeners = new Set();

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = on ? 0.9 : 0; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0.55; bgmBus.connect(comp);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(comp);
    return ctx;
  }
  function unlock() { init(); if (ctx && ctx.state !== 'running') ctx.resume().then(() => { emit(); if (pendingBgm) { const p = pendingBgm; pendingBgm = null; bgm(p); } }).catch(() => {}); else emit(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
  const ready = () => ctx && ctx.state === 'running';
  const emit = () => listeners.forEach(f => { try { f(api.state()); } catch (e) {} });

  // ---------- 기본 재료 ----------
  function osc(type, f, t, dur, vol, bus, opt = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + (opt.glide || dur));
    if (opt.detune) o.detune.value = opt.detune;
    const a = opt.attack ?? 0.005;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (opt.lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = opt.lp; o.connect(f2); node = f2; }
    node.connect(g); g.connect(bus || sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }
  let nb = null;
  function noiseBuf() { if (nb) return nb; nb = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return nb; }
  function noise(t, dur, vol, type, freq, bus, q) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf(); f.type = type || 'bandpass'; f.frequency.value = freq || 1800; if (q) f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const N = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI → Hz
  function play(fn) { if (!on) return; init(); if (!ready()) { if (!lockedWarned) { lockedWarned = true; emit(); } return; } try { fn(ctx.currentTime + 0.01); } catch (e) {} }

  // ---------- 효과음 ----------
  const fx = {
    tick: (urgent) => play(t => { osc('square', urgent ? 1760 : 1320, t, 0.06, urgent ? 0.22 : 0.14, null, { lp: 4000 }); osc('sine', urgent ? 880 : 660, t, 0.08, 0.12); }),
    timeUp: () => play(t => { [0, 0.18].forEach((d, i) => osc('square', i ? N(62) : N(67), t + d, 0.32, 0.16, null, { lp: 2200 })); noise(t, 0.35, 0.12, 'lowpass', 900); }),
    gentleUp: () => play(t => { [N(79), N(76), N(72)].forEach((f, i) => osc('sine', f, t + i * 0.14, 0.9, 0.16)); }),
    ding: () => play(t => { [N(84), N(88), N(91)].forEach((f, i) => { osc('sine', f, t + i * 0.07, 1.4, 0.2); osc('sine', f * 2, t + i * 0.07, 0.6, 0.05); }); }),
    whoosh: () => play(t => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.45); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + 0.6); }),
    pop: (k = 0) => play(t => { osc('sine', N(72 + k), t, 0.16, 0.18, null, { to: N(84 + k), glide: 0.08 }); }),
    soft: () => play(t => { osc('triangle', N(84 + Math.floor(Math.random() * 5) * 2), t, 0.25, 0.07); }),
    heart: () => play(t => { osc('sine', N(81), t, 0.12, 0.12, null, { to: N(88), glide: 0.06 }); osc('sine', N(88), t + 0.06, 0.18, 0.08); }),
    chime: () => play(t => { [N(72), N(76), N(79), N(84)].forEach((f, i) => osc('triangle', f, t + i * 0.08, 0.7, 0.1)); }),
    // 박수: 날카로운 잡음 대신 부드럽고 둥근 '톡톡' 소리
    clap: () => play(t => { const f = N(79 + [0, 2, 4, 7][Math.floor(Math.random() * 4)]); osc('sine', f, t, 0.22, 0.07, null, { attack: 0.004 }); osc('sine', f * 1.5, t + 0.07, 0.25, 0.04, null, { attack: 0.004 }); noise(t, 0.04, 0.03, 'lowpass', 1100); }),
    cymbal: () => play(t => { noise(t, 1.8, 0.28, 'highpass', 6000); noise(t, 0.5, 0.2, 'bandpass', 3500); }),
    drumroll: (sec = 3) => play(t => { let x = 0, i = 0; while (x < sec) { const k = x / sec, gap = 0.11 - 0.07 * k; noise(t + x, 0.08, 0.06 + 0.22 * k, 'bandpass', 1800 + 600 * k, null, 0.9); if (i % 2 === 0) osc('sine', 110, t + x, 0.09, 0.05 + 0.1 * k); x += gap; i++; } }),
    fanfare: () => play(t => {
      const seq = [[60, 0], [64, 0.12], [67, 0.24], [72, 0.36]];
      seq.forEach(([n, d]) => { osc('sawtooth', N(n), t + d, 0.3, 0.08, null, { lp: 2600 }); osc('square', N(n + 12), t + d, 0.25, 0.04, null, { lp: 3200 }); });
      [60, 64, 67, 72, 76].forEach(n => { osc('sawtooth', N(n), t + 0.5, 1.8, 0.07, null, { lp: 2400, attack: 0.04, detune: -6 }); osc('sawtooth', N(n), t + 0.5, 1.8, 0.07, null, { lp: 2400, attack: 0.04, detune: 6 }); });
      noise(t + 0.5, 1.6, 0.22, 'highpass', 6500); osc('sine', 55, t + 0.5, 0.6, 0.4, null, { to: 40, glide: 0.5 });
    }),
    start: () => play(t => { [N(60), N(64), N(67), N(72)].forEach((f, i) => osc('square', f, t + i * 0.09, 0.2, 0.09, null, { lp: 3000 })); osc('sine', 60, t + 0.36, 0.4, 0.35, null, { to: 40, glide: 0.3 }); })
  };

  // ---------- 배경음 (반복) ----------
  const TRACKS = {
    // 대기실: 밝은 신스 팝
    lobby: { bpm: 112, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], bass: [36, 33, 29, 31], vol: 0.5,
      step(t, s, sd) { const bar = Math.floor(s / 16) % 4, ch = this.chords[bar], i = s % 16;
        osc('triangle', N(ch[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12), t, sd * 0.9, 0.05, bgmBus, { lp: 3500 });
        if (i % 4 === 0) { osc('sine', 70, t, 0.18, 0.28, bgmBus, { to: 40, glide: 0.12 }); osc('triangle', N(this.bass[bar]), t, sd * 3.6, 0.09, bgmBus, { lp: 900 }); }
        if (i % 4 === 2) noise(t, 0.05, 0.05, 'highpass', 7000, bgmBus);
        if (i % 8 === 4) noise(t, 0.12, 0.07, 'bandpass', 2000, bgmBus, 0.7);
      } },
    // 문제 푸는 중: 긴장감 있는 펄스
    think: { bpm: 128, bass: [45, 45, 48, 43], vol: 0.45,
      step(t, s, sd) { const bar = Math.floor(s / 16) % 4, i = s % 16;
        osc('square', N(this.bass[bar] + (i % 2 ? 12 : 0)), t, sd * 0.7, 0.035, bgmBus, { lp: 700 });
        if (i % 4 === 0) osc('sine', 65, t, 0.14, 0.22, bgmBus, { to: 40, glide: 0.1 });
        if (i % 2 === 1) noise(t, 0.03, 0.03, 'highpass', 8000, bgmBus);
        if (i === 0) osc('triangle', N(this.bass[bar] + 24 + 7), t, sd * 8, 0.025, bgmBus, { lp: 2000, attack: 0.2 });
      } },
    // 테이블 토크: 잔잔한 로파이 패드
    talk: { bpm: 76, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], vol: 0.5,
      step(t, s, sd) { const bar = Math.floor(s / 16) % 4, ch = this.chords[bar], i = s % 16;
        if (i === 0) ch.forEach(n => osc('triangle', N(n), t, sd * 15, 0.03, bgmBus, { lp: 1400, attack: 0.6 }));
        if (i === 0 || i === 10) osc('sine', N(ch[0] - 24), t, sd * 5, 0.08, bgmBus, { attack: 0.05 });
        if ([2, 6, 9, 13].includes(i) && Math.random() < 0.7) osc('sine', N(ch[Math.floor(Math.random() * 4)] + 12), t, sd * 3, 0.025, bgmBus, { attack: 0.02 });
        if (i % 4 === 0) noise(t, 0.06, 0.02, 'highpass', 9000, bgmBus);
      } }
  };
  let pendingBgm = null;
  function bgm(name) {
    if (!name) return stopBgm();
    if (cur && cur.name === name) return;
    stopBgm(0.4);
    if (!on) { pendingBgm = name; return; }
    init(); if (!ready()) { pendingBgm = name; if (!lockedWarned) { lockedWarned = true; emit(); } return; }
    const tr = TRACKS[name]; if (!tr) return;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(tr.vol, ctx.currentTime + 1.2); g.connect(bgmBus);
    const prevBus = bgmBus; cur = { name, g };
    const sd = 60 / tr.bpm / 4; step = 0; nextT = ctx.currentTime + 0.1;
    timer = setInterval(() => { if (!cur || cur.name !== name) return; while (nextT < ctx.currentTime + 0.25) { bgmBus = g; try { tr.step(nextT, step, sd); } catch (e) {} bgmBus = prevBus; nextT += sd; step++; } }, 60);
    emit();
  }
  function stopBgm(fade = 0.6) {
    pendingBgm = null;
    clearInterval(timer); timer = 0;
    if (cur && ctx) { const g = cur.g; try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + fade); } catch (e) {} setTimeout(() => { try { g.disconnect(); } catch (e) {} }, fade * 1000 + 200); }
    cur = null; emit();
  }
  function setOn(v) {
    on = !!v; try { localStorage.setItem('kq-sfx', on ? '1' : '0'); } catch (e) {}
    if (master && ctx) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.05);
    if (on && pendingBgm) { const p = pendingBgm; pendingBgm = null; unlock(); bgm(p); }
    emit();
  }
  // 소리 버튼: 진행 화면 머리말에 붙여요
  function button(where) {
    const b = document.createElement('button');
    b.className = 'sm ghost sfxbtn'; b.type = 'button';
    const paint = st => { b.textContent = !st.on ? '🔇 소리 꺼짐' : st.locked ? '🔈 클릭해서 소리 켜기' : '🔊 소리 켜짐'; b.setAttribute('aria-pressed', String(st.on)); };
    b.onclick = () => { unlock(); if (api.state().locked && on) return; setOn(!on); };
    listeners.add(paint); paint(api.state());
    (where || document.body).appendChild(b); return b;
  }
  window.addEventListener('keydown', e => { if ((e.key === 'm' || e.key === 'M') && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) setOn(!on); });

  const api = Object.assign({}, fx, { bgm, stopBgm, setOn, toggle: () => setOn(!on), button, state: () => ({ on, locked: !ready(), track: cur && cur.name }), onChange: f => listeners.add(f) });
  window.SFX = api;
})();
