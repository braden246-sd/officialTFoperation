// Fake data for building the dashboard. Later this comes from the server.

// One incident on the day page. Same field names as the server's Incident
// (constants/api.ts), so swapping in real data later is a straight copy.
export type DayIncident = {
  id: string;
  time: string; // like "9:40 PM"
  description: string;
  location: string | null;
  people_involved: string | null;
  severity: 'low' | 'medium' | 'high';
};

// One appliance fault on the day page. Matches the server's ApplianceIssue.
export type DayApplianceIssue = {
  id: string;
  appliance: string;
  description: string;
  status: 'open' | 'fixed';
};

export type DayData = {
  date: string; // like "2026-11-30"
  food: number;
  drink: number;
  total: number;
  incidents: number; // always incidentList.length - kept for the charts
  incidentList: DayIncident[];
  applianceIssues: DayApplianceIssue[];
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

// Picks one item from a list, the same one every time for the same seed.
function pick<T>(list: T[], seed: number): T {
  return list[Math.floor(pseudoRandom(seed) * list.length)];
}

const INCIDENTS = [
  'Guest slipped near the bar',
  'Argument between two guests, staff stepped in',
  'Glass broken on the patio',
  'Guest refused service and asked to leave',
  'Minor cut in the kitchen, first aid given',
  'Lost wallet handed in to staff',
];
const LOCATIONS = ['Bar', 'Patio', 'Kitchen', 'Dining room', 'Entrance', 'Washrooms'];
const PEOPLE = ['Two guests', 'One guest', 'Server on shift', 'Line cook', null];
const SEVERITIES: DayIncident['severity'][] = ['low', 'low', 'low', 'medium', 'medium', 'high'];
const APPLIANCES = [
  ['Dishwasher', 'Not draining at the end of the cycle'],
  ['Fryer 2', 'Taking too long to heat up'],
  ['Walk-in cooler', 'Temperature reading high'],
  ['Ice machine', 'Making very little ice'],
  ['Draft line 3', 'Pouring mostly foam'],
];

function makeIncidents(count: number, seed: number): DayIncident[] {
  const list: DayIncident[] = [];
  for (let n = 0; n < count; n++) {
    const s = seed * 10 + n;
    const hour = 5 + Math.floor(pseudoRandom(s + 1) * 7); // 5 PM to 11 PM
    const minute = String(Math.floor(pseudoRandom(s + 2) * 60)).padStart(2, '0');
    list.push({
      id: `inc-${seed}-${n}`,
      time: `${hour}:${minute} PM`,
      description: pick(INCIDENTS, s + 3),
      location: pick(LOCATIONS, s + 4),
      people_involved: pick(PEOPLE, s + 5),
      severity: pick(SEVERITIES, s + 6),
    });
  }
  // Earliest first, like a log of the night.
  return list.sort((a, b) => toMinutes(a.time) - toMinutes(b.time));
}

function toMinutes(time: string) {
  const [h, m] = time.replace(' PM', '').split(':').map(Number);
  return h * 60 + m;
}

function makeApplianceIssues(seed: number, daysAgo: number): DayApplianceIssue[] {
  // Roughly one night in six has a fault.
  if (pseudoRandom(seed + 3000) > 0.17) return [];
  const [appliance, description] = pick(APPLIANCES, seed + 3001);
  return [
    {
      id: `app-${seed}`,
      appliance,
      description,
      // Anything from the last few days may still be waiting on a repair.
      status: daysAgo < 4 && pseudoRandom(seed + 3002) < 0.6 ? 'open' : 'fixed',
    },
  ];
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
      incidentList: makeIncidents(incidents, i),
      applianceIssues: makeApplianceIssues(i, i),
    });
  }

  return days;
}

// 365 days, oldest first. The last item is today.
export const sampleDays = makeDays(365);