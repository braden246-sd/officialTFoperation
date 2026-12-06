import 'dotenv/config';
import { pool } from './db';
import { BUSINESS_DATE_SQL, businessDateNow, dayBefore, ZONE } from './lib/business-date';

// TEMPORARY - demo helper. Fills the nights BEFORE tonight with realistic
// history, so the manager dashboard has something to show and the email has
// an appliance fault "still open from an earlier night".
//
//   npm run demo:history        the last 30 nights
//   npm run demo:history 60     the last 60 nights
//
// Everything goes in through the real tables, as if the supervisor had worked
// each night: a shift, its incidents and appliance faults, then the sales
// report. Tonight is never touched - that's left empty for the live demo.
//
// Safe to run again: any night that already has a shift is skipped, so nothing
// is doubled. To undo a night: npm run demo:reset YYYY-MM-DD

// The same "random" number for the same seed every time, so the history looks
// the same whenever it's rebuilt.
function rand(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
function pick<T>(list: T[], seed: number): T {
  return list[Math.floor(rand(seed) * list.length)];
}

const INCIDENTS: [string, string, string | null, 'low' | 'medium' | 'high'][] = [
  ['Beer spilt on a guest, offered dry cleaning voucher', 'Main bar', 'Server Jamie, one guest', 'low'],
  ['Pint glass broke on the patio, cleaned up, no injuries', 'Patio', 'Server Alex', 'low'],
  ['Lost wallet handed in, owner came back for it', 'Front entrance', null, 'low'],
  ['Guest complained about a long wait, comped a dessert', 'Dining room', 'One guest', 'low'],
  ['Refused service to an intoxicated guest, left without trouble', 'Main bar', 'Bartender Priya, one guest', 'medium'],
  ['Argument between two tables, door staff stepped in', 'Dining room', 'Door staff Marcus, two guests', 'medium'],
  ['Minor burn in the kitchen, first aid given', 'Kitchen', 'Line cook Dev', 'medium'],
  ['Guest slipped near the washrooms, checked over, no injury', 'Washrooms', 'One guest', 'medium'],
  ['Fight broke out at closing, police called', 'Front entrance', 'Door staff Marcus, three guests', 'high'],
];

// Faults on particular nights, counted back from tonight. Fryer 2 is left open
// on purpose so the email's "still open from earlier nights" section has
// something in it.
const FAULTS: Record<number, [string, string, 'open' | 'fixed']> = {
  3: ['Fryer 2', 'Pilot light keeps going out', 'open'],
  6: ['Draft line 3', 'Pouring mostly foam', 'fixed'],
  11: ['Ice machine', 'Making very little ice', 'fixed'],
  19: ['Dishwasher', 'Not draining at the end of the cycle', 'fixed'],
  26: ['POS terminal 2', 'Card reader not connecting', 'fixed'],
};

async function main() {
  const nights = Math.min(Math.max(Number(process.argv[2]) || 30, 1), 365);

  const client = await pool.connect();
  try {
    const sup = await client.query(
      `SELECT id FROM users WHERE email = 'supervisor@tommyfield.ca'`
    );
    if (!sup.rows[0]) throw new Error('No supervisor@tommyfield.ca - run npm run db:seed first');
    const userId = sup.rows[0].id;

    await client.query('BEGIN');
    // All or nothing, so a failure halfway can't leave half a month behind.

    let night = businessDateNow();
    let added = 0;
    let skipped = 0;

    for (let ago = 1; ago <= nights; ago++) {
      night = dayBefore(night);
      const seed = Number(night.replace(/-/g, ''));

      // A shift already on this night? Leave it alone.
      const existing = await client.query(
        `SELECT 1 FROM shifts WHERE ${BUSINESS_DATE_SQL} = $1 LIMIT 1`,
        [night]
      );
      if (existing.rows.length > 0) {
        skipped++;
        continue;
      }

      // 4pm to 1:45am, Edmonton time.
      const shift = await client.query(
        `INSERT INTO shifts (user_id, started_at, ended_at)
         VALUES ($1,
                 ($2::date + time '16:00') AT TIME ZONE '${ZONE}',
                 ($2::date + 1 + time '01:45') AT TIME ZONE '${ZONE}')
         RETURNING id, started_at`,
        [userId, night]
      );
      const shiftId = shift.rows[0].id;
      const start: Date = shift.rows[0].started_at;
      const minutesIn = (m: number) => new Date(start.getTime() + m * 60000);

      // Fridays and Saturdays are busier and a bit rowdier.
      const weekday = new Date(night + 'T12:00:00Z').getUTCDay();
      const busy = weekday === 5 || weekday === 6;

      // Incidents: 0-1 on a quiet night, 0-3 on a busy one.
      const incidentCount = Math.floor(rand(seed + 1) * (busy ? 4 : 2));
      for (let n = 0; n < incidentCount; n++) {
        const [description, location, people, severity] = pick(INCIDENTS, seed + 10 + n);
        await client.query(
          `INSERT INTO incidents
             (shift_id, description, location, people_involved, severity, created_by, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [shiftId, description, location, people, severity, userId,
           minutesIn(90 + Math.floor(rand(seed + 20 + n) * 480))]
          // Somewhere between 5:30pm and 1:30am.
        );
      }

      const fault = FAULTS[ago];
      if (fault) {
        const [appliance, description, status] = fault;
        const reported = minutesIn(60 + Math.floor(rand(seed + 30) * 300));
        await client.query(
          `INSERT INTO appliance_issues
             (shift_id, appliance, description, status, created_by, created_at, resolved_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [shiftId, appliance, description, status, userId, reported,
           status === 'fixed' ? new Date(reported.getTime() + 2 * 86400000) : null]
          // Fixed ones were sorted out two days later.
        );
      }

      // Sales, filed 15 minutes after the shift ended. Drinks outsell food in a
      // pub, and more so at the weekend.
      const base = busy ? 3400 : 1700;
      const food = Math.round(base * (0.8 + rand(seed + 2) * 0.5) * 100) / 100;
      const drink = Math.round(base * (busy ? 1.5 : 1.2) * (0.8 + rand(seed + 3) * 0.5) * 100) / 100;
      const total = Math.round((food + drink) * 100) / 100;
      await client.query(
        `INSERT INTO sales_reports
           (shift_id, report_date, food_sales, drink_sales, total_sales, source, created_by, created_at)
         VALUES ($1, $2, $3, $4, $5, 'manual', $6,
                 ($2::date + 1 + time '02:00') AT TIME ZONE '${ZONE}')`,
        [shiftId, night, food, drink, total, userId]
      );

      added++;
    }

    await client.query('COMMIT');
    console.log(
      `Added ${added} nights of history` +
        (skipped ? `, skipped ${skipped} that already had a shift` : '') +
        `. Tonight (${businessDateNow()}) was left empty.`
    );
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
