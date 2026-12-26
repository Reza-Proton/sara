import { useState } from 'react';

const TABS = [
  { id: 'home', label: 'خانه' },
  { id: 'units', label: 'واحدها' },
  { id: 'payments', label: 'واریزی‌ها' },
  { id: 'expenses', label: 'هزینه‌ها' },
  { id: 'reports', label: 'گزارش‌ها' },
];

export default function App() {
  const [tab, setTab] = useState('home');
  const title = tab === 'settings' ? 'تنظیمات' : TABS.find((t) => t.id === tab).label;

  return (
    <div className="app">
      <header>
        <h1>سرا</h1>
        <button onClick={() => setTab('settings')} aria-label="تنظیمات">⚙</button>
      </header>
      <main>
        <div className="card">{title}: به‌زودی</div>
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
