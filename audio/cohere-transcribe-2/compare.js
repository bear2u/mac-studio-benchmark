const player = document.querySelector('#voice');
const controls = document.querySelector('.controls');
const buttons = Array.from(controls.querySelectorAll('[data-start]'));
const passages = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
const starts = buttons.map(button => Number(button.dataset.start));
const showAll = document.querySelector('#show-all');
let active = -1;

function updatePassage(force = false) {
  const next = Math.max(0, starts.findLastIndex(start => player.currentTime >= start));
  if (!force && next === active) return;
  active = next;
  buttons.forEach((button, i) => {
    if (i === active) button.setAttribute('aria-current', 'time');
    else button.removeAttribute('aria-current');
    passages[i].hidden = !showAll.checked && i !== active;
  });
}

buttons.forEach((button, i) => {
  button.addEventListener('click', () => {
    player.currentTime = starts[i];
    updatePassage();
    player.play().catch(() => {
      // Native controls remain available if the browser requires another gesture.
    });
  });
});
for (const event of ['loadedmetadata', 'timeupdate', 'seeking', 'ended']) {
  player.addEventListener(event, () => updatePassage());
}
showAll.addEventListener('change', () => updatePassage(true));
updatePassage(true);
controls.hidden = false;
