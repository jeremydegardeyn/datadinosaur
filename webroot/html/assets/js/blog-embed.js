/* DataDinosaur — blog-embed.js
   Sizes the :::embed iframes emitted by dd_build_embed() and keeps their theme
   in step with the site's. Each embedded page runs in a sandboxed frame with an
   opaque origin, so the post can't measure it. The page's helper
   (/embeds/embed.js) posts its height here instead, and this script sends the
   site's light/dark theme back, again whenever the visitor toggles it. */
'use strict';

(function () {
  var frames = [].slice.call(document.querySelectorAll('iframe.dd-embed-frame'));
  if (!frames.length) return;

  var lightQuery = window.matchMedia('(prefers-color-scheme: light)');

  // Same rule as main.css: an explicit data-theme wins, otherwise the OS.
  function theme() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t === 'light' || t === 'dark') return t;
    return lightQuery.matches ? 'light' : 'dark';
  }

  function sendTheme(frame) {
    // The frame's origin is opaque ("null"), so '*' is the only target that
    // reaches it. The message carries nothing but the theme name.
    if (frame.contentWindow) {
      frame.contentWindow.postMessage({ type: 'dd-embed-theme', theme: theme() }, '*');
    }
  }

  function frameFor(source) {
    for (var i = 0; i < frames.length; i++) {
      if (frames[i].contentWindow === source) return frames[i];
    }
    return null;
  }

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (!d || typeof d !== 'object' || d.type !== 'dd-embed-height') return;
    var frame = frameFor(e.source);   // only messages from our own embeds
    if (!frame) return;
    var h = Math.round(Number(d.height));
    if (!(h > 0)) return;
    // A long page on a phone runs past 20,000px (the CX journeys explainer is
    // about 23,000px at 365px wide); the cap only stops a runaway page.
    h = Math.max(150, Math.min(h, 60000));
    // +2 for the frame's 1px top and bottom border.
    frame.style.height = (h + 2) + 'px';
  });

  // The embed answers a theme message with its height, so sending the theme
  // when each frame loads also covers a frame that reported before this
  // script was listening. sendAll() covers frames that loaded before it ran.
  function sendAll() { frames.forEach(sendTheme); }
  frames.forEach(function (f) { f.addEventListener('load', function () { sendTheme(f); }); });
  sendAll();
  new MutationObserver(sendAll).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme']
  });
  if (lightQuery.addEventListener) lightQuery.addEventListener('change', sendAll);
})();
