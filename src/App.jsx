import { useEffect, useState } from 'react';
import Units from './Units.jsx';
import Home from './Home.jsx';
import Payments from './Payments.jsx';
import Expenses from './Expenses.jsx';
import Reports from './Reports.jsx';
import Settings from './Settings.jsx';
import { loadData, saveData, today } from './store';

const TABS = [
  { id: 'home', label: 'خانه' },
  { id: 'units', label: 'واحدها' },
  { id: 'payments', label: 'واریزی‌ها' },
  { id: 'expenses', label: 'هزینه‌ها' },
  { id: 'reports', label: 'گزارش‌ها' },
];

export default function App() {
  const [tab, setTab] = useState('home');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Never save before a successful load, so stored data can't be overwritten
  useEffect(() => { loadData().then(setData).catch((e) => setError(e.message)); }, []);
  const update = (patch) => setData((old) => {
    const next = { ...old, ...patch };
    saveData(next).catch(() => alert('ذخیره انجام نشد.'));
    return next;
  });


  if (error) return <p>خطا در خواندن اطلاعات: {error}</p>;
  if (!data) return null;

  // Days since the last backup, compared through approximate Jalali day numbers
  const dayNo = (d) => { const [y, m, n] = d.split('-').map(Number); return y * 365 + (m - 1) * 30.4 + n; };
  const stale = data.units.length > 0 && (!data.lastBackup || dayNo(today()) - dayNo(data.lastBackup) > 30);

  return (
    <div className="app">
      <header>
        <h1>سرا</h1>
        <button onClick={() => setTab('settings')} aria-label="تنظیمات">⚙</button>
      </header>
      <main>
        {stale && <div className="card danger">مدتی است backup نگرفته‌اید (تنظیمات).</div>}
        {tab === 'units' && <Units data={data} update={update} />}
        {tab === 'settings' && <Settings data={data} update={update} />}
        {tab === 'home' && <Home data={data} go={setTab} />}
        {tab === 'payments' && <Payments data={data} update={update} />}
        {tab === 'expenses' && <Expenses data={data} update={update} />}
        {tab === 'reports' && <Reports data={data} update={update} />}
      </main>
      <nav>
        {TABS.map((t) => (
          <button key={t.id} className={t.id === tab ? 'active' : ''} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
