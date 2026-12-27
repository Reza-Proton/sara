import { useState } from 'react';
import { money, newId, today } from './store';
import { coefAt, locked, split } from './calc';
import { DateInput, Money } from './ui.jsx';

export default function Expenses({ data, update }) {
  const blank = { titleId: '', amount: 0, fee: 0, date: today(), split: 'coef', specialId: '', note: '' };
  const [form, setForm] = useState(blank);
  const set = (patch) => setForm({ ...form, ...patch });
  const name = (id) => data.expenseTitles.find((t) => t.id === id)?.name;

  function save() {
    if (form.split !== 'special' && !form.titleId) return alert('عنوان هزینه را انتخاب کنید.');
    if (!form.amount) return alert('مبلغ را وارد کنید.');
    if (form.split === 'special' && !form.specialId) return alert('عنوان شارژ ویژه را انتخاب کنید.');
    if (['coef', 'equal'].includes(form.split) && !data.units.length) return alert('اول واحدها را ثبت کنید.');
    const old = data.expenses.find((e) => e.id === form.id);
    if (locked(data, form.date) || (old && locked(data, old.date))) return alert('این فصل بسته شده است.');
    // Keep old shares unless something that affects them changed
    const same = old && ['amount', 'date', 'split'].every((k) => old[k] === form[k]);
    const shares = same ? old.shares : ['special', 'fund'].includes(form.split) ? {}
      : split(form.amount, data.units, (u) => (form.split === 'coef' ? coefAt(u, form.date) : 1));
    const item = { ...form, id: form.id || newId(), shares };
    update({ expenses: [...data.expenses.filter((e) => e.id !== item.id), item] });
    setForm(blank);
  }
  const remove = (x) => {
    if (locked(data, x.date)) return alert('این فصل بسته شده است.');
    if (confirm('حذف شود؟')) update({ expenses: data.expenses.filter((e) => e.id !== x.id) });
  };

  return (
    <>
      <div className="card">
        <select value={form.titleId} onChange={(e) => set({ titleId: e.target.value, split: data.expenseTitles.find((t) => t.id === e.target.value)?.split || 'coef' })}>
          <option value="">عنوان هزینه</option>
          {data.expenseTitles.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <Money value={form.amount} onChange={(amount) => set({ amount })} />
        <Money value={form.fee} placeholder="کارمزد (اختیاری)" onChange={(fee) => set({ fee })} />
        <DateInput value={form.date} onChange={(date) => set({ date })} />
        <select value={form.split} onChange={(e) => set({ split: e.target.value })}>
          <option value="coef">بر اساس ضریب</option>
          <option value="equal">مساوی</option>
          <option value="special">از شارژ ویژه</option>
          <option value="fund">مستقیم از صندوق (بدون سهم واحدها)</option>
        </select>
        {form.split === 'special' && (
          <select value={form.specialId} onChange={(e) => set({ specialId: e.target.value })}>
            <option value="">عنوان شارژ ویژه</option>
            {data.specials.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        )}
        <input placeholder="توضیح" value={form.note} onChange={(e) => set({ note: e.target.value })} />
        <button className="btn" onClick={save}>{form.id ? 'ذخیره' : 'ثبت هزینه'}</button>
      </div>
      {[...data.expenses].sort((a, b) => b.date.localeCompare(a.date)).map((x) => (
        <div className="card" key={x.id}>
          <span>{x.date} · {name(x.titleId) || data.specials.find((s) => s.id === x.specialId)?.title} · {money(x.amount)}{x.fee ? ` + کارمزد ${money(x.fee)}` : ''}</span>
          <div className="row">
            <button className="btn ghost" onClick={() => setForm(x)}>ویرایش</button>
            <button className="btn ghost danger" onClick={() => remove(x)}>حذف</button>
          </div>
        </div>
      ))}
    </>
  );
}
