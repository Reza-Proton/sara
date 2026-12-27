import { useEffect, useState } from 'react';
import Units from './Units.jsx';
import Home from './Home.jsx';
import Payments from './Payments.jsx';
import Expenses from './Expenses.jsx';
import Reports from './Reports.jsx';
import Settings from './Settings.jsx';
import { loadData, saveData, today } from './store';

const Icon = ({ d }) => (
  <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: d }} />
);

const TABS = [
  { id: 'home', icon: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', label: 'خانه' },
  { id: 'units', icon: '<path d="M5 21V4h14v17M9 8h1M14 8h1M9 12h1M14 12h1M10 21v-4h4v4"/>', label: 'واحدها' },
  { id: 'payments', icon: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', label: 'واریزی‌ها' },
  { id: 'expenses', icon: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>', label: 'هزینه‌ها' },
  { id: 'reports', icon: '<path d="M5 20V11M12 20V4M19 20v-6"/>', label: 'گزارش‌ها' },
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
        <div className="brand">
          <svg aria-hidden="true" width="36" height="36" viewBox="0 0 48 48">
            <rect width="48" height="48" rx="12" fill="#2b3f87" />
            <path d="M12 24h11v16H12z" fill="#ff6b6b" /><path d="M25 24h11v16H25z" fill="#34d399" />
            <path d="M8 22L24 9l16 13" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M17.5 36v-8m-3 3l3-3 3 3M30.5 28v8m-3-3l3 3 3-3" fill="none" stroke="#fff" strokeWidth="2" />
          </svg>
          <h1>سرا</h1>
        </div>
        <button onClick={() => setTab('settings')} aria-label="تنظیمات"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg></button>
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
            <Icon d={t.icon} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
