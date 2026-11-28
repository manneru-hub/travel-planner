const categories = ['Stay', 'Transport', 'Food', 'Activities', 'Other'];
let trips = [];
let activeTripId = null;
let toastTimer;
const $ = (selector, root = document) => root.querySelector(selector);
const money = amount => '$' + Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const dateObj = value => new Date(`${value}T00:00:00`);
const dateShort = value => dateObj(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const dateLong = value => dateObj(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const expensesFor = trip => Array.isArray(trip.expenses) ? trip.expenses : [];
const spentFor = trip => expensesFor(trip).reduce((total, expense) => total + Number(expense.amount || 0), 0);

async function api(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Something went wrong. Please try again.');
  return payload;
}
function tripStatus(trip) {
  const today = new Date().toISOString().slice(0, 10);
  if (trip.endDate < today) return 'Past trip';
  if (trip.startDate <= today && trip.endDate >= today) return 'In progress';
  return 'Planned';
}
function coverClass(style) {
  const value = String(style).toLowerCase();
  if (value.includes('beach')) return 'coast';
  if (value.includes('city')) return 'city';
  if (value.includes('mountain') || value.includes('adventure') || value.includes('nature')) return 'mountain';
  if (value.includes('culture')) return 'culture';
  return '';
}
function render() {
  const totalBudget = trips.reduce((total, trip) => total + Number(trip.budget || 0), 0);
  const totalSpent = trips.reduce((total, trip) => total + spentFor(trip), 0);
  $('#stat-trips').textContent = trips.length;
  $('#stat-budget').textContent = money(totalBudget);
  $('#stat-spent').textContent = money(totalSpent);
  $('#stat-remaining').textContent = `${money(Math.max(0, totalBudget - totalSpent))} remaining against budget`;
  $('#trip-count').textContent = trips.length;

  const ordered = [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
  $('#trip-list').innerHTML = ordered.length ? ordered.map(trip => {
    const spent = spentFor(trip);
    const progress = trip.budget ? Math.min(100, spent / trip.budget * 100) : 0;
    const status = tripStatus(trip);
    return `<article class="trip-card">
      <div class="trip-cover ${coverClass(trip.style)}"><span class="trip-tag">${escapeHtml(status)}</span><button class="trip-menu" aria-label="Delete ${escapeHtml(trip.destination)}" title="Delete trip" data-action="delete-trip" data-id="${escapeHtml(trip.id)}">×</button></div>
      <div class="trip-content"><div class="trip-title-row"><div><h3 class="trip-title">${escapeHtml(trip.destination)}</h3><span class="trip-style">${escapeHtml(trip.style || 'Other')}</span></div><span class="trip-dates">${dateShort(trip.startDate)} – ${dateShort(trip.endDate)}</span></div>
      <div class="budget-row"><span>Spent ${money(spent)}</span><span>Budget <strong>${money(trip.budget)}</strong></span></div><div class="progress" aria-label="${Math.round(progress)} percent of budget used"><i style="width:${progress}%"></i></div>
      <div class="card-actions"><button data-action="view-trip" data-id="${escapeHtml(trip.id)}">View expenses →</button><button data-action="add-expense" data-id="${escapeHtml(trip.id)}">＋ Add expense</button></div></div></article>`;
  }).join('') : '<div class="empty-state"><b>Your next trip starts with a destination.</b>Plan a place to go and add your dates and estimated budget.</div>';

  const totals = Object.fromEntries(categories.map(category => [category, 0]));
  trips.forEach(trip => expensesFor(trip).forEach(expense => { if (expense.category in totals) totals[expense.category] += Number(expense.amount || 0); }));
  const maxCategory = Math.max(...Object.values(totals), 0);
  const hasSpend = maxCategory > 0;
  $('#category-list').innerHTML = hasSpend ? categories.filter(category => totals[category] > 0).map(category => {
    const css = category.toLowerCase(); const percent = Math.max(3, totals[category] / maxCategory * 100);
    return `<div class="category-row"><span class="category-name"><i class="category-dot ${css}"></i>${category}</span><span class="category-value">${money(totals[category])}</span><div class="category-track ${css}"><i style="width:${percent}%"></i></div></div>`;
  }).join('') : '<p class="no-expenses">Add an expense to see your spending by category.</p>';

  const upcoming = ordered.filter(trip => tripStatus(trip) !== 'Past trip').slice(0, 4);
  $('#upcoming-list').innerHTML = upcoming.length ? upcoming.map(trip => {
    const start = dateObj(trip.startDate);
    return `<div class="upcoming-item"><div class="upcoming-date">${start.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}<strong>${start.getDate()}</strong></div><div class="upcoming-info"><b>${escapeHtml(trip.destination)}</b><small>${dateLong(trip.startDate)} – ${dateLong(trip.endDate)}</small></div><span class="upcoming-cost">${money(trip.budget)}</span></div>`;
  }).join('') : '<p class="upcoming-empty">No upcoming trips yet. Add one and it will show up here.</p>';
}
function showToast(message) {
  const toast = $('#toast'); toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}
function openDialog(id) { const dialog = document.getElementById(id); if (dialog && !dialog.open) dialog.showModal(); }
function closeDialog(id) { const dialog = document.getElementById(id); if (dialog?.open) dialog.close(); }
function getTrip(id) { return trips.find(trip => trip.id === id); }
function openExpense(id) {
  const trip = getTrip(id); if (!trip) return;
  activeTripId = id; $('#expense-trip-name').textContent = trip.destination;
  const form = $('#expense-form'); form.reset(); form.elements.date.value = new Date().toISOString().slice(0, 10); $('#expense-error').textContent = '';
  openDialog('expense-dialog');
}
function openDetails(id) {
  const trip = getTrip(id); if (!trip) return;
  activeTripId = id; $('#detail-title').textContent = trip.destination;
  const spent = spentFor(trip); const entries = [...expensesFor(trip)].sort((a, b) => b.date.localeCompare(a.date));
  $('#detail-content').innerHTML = `<div class="detail-content"><div class="detail-summary"><div class="detail-stat"><small>Dates</small><b>${dateShort(trip.startDate)} – ${dateShort(trip.endDate)}</b></div><div class="detail-stat"><small>Budget</small><b>${money(trip.budget)}</b></div><div class="detail-stat"><small>Spent</small><b>${money(spent)}</b></div></div><div class="expense-list-head"><b>Expense entries</b><button class="link-button" data-action="add-expense" data-id="${escapeHtml(trip.id)}">＋ Add expense</button></div>${entries.length ? `<ul class="expense-list">${entries.map(expense => `<li class="expense-item"><div class="expense-item-info"><b>${escapeHtml(expense.description)} · ${escapeHtml(expense.category)}</b><small>${dateLong(expense.date)}</small></div><span class="expense-item-amount">${money(expense.amount)}</span><button class="remove-expense" aria-label="Remove ${escapeHtml(expense.description)}" data-action="delete-expense" data-trip-id="${escapeHtml(trip.id)}" data-expense-id="${escapeHtml(expense.id)}">×</button></li>`).join('')}</ul>` : '<p class="detail-empty">No expenses yet. Add one to keep track of your costs.</p>'}</div>`;
  openDialog('detail-dialog');
}

document.addEventListener('click', async event => {
  const close = event.target.closest('[data-close]');
  if (close) { closeDialog(close.dataset.close); return; }
  const action = event.target.closest('[data-action]');
  if (!action) return;
  if (action.dataset.action === 'new-trip') { $('#trip-form').reset(); $('#trip-error').textContent = ''; openDialog('trip-dialog'); return; }
  if (action.dataset.action === 'add-expense') { closeDialog('detail-dialog'); openExpense(action.dataset.id); return; }
  if (action.dataset.action === 'view-trip') { openDetails(action.dataset.id); return; }
  if (action.dataset.action === 'delete-trip') {
    const trip = getTrip(action.dataset.id); if (!trip || !confirm(`Delete the trip to ${trip.destination} and all of its expenses?`)) return;
    try { await api(`/api/trips/${encodeURIComponent(trip.id)}`, { method: 'DELETE' }); trips = trips.filter(item => item.id !== trip.id); render(); showToast('Trip deleted.'); }
    catch (error) { showToast(error.message); }
    return;
  }
  if (action.dataset.action === 'delete-expense') {
    try { await api(`/api/trips/${encodeURIComponent(action.dataset.tripId)}/expenses/${encodeURIComponent(action.dataset.expenseId)}`, { method: 'DELETE' }); await refresh(); openDetails(action.dataset.tripId); showToast('Expense removed.'); }
    catch (error) { showToast(error.message); }
  }
});
$('#trip-form').addEventListener('submit', async event => {
  event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form));
  $('#trip-error').textContent = '';
  if (values.endDate < values.startDate) { $('#trip-error').textContent = 'End date must be on or after the start date.'; return; }
  try { await api('/api/trips', { method: 'POST', body: JSON.stringify({ ...values, budget: Number(values.budget) }) }); await refresh(); closeDialog('trip-dialog'); showToast('Trip saved.'); }
  catch (error) { $('#trip-error').textContent = error.message; }
});
$('#expense-form').addEventListener('submit', async event => {
  event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget)); $('#expense-error').textContent = '';
  try { await api(`/api/trips/${encodeURIComponent(activeTripId)}/expenses`, { method: 'POST', body: JSON.stringify({ ...values, amount: Number(values.amount) }) }); await refresh(); closeDialog('expense-dialog'); showToast('Expense saved.'); }
  catch (error) { $('#expense-error').textContent = error.message; }
});
async function refresh() { trips = await api('/api/trips'); render(); }
$('#today').textContent = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
refresh().catch(error => { showToast(`Could not load trips: ${error.message}`); });

