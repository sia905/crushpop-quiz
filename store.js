// 실시간 저장소: Firebase Realtime Database 또는 데모 모드(같은 브라우저 탭끼리 연결)
(function () {
  const TS = { ".sv": "timestamp" };

  function firebaseStore(cfg) {
    const app = firebase.initializeApp(cfg);
    const db = firebase.database(app);
    let offset = 0;
    db.ref(".info/serverTimeOffset").on("value", s => (offset = s.val() || 0));
    return {
      mode: "firebase",
      TS,
      now: () => Date.now() + offset,
      set: (p, v) => db.ref(p).set(v),
      update: (p, v) => db.ref(p).update(v),
      remove: p => db.ref(p).remove(),
      get: p => db.ref(p).get().then(s => s.val()),
      on(p, cb) {
        const r = db.ref(p), h = s => cb(s.val());
        r.on("value", h);
        return () => r.off("value", h);
      },
      // 접속 표시: 연결돼 있고 화면을 보고 있는 동안만 p에 true, 창을 닫거나 연결이 끊기면 서버가 지워요
      presence(p) {
        const ref = db.ref(p), con = db.ref(".info/connected");
        let up = false;
        const mark = () => { if (up && document.visibilityState !== "hidden") ref.set(true); else ref.remove(); };
        const h = s => { up = s.val() === true; if (up) ref.onDisconnect().remove().then(mark); };
        const vis = () => mark();
        con.on("value", h);
        document.addEventListener("visibilitychange", vis);
        window.addEventListener("pagehide", () => ref.remove());
        return () => { con.off("value", h); document.removeEventListener("visibilitychange", vis); ref.onDisconnect().cancel(); ref.remove(); };
      }
    };
  }

  function demoStore() {
    const KEY = "kq-demo-db";
    let tree = {};
    try { tree = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
    let bc = null;
    try { bc = new BroadcastChannel("kq-demo"); } catch (e) {}
    const subs = new Set();
    let queued = false;

    const parts = p => String(p).split("/").filter(Boolean);
    const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
    const stamp = v => {
      if (v && typeof v === "object") {
        if (v[".sv"] === "timestamp") return Date.now();
        const o = Array.isArray(v) ? [] : {};
        for (const k in v) o[k] = stamp(v[k]);
        return o;
      }
      return v;
    };
    const getAt = p => parts(p).reduce((n, k) => (n && typeof n === "object" ? n[k] : undefined), tree);
    function setAt(p, v) {
      const ks = parts(p);
      if (!ks.length) { tree = v || {}; return; }
      let n = tree;
      for (let i = 0; i < ks.length - 1; i++) {
        if (!n[ks[i]] || typeof n[ks[i]] !== "object") n[ks[i]] = {};
        n = n[ks[i]];
      }
      const last = ks[ks.length - 1];
      if (v === null || v === undefined) delete n[last]; else n[last] = v;
    }
    function changed() {
      try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (e) {}
      if (queued) return;
      queued = true;
      queueMicrotask(() => { queued = false; subs.forEach(s => { const v = clone(getAt(s.p)), j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(v); } }); });
    }
    function apply(op, p, v, local) {
      if (op === "set") setAt(p, v);
      else if (op === "update") for (const k in v) setAt(p + "/" + k, v[k]);
      else if (op === "remove") setAt(p, null);
      if (local && bc) try { bc.postMessage({ op, p, v }); } catch (e) {}
      changed();
    }
    if (bc) bc.onmessage = e => apply(e.data.op, e.data.p, e.data.v, false);

    return {
      mode: "demo",
      TS,
      now: () => Date.now(),
      set: async (p, v) => apply("set", p, stamp(v), true),
      update: async (p, v) => apply("update", p, stamp(v), true),
      remove: async p => apply("remove", p, null, true),
      get: async p => clone(getAt(p)),
      on(p, cb) {
        const s = { p, cb };
        subs.add(s);
        queueMicrotask(() => { if (!subs.has(s)) return; const v = clone(getAt(p)); s.last = JSON.stringify(v); cb(v); });
        return () => subs.delete(s);
      },
      presence(p) {
        const mark = () => apply(document.visibilityState !== "hidden" ? "set" : "remove", p, true, true);
        const gone = () => apply("remove", p, null, true);
        mark();
        document.addEventListener("visibilitychange", mark);
        window.addEventListener("pagehide", gone);
        return () => { document.removeEventListener("visibilitychange", mark); window.removeEventListener("pagehide", gone); gone(); };
      }
    };
  }

  let store;
  try {
    store = window.FIREBASE_CONFIG && window.firebase ? firebaseStore(window.FIREBASE_CONFIG) : demoStore();
  } catch (e) {
    console.warn("Firebase 연결 실패, 데모 모드로 전환", e);
    store = demoStore();
  }
  window.KQ = store;
})();
