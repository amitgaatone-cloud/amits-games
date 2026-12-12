/* Live effects, gift messages and announcements, shared by the website and every game.
   window.agLive.fx(name, {emoji, here})  name: confetti | snow | emoji | disco | flip | shake
   window.agLive.announce(text, at)       the owner's message, on top of the screen until closed
   disco, flip and shake change the whole page, so games skip them (here=false). */
(function () {
  if (window.agLive) return;
  var DUR = 8000;
  var css = document.createElement('style');
  css.textContent =
    '#agFx{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646}' +
    '#agPop{all:initial;position:fixed!important;left:50%!important;top:calc(10px + env(safe-area-inset-top))!important;transform:translate(-50%,-160%);z-index:2147483647!important;display:flex!important;align-items:center!important;gap:12px!important;box-sizing:border-box!important;width:max-content!important;max-width:min(94vw,600px)!important;padding:10px 10px 10px 18px!important;border-radius:16px!important;background:#ff5a36!important;color:#140806!important;opacity:1!important;filter:none!important;font:700 16px/1.35 Cinzel,"Times New Roman",serif!important;box-shadow:0 10px 30px rgba(0,0,0,.45)!important;transition:transform .45s cubic-bezier(.2,1.4,.4,1)!important;pointer-events:auto!important;visibility:visible!important}' +
    '#agPop.on{transform:translate(-50%,0)!important}' +
    '#agPop span{all:initial;flex:1!important;color:#140806!important;-webkit-text-fill-color:#140806!important;background:none!important;text-shadow:none!important;font:700 16px/1.35 Cinzel,"Times New Roman",serif!important;white-space:pre-wrap!important;word-break:break-word!important}' +
    '#agPop button{all:initial;flex:none!important;display:grid!important;place-items:center!important;min-width:40px!important;min-height:40px!important;border-radius:10px!important;background:rgba(0,0,0,.15)!important;color:#140806!important;-webkit-text-fill-color:#140806!important;font:700 20px/1 sans-serif!important;cursor:pointer!important;text-shadow:none!important}' +
    '#agToast{all:initial;position:fixed!important;left:50%!important;bottom:calc(70px + env(safe-area-inset-bottom))!important;transform:translate(-50%,0) scale(.6);opacity:0;z-index:2147483647!important;box-sizing:border-box!important;max-width:min(92vw,520px)!important;padding:12px 18px!important;border-radius:16px!important;background:#ffd25a!important;color:#140806!important;-webkit-text-fill-color:#140806!important;font:700 17px/1.35 Cinzel,"Times New Roman",serif!important;text-align:center!important;white-space:pre-line!important;box-shadow:0 10px 30px rgba(0,0,0,.45)!important;transition:transform .4s cubic-bezier(.2,1.4,.4,1),opacity .3s!important;pointer-events:none!important}' +
    '#agToast.on{transform:translate(-50%,0) scale(1)!important;opacity:1!important}' +
    '@keyframes agDisco{0%{filter:hue-rotate(0deg) saturate(1.6)}100%{filter:hue-rotate(360deg) saturate(1.6)}}' +
    'html.agDisco body{animation:agDisco 1.2s linear infinite}' +
    'html.agFlip body{transform:rotate(180deg);transition:transform .8s}' +
    'html.agFlipBack body{transition:transform .8s}' +
    '@keyframes agShake{0%,100%{transform:translate(0,0)}20%{transform:translate(-9px,4px) rotate(-1deg)}40%{transform:translate(8px,-5px) rotate(1deg)}60%{transform:translate(-6px,-3px)}80%{transform:translate(7px,5px) rotate(.6deg)}}' +
    'html.agShake body{animation:agShake .35s linear infinite}' +
    '@media(prefers-reduced-motion:reduce){html.agShake body,html.agDisco body{animation:none}}';
  (document.head || document.documentElement).appendChild(css);

  var cv = null, cx = null, parts = [], raf = 0, until = 0, kind = '', emo = '🎉';
  function canvas() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'agFx'; cx = cv.getContext('2d');
    document.body.appendChild(cv);
    var size = function () { var d = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); };
    size(); addEventListener('resize', size);
  }
  var R = function (a, b) { return a + Math.random() * (b - a); };
  var COLORS = ['#ff5a36', '#ffd25a', '#3ddc97', '#4fc3ff', '#b57bff', '#ff4fd8', '#ffffff'];
  function spawn() {
    var w = innerWidth;
    var n = kind === 'snow' ? 3 : kind === 'emoji' ? 1 : 4;
    for (var i = 0; i < n; i++) {
      if (kind === 'snow') parts.push({ x: R(0, w), y: -10, vx: R(-.4, .4), vy: R(1, 2.4), r: R(2, 5), s: R(0, 6) });
      else if (kind === 'emoji') parts.push({ x: R(0, w), y: -40, vx: R(-.6, .6), vy: R(2, 4.5), r: R(26, 44), a: R(-.5, .5), va: R(-.04, .04) });
      else parts.push({ x: R(0, w), y: -12, vx: R(-1.5, 1.5), vy: R(2, 5), w: R(6, 11), h: R(4, 7), a: R(0, 6), va: R(-.2, .2), c: COLORS[Math.floor(Math.random() * COLORS.length)] });
    }
  }
  function frame() {
    raf = 0;
    var now = Date.now(), h = innerHeight;
    if (now < until && parts.length < 400) spawn();
    cx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.x += p.vx; p.y += p.vy;
      if (kind === 'snow') { p.s += .03; p.x += Math.sin(p.s) * .5; cx.fillStyle = 'rgba(255,255,255,.9)'; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); }
      else if (kind === 'emoji') { p.a += p.va; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.font = p.r + 'px serif'; cx.textAlign = 'center'; cx.fillText(emo, 0, 0); cx.restore(); }
      else { p.a += p.va; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); }
      if (p.y > h + 50) parts.splice(i, 1);
    }
    if (parts.length || now < until) raf = requestAnimationFrame(frame);
    else cx.clearRect(0, 0, innerWidth, innerHeight);
  }
  var pageTimer = 0;
  function pageFx(cls) {
    var html = document.documentElement;
    clearTimeout(pageTimer);
    html.classList.remove('agDisco', 'agFlip', 'agShake', 'agFlipBack');
    void html.offsetWidth;
    html.classList.add(cls);
    pageTimer = setTimeout(function () {
      html.classList.remove(cls);
      if (cls === 'agFlip') { html.classList.add('agFlipBack'); setTimeout(function () { html.classList.remove('agFlipBack'); }, 900); }
    }, cls === 'agShake' ? 3000 : DUR);
  }
  var popAt = '', liveD = {}, schedT = 0;
  function pop() {
    var el = document.getElementById('agPop');
    if (el) return el;
    el = document.createElement('div'); el.id = 'agPop'; el.setAttribute('role', 'status');
    var t = document.createElement('span'), x = document.createElement('button');
    x.type = 'button'; x.textContent = '×';
    x.setAttribute('aria-label', document.documentElement.lang === 'he' ? 'סגירה' : 'Close');
    x.addEventListener('pointerdown', function (e) { e.stopPropagation(); }, true);
    x.addEventListener('click', function (e) {
      e.stopPropagation();
      try { localStorage.setItem('ag:anncClosed', popAt); } catch (_) {}
      el.classList.remove('on');
    });
    el.appendChild(t); el.appendChild(x); document.body.appendChild(el);
    return el;
  }
  window.agLive = {
    fx: function (name, o) {
      o = o || {};
      if (!document.body) return;
      if (name === 'disco' || name === 'flip' || name === 'shake') { if (o.here !== false) pageFx('ag' + name.charAt(0).toUpperCase() + name.slice(1)); return; }
      if (['confetti', 'snow', 'emoji'].indexOf(name) < 0) return;
      canvas();
      if (kind !== name) parts = [];
      kind = name; emo = (o.emoji || '🎉').slice(0, 8);
      until = Date.now() + DUR;
      if (!raf) raf = requestAnimationFrame(frame);
    },
    /* a short message near the bottom (gifts) */
    toast: function (text) {
      if (!document.body) return;
      var el = document.getElementById('agToast');
      if (!el) { el = document.createElement('div'); el.id = 'agToast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
      el.textContent = el._live ? el.textContent + '\n' + text : text; el._live = true; clearTimeout(el._t);
      requestAnimationFrame(function () { el.classList.add('on'); });
      el._t = setTimeout(function () { el._live = false; el.classList.remove('on'); }, 6000);
    },
    /* the live doc: the posted announcement, or a scheduled one whose time has come (whichever is newest) */
    live: function (d) {
      d = d || {}; liveD = d; clearTimeout(schedT);
      var now = Date.now(), msg = d.msg, at = d.msgAt || 0, next = Infinity;
      (Array.isArray(d.sched) ? d.sched : []).forEach(function (x) {
        if (!x || !x.msg || !x.t) return;
        if (x.t <= now) { if (x.t > at) { msg = x.msg; at = x.t; } } else next = Math.min(next, x.t);
      });
      this.announce(msg, at);
      if (next < Infinity) schedT = setTimeout(function () { window.agLive.live(liveD); }, Math.min(next - now + 50, 2000000000));
    },
    /* the owner's announcement: stays at the top of the screen until the player closes it (closing works for that message everywhere) */
    announce: function (text, at) {
      if (!document.body) return;
      var closed = ''; try { closed = localStorage.getItem('ag:anncClosed') || ''; } catch (e) {}
      var el = document.getElementById('agPop');
      if (!text || String(at) === closed) { if (el) el.classList.remove('on'); return; }
      el = pop(); popAt = String(at);
      el.firstChild.textContent = '📢 ' + text;
      requestAnimationFrame(function () { el.classList.add('on'); });
    }
  };
})();
