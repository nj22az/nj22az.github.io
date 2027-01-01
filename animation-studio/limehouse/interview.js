// Each link opens its MP3 directly without JavaScript.
let stopActive;

for (const excerpt of document.querySelectorAll('.polly-audio')) {
  const statusLine = excerpt.nextElementSibling;
  const label = excerpt.textContent;
  const clip = new Audio();
  clip.preload = 'none';
  clip.src = excerpt.href;

  function resetExcerpt() {
    if (!clip.paused) return;
    if (stopActive === stop) stopActive = undefined;
    excerpt.textContent = label;
    excerpt.removeAttribute('data-playing');
  }

  function stop() {
    clip.pause();
    clip.currentTime = 0;
    resetExcerpt();
  }

  excerpt.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    statusLine.textContent = '';
    if (stopActive === stop) return stop();
    stopActive?.();
    stopActive = stop;
    excerpt.textContent = 'Stop Polly';
    excerpt.setAttribute('data-playing', '');
    clip.play().catch(error => {
      if (error.name === 'AbortError') return;
      resetExcerpt();
      statusLine.textContent = 'Audio unavailable. The full excerpt is printed in the interview.';
    });
  });
  clip.addEventListener('pause', resetExcerpt);
  clip.addEventListener('ended', resetExcerpt);
}
window.addEventListener('pagehide', () => stopActive?.());
