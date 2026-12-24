(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const info = JSON.parse($('sample-info').textContent);
  const versions = [...$('versions').querySelectorAll('button')];
  const labels = {v3: '최신 v3', v2: '이전 v2'};
  const phrases = [...$('excerpt').children];
  const seek = $('seek');
  const long = $('long-audio');
  const bars = [...document.querySelectorAll('.windows button')];
  let key = 'v3';
  let frame = 0;

  // The phrase and pause boundaries of these two recordings differ.
  // Interpolate between matched points so swapping versions keeps the words close.
  function aligned(time, source, dest) {
    const from = info[source].points;
    const to = info[dest].points;
    if (time >= from.at(-1) - 0.01) return 0;
    const next = from.findIndex(sec => sec > time);
    if (next < 1) return 0;
    const pct = (time - from[next - 1]) / (from[next] - from[next - 1]);
    return to[next - 1] + pct * (to[next] - to[next - 1]);
  }

  function paint() {
    const media = $(key);
    const active = !media.paused && !media.ended;
    const at = media.currentTime;
    const {points, seconds} = info[key];
    const percent = Math.min(1, Math.max(0, at / seconds));
    $('clip').setAttribute('width', 624 * percent);
    $('needle').style.left = (percent * 100) + '%';
    seek.value = at;
    const whole = Math.floor(at);
    $('now').textContent = '0:' + String(whole).padStart(2, '0');
    seek.setAttribute('aria-valuetext', at.toFixed(1) + '초 / ' + seconds.toFixed(2) + '초');
    const playing = at >= points[7] ? 3 : at >= points[5] ? 2 : at >= points[2] ? 1 : 0;
    phrases.forEach((s, i) => s.classList.toggle('saying', (active || at > 0) && !media.ended && playing === i));
  }

  function refresh() {
    const active = !$(key).paused && !$(key).ended;
    $('play').classList.toggle('on', active);
    $('play').setAttribute('aria-label', labels[key] + (active ? ' 일시 정지' : ' 재생'));
    cancelAnimationFrame(frame);
    paint();
    if (active) {
      const step = () => {
        paint();
        if (!$(key).paused) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
  }

  function showError(media) {
    const out = media === long ? $('long-error') : $('problem');
    if (media !== long && media !== $(key)) return;
    out.textContent = '재생하지 못했습니다. 파일을 내려받아 들을 수 있습니다.';
    out.hidden = false;
    refresh();
  }

  function start(media, offset) {
    $('problem').hidden = $('long-error').hidden = true;
    for (const other of [long, $('v2'), $('v3')]) if (media !== other) other.pause();
    // WebKit can expose ended=true a frame before the pause event arrives.
    if (media.ended) {
      media.pause();
      if (offset === undefined) offset = 0;
    }
    if (offset !== undefined) media.currentTime = offset;
    media.play().catch(error => {
      if (error.name !== 'AbortError') showError(media);
    });
  }

  for (const id of Object.keys(info)) {
    const audio = $(id);
    for (const event of ['play','pause','ended','loadedmetadata','seeked']) {
      audio.addEventListener(event, () => { if (key === id) refresh(); });
    }
    audio.addEventListener('error', () => showError(audio));
  }
  $('play').addEventListener('click', () => {
    if ($(key).paused || $(key).ended) start($(key));
    else $(key).pause();
  });
  $('repeat').addEventListener('click', () => {
    start($(key), info[key].points[3]);
    refresh();
  });
  seek.addEventListener('input', () => {
    $(key).currentTime = Number(seek.value);
    paint();
  });
  seek.addEventListener('keydown', event => {
    if (!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const delta = ['ArrowRight','ArrowUp'].includes(event.key) ? 0.5 : -0.5;
    $(key).currentTime = Math.min(info[key].seconds, Math.max(0, $(key).currentTime + delta));
    paint();
  });
  for (const button of versions) {
    button.addEventListener('click', () => {
      const next = button.dataset.voice;
      if (next === key) return;
      const old = $(key);
      const playing = !old.paused && !old.ended;
      const pos = aligned(old.currentTime, key, next);
      old.pause();
      key = next;
      $('problem').hidden = true;
      for (const b of versions) b.setAttribute('aria-pressed', String(b === button));
      for (const wave of document.querySelectorAll('[data-wave]')) {
        wave.style.display = wave.dataset.wave === key ? '' : 'none';
      }
      $('save').href = $(key).getAttribute('src');
      $('save').querySelector('span').textContent = key + ' WAV 받기';
      $('total').textContent = '0:' + info[key].seconds.toFixed(2);
      $('level').textContent = info[key].level.toFixed(1).replace('-', '−') + ' LUFS';
      $('activeVoice').textContent = labels[key] + ' 선택';
      seek.max = info[key].seconds;
      if (playing) start($(key), pos);
      else $(key).currentTime = pos;
      refresh();
    });
  }

  function showPosition() {
    const time = long.currentTime;
    bars.forEach((button, i) => {
      const here = time >= Number(button.dataset.at) && (!bars[i+1] || time < Number(bars[i+1].dataset.at));
      if (here && !long.ended && (!long.paused || time > 0)) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }
  long.addEventListener('play', () => {
    $(key).pause();
    $('long-error').hidden = true;
    showPosition();
  });
  long.addEventListener('error', () => showError(long));
  for (const event of ['timeupdate','seeked','ended']) long.addEventListener(event, showPosition);
  for (const button of bars) {
    button.disabled = false;
    button.addEventListener('click', () => {
      start(long, Number(button.dataset.at));
      showPosition();
    });
  }

  function filter() {
    const items = [...$('texts').children];
    let n = 0;
    items.forEach(row => {
      row.hidden = $('different').checked && row.dataset.diff === '0';
      if (!row.hidden) n++;
    });
    $('count').textContent = '대본 ' + n + '개';
  }
  $('different').addEventListener('change', filter);
  window.addEventListener('pageshow', filter);
  filter();
  refresh();
  $('fallback').hidden = true;
  for (const id of ['versions','deck','cue','howToJump','filter']) $(id).hidden = false;
})();
