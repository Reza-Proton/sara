import { Preferences } from '@capacitor/preferences';

const KEY = 'sara-data';

export const initialData = {
  units: [],
  rates: [], // { from: 'YYYY-MM', amount } monthly charge for coefficient 1, in Rial
  openingFund: 0,
  expenseTitles: [
    { id: 'water', name: 'قبض آب', split: 'coef', active: true },
    { id: 'power', name: 'قبض برق', split: 'coef', active: true },
    { id: 'clean', name: 'نظافت', split: 'equal', active: true },
  ],
  paymentCategories: [],
  sms: {
    charge: '{name} گرامی، شارژ {month} مبلغ {amount} ریال است.',
    settle: '{name} گرامی، مانده حساب شما پس از تسویه فصل {amount} ریال است.',
  },
  lastBackup: null,
  payments: [],
  expenses: [],
  specials: [],
  closed: '', // last closed quarter, 'YYYY-Q'
};

export async function loadData() {
  const { value } = await Preferences.get({ key: KEY });
  return value ? { ...initialData, ...JSON.parse(value) } : initialData;
}
export const saveData = (data) => Preferences.set({ key: KEY, value: JSON.stringify(data) });

export const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

const pad = (n) => String(n).padStart(2, '0');

// Today's Jalali date as 'YYYY-MM-DD' (Latin digits, sortable)
export function today() {
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian',
    { year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return `${get('year')}-${pad(get('month'))}-${pad(get('day'))}`;
}
export function nextMonth(date) {
  const [y, m] = date.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`;
}
export const monthLabel = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y.toLocaleString('fa-IR', { useGrouping: false })}`;
};
// Convert Persian/Arabic digits to Latin and drop everything else
export const digits = (s) => String(s)
  .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  .replace(/\D/g, '');
export const money = (n) => Number(n || 0).toLocaleString('fa-IR');
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
