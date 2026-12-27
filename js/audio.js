// Web Audio API Synthesizer
window.SOUND = (() => {
  let ctx = null;
  let enabled = true;
  function ensure() {
    if (!ctx && enabled) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type = 'triangle', gain = 0.08, endFreq = null) {
    if (!enabled) return;
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, c.currentTime + dur);
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  return {
    toggle() { enabled = !enabled; return enabled; },
    click() { tone(440, 0.04, 'sine', 0.05, 320); },
    paper() { tone(660, 0.06, 'sine', 0.04, 920); },
    coin() { tone(980, 0.08, 'triangle', 0.07, 1320); },
    gavel() {
      tone(190, 0.09, 'square', 0.14, 60);
      setTimeout(() => tone(150, 0.14, 'triangle', 0.12, 48), 110);
    },
    voteYes() { tone(587, 0.09, 'triangle', 0.06, 740); },
    voteNo() { tone(240, 0.11, 'square', 0.05, 175); },
    voteAbs() { tone(392, 0.08, 'sine', 0.05, 370); },
    tv() { tone(260, 0.12, 'sawtooth', 0.04, 340); }
  };
})();
