import { today } from './store';

export const sum = (list, f = (x) => x) => list.reduce((t, x) => t + f(x), 0);
const pad = (n) => String(n).padStart(2, '0');
export const quarterOf = (date) => { const [y, m] = date.split('-').map(Number); return `${y}-${Math.ceil(m / 3)}`; };
export const prevQuarter = (q) => { const [y, n] = q.split('-').map(Number); return n === 1 ? `${y - 1}-4` : `${y}-${n - 1}`; };
export const monthsOf = (q) => { const [y, n] = q.split('-').map(Number); return [1, 2, 3].map((i) => `${y}-${pad((n - 1) * 3 + i)}`); };
export const quarterName = (q) => { const [y, n] = q.split('-'); return `${['بهار', 'تابستان', 'پاییز', 'زمستان'][n - 1]} ${Number(y).toLocaleString('fa-IR', { useGrouping: false })}`; };
export const locked = (data, date) => data.closed !== '' && quarterOf(date) <= data.closed;

// Coefficient of a unit on a date (key: 'date') or in a charge month (key: 'month')
export function coefAt(unit, value, key = 'date') {
  let coef = unit.coefHistory[0]?.from ?? unit.coef;
  unit.coefHistory.forEach((h) => { if (h[key] <= value) coef = h.to; });
  return coef;
}
// Split a total by weights; the last unit absorbs the rounding difference
export function split(total, units, weight) {
  const all = sum(units, weight);
  let rest = total;
  return Object.fromEntries(units.map((u, i) => {
    const part = i === units.length - 1 ? rest : Math.round((total * weight(u)) / all);
    rest -= part;
    return [u.id, part];
  }));
}
export const fund = (d) => d.openingFund + sum(d.payments, (p) => p.amount) - sum(d.expenses, (e) => e.amount + e.fee);
const charges = (d, id, test) => sum(d.payments.filter((p) => p.type === 'charge' && p.unitId === id && test(quarterOf(p.date))), (p) => p.amount);
const shares = (d, id, test) => sum(d.expenses.filter((e) => e.split !== 'special' && test(quarterOf(e.date))), (e) => e.shares[id] || 0);

// Nearest million Rial; the rounding difference stays in the fund
export const roundMillion = (n) => Math.sign(n) * Math.round(Math.abs(n) / 1e6) * 1e6 || 0;

// Each quarter's balance is rounded and carried to the next one
export function settlement(d, unit, q) {
  const dates = [...d.payments, ...d.expenses].map((x) => x.date).sort();
  let cur = dates.length && quarterOf(dates[0]) < q ? quarterOf(dates[0]) : q;
  let balance = 0;
  for (;;) {
    const prev = balance;
    const paid = charges(d, unit.id, (x) => x === cur);
    const share = shares(d, unit.id, (x) => x === cur);
    balance = roundMillion(prev + paid - share);
    if (cur === q) return { prev, paid, share, balance };
    const [y, n] = cur.split('-').map(Number);
    cur = n === 4 ? `${y + 1}-1` : `${y}-${n + 1}`;
  }
}
// Balance against the advance charge; positive means credit
export function status(d, unit) {
  const done = (x) => d.closed !== '' && x <= d.closed;
  let total = (d.closed ? settlement(d, unit, d.closed).balance : 0) + charges(d, unit.id, (x) => !done(x));
  let month = d.rates[0]?.from;
  while (month && month <= today().slice(0, 7)) {
    if (!done(quarterOf(month))) {
      const rate = [...d.rates].reverse().find((r) => r.from <= month).amount;
      total -= rate * coefAt(unit, month, 'month');
    }
    const [y, m] = month.split('-').map(Number);
    month = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
  }
  return total;
}
export const sendSms = (unit, template, values) => {
  const text = Object.entries({ name: unit.owner, ...values }).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), template);
  window.location.href = `sms:${unit.mobile}?body=${encodeURIComponent(text)}`;
};
