const elements = {
  monthLabel: document.getElementById('month-label'),
  prevMonth: document.getElementById('prev-month'),
  nextMonth: document.getElementById('next-month'),
  thisMonth: document.getElementById('this-month'),
  sumIncome: document.getElementById('sum-income'),
  sumExpense: document.getElementById('sum-expense'),
  sumBalance: document.getElementById('sum-balance'),
  categoryBars: document.getElementById('category-bars'),
  chartEmpty: document.getElementById('chart-empty'),
  form: document.getElementById('entry-form'),
  formTitle: document.getElementById('form-title'),
  formError: document.getElementById('form-error'),
  date: document.getElementById('field-date'),
  type: document.getElementById('field-type'),
  category: document.getElementById('field-category'),
  amount: document.getElementById('field-amount'),
  memo: document.getElementById('field-memo'),
  submitButton: document.getElementById('submit-button'),
  cancelEdit: document.getElementById('cancel-edit'),
  entryList: document.getElementById('entry-list'),
  listEmpty: document.getElementById('list-empty'),
};

const state = {
  month: currentMonth(),
  editingId: null,
};

function pad(value) {
  return String(value).padStart(2, '0');
}

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
}

function today() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function formatAmount(value) {
  return `${Number(value).toLocaleString('ko-KR')}원`;
}

function formatMonth(month) {
  const [year, monthNumber] = month.split('-');
  return `${year}년 ${Number(monthNumber)}월`;
}

function shiftMonth(month, delta) {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

function create(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function apiRequest(url, options) {
  const response = await fetch(url, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? '요청에 실패했습니다.');
  return data;
}

function showError(message) {
  elements.formError.textContent = message ?? '';
}

function clearForm() {
  state.editingId = null;
  elements.form.reset();
  elements.type.value = 'expense';
  elements.date.value = state.month === currentMonth() ? today() : `${state.month}-01`;
  elements.formTitle.textContent = '내역 입력';
  elements.submitButton.textContent = '저장';
  elements.cancelEdit.hidden = true;
  showError('');
}

function renderSummary(summary) {
  elements.sumIncome.textContent = formatAmount(summary.income);
  elements.sumExpense.textContent = formatAmount(summary.expense);
  elements.sumBalance.textContent = formatAmount(summary.balance);
}

function renderBars(byCategory) {
  elements.categoryBars.replaceChildren();
  const rows = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  elements.chartEmpty.hidden = rows.length > 0;
  const max = rows.length > 0 ? rows[0][1] : 0;

  for (const [category, amount] of rows) {
    const item = create('li', 'bar-row');
    const label = create('div', 'bar-label');
    label.append(create('span', '', category), create('span', '', formatAmount(amount)));
    const track = create('div', 'bar-track');
    const fill = create('div', 'bar-fill');
    fill.style.width = `${max > 0 ? (amount / max) * 100 : 0}%`;
    track.append(fill);
    item.append(label, track);
    elements.categoryBars.append(item);
  }
}

function renderEntries(entries) {
  elements.entryList.replaceChildren();
  elements.listEmpty.hidden = entries.length > 0;

  for (const entry of entries) {
    const item = create('li', 'entry-row');
    const main = create('div', 'entry-main');
    const top = create('div', 'entry-top');
    top.append(
      create('span', 'entry-date', entry.date),
      create('span', `entry-type ${entry.type}`, entry.type === 'income' ? '수입' : '지출'),
      create('span', 'entry-category', entry.category),
    );
    main.append(top);
    if (entry.memo) main.append(create('div', 'entry-memo', entry.memo));

    const side = create('div', 'entry-side');
    const signed = entry.type === 'income' ? entry.amount : -entry.amount;
    side.append(create('div', `entry-amount ${entry.type}`, formatAmount(signed)));

    const actions = create('div', 'entry-actions');
    const editButton = create('button', '', '수정');
    editButton.type = 'button';
    editButton.addEventListener('click', () => startEdit(entry));
    const deleteButton = create('button', 'danger', '삭제');
    deleteButton.type = 'button';
    deleteButton.addEventListener('click', () => deleteEntry(entry));
    actions.append(editButton, deleteButton);
    side.append(actions);

    item.append(main, side);
    elements.entryList.append(item);
  }
}

async function load() {
  try {
    const query = `?month=${encodeURIComponent(state.month)}`;
    const [entries, summary] = await Promise.all([
      apiRequest(`/api/entries${query}`),
      apiRequest(`/api/summary${query}`),
    ]);
    elements.monthLabel.textContent = formatMonth(state.month);
    renderSummary(summary);
    renderBars(summary.byCategory);
    renderEntries(entries);
  } catch (error) {
    showError(error.message);
  }
}

function setMonth(month) {
  state.month = month;
  if (!state.editingId) clearForm();
  load();
}

function startEdit(entry) {
  state.editingId = entry.id;
  elements.date.value = entry.date;
  elements.type.value = entry.type;
  elements.category.value = entry.category;
  elements.amount.value = String(entry.amount);
  elements.memo.value = entry.memo ?? '';
  elements.formTitle.textContent = '내역 수정';
  elements.submitButton.textContent = '수정';
  elements.cancelEdit.hidden = false;
  showError('');
  elements.category.focus();
}

async function deleteEntry(entry) {
  if (!window.confirm('이 내역을 삭제할까요?')) return;
  try {
    await apiRequest(`/api/entries/${encodeURIComponent(entry.id)}`, { method: 'DELETE' });
    if (state.editingId === entry.id) clearForm();
    showError('');
    await load();
  } catch (error) {
    showError(error.message);
  }
}

elements.prevMonth.addEventListener('click', () => setMonth(shiftMonth(state.month, -1)));
elements.nextMonth.addEventListener('click', () => setMonth(shiftMonth(state.month, 1)));
elements.thisMonth.addEventListener('click', () => setMonth(currentMonth()));
elements.cancelEdit.addEventListener('click', () => {
  clearForm();
  load();
});

elements.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('');
  const payload = {
    date: elements.date.value,
    type: elements.type.value,
    category: elements.category.value,
    amount: Number(elements.amount.value),
    memo: elements.memo.value,
  };
  try {
    if (state.editingId) {
      await apiRequest(`/api/entries/${encodeURIComponent(state.editingId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } else {
      await apiRequest('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    }
    clearForm();
    await load();
  } catch (error) {
    showError(error.message);
  }
});

clearForm();
load();
