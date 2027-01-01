// The links also work without scripts. Play one preview at a time in the guide.
let stopPreview;
for (const link of document.querySelectorAll('.listen')) {
  const label = link.textContent;
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const wasPlaying = link.hasAttribute('data-playing');
    stopPreview?.();
    if (wasPlaying) return;

    const clip = new Audio(link.href);
    const stop = () => {
      if (stopPreview !== stop) return;
      clip.pause();
      link.textContent = label;
      link.removeAttribute('data-playing');
      stopPreview = null;
    };
    stopPreview = stop;
    link.textContent = 'Stop preview';
    link.setAttribute('data-playing', '');
    clip.onended = stop;
    clip.play().catch(() => {
      if (stopPreview !== stop) return;
      stop();
      link.textContent = 'Retry preview';
    });
  });
}
window.addEventListener('pagehide', () => stopPreview?.());
