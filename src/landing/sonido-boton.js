(function () {
  var ctx = null, bus = null, muted = false, vol = 0.5;
  var SELECTOR = 'button, a, [role="button"], input[type="submit"], input[type="button"], summary, [data-sound]';

  function init() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    bus = ctx.createGain();
    bus.gain.value = vol;
    var echo = ctx.createDelay(1);
    echo.delayTime.value = 0.11;
    var fb = ctx.createGain();
    fb.gain.value = 0.28;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3000;
    bus.connect(ctx.destination);
    bus.connect(echo);
    echo.connect(lp);
    lp.connect(fb);
    fb.connect(echo);
    fb.connect(ctx.destination);
  }

  function tone(t, f, dur, v) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 1.04, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function play() {
    if (muted) return;
    init();
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume();
    var t = ctx.currentTime + 0.01;
    var base = [1047, 1175, 1319][Math.floor(Math.random() * 3)];
    tone(t, base, 0.07, 0.14);
    tone(t + 0.055, base * 1.5, 0.14, 0.1);
  }

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest(SELECTOR) : null;
    if (!el || el.closest('[data-no-sound]')) return;
    play();
  }, true);

  window.SonidoBoton = {
    play: play,
    mute: function (m) { muted = !!m; },
    volumen: function (v) { vol = v; if (bus) bus.gain.value = v; }
  };
})();
