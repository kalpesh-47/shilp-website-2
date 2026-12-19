/* The AR page: camera views and a note that says what this device can do. */
(() => {
  const mv = document.querySelector('[data-mv]');
  if (!mv) return;

  // Views: each button holds "orbit|target" for model-viewer.
  const views = [...document.querySelectorAll('[data-view]')];
  views.forEach((b) => b.addEventListener('click', () => {
    const [orbit, target] = b.dataset.view.split('|');
    mv.cameraOrbit = orbit;
    mv.cameraTarget = target;
    views.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
  }));

  const note = document.querySelector('[data-ar-note]');
  mv.addEventListener('load', () => {
    if (mv.canActivateAR) note.textContent = 'Tap View in your space to set the temple down where you are.';
  });
  mv.addEventListener('ar-status', (e) => {
    if (e.detail.status === 'failed') note.textContent = 'AR could not start on this device. You can still turn the temple here.';
  });
})();
