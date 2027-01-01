// Reuse the set's inspector without loading the street, its actors or its sound.
const dialog = document.querySelector('#studio-layer');
const buttons = document.querySelector('.props');
const status = document.querySelector('#prop-status');
let inspector, frame, last;

function render(now) {
  if (!dialog.open) return;
  inspector.update(Math.min(.05, (now - last) / 1000));
  last = now;
  frame = requestAnimationFrame(render);
}

dialog.addEventListener('close', () => {
  cancelAnimationFrame(frame);
  inspector.close();
});
document.querySelector('#btn-studio-close').addEventListener('click', () => dialog.close());

buttons.hidden = false;
buttons.addEventListener('click', async event => {
  const button = event.target.closest('[data-prop]');
  if (!button || buttons.inert) return;
  buttons.inert = true;
  status.textContent = 'Opening the prop room…';
  try {
    if (!inspector) {
      const { createPropInspector } = await import('../limehouse-street/src/inspect3d.js');
      inspector = createPropInspector();
    }
    await inspector.open(button.dataset.prop);
    status.textContent = '';
    buttons.inert = false;
    button.focus({ preventScroll: true });
    dialog.showModal();
    last = performance.now();
    frame = requestAnimationFrame(render);
  } catch {
    buttons.inert = false;
    status.textContent = 'The 3D viewer needs WebGL 2. You can still explore the set photos above.';
    button.focus({ preventScroll: true });
  }
});
