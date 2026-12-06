import { pool } from '../db';
import { edmontonClock, nightJustEnded, NIGHT_ENDS_AT_HOUR } from '../lib/business-date';
import { compileAndSend } from './summary';

// Sends the nightly summary email every morning on its own.
//
// The send time comes from SUMMARY_TIME in .env ("07:00" by default), always in
// Edmonton time, whatever time zone the server's computer is set to.
//
// How it works: once a minute I look at the Edmonton clock. Once it's past the
// send time, I email last night's summary - unless it has already been emailed.
//
// Why "past the send time" and not "exactly 7:00": if the server was off or the
// laptop was asleep at 7:00, it catches up as soon as it's running again,
// instead of skipping the day.

const CHECK_EVERY_MS = 60 * 1000;

// "07:00" -> 420 (minutes since midnight). Throws on anything else, so a typo in
// .env shows up at startup instead of the email quietly never going out.
function parseSendTime(text: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) throw new Error(`SUMMARY_TIME must look like 07:00, got "${text}"`);

  const minutes = Number(match[1]) * 60 + Number(match[2]);
  if (Number(match[1]) > 23 || Number(match[2]) > 59) {
    throw new Error(`SUMMARY_TIME is not a real time: "${text}"`);
  }
  if (minutes < NIGHT_ENDS_AT_HOUR * 60) {
    throw new Error(
      `SUMMARY_TIME must be ${NIGHT_ENDS_AT_HOUR}:00 or later - before that the night isn't over yet`
    );
  }
  return minutes;
}

// The Edmonton date I last dealt with, so I only touch the database once a day
// instead of every minute.
let handledOn = '';
let running = false;

async function tick(sendAt: number) {
  const clock = edmontonClock();
  if (clock.minutes < sendAt || handledOn === clock.date || running) return;

  running = true;
  // Stops a slow mail server from letting the next minute's check start a
  // second send while the first is still going.

  const night = nightJustEnded();
  try {
    const existing = await pool.query(
      'SELECT emailed_at FROM nightly_summaries WHERE business_date = $1',
      [night]
    );
    if (existing.rows[0]?.emailed_at) {
      // Already sent - by an earlier run before a restart, or by hand. Don't
      // send the managers the same email twice.
      console.log(`[summary] ${night} was already emailed, skipping`);
    } else {
      const { email } = await compileAndSend(night);
      console.log(
        email.sent
          ? `[summary] emailed the summary for ${night}`
          : `[summary] saved ${night} but did not email it: ${email.note}`
      );
      // A failed email is written to mail_note by compileAndSend. I don't retry
      // every minute - that would hammer a mail server that's already refusing.
    }
    handledOn = clock.date;
  } catch (err: any) {
    // Usually the database being down. Leave handledOn alone so the next
    // minute tries again.
    console.error(`[summary] could not build the summary for ${night}: ${err.message}`);
  } finally {
    running = false;
  }
}

export function startSummarySchedule() {
  const text = process.env.SUMMARY_TIME || '07:00';
  const sendAt = parseSendTime(text);

  console.log(`[summary] nightly email scheduled for ${text} Edmonton time`);
  tick(sendAt);
  // Check straight away too, so a server started at 9am sends this morning's
  // email now rather than in a minute.
  setInterval(() => tick(sendAt), CHECK_EVERY_MS);
}
