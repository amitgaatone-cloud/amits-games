/* Owner spectate: when the website owner watches this player, send a small picture of the screen every ~2 seconds.
   The player sees a "the owner is watching" badge the whole time.
   agSpy.start({home, game, he, listen(cb), write(obj)})
     listen(cb): calls cb(data) with the player's spy/{uid} doc on every change
     write(obj): merges obj into that doc */
(function () {
  if (window.agSpy) return;
  var o = null, first = true, want = 0, seenAt = 0, on = false, busy = false, timer = 0, h2cP = null;
  var KEEP = 45000;   /* the owner refreshes "want" every 15s; stop if it goes quiet */
  var EVERY = 2000;

  function loadH2c() {
    return h2cP || (h2cP = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = o.home + 'h2c.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s);
    }));
  }
  function badge(show) {
    var b = document.getElementById('agSpyBadge');
    if (!show) { if (b) b.remove(); return; }
    if (b) return;
    b = document.createElement('div'); b.id = 'agSpyBadge'; b.setAttribute('role', 'status');
    b.textContent = o.he ? '👁 הבעלים צופה' : '👁 The owner is watching';
    b.style.cssText = 'all:initial;position:fixed;right:max(8px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));z-index:2147483645;padding:5px 10px;border-radius:999px;background:rgba(10,10,11,.75);color:#f4f1ea;font:600 12px/1.2 sans-serif;pointer-events:none';
    document.body.appendChild(b);
  }
  /* WebGL games (3D) clear their picture after drawing, so copy it right after a frame is drawn */
  function grab3d() {
    return new Promise(function (res) {
      requestAnimationFrame(function () {
        var list = [];
        Array.prototype.forEach.call(document.querySelectorAll('canvas'), function (c, i) {
          if (c.id === 'agFx' || !c.width || !c.height) return;
          var r = c.getBoundingClientRect(); if (r.width < 40 || r.height < 40) return;
          var gl = null; try { gl = c.getContext('webgl2') || c.getContext('webgl'); } catch (e) {}
          if (!gl) return;
          try { var k = document.createElement('canvas'); k.width = Math.min(c.width, 480); k.height = Math.round(c.height * k.width / c.width); k.getContext('2d').drawImage(c, 0, 0, k.width, k.height); c.setAttribute('data-ag-spy', String(i)); list.push([String(i), k]); } catch (e) {}
        });
        res(list);
      });
    });
  }
  /* html2canvas can't read newer CSS colors like color-mix() (Chrome turns them into "color(srgb ...)"), so turn them into rgba() on the copy */
  var PROPS = ['color', 'background-color', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'outline-color', 'text-decoration-color', 'box-shadow', 'text-shadow', 'background-image', 'fill', 'stroke', 'caret-color', 'column-rule-color', '-webkit-text-fill-color', '-webkit-text-stroke-color'];
  var C = function (a) { return Math.round(Math.max(0, Math.min(1, parseFloat(a))) * 255); };
  function conv(v) {
    return v.replace(/color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([-\d.e]+))?\)/g, function (_, r, g, b, a) { return 'rgba(' + C(r) + ',' + C(g) + ',' + C(b) + ',' + (a === undefined ? 1 : a) + ')'; })
      .replace(/(?:color|oklch|oklab|lab|lch|color-mix)\([^()]*(?:\([^()]*\)[^()]*)*\)/g, 'rgba(128,128,128,1)');
  }
  function fixColors(doc) {
    var win = doc.defaultView; if (!win) return;
    var all = doc.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var el = all[i], cs = win.getComputedStyle(el);
      for (var j = 0; j < PROPS.length; j++) {
        var v = cs.getPropertyValue(PROPS[j]);
        if (v && /(?:color|oklch|oklab|lab|lch)\(/.test(v)) { try { el.style.setProperty(PROPS[j], conv(v), 'important'); } catch (e) {} }
      }
    }
  }
  /* the menus, buttons and score on top of the game, with see-through gaps where the game is */
  function overlayShot(game, W) {
    return loadH2c().then(function () {
      return window.html2canvas(document.body, {
        scale: W / innerWidth, x: scrollX, y: scrollY, width: innerWidth, height: innerHeight, windowWidth: innerWidth, windowHeight: innerHeight,
        backgroundColor: null, useCORS: true, logging: false, imageTimeout: 3000,
        ignoreElements: function (el) { return el.id === 'agSpyBadge' || el === game || el.id === 'agFx'; },
        onclone: function (doc) {
          fixColors(doc);
          var st = doc.createElement('style'); st.textContent = 'html,body{background:transparent!important;background-image:none!important}';
          doc.head.appendChild(st);
          /* boxes the game sits inside would hide it: make the ones that hold the game see-through */
          var k = game.parentElement, path = [];
          while (k && k !== document.body) { path.push(k); k = k.parentElement; }
          path.forEach(function (el) {
            var i = Array.prototype.indexOf.call(document.querySelectorAll(el.tagName), el);
            var cl = doc.querySelectorAll(el.tagName)[i];
            if (cl) { cl.style.setProperty('background', 'transparent', 'important'); cl.style.setProperty('background-image', 'none', 'important'); }
          });
        }
      });
    });
  }
  function shot() {
    var w = innerWidth, h = innerHeight, sc = Math.min(1, 360 / w);
    return Promise.all([loadH2c(), grab3d()]).then(function (r) {
      var copies = r[1];
      var bg = getComputedStyle(document.body).backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)') bg = getComputedStyle(document.documentElement).backgroundColor;
      if (!bg || bg === 'rgba(0, 0, 0, 0)') bg = '#111';
      return window.html2canvas(document.body, {
        scale: sc, x: scrollX, y: scrollY, width: w, height: h, windowWidth: w, windowHeight: h,
        backgroundColor: bg, useCORS: true, logging: false, imageTimeout: 3000,
        ignoreElements: function (el) { return el.id === 'agSpyBadge'; },
        onclone: function (doc) {
          fixColors(doc);
          copies.forEach(function (p) {
            var c = doc.querySelector('canvas[data-ag-spy="' + p[0] + '"]'); if (!c) return;
            var img = doc.createElement('img'); img.src = p[1].toDataURL('image/jpeg', .7);
            img.style.cssText = c.style.cssText; img.className = c.className;
            var cs = getComputedStyle(document.querySelector('canvas[data-ag-spy="' + p[0] + '"]'));
            img.style.width = cs.width; img.style.height = cs.height; img.style.position = cs.position; img.style.left = cs.left; img.style.top = cs.top; img.style.zIndex = cs.zIndex;
            c.parentNode.replaceChild(img, c);
          });
        }
      });
    }).then(function (cv) {
      var q = .5, url = cv.toDataURL('image/jpeg', q);
      while (url.length > 400000 && q > .15) { q -= .12; url = cv.toDataURL('image/jpeg', q); }
      return { img: url, w: cv.width, h: cv.height };
    });
  }
  /* real video for games drawn on one big canvas (Lava Leap, Ghost Motel, Deep Dig): WebRTC straight to the owner, set up through the spy doc */
  var pc = null, compOf = null, rtcFor = '', mySid = '', rtcTries = 0, rtcLive = false;
  var ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };
  function mainCanvas() {
    var best = null, area = 0;
    Array.prototype.forEach.call(document.querySelectorAll('canvas'), function (c) {
      if (c.id === 'agFx' || !c.captureStream) return;
      var r = c.getBoundingClientRect(), a = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0));
      if (a > area) { area = a; best = c; }
    });
    return area > innerWidth * innerHeight * 0.4 ? best : null;
  }
  function gathered(p) {
    return new Promise(function (res) {
      if (p.iceGatheringState === 'complete') return res();
      var t = setTimeout(res, 4000);
      p.addEventListener('icegatheringstatechange', function () { if (p.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
    });
  }
  function stopRtc() { if (pc) { try { pc.close(); } catch (e) {} } pc = null; mySid = ''; rtcLive = false; compOf = null; }
  function startRtc(forId) {
    stopRtc(); rtcFor = forId;
    var c = mainCanvas(); if (!c || !window.RTCPeerConnection) return;
    /* one picture: the game drawn every frame, with the menus layer (refreshed every ~1.5s) on top */
    var comp = document.createElement('canvas'), W = 480;
    comp.width = W; comp.height = Math.round(W * innerHeight / innerWidth);
    var cx = comp.getContext('2d'), stream;
    try { stream = comp.captureStream(30); } catch (e) { return; }
    var mine = {};
    compOf = { game: c, W: W, overlay: null, run: mine };
    var paint = function () {
      if (!compOf || compOf.run !== mine) return;
      var sx = comp.width / innerWidth, r = c.getBoundingClientRect();
      cx.fillStyle = '#000'; cx.fillRect(0, 0, comp.width, comp.height);
      try { cx.drawImage(c, r.left * sx, r.top * sx, r.width * sx, r.height * sx); } catch (e) {}
      if (compOf.overlay) cx.drawImage(compOf.overlay, 0, 0, comp.width, comp.height);
      requestAnimationFrame(paint);
    };
    requestAnimationFrame(paint);
    var p = pc = new RTCPeerConnection(ICE), sid = mySid = Math.random().toString(36).slice(2, 10);
    stream.getTracks().forEach(function (t) { p.addTrack(t, stream); });
    p.addEventListener('connectionstatechange', function () {
      if (p !== pc) return;
      rtcLive = p.connectionState === 'connected';
      if (p.connectionState === 'failed' || p.connectionState === 'disconnected') {
        stopRtc();
        if (rtcTries++ < 3) setTimeout(function () { if (active() && rtcFor === forId && !pc) startRtc(forId); }, 4000);
      }
    });
    p.createOffer().then(function (of) { return p.setLocalDescription(of); }).then(function () { return gathered(p); }).then(function () {
      if (p !== pc) return;
      return o.write({ rtcOffer: { sid: sid, for: forId, sdp: p.localDescription.sdp, page: location.pathname } });
    }).catch(function () { if (p === pc) stopRtc(); });
  }
  function rtcSnap(d) {
    if (!active()) { if (pc) stopRtc(); return; }
    if (d.rtcWant && d.rtcWant !== rtcFor) { rtcTries = 0; startRtc(d.rtcWant); return; }
    var a = d.rtcAnswer;
    if (pc && a && a.sid === mySid && pc.signalingState === 'have-local-offer') pc.setRemoteDescription({ type: 'answer', sdp: a.sdp }).catch(function () {});
  }
  addEventListener('pagehide', stopRtc);
  function active() { return want && Date.now() - seenAt < KEEP; }
  function loop() {
    clearTimeout(timer);
    if (!active()) { on = false; badge(false); stopRtc(); rtcFor = ''; return; }
    on = true; badge(true);
    if (busy || document.visibilityState !== 'visible') { timer = setTimeout(loop, EVERY); return; }
    busy = true;
    var t0 = Date.now();
    if (compOf && rtcLive) {
      var cur = compOf;
      overlayShot(cur.game, cur.W).then(function (cv) { if (compOf === cur) cur.overlay = cv; }).catch(function () {})
        .then(function () { busy = false; timer = setTimeout(loop, Math.max(300, 1500 - (Date.now() - t0))); });
      return;
    }
    shot().then(function (s) {
      if (!active()) return;
      return o.write({ err: '', img: s.img, w: s.w, h: s.h, at: Date.now(), g: o.game || '', page: location.pathname.split('/').slice(-2, -1)[0] || '' });
    }).catch(function (e) { try { o.write({ err: String(e && e.message || e).slice(0, 120), errAt: Date.now() }); } catch (_) {} })
      .then(function () { busy = false; timer = setTimeout(loop, Math.max(500, (rtcLive ? 300 : EVERY) - (Date.now() - t0))); });
  }
  window.agSpy = {
    start: function (opts) {
      o = opts;
      o.listen(function (d) {
        d = d || {};
        var w = Number(d.want) || 0;
        /* a change while this page is open means the owner is there now; an old value found on opening only counts if it is fresh */
        if (w !== want) { if (first ? Math.abs(Date.now() - w) < 60000 : true) seenAt = Date.now(); want = w; }
        first = false;
        if (!want) { on = false; badge(false); clearTimeout(timer); stopRtc(); rtcFor = ''; return; }
        if (!on) loop();
        rtcSnap(d);
      });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && active() && !busy) loop(); });
    }
  };
})();
