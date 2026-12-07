import 'dotenv/config';
import { pool } from './db';
import { BUSINESS_DATE_SQL, businessDateNow } from './lib/business-date';

// TEMPORARY - demo helper. Wipes one night's test data so the demo starts
// clean and the summary email only shows what gets entered live.
//
//   npm run demo:reset              clears the current night
//   npm run demo:reset 2026-12-06   clears that night instead
//
// Removes that night's shifts and everything hanging off them (incidents,
// appliance issues, sales reports), plus its nightly summary. Users and every
// other night are left alone.
//
// Note: an appliance issue reported tonight is deleted even if it's still open.
// Faults still open from earlier nights are kept.

async function main() {
  const night = process.argv[2] ?? businessDateNow();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) {
    throw new Error(`Give the night as YYYY-MM-DD, got "${night}"`);
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // All or nothing: if any delete fails, none of them happen.

    const shiftIds = (
      await client.query(`SELECT id FROM shifts WHERE ${BUSINESS_DATE_SQL} = $1`, [night])
    ).rows.map((r) => r.id);
    // Which shifts belong to that night, using the same business-date rule as
    // the email. Everything else is deleted by shift id.

    const del = async (table: string) =>
      (await client.query(`DELETE FROM ${table} WHERE shift_id = ANY($1)`, [shiftIds])).rowCount;

    // Children first: Postgres won't delete a shift while rows still point at it.
    const counts = {
      incidents: await del('incidents'),
      appliance_issues: await del('appliance_issues'),
      sales_reports: await del('sales_reports'),
      shifts: (await client.query('DELETE FROM shifts WHERE id = ANY($1)', [shiftIds])).rowCount,
      nightly_summaries: (
        await client.query('DELETE FROM nightly_summaries WHERE business_date = $1', [night])
      ).rowCount,
    };

    await client.query('COMMIT');

    console.log(`Cleared the night of ${night}:`);
    console.table(counts);
  } catch (err) {
    await client.query('ROLLBACK');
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
