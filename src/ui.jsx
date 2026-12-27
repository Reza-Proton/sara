import { MONTHS, digits, money } from './store';

export const Money = ({ value, onChange, placeholder = 'مبلغ (ریال)' }) => (
  <input inputMode="numeric" placeholder={placeholder} value={value ? money(value) : ''} onChange={(e) => onChange(Number(digits(e.target.value)))} />
);
export function DateInput({ value, onChange }) {
  const [y, m, d] = value.split('-');
  const pad = (n) => String(n).padStart(2, '0');
  return (
    <div className="row">
      <select value={d} onChange={(e) => onChange(`${y}-${m}-${e.target.value}`)}>
        {Array.from({ length: 31 }, (_, i) => <option key={i} value={pad(i + 1)}>{(i + 1).toLocaleString('fa-IR')}</option>)}
      </select>
      <select value={m} onChange={(e) => onChange(`${y}-${e.target.value}-${d}`)}>
        {MONTHS.map((name, i) => <option key={name} value={pad(i + 1)}>{name}</option>)}
      </select>
      <select value={y} onChange={(e) => onChange(`${e.target.value}-${m}-${d}`)}>
        {Array.from({ length: 8 }, (_, i) => String(1403 + i)).map((v) => <option key={v}>{v}</option>)}
      </select>
    </div>
  );
}
