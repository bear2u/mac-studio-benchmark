const dropdown = document.getElementById('run');
const chart = document.getElementById('chart');
const names = {
  vocals: '보컬', drums: '드럼', bass: '베이스', piano: '피아노',
  ac_guitar: '어쿠스틱 기타', e_guitar: '일렉 기타', wind: '관악기',
  pitched_perc: '유율 타악기', keys: '키보드', sitar: '시타르', sfx: '효과음', strings: '현악기'
};
const time = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2,'0');
function render(run) {
  const values = run.rms_dbfs;
  const summary = document.createElement('p');
  summary.className = 'summary';
  summary.textContent = '입력 ' + values.input.toFixed(1) + ' dBFS　·　반주 ' + values.MR.toFixed(1) + ' dBFS';
  chart.replaceChildren(summary);
  for (const [key,name] of Object.entries(names).sort(([a],[b]) => values[b] - values[a])) {
    const line = document.createElement('div');
    line.className = 'bar';
    const label = document.createElement('b');
    label.textContent = name;
    const bar = document.createElement('div');
    const fill = document.createElement('i');
    fill.style.width = Math.max(0, 100 * (values[key] + 90) / 90) + '%';
    bar.append(fill);
    const level = document.createElement('b');
    level.textContent = values[key].toFixed(1);
    line.append(label, bar, level);
    chart.append(line);
  }
}
fetch('metrics.json').then(res => res.json()).then(({runs}) => {
  dropdown.replaceChildren();
  runs.forEach((run,i) => {
    const range = run.start_s ? time(run.start_s) + '–' + time(run.start_s + run.duration_s) : '전곡';
    dropdown.add(new Option(run.song + ' · ' + range + ' · ' + run.model, i));
  });
  dropdown.disabled = false;
  dropdown.onchange = () => render(runs[dropdown.value]);
  render(runs[0]);
}).catch(() => {
  dropdown.replaceChildren(new Option('불러오기 실패'));
  chart.textContent = '페이지를 다시 열거나 아래 측정값 JSON을 확인해 주세요.';
});
