/* 競技島的升空與降落過場：光階梯往上、穿過雲層。尊重「減少動態」與省電畫質，並可跳過。 */
(function () {
  const FLAG = 'mathIsles.lift';
  const calm = () => { try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) { } return !!(window.Scene3D && Scene3D.lite); };
  const css = `
#liftOv{position:fixed;inset:0;z-index:9999;overflow:hidden;opacity:0;pointer-events:auto;transition:opacity .45s;background:linear-gradient(180deg,#7fbde3,#3f87a8)}
#liftOv.on{opacity:1}
#liftOv .sk{position:absolute;inset:0;background:radial-gradient(circle at 50% 18%,#3a4f86 0,#16224d 50%,#0a1030);opacity:0}
#liftOv.up .sk{animation:lfSky 3s ease-in forwards}
#liftOv.dn .sk{opacity:1;animation:lfSkyR 2s ease-out forwards}
@keyframes lfSky{to{opacity:1}}@keyframes lfSkyR{to{opacity:0}}
#liftOv .st{position:absolute;inset:0;background-image:radial-gradient(1.6px 1.6px at 12% 22%,#fff 50%,transparent),radial-gradient(1.2px 1.2px at 30% 70%,#fff 50%,transparent),radial-gradient(1.8px 1.8px at 58% 18%,#fff 50%,transparent),radial-gradient(1.2px 1.2px at 76% 80%,#fff 50%,transparent),radial-gradient(1.6px 1.6px at 90% 40%,#fff 50%,transparent),radial-gradient(1.2px 1.2px at 44% 44%,#fff 50%,transparent);opacity:0}
#liftOv.up .st{animation:lfStar 3s ease-in forwards}#liftOv.dn .st{opacity:1;animation:lfSkyR 2s ease-out forwards}
@keyframes lfStar{50%{opacity:0}to{opacity:1}}
#liftOv .step{position:absolute;left:50%;width:150px;height:12px;margin-left:-75px;border-radius:6px;background:linear-gradient(90deg,transparent,#ffe9a8,transparent);box-shadow:0 0 20px #ffd45aaa;opacity:0;bottom:-20px}
#liftOv.up .step{animation:lfStep 2.6s cubic-bezier(.4,0,.6,1) forwards;animation-delay:calc(var(--i)*.11s)}
#liftOv.dn .step{animation:lfStepR 1.6s ease-in forwards;animation-delay:calc(var(--i)*.07s)}
@keyframes lfStep{0%{opacity:0;transform:translateY(0) scaleX(.6)}20%{opacity:1}100%{opacity:0;transform:translateY(-110vh) scaleX(1.5)}}
@keyframes lfStepR{0%{opacity:0;transform:translateY(-100vh) scaleX(1.4)}25%{opacity:1}100%{opacity:0;transform:translateY(8vh) scaleX(.7)}}
#liftOv .cl{position:absolute;left:var(--x);width:var(--w);height:calc(var(--w)*.38);border-radius:50px;background:rgba(255,255,255,.88);filter:blur(2px);top:-30%;opacity:0}
#liftOv.up .cl{animation:lfCl 1.5s linear infinite;animation-delay:calc(var(--i)*.22s)}
#liftOv.dn .cl{animation:lfCl 1.2s linear infinite reverse;animation-delay:calc(var(--i)*.15s)}
@keyframes lfCl{0%{opacity:0;transform:translateY(0)}15%{opacity:.9}100%{opacity:0;transform:translateY(160vh)}}
#liftOv .cap{position:absolute;left:0;right:0;bottom:calc(14vh + env(safe-area-inset-bottom,0px));text-align:center;color:#f4f1dc;font:800 20px/1.5 "Huninn","Noto Sans TC",sans-serif;letter-spacing:.12em;text-shadow:0 2px 14px #0008;padding:0 20px}
#liftOv .cap small{display:block;font:600 13px "Noto Sans TC",sans-serif;opacity:.85;letter-spacing:.06em}
#liftOv .skip{position:absolute;right:max(16px,env(safe-area-inset-right,0px));top:calc(16px + env(safe-area-inset-top,0px));border:0;border-radius:99px;padding:9px 16px;background:rgba(255,255,255,.85);color:#10344a;font:800 14px "Noto Sans TC",sans-serif;cursor:pointer;min-height:40px}
#liftOv.calm .step,#liftOv.calm .cl{display:none}
@media (prefers-reduced-motion:reduce){#liftOv .step,#liftOv .cl{display:none}}`;
  function build(mode, cap, sub, skip) {
    if (document.getElementById('liftOv')) return null;
    if (!document.getElementById('liftCss')) { const st = document.createElement('style'); st.id = 'liftCss'; st.textContent = css; document.head.appendChild(st); }
    const o = document.createElement('div'); o.id = 'liftOv'; o.className = mode + (calm() ? ' calm' : ''); o.setAttribute('role', 'status');
    let h = '<div class="sk"></div><div class="st"></div>';
    for (let i = 0; i < 9; i++) h += '<i class="step" style="--i:' + i + '"></i>';
    for (let i = 0; i < 8; i++) h += '<i class="cl" style="--i:' + i + ';--x:' + ((i * 37 + 5) % 85) + '%;--w:' + (90 + (i * 53) % 120) + 'px"></i>';
    h += '<div class="cap">' + cap + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
    if (skip) h += '<button class="skip" type="button">跳過</button>';
    o.innerHTML = h; document.body.appendChild(o); requestAnimationFrame(() => requestAnimationFrame(() => o.classList.add('on')));
    return o;
  }
  function go(mode, next, cap, sub, ms) {
    try { sessionStorage.setItem(FLAG, mode); } catch (e) { }
    const o = build(mode, cap, sub, true); if (!o) { location.href = next; return; }
    let done = false; const fin = () => { if (done) return; done = true; location.href = next; };
    const k = o.querySelector('.skip'); if (k) k.onclick = fin;
    setTimeout(fin, calm() ? 900 : ms);
  }
  window.Lift = {
    up(next) { go('up', next, '登上北極星', '光階梯往上延伸，穿過雲層', 3300); },
    down(next) { go('dn', next, '回到海面', '', 1900); },
    /* 到站後的淡出：上去的人看到雲散開，下來的人看到海面亮起來 */
    arrive() {
      let f = null; try { f = sessionStorage.getItem(FLAG); sessionStorage.removeItem(FLAG); } catch (e) { }
      if (f !== 'up' && f !== 'dn') return;
      const o = build(f === 'up' ? 'dn' : 'up', f === 'up' ? '抵達競技島' : '', '', false); if (!o) return;
      o.style.transition = 'none'; o.style.opacity = '1'; o.classList.add('on');
      if (f === 'up') { o.style.background = '#0a1030'; } else { o.style.background = 'linear-gradient(180deg,#0a1030,#7fbde3)'; }
      requestAnimationFrame(() => { o.style.transition = 'opacity 1.3s ease-out .35s'; o.style.opacity = '0'; });
      setTimeout(() => o.remove(), 2000);
    }
  };
})();
