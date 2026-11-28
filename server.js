const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_FILE = path.join(ROOT, 'data', 'trips.json');
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' };

function readTrips() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8').replace(/^\uFEFF/, '')); }
  catch (error) { if (error.code === 'ENOENT') return []; throw error; }
}
function saveTrips(trips) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(trips, null, 2) + '\n', 'utf8');
}
function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => { data += chunk; if (data.length > 1_000_000) { reject(new Error('Request is too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { reject(new Error('Please send valid JSON')); } });
    req.on('error', reject);
  });
}
function validateTrip(input) {
  const destination = String(input.destination || '').trim();
  const startDate = String(input.startDate || '');
  const endDate = String(input.endDate || '');
  const budget = Number(input.budget);
  if (!destination || destination.length > 100) return 'Enter a destination with at most 100 characters.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return 'Enter valid start and end dates.';
  if (endDate < startDate) return 'The end date must be on or after the start date.';
  if (!Number.isFinite(budget) || budget < 0 || budget > 1_000_000_000) return 'Enter a valid non-negative budget.';
  return null;
}
function validExpense(input) {
  const description = String(input.description || '').trim();
  const amount = Number(input.amount);
  if (!description || description.length > 80) return 'Enter a description with at most 80 characters.';
  if (!['Stay', 'Transport', 'Food', 'Activities', 'Other'].includes(input.category)) return 'Choose an expense category.';
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return 'Enter an amount greater than zero.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(input.date || ''))) return 'Choose a valid expense date.';
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname === '/api/trips' && req.method === 'GET') return send(res, 200, readTrips());
    if (url.pathname === '/api/trips' && req.method === 'POST') {
      const body = await readBody(req); const issue = validateTrip(body);
      if (issue) return send(res, 400, { error: issue });
      const trips = readTrips();
      const trip = { id: randomUUID(), destination: String(body.destination).trim(), startDate: body.startDate, endDate: body.endDate, budget: Number(body.budget), style: String(body.style || 'Other'), expenses: [], createdAt: new Date().toISOString() };
      trips.push(trip); saveTrips(trips); return send(res, 201, trip);
    }
    const expenseMatch = url.pathname.match(/^\/api\/trips\/([^/]+)\/expenses$/);
    if (expenseMatch && req.method === 'POST') {
      const body = await readBody(req); const issue = validExpense(body);
      if (issue) return send(res, 400, { error: issue });
      const trips = readTrips(); const trip = trips.find(item => item.id === expenseMatch[1]);
      if (!trip) return send(res, 404, { error: 'Trip not found.' });
      const expense = { id: randomUUID(), description: String(body.description).trim(), category: body.category, amount: Number(body.amount), date: body.date };
      trip.expenses.push(expense); saveTrips(trips); return send(res, 201, expense);
    }
    const expenseDelete = url.pathname.match(/^\/api\/trips\/([^/]+)\/expenses\/([^/]+)$/);
    if (expenseDelete && req.method === 'DELETE') {
      const trips = readTrips(); const trip = trips.find(item => item.id === expenseDelete[1]);
      if (!trip) return send(res, 404, { error: 'Trip not found.' });
      const index = trip.expenses.findIndex(item => item.id === expenseDelete[2]);
      if (index < 0) return send(res, 404, { error: 'Expense not found.' });
      trip.expenses.splice(index, 1); saveTrips(trips); return send(res, 200, { ok: true });
    }
    const tripMatch = url.pathname.match(/^\/api\/trips\/([^/]+)$/);
    if (tripMatch && req.method === 'DELETE') {
      const trips = readTrips(); const next = trips.filter(item => item.id !== tripMatch[1]);
      if (next.length === trips.length) return send(res, 404, { error: 'Trip not found.' });
      saveTrips(next); return send(res, 200, { ok: true });
    }
    if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'API route not found.' });
    const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = path.resolve(PUBLIC, requested);
    if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
    fs.readFile(file, (error, content) => {
      if (error) return send(res, error.code === 'ENOENT' ? 404 : 500, 'File not found', 'text/plain; charset=utf-8');
      send(res, 200, content, MIME[path.extname(file)] || 'application/octet-stream');
    });
  } catch (error) {
    console.error(error); if (!res.headersSent) send(res, 500, { error: error.message || 'Unexpected server error.' });
  }
});
server.listen(PORT, () => console.log(`Travel Planner is running at http://localhost:${PORT}`));

