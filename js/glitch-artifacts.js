// Ambient glitch artifacts (shared by both sites). Small flashes that fire
// on their own randomized timer, independent of anything the user does —
// the site should feel like it's quietly glitching in the background the
// whole time, not just when clicked or dragged. Each artifact is a
// short-lived DOM node, animated via CSS (.glitch-artifact in css/tui.css)
// and removed on its own animationend.
//
// gated on both the CRT toggle and its own on/off toggle (both live in the
// "CRT Overlay" UI Elements entry, js/theme.js's getGlitchEnabled) - so you
// can keep the scanlines without the flashes, but not the other way around.
// frequency is tunable from that same entry (getGlitchMin/getGlitchMax).

(function () {
  const container = document.getElementById('glitch-artifacts');
  if (!container) return;

  function crtOn() {
    return document.documentElement.getAttribute('data-crt') === 'on';
  }

  function glitchEnabled() {
    return typeof getGlitchEnabled === 'function' ? getGlitchEnabled() : true;
  }

  function spawn() {
    const artifact = document.createElement('div');
    artifact.className = 'glitch-artifact' + (Math.random() < 0.35 ? ' glitch-artifact--tint' : '');
    artifact.style.top = (Math.random() * container.clientHeight) + 'px';
    artifact.style.height = (4 + Math.random() * 14) + 'px';
    artifact.addEventListener('animationend', () => artifact.remove());
    container.appendChild(artifact);
  }

  // randomized gap re-rolled after every firing, not a fixed setInterval —
  // a steady tick would read as mechanical instead of glitching on its own
  function scheduleNext() {
    const min = (typeof getGlitchMin === 'function' ? getGlitchMin() : 0.5) * 1000;
    const max = (typeof getGlitchMax === 'function' ? getGlitchMax() : 4.5) * 1000;
    const delay = min + Math.random() * Math.max(0, max - min);
    setTimeout(() => {
      // checked at fire time, not just once at load, so toggling any
      // setting mid-session takes effect on the very next tick
      if (crtOn() && glitchEnabled() && document.visibilityState === 'visible') spawn();
      scheduleNext();
    }, delay);
  }

  scheduleNext();
})();
