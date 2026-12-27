import { useState } from 'react';
import { money, newId, today } from './store';
import { coefAt, locked, sendSms, split, status, sum } from './calc';
import { DateInput, Money } from './ui.jsx';

const TYPES = { charge: 'شارژ', special: 'شارژ ویژه', fund: 'پس‌انداز صندوق', other: 'سایر' };

export default function Payments({ data, update }) {
  const blank = { type: 'charge', unitId: '', specialId: '', categoryId: '', amount: 0, date: today(), note: '' };
  const [form, setForm] = useState(blank);
  const [special, setSpecial] = useState(null);
  const set = (patch) => setForm({ ...form, ...patch });
  const needsUnit = form.type === 'charge' || form.type === 'special';
  const unitName = (id) => data.units.find((u) => u.id === id)?.label || '';
  const paidFor = (sid, uid) => sum(data.payments.filter((p) => p.specialId === sid && p.unitId === uid && p.id !== form.id), (p) => p.amount);
  const debt = () => {
    const unit = data.units.find((u) => u.id === form.unitId);
    if (!unit) return 0;
    if (form.type === 'charge') return Math.max(0, -status(data, unit));
    const s = data.specials.find((x) => x.id === form.specialId);
    return s ? Math.max(0, (s.shares[unit.id] || 0) - paidFor(s.id, unit.id)) : 0;
  };

  function save() {
    if (!form.amount || (needsUnit && !form.unitId) || (form.type === 'special' && !form.specialId)) return alert('فرم کامل نیست.');
    const old = data.payments.find((p) => p.id === form.id);
    if (locked(data, form.date) || (old && locked(data, old.date))) return alert('این فصل بسته شده است.');
    const item = { ...form, id: form.id || newId(), unitId: needsUnit ? form.unitId : '', specialId: form.type === 'special' ? form.specialId : '' };
    update({ payments: [...data.payments.filter((p) => p.id !== item.id), item] });
    setForm(blank);
  }
  const remove = (p) => {
    if (locked(data, p.date)) return alert('این فصل بسته شده است.');
    if (confirm('حذف شود؟')) update({ payments: data.payments.filter((x) => x.id !== p.id) });
  };

  const by = (total, mode) => split(total, data.units, (u) => (mode === 'coef' ? coefAt(u, special.date) : 1));
  const editSpecial = (patch) => setSpecial({ ...special, ...patch });
  function spread() {
    const free = data.units.filter((u) => !special.manual.includes(u.id));
    if (!free.length) return;
    const fixed = sum(special.manual, (id) => special.shares[id] || 0);
    editSpecial({ shares: { ...special.shares, ...split(Math.max(0, special.total - fixed), free, (u) => coefAt(u, special.date)) } });
  }
  function saveSpecial() {
    if (!special.title.trim() || !special.total) return alert('عنوان و مبلغ لازم است.');
    const item = { ...special, id: special.id || newId() };
    update({ specials: [...data.specials.filter((s) => s.id !== item.id), item] });
    setSpecial(null);
  }

  return (
    <>
      <div className="card">
        <select value={form.type} onChange={(e) => set({ type: e.target.value })}>
          {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {form.type === 'other' && (
          <select value={form.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
            <option value="">دسته</option>
            {data.paymentCategories.filter((c) => c.active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
        {form.type === 'special' && (
          <select value={form.specialId} onChange={(e) => set({ specialId: e.target.value })}>
            <option value="">عنوان شارژ ویژه</option>
            {data.specials.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        )}
        {needsUnit && (
          <select value={form.unitId} onChange={(e) => set({ unitId: e.target.value })}>
            <option value="">واحد</option>
            {data.units.map((u) => <option key={u.id} value={u.id}>{u.label} - {u.owner}</option>)}
          </select>
        )}
        {debt() > 0 && <button className="btn ghost" onClick={() => set({ amount: debt() })}>بدهی: {money(debt())}</button>}
        <Money value={form.amount} onChange={(amount) => set({ amount })} />
        <DateInput value={form.date} onChange={(date) => set({ date })} />
        <input placeholder="توضیح" value={form.note} onChange={(e) => set({ note: e.target.value })} />
        <button className="btn" onClick={save}>{form.id ? 'ذخیره' : 'ثبت واریزی'}</button>
      </div>

      <div className="card">
        <b>شارژ ویژه</b>
        {data.specials.map((s) => (
          <details key={s.id}>
            <summary>{s.title}: {money(sum(data.payments.filter((p) => p.specialId === s.id), (p) => p.amount))} از {money(s.total)}</summary>
            {data.units.map((u) => {
              const share = s.shares[u.id] || 0;
              const paid = paidFor(s.id, u.id);
              const mark = paid >= share ? '✅' : paid > 0 ? '🟡' : '🔴';
              return <p key={u.id}>{mark} {u.label}: {money(paid)} از {money(share)}</p>;
            })}
            <button className="btn ghost" onClick={() => setSpecial(s)}>ویرایش سهم‌ها</button>
          </details>
        ))}
        {!special && <button className="btn ghost" onClick={() => setSpecial({ title: '', total: 0, date: today(), shares: {}, manual: [] })}>شارژ ویژه جدید</button>}
        {special && (
          <>
            <input placeholder="عنوان" value={special.title} onChange={(e) => editSpecial({ title: e.target.value })} />
            <Money value={special.total} onChange={(total) => editSpecial({ total })} />
            <DateInput value={special.date} onChange={(date) => editSpecial({ date })} />
            <div className="row">
              <button className="btn ghost" onClick={() => editSpecial({ shares: by(special.total, 'coef'), manual: [] })}>تقسیم ضریبی</button>
              <button className="btn ghost" onClick={() => editSpecial({ shares: by(special.total, 'equal'), manual: [] })}>تقسیم مساوی</button>
            </div>
            {data.units.map((u) => (
              <label key={u.id}>{u.label}
                <Money value={special.shares[u.id]} onChange={(v) => editSpecial({ shares: { ...special.shares, [u.id]: v }, manual: [...new Set([...special.manual, u.id])] })} />
              </label>
            ))}
            <span>اختلاف جمع سهم‌ها با مبلغ کل: {money(sum(data.units, (u) => special.shares[u.id] || 0) - special.total)}</span>
            <button className="btn ghost" onClick={spread}>تقسیم باقی‌مانده</button>
            <button className="btn" onClick={saveSpecial}>ذخیره</button>
            <button className="btn ghost" onClick={() => setSpecial(null)}>انصراف</button>
          </>
        )}
      </div>

      {[...data.payments].sort((a, b) => b.date.localeCompare(a.date)).map((p) => (
        <div className="card" key={p.id}>
          <span>{p.date} · {TYPES[p.type]} {unitName(p.unitId)} · {money(p.amount)}</span>
          <div className="row">
            <button className="btn ghost" onClick={() => setForm(p)}>ویرایش</button>
            <button className="btn ghost danger" onClick={() => remove(p)}>حذف</button>
            {p.type === 'charge' && data.units.some((u) => u.id === p.unitId) && (
              <button className="btn ghost" onClick={() => sendSms(data.units.find((u) => u.id === p.unitId), data.sms.charge, { month: p.date.slice(0, 7), amount: money(p.amount) })}>SMS</button>
            )}
          </div>
        </div>
      ))}
    </>
  );
}
