/* GETI: suppress accidental page-level zoom without changing document viewers. */
(() => {
  if (window.getiPageZoomLockInstalled) return;
  window.getiPageZoomLockInstalled = true;
  const viewerSelector = 'geti-a4-view, dialog.geti-paper-focus, .geti-detail, .zoom-scroll, .zoom-rail, .certificate-viewer, [data-certificate-viewer]';
  const insideViewer = e => e.target instanceof Element && Boolean(e.target.closest(viewerSelector));
  const cancel = e => { if (e.cancelable) e.preventDefault(); };
  document.addEventListener('wheel', e => {
    if (e.ctrlKey && !insideViewer(e)) cancel(e);
  }, {capture:true, passive:false});
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || insideViewer(e)) return;
    if (['+', '=', '-', '_', 'Add', 'Subtract'].includes(e.key) ||
        ['NumpadAdd', 'NumpadSubtract'].includes(e.code)) cancel(e);
    // Ctrl/Cmd+0 remains available to return to the browser's default zoom.
  }, {capture:true});
  document.addEventListener('touchmove', e => {
    if (e.touches.length > 1 && !insideViewer(e)) cancel(e);
  }, {capture:true, passive:false});
  for (const type of ['gesturestart','gesturechange']) {
    document.addEventListener(type, e => {
      if (!insideViewer(e)) cancel(e);
    }, {capture:true, passive:false});
  }
  const styles = document.createElement('style');
  styles.id = 'geti-page-zoom-style';
  styles.textContent = 'body {touch-action: manipulation;}';
  document.head.append(styles);
})();
