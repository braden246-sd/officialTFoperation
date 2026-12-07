import { DayData } from './dayData';

// How many days each tab covers.
function daysFor(period: string) {
  if (period === 'Week') return 7;
  if (period === 'Month') return 30;
  return 365; // Year
}

// The most recent days for the selected tab. (The list is oldest first, so
// slice(-7) means "the last 7".)
export function lastDays(all: DayData[], period: string) {
  return all.slice(-daysFor(period));
}

// Adds up every day in the list.
export function sumDays(days: DayData[]) {
  let food = 0;
  let drink = 0;
  let total = 0;
  let incidents = 0;

  for (const d of days) {
    food += d.food;
    drink += d.drink;
    total += d.total;
    incidents += d.incidents;
  }

  return { food, drink, total, incidents };
}

// 1234567 becomes "$1,234,567", and 1234.5 becomes "$1,234.50". Real sales
// have cents, so they always get two places - otherwise $1,234.5 looks wrong.
export function money(n: number) {
  const cents = Math.round(n * 100) % 100 !== 0;
  return (
    '$' +
    n.toLocaleString('en-US', {
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: 2,
    })
  );
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

//Turns the days into chart bars: [{ id, kind, label, value }, ...]
//getValue says which number to chart for each day (incidents, sales...).
function buildBars(days: DayData[], period: string, getValue: (day: DayData) => number) {
  // Year: add up each month into one bar.
  if (period === 'Year') {
    const monthBars: { id: string; kind: string; label: string; value: number }[] = [];

    for (const day of days) {
      const monthKey = day.date.slice(0, 7); // like "2026-11"
      let monthBar = monthBars.find((bar) => bar.id === monthKey);

      if (!monthBar) {
        const monthNumber = Number(day.date.slice(5, 7)); // 1 to 12
        monthBar = { id: monthKey, kind: 'month', label: MONTH_NAMES[monthNumber - 1], value: 0 };
        monthBars.push(monthBar);
      }

      monthBar.value += getValue(day);
    }

    return monthBars.slice(-12);
  }

  //Week and Month: one bar per day.
  return days.map((day) => {
    const date = new Date(day.date + 'T12:00:00'); // noon, so the day can't slip
    return {
      id: day.date,
      kind: 'day',
      label: period === 'Week' ? WEEKDAY_NAMES[date.getDay()] : String(date.getDate()),
      value: getValue(day),
    };
  });
}

export function incidentBars(days: DayData[], period: string) {
  return buildBars(days, period, (day) => day.incidents);
}

export function salesBars(days: DayData[], period: string) {
  return buildBars(days, period, (day) => day.total);
}

// 4512 becomes "$4.5k" and 147000 becomes "$147k".
export function shortMoney(n: number) {
  if (n >= 100000) return '$' + Math.round(n / 1000) + 'k';
  if (n >= 1000) return '$' + (n / 1000).toFixed(1) + 'k';
  return '$' + Math.round(n);
}

// All the days in one calendar month. monthKey looks like "2026-11".
export function daysInMonth(all: DayData[], monthKey: string) {
  return all.filter((day) => day.date.startsWith(monthKey));
}

// "2026-11-30" becomes "Monday, November 30, 2026".
export function dayTitle(dateKey: string) {
  return new Date(dateKey + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

// "2026-11" becomes "November 2026".
export function monthTitle(monthKey: string) {
  const [year, month] = monthKey.split('-');
  return `${FULL_MONTH_NAMES[Number(month) - 1]} ${year}`;
}