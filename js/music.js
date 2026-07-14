// "The Practice Record" - lets a normal vertical mouse wheel drive the
// horizontal scroller (trackpad horizontal gestures already work natively
// via overflow-x, this just covers plain wheel mice). Eased rather than
// applying e.deltaY straight to scrollLeft (which jumps one raw tick at a
// time and feels stiff) - each wheel tick nudges a target and a rAF loop
// lerps scrollLeft toward it every frame for momentum/glide.
//
// The rail nav (chapter/entry jump links, further down) shares this same
// target/tick() system via window.recordScrollToX instead of calling its
// own scroller.scrollTo() - two animation systems both fighting to own
// scrollLeft (this rAF loop and the browser's native smooth-scroll) is what
// made the nav "stop working" right after a wheel scroll: clicking it
// started a native smooth-scroll while this loop was still writing
// scrollLeft toward its own target, and the two overwrote each other. Only
// one thing should animate this scroll position at a time.
//
// (earlier attempts: scrollBy(...,{behavior:'smooth'}) per wheel tick --
// consecutive ticks fire faster than each animation finishes, so each new
// call interrupted the last. Resyncing target only on pointerdown/
// touchstart - missed the nav's clicks, which originate on a <button>
// outside the scroller.)
document.addEventListener('DOMContentLoaded', function () {
  var scroller = document.querySelector('.record .scroller');
  if (!scroller) return;
  // mobile is a plain vertical page now (see music.css), none of this
  // horizontal-scroll rig applies there
  if (window.matchMedia('(max-width: 760px)').matches) return;

  var EASE = 0.15; // fraction of the remaining distance covered per frame
  var target = scroller.scrollLeft;
  var raf = null;
  var lastWritten = null; // scrollLeft value tick() itself most recently set

  function tick() {
    var current = scroller.scrollLeft;
    var diff = target - current;
    var next = Math.abs(diff) < 0.5 ? target : current + diff * EASE;
    lastWritten = Math.round(next);
    scroller.scrollLeft = next;
    if (Math.abs(diff) < 0.5) {
      raf = null;
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function scrollToX(x) {
    var maxScroll = scroller.scrollWidth - scroller.clientWidth;
    target = Math.max(0, Math.min(maxScroll, x));
    if (raf === null) raf = requestAnimationFrame(tick);
  }

  scroller.addEventListener('scroll', function () {
    var current = scroller.scrollLeft;
    if (lastWritten !== null && Math.abs(current - lastWritten) <= 1) return;
    if (raf !== null) {
      cancelAnimationFrame(raf);
      raf = null;
    }
    target = current;
  }, { passive: true });

  scroller.addEventListener('wheel', function (e) {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      scrollToX(target + e.deltaY);
      e.preventDefault();
    }
  }, { passive: false });

  // exposed so the quick-nav block below drives the same animation system
  // instead of starting a second, competing one
  window.recordScrollToX = scrollToX;
});

// Dynamic viewport units (100svh on .record) are known to get stuck at the
// largest value seen during a resize/device-emulation session in some
// browsers (particularly DevTools' device toolbar) and never shrink back
// down. This bypasses svh entirely and drives .record's height straight
// from window.innerHeight instead, on load and on every resize. min-height
// is overridden alongside height since .record's CSS min-height: 100svh
// always wins over a smaller height, so a stale svh value would keep
// forcing the box back up if min-height were left alone.
document.addEventListener('DOMContentLoaded', function () {
  var record = document.querySelector('.record');
  if (!record) return;
  // mobile wants .record to grow with its (now vertically-stacked) content
  // and let the page scroll - pinning it to one viewport tall would clip
  // everything below the fold
  if (window.matchMedia('(max-width: 760px)').matches) return;

  function syncHeight() {
    record.style.minHeight = window.innerHeight + 'px';
    record.style.height = window.innerHeight + 'px';
  }

  syncHeight();
  window.addEventListener('resize', syncHeight);
});

// Rail nav - lives inside every .chapter-rail now (see music.css) instead
// of a floating bar: each rail repeats the same five-chapter list, with its
// own chapter's entries underneath it (.rail-subindex). Every link
// (data-jump="s-01" etc.) targets a real element id on the matching panel,
// so this is one flat click-to-jump map, no positional index math needed.
document.addEventListener('DOMContentLoaded', function () {
  var scroller = document.querySelector('.record .scroller');
  if (!scroller) return;
  // mobile jump links are plain <a href="#id"> anchors again - native
  // browser anchor scrolling (plus scroll-margin-top in music.css) handles
  // this without any JS. the active-sub-index sync below is scrollLeft-
  // based and moot once .rail-subindex is hidden on mobile.
  if (window.matchMedia('(max-width: 760px)').matches) return;

  var jumpLinks = Array.prototype.slice.call(document.querySelectorAll('.record [data-jump]'));
  if (!jumpLinks.length) return;

  jumpLinks.forEach(function (link) {
    link.addEventListener('click', function (e) {
      var target = document.getElementById(link.dataset.jump);
      if (!target) return;
      e.preventDefault();
      // scrollLeft = target.offsetLeft alone puts the target's left edge
      // at the viewport's left edge, exactly where the sticky rail lives,
      // so the rail covered the first ~200-300px of whatever got jumped
      // to. subtracting that chapter's rail width shifts the target to
      // sit just right of the rail instead, plus a small 16px gap.
      var chapter = target.closest('.chapter');
      var rail = chapter ? chapter.querySelector('.chapter-rail') : null;
      var x = target.offsetLeft - (rail ? rail.offsetWidth + 16 : 0);
      if (window.recordScrollToX) {
        window.recordScrollToX(x);
      } else {
        scroller.scrollTo({ left: x, behavior: 'smooth' });
      }
    });
  });

  // highlights which entry is current within its own chapter's
  // .rail-subindex (only the current chapter has one expanded). nearest-
  // match against every panel's offsetLeft, robust against an eased scroll
  // landing a pixel or two short of the exact target.
  var panels = Array.prototype.slice.call(scroller.querySelectorAll('.panel'));
  var subLinks = Array.prototype.slice.call(document.querySelectorAll('.record .rail-subindex a'));

  function syncActiveEntry() {
    var pos = scroller.scrollLeft;
    var closestId = null;
    var closestDist = Infinity;
    panels.forEach(function (panel) {
      if (!panel.id) return;
      var dist = Math.abs(panel.offsetLeft - pos);
      if (dist < closestDist) {
        closestDist = dist;
        closestId = panel.id;
      }
    });
    subLinks.forEach(function (link) {
      link.parentElement.classList.toggle('is-active', link.dataset.jump === closestId);
    });
  }

  scroller.addEventListener('scroll', syncActiveEntry, { passive: true });
  syncActiveEntry();
});

// Chapter rail tone - each chapter's sticky letter (.chapter-rail in
// music.css) inverts light/dark to match whichever of its own entries is
// currently alongside it, instead of staying one fixed tone for the whole
// chapter. Finds the nearest of a chapter's own .panel elements to the
// current scroll position (same nearest-match approach as the rail nav
// above) and toggles the rail's .is-dark class to match that panel's
// .panel--dark state.
document.addEventListener('DOMContentLoaded', function () {
  var scroller = document.querySelector('.record .scroller');
  if (!scroller) return;
  // the rail is a plain static divider on mobile (see music.css), no
  // persistent element whose tone needs to track the current entry
  if (window.matchMedia('(max-width: 760px)').matches) return;

  var chapters = Array.prototype.slice.call(scroller.querySelectorAll('.chapter'));
  if (!chapters.length) return;

  var entries = chapters.map(function (chapter) {
    return {
      rail: chapter.querySelector('.chapter-rail'),
      panels: Array.prototype.slice.call(chapter.querySelectorAll('.panel'))
    };
  });

  function syncRailTones() {
    var pos = scroller.scrollLeft;
    entries.forEach(function (entry) {
      if (!entry.rail || !entry.panels.length) return;
      var closest = entry.panels[0];
      var closestDist = Infinity;
      entry.panels.forEach(function (panel) {
        var dist = Math.abs(panel.offsetLeft - pos);
        if (dist < closestDist) {
          closestDist = dist;
          closest = panel;
        }
      });
      entry.rail.classList.toggle('is-dark', closest.classList.contains('panel--dark'));
    });
  }

  scroller.addEventListener('scroll', syncRailTones, { passive: true });
  syncRailTones();
});

// Two-line title shift - .entry-head aligns the giant running number to
// its title with align-items: baseline, which pins the number to whichever
// line CSS baseline-alignment picks: a single-line title has only the one
// line, but a title that wraps to two lines still only gets pinned to the
// FIRST line's baseline, leaving the second line hanging unbalanced below
// the number. Shifting the whole <h2> up by one of its own line-heights
// once wrapped swaps which line lands on that baseline instead, so every
// entry reads the same regardless of title length.
//
// transform, not margin-top - under align-items: baseline, a flex item's
// margin is part of what the browser measures to find its baseline in the
// first place, so a negative margin-top just shifts where the baseline
// *is*, and the browser repositions the item to keep it aligned with the
// number's - net visual change: none. A transform happens after layout
// and baseline alignment are resolved, so it moves the box without the
// flex algorithm compensating.
document.addEventListener('DOMContentLoaded', function () {
  var heads = Array.prototype.slice.call(document.querySelectorAll('.record .entry-copy h2'));
  if (!heads.length) return;

  function syncTitleShift() {
    heads.forEach(function (h2) {
      var entryHead = h2.closest('.entry-head');
      if (!entryHead) return;
      // reset both before measuring - an already-adjusted margin-bottom
      // would throw off the "base" value read below on a second pass
      h2.style.transform = '';
      entryHead.style.marginBottom = '';
      var lineHeight = parseFloat(getComputedStyle(h2).lineHeight);
      var wrapped = h2.getBoundingClientRect().height > lineHeight * 1.4;
      if (!wrapped) return;
      h2.style.transform = 'translateY(-' + lineHeight + 'px)';
      // the transform above only moves h2's painted pixels, not its layout
      // box, so the deck/body/pull-quote below would otherwise sit exactly
      // where they did before, leaving a gap. pulling in .entry-head's own
      // margin-bottom by the same amount closes that gap.
      var baseMargin = parseFloat(getComputedStyle(entryHead).marginBottom) || 0;
      entryHead.style.marginBottom = (baseMargin - lineHeight) + 'px';
    });
  }

  syncTitleShift();
  window.addEventListener('resize', syncTitleShift);
  // Fraunces is a webfont - if it swaps in after this first pass, a title
  // that wrapped under the fallback serif might not wrap under Fraunces
  // (or vice versa), so this needs to re-run once it's actually loaded
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(syncTitleShift);
  }
});
