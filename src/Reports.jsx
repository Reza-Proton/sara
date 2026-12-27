import { useState } from 'react';
import * as XLSX from 'xlsx';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { money, today } from './store';
import { monthsOf, prevQuarter, quarterName, quarterOf, sendSms, settlement, status, sum } from './calc';
import { DateInput } from './ui.jsx';

export default function Reports({ data, update }) {
  const now = quarterOf(today());
  const [type, setType] = useState('settle');
  const [q, setQ] = useState(now);
  const [from, setFrom] = useState(`${today().slice(0, 4)}-01-01`);
  const [to, setTo] = useState(today());
  const [unitId, setUnitId] = useState('');
  const inRange = (x) => x.date >= from && x.date <= to;
  const title = (id) => data.expenseTitles.find((t) => t.id === id)?.name || '';
  const desc = (e) => title(e.titleId) || data.specials.find((s) => s.id === e.specialId)?.title || '';
  const label = (id) => data.units.find((u) => u.id === id)?.label || '';

  let head = [];
  let rows = [];
  if (type === 'settle') {
    head = ['واحد', 'مانده قبل', 'پرداختی', 'سهم هزینه', 'مانده (رند)'];
    rows = data.units.map((u) => { const s = settlement(data, u, q); return [u.label, s.prev, s.paid, s.share, s.balance]; });
  } else if (type === 'category') {
    head = ['عنوان', 'جمع'];
    rows = data.expenseTitles.map((t) => [t.name, sum(data.expenses.filter((e) => e.titleId === t.id && inRange(e)), (e) => e.amount)])
      .concat(data.specials.map((s) => [s.title, sum(data.expenses.filter((e) => !e.titleId && e.specialId === s.id && inRange(e)), (e) => e.amount)]))
      .filter((r) => r[1]).sort((a, b) => b[1] - a[1]);
  } else if (type === 'unit') {
    head = ['تاریخ', 'شرح', 'واریز', 'سهم هزینه'];
    rows = [
      ...data.payments.filter((p) => p.unitId === unitId && inRange(p)).map((p) => [p.date, p.type === 'special' ? 'شارژ ویژه' : 'شارژ', p.amount, 0]),
      ...data.expenses.filter((e) => e.shares[unitId] && inRange(e)).map((e) => [e.date, desc(e), 0, e.shares[unitId]]),
    ].sort((a, b) => a[0].localeCompare(b[0]));
  } else if (type === 'debt') {
    head = ['واحد', 'مالک', 'بدهی'];
    rows = data.units.filter((u) => status(data, u) < 0).map((u) => [u.label, u.owner, -status(data, u)]);
  } else {
    head = ['تاریخ', 'شرح', 'مبلغ', 'موجودی'];
    let balance = data.openingFund;
    rows = [
      ...data.payments.map((p) => [p.date, `واریز ${label(p.unitId)}`, p.amount]),
      ...data.expenses.map((e) => [e.date, desc(e), -(e.amount + e.fee)]),
    ].sort((a, b) => a[0].localeCompare(b[0]))
      .map((r) => { balance += r[2]; return [...r, balance]; })
      .filter((r) => r[0] >= from && r[0] <= to);
  }

  async function excel() {
    try {
      const book = XLSX.utils.book_new();
      book.Workbook = { Views: [{ RTL: true }] };
      XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([head, ...rows]), 'report');
      const { uri } = await Filesystem.writeFile({ path: `sara-${type}.xlsx`, data: XLSX.write(book, { type: 'base64', bookType: 'xlsx' }), directory: Directory.Cache });
      await Share.share({ files: [uri] });
    } catch (e) {
      alert(`خروجی انجام نشد: ${e.message}`);
    }
  }
  const isClosed = data.closed !== '' && q <= data.closed;
  const quarters = [now, prevQuarter(now), prevQuarter(prevQuarter(now)), prevQuarter(prevQuarter(prevQuarter(now)))];
  const max = Math.max(1, ...rows.map((r) => (type === 'category' ? r[1] : 0)));

  return (
    <>
      <div className="card">
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="settle">تسویه فصل</option>
          <option value="category">جمع بر اساس عنوان</option>
          <option value="unit">صورت‌حساب واحد</option>
          <option value="debt">بدهکارها</option>
          <option value="ledger">دفتر صندوق</option>
        </select>
        {type === 'settle' && (
          <select value={q} onChange={(e) => setQ(e.target.value)}>
            {quarters.map((x) => <option key={x} value={x}>{quarterName(x)}</option>)}
          </select>
        )}
        {['category', 'unit', 'ledger'].includes(type) && (<><span>از</span><DateInput value={from} onChange={setFrom} /><span>تا</span><DateInput value={to} onChange={setTo} /></>)}
        {type === 'unit' && (
          <select value={unitId} onChange={(e) => setUnitId(e.target.value)}>
            <option value="">واحد</option>
            {data.units.map((u) => <option key={u.id} value={u.id}>{u.label}</option>)}
          </select>
        )}
      </div>
      <div className="card scroll">
        <table>
          <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{typeof c === 'number' ? money(c) : c}</td>)}</tr>)}</tbody>
        </table>
        {type === 'category' && rows.map((r) => <div key={r[0]}><small>{r[0]}</small><div className="bar" style={{ width: `${(r[1] / max) * 100}%` }} /></div>)}
        <button className="btn ghost" onClick={excel}>خروجی Excel</button>
      </div>
      {type === 'settle' && (
        <div className="card">
          {isClosed ? (
            <>
              <span>این فصل بسته شده است.</span>
              {data.closed === q && <button className="btn ghost" onClick={() => confirm('فصل دوباره باز شود؟') && update({ closed: prevQuarter(q) })}>باز کردن فصل</button>}
              {data.units.map((u) => (
                <button key={u.id} className="btn ghost" onClick={() => sendSms(u, data.sms.settle, { amount: money(settlement(data, u, q).balance), month: monthsOf(q)[2] })}>SMS به {u.owner}</button>
              ))}
            </>
          ) : (
            <button className="btn" disabled={q >= now} onClick={() => confirm('فصل بسته شود؟ ثبت و ویرایش در آن قفل می‌شود.') && update({ closed: q })}>
              {q >= now ? 'فصل هنوز تمام نشده' : 'بستن فصل'}
            </button>
          )}
        </div>
      )}
    </>
  );
}
