/* ============================================================
   Strait of Hormuz — screenshot slide-out viewer
   ------------------------------------------------------------
   Pages only ship the thumbnail strip:

     <div class="shot-strip">
       <button class="shot-thumb" data-full="assets/shot-x.webp"
               data-caption="…"> <img …> <span class="shot-label">…</span>
       </button>
       …
     </div>

   This file collects every .shot-thumb on the page, builds ONE panel
   for all of them, and slides it in from the right when a thumb is
   activated. Keyboard (Esc / ← / →) and touch swipe both drive it, and
   focus returns to the thumb that opened it. Nothing here runs if the
   page has no strip, so it is safe to include site-wide.
   ============================================================ */
(function () {
  'use strict';

  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.shot-thumb'));
  if (!thumbs.length) return;

  // Strings live on the strip so the German pages can translate them
  // without a second copy of this file.
  var strip = document.querySelector('.shot-strip') || document.body;
  var t = {
    close: strip.getAttribute('data-label-close') || 'Close',
    prev:  strip.getAttribute('data-label-prev')  || 'Previous screenshot',
    next:  strip.getAttribute('data-label-next')  || 'Next screenshot',
    title: strip.getAttribute('data-label-title') || 'Screenshot viewer',
    of:    strip.getAttribute('data-label-of')    || 'of'
  };

  var index = 0;
  var opener = null;

  var viewer = document.createElement('div');
  viewer.className = 'viewer';
  viewer.hidden = true;
  viewer.setAttribute('role', 'dialog');
  viewer.setAttribute('aria-modal', 'true');
  viewer.setAttribute('aria-label', t.title);
  viewer.innerHTML =
    '<button class="viewer-scrim" type="button" tabindex="-1" aria-hidden="true"></button>' +
    '<div class="viewer-panel">' +
      '<div class="viewer-head">' +
        '<span class="viewer-count"></span>' +
        '<button class="viewer-close" type="button">✕</button>' +
      '</div>' +
      '<div class="viewer-stage"><img alt=""></div>' +
      '<div class="viewer-foot">' +
        '<button class="viewer-nav viewer-prev" type="button">◀</button>' +
        '<p class="viewer-cap"></p>' +
        '<button class="viewer-nav viewer-next" type="button">▶</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(viewer);

  var scrim   = viewer.querySelector('.viewer-scrim');
  var panel   = viewer.querySelector('.viewer-panel');
  var stage   = viewer.querySelector('.viewer-stage img');
  var caption = viewer.querySelector('.viewer-cap');
  var counter = viewer.querySelector('.viewer-count');
  var closeBtn = viewer.querySelector('.viewer-close');
  var prevBtn  = viewer.querySelector('.viewer-prev');
  var nextBtn  = viewer.querySelector('.viewer-next');

  closeBtn.setAttribute('aria-label', t.close);
  prevBtn.setAttribute('aria-label', t.prev);
  nextBtn.setAttribute('aria-label', t.next);

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function show(i) {
    index = (i + thumbs.length) % thumbs.length;
    var thumb = thumbs[index];
    var img = thumb.querySelector('img');
    stage.src = thumb.getAttribute('data-full') || (img && img.src);
    stage.alt = (img && img.alt) || '';
    caption.textContent = thumb.getAttribute('data-caption') || '';
    counter.textContent = pad(index + 1) + ' ' + t.of + ' ' + pad(thumbs.length);
  }

  function open(i, from) {
    opener = from || null;
    show(i);
    viewer.hidden = false;
    // Two frames: the panel has to be laid out off-screen before the
    // class lands, or the browser has nothing to transition from.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { viewer.classList.add('open'); });
    });
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
    document.addEventListener('keydown', onKey);
  }

  function close() {
    viewer.classList.remove('open');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', onKey);
    if (opener) opener.focus();
    // Match the CSS transition, then take it out of the tab order.
    window.setTimeout(function () {
      if (!viewer.classList.contains('open')) viewer.hidden = true;
    }, 350);
  }

  function onKey(e) {
    if (e.key === 'Escape')      { close(); }
    else if (e.key === 'ArrowLeft')  { show(index - 1); }
    else if (e.key === 'ArrowRight') { show(index + 1); }
  }

  thumbs.forEach(function (thumb, i) {
    thumb.addEventListener('click', function () { open(i, thumb); });
  });

  closeBtn.addEventListener('click', close);
  scrim.addEventListener('click', close);
  prevBtn.addEventListener('click', function () { show(index - 1); });
  nextBtn.addEventListener('click', function () { show(index + 1); });

  // Swipe: this is a phone game, so most of the traffic is a thumb.
  var swipeStartX = null;
  panel.addEventListener('touchstart', function (e) {
    swipeStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  panel.addEventListener('touchend', function (e) {
    if (swipeStartX === null) return;
    var dx = e.changedTouches[0].clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(dx) < 50) return;
    if (dx < 0) show(index + 1);
    else if (index === 0) close();   // swipe right off the first shot dismisses
    else show(index - 1);
  }, { passive: true });
})();
