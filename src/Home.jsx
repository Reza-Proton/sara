import { money, monthLabel, today } from './store';
import { fund, monthsOf, prevQuarter, quarterName, quarterOf, status, sum } from './calc';

const million = (n) => (n / 1e6).toLocaleString('fa-IR', { maximumFractionDigits: 1 });

export default function Home({ data, go }) {
  const q = quarterOf(today());
  const year = today().slice(0, 4);
  const income = (test) => sum(data.payments.filter((p) => test(p.date)), (p) => p.amount);
  const cost = (test) => sum(data.expenses.filter((e) => test(e.date)), (e) => e.amount + e.fee);
  const inQ = (k) => (d) => quarterOf(d) === k;
  const inYear = (d) => d.startsWith(year);

  return (
    <>
      <div className="card hero"><span>موجودی صندوق (ریال)</span><b>{money(fund(data))}</b></div>
      <div className="card">
        <b>{quarterName(q)}</b>
        <span>دریافتی: {money(income(inQ(q)))} (فصل قبل {money(income(inQ(prevQuarter(q))))})</span>
        <span>هزینه: {money(cost(inQ(q)))} (فصل قبل {money(cost(inQ(prevQuarter(q))))})</span>
        <span>از اول سال: دریافتی {money(income(inYear))}، هزینه {money(cost(inYear))}</span>
      </div>
      <div className="row">
        <button className="btn" onClick={() => go('payments')}>ثبت واریزی</button>
        <button className="btn ghost" onClick={() => go('expenses')}>ثبت هزینه</button>
      </div>
      <button className="btn ghost" onClick={() => go('reports')}>تسویه فصل</button>
      <div className="card">
        <small>مبالغ جدول: میلیون ریال</small>
        <table>
          <thead><tr><th>مالک</th>{monthsOf(q).map((m) => <th key={m}>{monthLabel(m).split(' ')[0]}</th>)}<th>جمع</th><th>وضعیت</th></tr></thead>
          <tbody>
            {data.units.map((u) => {
              const paid = monthsOf(q).map((m) => income2(data, u.id, m));
              const s = status(data, u);
              return (
                <tr key={u.id}>
                  <td>{u.owner}</td>{paid.map((v, i) => <td key={i}>{million(v)}</td>)}<td>{million(sum(paid))}</td>
                  <td className={s < 0 ? 'danger' : s > 0 ? 'ok' : ''}>{s === 0 ? 'تسویه' : `${s < 0 ? 'بدهکار' : 'طلبکار'} ${million(Math.abs(s))}`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
const income2 = (data, id, month) => sum(data.payments.filter((p) => p.type === 'charge' && p.unitId === id && p.date.startsWith(month)), (p) => p.amount);
