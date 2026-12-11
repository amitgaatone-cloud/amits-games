/* Shared by every game on Amit's website:
   - a small "back to the website" button
   - tells the website "someone is playing this game" while the game is open
   - shows the owner's live announcements and effects (fx.js)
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
      /* live announcements and "admin abuse" effects from the website owner */
      var seenFx = Date.now() - 20000, fxP = null;
      var loadFx = function () { return fxP || (fxP = new Promise(function (res) { var s = document.createElement('script'); s.src = HOME + 'fx.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); })); };
      F.onSnapshot(F.doc(store, 'live', 'main'), function (sn) {
        var d = sn.exists() ? (sn.data() || {}) : {};
        if (d.fx && d.fxAt > seenFx && Date.now() - d.fxAt < 20000) {
          seenFx = d.fxAt;
          loadFx().then(function () { if (window.agLive) window.agLive.fx(d.fx, { emoji: d.emoji, here: false }); });
        }
        var seen = 0; try { seen = +localStorage.getItem('ag:popSeen') || 0; } catch (e) {}
        if (d.msg && d.msgAt > seen && Date.now() - d.msgAt < 6 * 3600 * 1000) {
          try { localStorage.setItem('ag:popSeen', String(d.msgAt)); } catch (e) {}
          loadFx().then(function () { if (window.agLive) window.agLive.popup(d.msg); });
        }
      }, function () {});
    });
  }).catch(function (e) { console.warn('playing-now signal off:', e); });
})();
