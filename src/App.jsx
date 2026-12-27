import { useEffect, useState } from 'react';
import Units from './Units.jsx';
import Home from './Home.jsx';
import Payments from './Payments.jsx';
import Expenses from './Expenses.jsx';
import Reports from './Reports.jsx';
import Settings from './Settings.jsx';
import { loadData, saveData, today } from './store';

const GEAR = '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>';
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
        <h1>سرا</h1>
        <button onClick={() => setTab('settings')} aria-label="تنظیمات"><Icon d={GEAR} /></button>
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
