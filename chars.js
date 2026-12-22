// 콘텐츠팀이 만든 캐릭터 이미지 (제목 없이 이미지만)
// 진행자 대기실과 참가자 폰(입장 대기·제출 완료) 모두 3.5초마다 랜덤으로 바뀜
(function () {
  const BASE = "https://ogv-bastion.naru.pub/contents-team/";
  const IMGS = ["kim-dongeun", "kim-seongyeon", "kim-yewon", "kim-jingyeong", "baek-giyeong", "baek-songhyeon", "baek-jaeun", "wi-huijin", "choi-yeongeun", "t-alien", "t-dylan", "h-ryo", "t-app", "t-jaeha", "t-reiji", "t-seungjae"].map(n => BASE + n + ".jpg");
  const ok = new Set();
  IMGS.forEach(u => { const i = new Image(); i.onload = () => ok.add(u); i.src = u; });
  const pool = () => (ok.size ? [...ok] : IMGS);
  const pick = (not) => { const p = pool().filter(u => u !== not); return p[Math.floor(Math.random() * p.length)] || IMGS[0]; };

  const css = document.createElement("style");
  css.textContent = `
.lobby{grid-template-columns:minmax(0,300px) minmax(0,1fr) minmax(0,340px)!important}
.charbox{position:relative;aspect-ratio:3/4;border-radius:24px;overflow:hidden;background:#17171c;box-shadow:0 0 0 1px #2c2c35}
.charbox img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.06);transition:opacity 1s ease,transform 4.5s ease}
.charbox img.on{opacity:1;transform:scale(1)}
.charbox::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 60%,#0b0b0ecc);pointer-events:none}
.charbox span{position:absolute;left:16px;bottom:14px;z-index:1;font-size:13px;font-weight:800;color:#21d57c;letter-spacing:.04em}
.charcard{width:min(240px,62vw);aspect-ratio:3/4;border-radius:22px;overflow:hidden;margin:6px auto 4px;box-shadow:0 0 0 1px #2c2c35,0 18px 40px #0008;animation:charIn .6s cubic-bezier(.2,.8,.2,1) both}
.charcard{position:relative}
.charcard img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .9s ease}
.charcard img.on{opacity:1}
@keyframes charIn{from{opacity:0;transform:translateY(16px) rotate(-3deg) scale(.94)}}
@media(max-width:900px){.lobby{grid-template-columns:minmax(0,1fr)!important}.charbox{max-width:320px}}
@media (prefers-reduced-motion:reduce){.charbox img,.charcard{transition:none;animation:none}}`;
  document.head.appendChild(css);

  // 진행자 대기실
  let timer = 0;
  function hostLobby() {
    const lobby = document.querySelector("#stage .lobby");
    if (!lobby) { clearInterval(timer); timer = 0; return; }
    if (lobby.querySelector(".charbox")) return;
    const box = document.createElement("div");
    box.className = "charbox";
    box.setAttribute("aria-hidden", "true");
    const a = document.createElement("img"), b = document.createElement("img");
    a.alt = b.alt = "";
    a.src = pick(); a.className = "on";
    box.append(a, b);
    const tag = document.createElement("span");
    tag.textContent = "MADE BY CONTENTS TEAM";
    box.appendChild(tag);
    lobby.appendChild(box);
    let cur = a, nxt = b;
    clearInterval(timer);
    timer = setInterval(() => {
      nxt.src = pick(cur.src);
      nxt.onload = () => { nxt.classList.add("on"); cur.classList.remove("on"); [cur, nxt] = [nxt, cur]; };
    }, 3500);
  }

  // 참가자 대기 화면 (입장 완료 / 제출 완료): 3.5초마다 다른 캐릭터로 바뀜
  let ptimer = 0;
  function playerWait() {
    const app = document.getElementById("app");
    const c = app && app.querySelector(".center");
    if (!c || !c.querySelector(".dots") || c.querySelector(".charcard")) return;
    const card = document.createElement("div");
    card.className = "charcard";
    card.setAttribute("aria-hidden", "true");
    const a = document.createElement("img"), b = document.createElement("img");
    a.alt = b.alt = "";
    a.src = pick(); a.className = "on";
    card.append(a, b);
    c.querySelector(".dots").replaceWith(card);
    let cur = a, nxt = b;
    clearInterval(ptimer);
    ptimer = setInterval(() => {
      if (!card.isConnected) { clearInterval(ptimer); ptimer = 0; return; }
      nxt.src = pick(cur.src);
      nxt.onload = () => { nxt.classList.add("on"); cur.classList.remove("on"); [cur, nxt] = [nxt, cur]; };
    }, 3500);
  }

  function run() { if (document.getElementById("stage")) hostLobby(); if (document.getElementById("app")) playerWait(); }
  const root = document.getElementById("stage") || document.getElementById("app");
  if (root) new MutationObserver(run).observe(root, { childList: true, subtree: true });
  run();
})();
