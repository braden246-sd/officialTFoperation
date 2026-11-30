import { DayData } from './sampleData';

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

// 1234567 becomes "$1,234,567".
export function money(n: number) {
  return '$' + n.toLocaleString('en-US');
}