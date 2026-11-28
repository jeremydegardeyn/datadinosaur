/* DataDinosaur embed helper, for pages shown in a post with :::embed.
   Add one line to the embedded page:
       <script src="/embeds/embed.js" defer></script>
   Inside a post, it reports the page's height so the post can size the frame
   (the frame is sandboxed, so the post can't measure it), and it applies the
   site's light/dark theme as data-theme="light|dark" on <html>, for pages
   whose CSS supports it. Opened on its own, it does nothing. */
(function () {
  'use strict';
  if (window.parent === window) return;

  var last = 0;

  // No scrollbar inside the frame: a scrollbar narrows the page, the page
  // reflows taller, the frame grows, the scrollbar goes, and the size can
  // bounce between two heights. The frame is sized to the content instead.
  document.documentElement.style.overflow = 'hidden';

  // The <html> box height is the content height, margins included, and the
  // body's scrollHeight catches anything that overflows it. (The document's
  // own scrollHeight never drops below the frame's height, so a page could
  // grow but never shrink.)
  function report() {
    var h = Math.ceil(Math.max(
      document.documentElement.getBoundingClientRect().height,
      document.body ? document.body.scrollHeight : 0
    ));
    if (!h || Math.abs(h - last) < 2) return;
    last = h;
    window.parent.postMessage({ type: 'dd-embed-height', height: h }, '*');
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent) return;
    var d = e.data;
    if (d && d.type === 'dd-embed-theme' && (d.theme === 'light' || d.theme === 'dark')) {
      document.documentElement.setAttribute('data-theme', d.theme);
      last = 0;   // the post just started listening, or the theme changed: report again
      report();
    }
  });

  if (window.ResizeObserver) new ResizeObserver(report).observe(document.documentElement);
  window.addEventListener('load', report);
  report();
})();
