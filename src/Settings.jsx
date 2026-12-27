import { useState } from 'react';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import pkg from '../package.json';
import { MONTHS, digits, money, monthLabel, newId, today } from './store';

export default function Settings({ data, update }) {
  const [year, month] = today().split('-');
  const [rate, setRate] = useState({ amount: '', year, month });
  const [title, setTitle] = useState({ name: '', split: 'coef' });
  const [category, setCategory] = useState('');

  function addRate() {
    if (!Number(rate.amount)) return alert('مبلغ را وارد کنید.');
    const from = `${rate.year}-${rate.month}`;
    const rates = [...data.rates.filter((r) => r.from !== from), { from, amount: Number(rate.amount) }];
    update({ rates: rates.sort((a, b) => a.from.localeCompare(b.from)) });
    setRate({ ...rate, amount: '' });
  }
  const toggle = (key, id) => update({ [key]: data[key].map((x) => (x.id === id ? { ...x, active: !x.active } : x)) });

  async function backup() {
    try {
      const lastBackup = today();
      const { uri } = await Filesystem.writeFile({
        path: `sara-backup-${lastBackup}.json`, data: JSON.stringify({ ...data, lastBackup }),
        directory: Directory.Cache, encoding: Encoding.UTF8,
      });
      await Share.share({ files: [uri] });
      update({ lastBackup });
    } catch (e) {
      alert(`Backup انجام نشد: ${e.message}`);
    }
  }
  async function restore(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const next = JSON.parse(await file.text());
      if (!Array.isArray(next.units) || !Array.isArray(next.rates)) throw new Error();
      if (confirm('اطلاعات فعلی با این فایل جایگزین شود؟')) update(next);
    } catch {
      alert('این فایل backup سرا نیست.');
    }
  }

  return (
    <>
      <div className="card">
        <b>شارژ ماهانه ضریب ۱ (ریال)</b>
        <input inputMode="numeric" value={rate.amount ? money(rate.amount) : ''} onChange={(e) => setRate({ ...rate, amount: digits(e.target.value) })} />
        <div className="row">
          <select value={rate.month} onChange={(e) => setRate({ ...rate, month: e.target.value })}>
            {MONTHS.map((m, i) => <option key={m} value={String(i + 1).padStart(2, '0')}>{m}</option>)}
          </select>
          <input inputMode="numeric" value={rate.year} onChange={(e) => setRate({ ...rate, year: digits(e.target.value) })} />
        </div>
        <button className="btn" onClick={addRate}>ثبت از این ماه</button>
        {data.rates.map((r) => <span key={r.from}>از {monthLabel(r.from)}: {money(r.amount)}</span>)}
      </div>

      <div className="card">
        <b>موجودی اولیه صندوق (ریال)</b>
        <input inputMode="numeric" value={data.openingFund ? money(data.openingFund) : ''} onChange={(e) => update({ openingFund: Number(digits(e.target.value)) })} />
      </div>

      <div className="card">
        <b>عنوان هزینه‌ها</b>
        {data.expenseTitles.map((t) => (
          <div className="row" key={t.id}>
            <span>{t.name} ({t.split === 'coef' ? 'ضریبی' : 'مساوی'}) · {t.active ? 'فعال' : 'غیرفعال'}</span>
            <button className="btn ghost" onClick={() => toggle('expenseTitles', t.id)}>{t.active ? 'غیرفعال کن' : 'فعال کن'}</button>
          </div>
        ))}
        <input placeholder="عنوان جدید" value={title.name} onChange={(e) => setTitle({ ...title, name: e.target.value })} />
        <select value={title.split} onChange={(e) => setTitle({ ...title, split: e.target.value })}>
          <option value="coef">بر اساس ضریب</option>
          <option value="equal">مساوی</option>
        </select>
        <button className="btn" onClick={() => {
          if (!title.name.trim()) return;
          update({ expenseTitles: [...data.expenseTitles, { ...title, id: newId(), active: true }] });
          setTitle({ ...title, name: '' });
        }}>افزودن</button>
      </div>

      <div className="card">
        <b>دسته‌های دیگر واریزی</b>
        {data.paymentCategories.map((c) => (
          <div className="row" key={c.id}>
            <span>{c.name} · {c.active ? 'فعال' : 'غیرفعال'}</span>
            <button className="btn ghost" onClick={() => toggle('paymentCategories', c.id)}>{c.active ? 'غیرفعال کن' : 'فعال کن'}</button>
          </div>
        ))}
        <input placeholder="دسته جدید" value={category} onChange={(e) => setCategory(e.target.value)} />
        <button className="btn" onClick={() => {
          if (!category.trim()) return;
          update({ paymentCategories: [...data.paymentCategories, { id: newId(), name: category, active: true }] });
          setCategory('');
        }}>افزودن</button>
      </div>

      <div className="card">
        <b>متن SMS</b>
        {[['charge', 'شارژ ماهانه'], ['settle', 'تسویه فصل']].map(([k, label]) => (
          <label key={k}>{label}<textarea rows="3" value={data.sms[k]} onChange={(e) => update({ sms: { ...data.sms, [k]: e.target.value } })} /></label>
        ))}
      </div>

      <div className="card">
        <b>Backup</b>
        <span>آخرین نسخه: {data.lastBackup || 'ندارد'}</span>
        <button className="btn" onClick={backup}>ساخت و ارسال فایل</button>
        <label>بازیابی از فایل<input type="file" accept=".json,application/json" onChange={restore} /></label>
      </div>
      <p>نسخه {pkg.version}</p>
    </>
  );
}
