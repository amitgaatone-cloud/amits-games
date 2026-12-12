/* Shared by every game on Amit's website:
   - a small "back to the website" button
   - tells the website "someone is playing this game" while the game is open
   - shows the owner's live announcements and hands out the owner's gifts (window.agGift in each game)
   Use: <script src="../../play.js" data-game="lava-leap" defer></script> */
(function () {
  var me = document.currentScript;
  var GAME = (me && me.dataset.game) || '';
  var HOME = (me && me.dataset.home) || '../../';
  /* where the button sits: bl = bottom left (default), tl = top left, tc = top centre, tr = top right; data-top moves it down; data-scroll="1" lets it scroll away with the page */
  var POS = (me && me.dataset.pos) || 'bl', TOP = (me && me.dataset.top) || '10px';
  var place = POS === 'tl' ? 'left:max(10px,env(safe-area-inset-left));top:calc(' + TOP + ' + env(safe-area-inset-top))'
    : POS === 'tc' ? 'left:50%;transform:translateX(-50%);top:calc(' + TOP + ' + env(safe-area-inset-top))'
    : POS === 'tr' ? 'right:max(10px,env(safe-area-inset-right));top:calc(' + TOP + ' + env(safe-area-inset-top))'
    : 'left:max(10px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom))';
  var he = false;
  try { he = localStorage.getItem('amits-games:lang') === 'he'; } catch (e) {}

  /* back button */
  var css = document.createElement('style');
  css.textContent = '#agBack{position:' + ((me && me.dataset.scroll === '1') ? 'absolute' : 'fixed') + ';' + place + ';z-index:2147483000;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 12px;border-radius:999px;background:rgba(10,10,11,.72);color:#f4f1ea;border:1px solid rgba(255,255,255,.22);font:600 14px Cinzel,"Times New Roman",serif;text-decoration:none;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);box-shadow:0 4px 14px rgba(0,0,0,.35)}#agBack:focus-visible{outline:2px solid #ff5a36;outline-offset:2px}';
  document.head.appendChild(css);
  var add = function () {
    if (document.getElementById('agBack')) return;
    var a = document.createElement('a');
    a.id = 'agBack'; a.href = HOME;
    a.textContent = he ? '← לאתר' : '← Website';
    a.setAttribute('aria-label', he ? 'חזרה לאתר' : 'Back to the website');
    /* keep game keyboard controls from swallowing taps on it */
    a.addEventListener('pointerdown', function (e) { e.stopPropagation(); }, true);
    a.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { capture: true, passive: true });
    document.body.appendChild(a);
  };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);

  /* "playing now" signal: refreshed every minute while the game is on screen */
  if (!GAME) return;
  var cfg = { apiKey: "AIzaSyD8V52wduY-zvbefYH-5ekzQZfQ9pryxo4", authDomain: "amits-games-861c0.firebaseapp.com", projectId: "amits-games-861c0", storageBucket: "amits-games-861c0.firebasestorage.app", messagingSenderId: "327072476295", appId: "1:327072476295:web:d9a1f717c6cd377d7f5c22" };
  var B = 'https://www.gstatic.com/firebasejs/10.12.2/';
  Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]).then(function (m) {
    var A = m[0], U = m[1], F = m[2];
    var app = A.initializeApp(cfg), auth = U.getAuth(app), store = F.getFirestore(app);
    return auth.authStateReady().then(function () {
      return auth.currentUser || U.signInAnonymously(auth).then(function (r) { return r.user; });
    }).then(function (user) {
      var ref = F.doc(store, 'presence', user.uid);
      var put = function (g) { return F.setDoc(ref, { g: g, at: Date.now() }).catch(function () {}); };
      var beat = function () { if (document.visibilityState === 'visible') put(GAME); };
      beat();
      var timer = setInterval(beat, 60000);
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') beat(); else put(''); });
      window.addEventListener('pagehide', function () { clearInterval(timer); put(''); });
      /* admin panel: only for the owner (signed in with the owner email on the website) */
      var mail = user.email || ((user.providerData || []).filter(function (y) { return y.providerId === 'google.com'; })[0] || {}).email || '';
      if (!user.isAnonymous && mail) {
        var acss = document.createElement('style');
        acss.textContent = '#agAdm{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(112px,calc(env(safe-area-inset-bottom) + 112px));z-index:2147483001;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,215,90,.6);background:rgba(20,16,4,.85);color:#ffd75a;font:700 14px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4);cursor:pointer}'
          + '#agAdmP{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(160px,calc(env(safe-area-inset-bottom) + 160px));z-index:2147483002;width:min(290px,calc(100vw - 20px));max-height:60vh;overflow:auto;background:#15130c;color:#f6f0dc;border:1px solid rgba(255,215,90,.5);border-radius:16px;padding:12px;font:14px system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6);display:grid;gap:6px}'
          + '#agAdmP[hidden]{display:none}#agAdmP h3{margin:0 0 4px;font-size:16px;color:#ffd75a}#agAdmP button{min-height:40px;border-radius:10px;border:1px solid #4a4128;background:#2a2516;color:inherit;font:600 14px system-ui,sans-serif;text-align:left;padding:0 12px;cursor:pointer}'
          + '#agAdmP button.on{background:#5a4a10;border-color:#ffd75a}#agAdmP small{color:#b5ab8c}#agAdmP a{color:#ffd75a}';
        document.head.appendChild(acss);
        var ab = document.createElement('button'), ap = document.createElement('div');
        ab.id = 'agAdm'; ab.type = 'button'; ab.textContent = '🛠️ Admin'; ap.id = 'agAdmP'; ap.hidden = true;
        var stop = function (e) { e.stopPropagation(); };
        [ab, ap].forEach(function (el) { ['pointerdown', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { el.addEventListener(ev, stop, { capture: false, passive: ev === 'touchstart' }); }); });
        var draw = function () {
          ap.textContent = '';
          var h = document.createElement('h3'); h.textContent = '🛠️ Owner admin'; ap.appendChild(h);
          var list = []; try { list = typeof window.agAdmin === 'function' ? (window.agAdmin() || []) : []; } catch (e) { list = []; }
          if (!list.length) { var sm = document.createElement('small'); sm.textContent = 'No admin tools for this game.'; ap.appendChild(sm); }
          list.forEach(function (a) {
            var b = document.createElement('button'); b.type = 'button';
            b.textContent = (a.on === undefined ? '' : (a.on ? '✅ ' : '⬜ ')) + a.t; if (a.on) b.className = 'on';
            b.addEventListener('click', function () { var r; try { r = a.f(); } catch (e) { r = 'Could not do that now.'; } draw(); if (typeof r === 'string') { var n = document.createElement('small'); n.textContent = r; ap.appendChild(n); } });
            ap.appendChild(b);
          });
          var ln = document.createElement('small'); var la = document.createElement('a'); la.href = HOME; la.textContent = 'Announcements, gifts and spectating are on the website.'; ln.appendChild(la); ap.appendChild(ln);
        };
        ab.addEventListener('click', function () { ap.hidden = !ap.hidden; if (!ap.hidden) draw(); });
        document.body.appendChild(ap); document.body.appendChild(ab);
      }
      /* owner spectate (spy.js): only sends pictures while the owner is watching this player */
      var sp = document.createElement('script'); sp.src = HOME + 'spy.js?v=28';
      sp.onload = function () {
        if (!window.agSpy) return;
        var sref = F.doc(store, 'spy', user.uid);
        window.agSpy.start({ home: HOME, game: GAME, he: he,
          listen: function (cb) { F.onSnapshot(sref, function (sn) { cb(sn.exists() ? sn.data() : {}); }, function () {}); },
          write: function (o) { return F.setDoc(sref, o, { merge: true }); } });
      };
      document.head.appendChild(sp);
      /* live announcements and gifts from the website owner */
      var fxP = null;
      var loadFx = function () { return fxP || (fxP = new Promise(function (res) { var s = document.createElement('script'); s.src = HOME + 'fx.js?v=30'; s.onload = res; s.onerror = res; document.head.appendChild(s); })); };
      var NAMES = { score: ['score', 'ניקוד'], coins: ['coins', 'מטבעות'], points: ['points', 'נקודות'], dust: ['stardust', 'אבק כוכבים'], gems: ['gems', 'יהלומים'], blocks: ['blocks', 'בלוקים'], cash: ['cash', 'כסף'] };
      /* remembered per player name, so two people sharing one phone each get the gift */
      var DK = function () { var n = ''; try { n = (localStorage.getItem('amits-games:name') || '').trim().toLowerCase(); } catch (e) {} return 'ag:giftsDone:' + n; };
      var done = function () { try { return JSON.parse(localStorage.getItem(DK()) || '[]'); } catch (e) { return []; } };
      var gifts = [], tries = 0;
      var give = function () {
        clearTimeout(tries);
        var have = done(), wait = false;
        gifts.forEach(function (g) {
          if (!g || g.g !== GAME || have.indexOf(g.id) >= 0 || Date.now() - g.at > 600000 || !(g.n > 0)) return;
          if (typeof window.agGift !== 'function' || window.agGift(g.k, g.n) === false) { wait = true; return; }
          have.push(g.id);
          try { localStorage.setItem(DK(), JSON.stringify(have.slice(-60))); } catch (e) {}
          var nm = NAMES[g.k] || [g.k, g.k], amt = Number(g.n).toLocaleString('en-US');
          loadFx().then(function () { if (!window.agLive) return; window.agLive.fx('confetti'); window.agLive.toast(he ? '🎁 הבעלים נתן לכולם +' + amt + ' ' + nm[1] + '!' : '🎁 The owner gave everyone +' + amt + ' ' + nm[0] + '!'); });
        });
        if (wait) tries = setTimeout(give, 2000);
      };
      F.onSnapshot(F.doc(store, 'live', 'main'), function (sn) {
        var d = sn.exists() ? (sn.data() || {}) : {};
        gifts = Array.isArray(d.gifts) ? d.gifts : [];
        give();
        if (d.msg || (Array.isArray(d.sched) && d.sched.length) || document.getElementById('agPop')) loadFx().then(function () { if (window.agLive) window.agLive.live(d); });
      }, function () {});
    });
  }).catch(function (e) { console.warn('playing-now signal off:', e); });
})();
