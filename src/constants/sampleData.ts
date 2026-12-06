// Fake data for building the dashboard. Later this comes from the server.

export type DayData = {
  date: string; // like "2026-11-30"
  food: number;
  drink: number;
  total: number;
  incidents: number;
};

// Gives the same "random-looking" number (0 to 1) for the same input every
// time, so the data doesn't change each time the app reloads.
function pseudoRandom(n: number) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

// Turns a date into "YYYY-MM-DD" using your local time zone.
function toDateString(d: Date) {
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function makeDays(count: number): DayData[] {
  const days: DayData[] = [];

  // i = how many days ago. Start far back and count down to today.
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);

    // Friday and Saturday are busier nights.
    const busy = d.getDay() === 5 || d.getDay() === 6;
    const base = busy ? 4500 : 2200;

    const food = Math.round(base * (0.8 + pseudoRandom(i) * 0.5));
    const drink = Math.round(base * 0.6 * (0.8 + pseudoRandom(i + 1000) * 0.5));
    const incidents = Math.floor(pseudoRandom(i + 2000) * (busy ? 4 : 2));

    days.push({
      date: toDateString(d),
      food,
      drink,
      total: food + drink,
      incidents,
    });
  }

  return days;
}

// 365 days, oldest first. The last item is today.
export const sampleDays = makeDays(365);