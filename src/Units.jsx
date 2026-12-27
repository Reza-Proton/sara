import { useState } from 'react';
import { digits, money, newId, nextMonth, today } from './store';
import { status } from './calc';

const empty = { label: '', owner: '', coef: 1, mobile: '' };

export default function Units({ data, update }) {
  const [form, setForm] = useState(empty);
  const [newOwner, setNewOwner] = useState(null); // { id, owner, mobile, date }
  const set = (patch) => setForm({ ...form, ...patch });

  function save() {
    if (!form.label.trim() || !form.owner.trim()) return alert('برچسب واحد و نام مالک لازم است.');
    const old = data.units.find((u) => u.id === form.id);
    let unit = form;
    if (!old) {
      unit = { ...form, id: newId(), coefHistory: [], owners: [] };
    } else if (old.coef !== form.coef) {
      if (!confirm('ضریب جدید برای هزینه‌ها از امروز و برای شارژ از ماه بعد اعمال می‌شود.')) return;
      const date = today();
      unit = { ...form, coefHistory: [...old.coefHistory,
        { date, month: nextMonth(date), from: old.coef, to: form.coef }] };
    }
    update({ units: old ? data.units.map((u) => (u.id === unit.id ? unit : u)) : [...data.units, unit] });
    setForm(empty);
  }

  function changeOwner() {
    const { id, owner, mobile, date } = newOwner;
    if (!owner.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return alert('نام و تاریخ (مثل 1405-10-06) لازم است.');
    update({ units: data.units.map((u) => (u.id !== id ? u : {
      ...u, owner, mobile, owners: [...u.owners, { owner: u.owner, mobile: u.mobile, until: date }],
    })) });
    setNewOwner(null);
  }

  const used = (u) => data.payments.some((p) => p.unitId === u.id)
    || data.expenses.some((e) => e.shares[u.id]) || data.specials.some((x) => x.shares[u.id]);
  const remove = (u) => (used(u) ? alert('این واحد سابقه مالی دارد و حذف نمی‌شود.') : confirm(`واحد «${u.label}» حذف شود؟`)
    && update({ units: data.units.filter((x) => x.id !== u.id) }));

  return (
    <>
      <div className="card">
        <label>برچسب واحد<input value={form.label} placeholder="طبقه ۲ شرقی" onChange={(e) => set({ label: e.target.value })} /></label>
        <label>نام مالک<input value={form.owner} onChange={(e) => set({ owner: e.target.value })} /></label>
        <label>موبایل<input inputMode="tel" value={form.mobile} onChange={(e) => set({ mobile: digits(e.target.value) })} /></label>
        <div className="row">
          {[1, 1.5].map((c) => (
            <button key={c} className={form.coef === c ? 'btn' : 'btn ghost'} onClick={() => set({ coef: c })}>
              ضریب {c.toLocaleString('fa-IR')}
            </button>
          ))}
        </div>
        <button className="btn" onClick={save}>{form.id ? 'ذخیره تغییرات' : 'ثبت واحد'}</button>
        {form.id && <button className="btn ghost" onClick={() => setForm(empty)}>انصراف</button>}
      </div>

      {data.units.map((u) => (
        <div className="card" key={u.id}>
          <b>{u.label}</b>
          <span>مانده: {money(status(data, u))}</span>
          <span>{u.owner} · ضریب {u.coef.toLocaleString('fa-IR')} · {u.mobile}</span>
          <div className="row">
            <button className="btn ghost" onClick={() => setForm(u)}>ویرایش</button>
            <button className="btn ghost" onClick={() => setNewOwner({ id: u.id, owner: '', mobile: '', date: today() })}>تغییر مالک</button>
            <button className="btn ghost danger" onClick={() => remove(u)}>حذف</button>
          </div>
          {newOwner?.id === u.id && (
            <>
              <input placeholder="نام مالک جدید" value={newOwner.owner} onChange={(e) => setNewOwner({ ...newOwner, owner: e.target.value })} />
              <input placeholder="موبایل" inputMode="tel" value={newOwner.mobile} onChange={(e) => setNewOwner({ ...newOwner, mobile: digits(e.target.value) })} />
              <input dir="ltr" value={newOwner.date} onChange={(e) => setNewOwner({ ...newOwner, date: e.target.value })} />
              <button className="btn" onClick={changeOwner}>ثبت مالک جدید</button>
            </>
          )}
        </div>
      ))}
    </>
  );
}
