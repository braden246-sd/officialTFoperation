import { pool } from '../db';
import { BUSINESS_DATE_SQL } from '../lib/business-date';
import { sendSummaryEmail } from './mailer';

// Builds the summary of one trading night and emails it. The route just calls
// compileAndSend, so all the actual work is here where I can read and change it
// without going through Express.

export type NightSummary = {
  businessDate: string;
  foodSales: string;
  drinkSales: string;
  totalSales: string;
  // Money comes back from Postgres as a STRING, not a number. That's on
  // purpose, not a bug - NUMERIC holds more precision than a JavaScript number,
  // so the driver hands it over as text rather than quietly rounding it. I pass
  // it straight through. Never do arithmetic on these without converting first.
  incidentCount: number;
  openIssueCount: number;

  // ---- The detail for the email ----
  // Only the counts above are saved in nightly_summaries. These are just for
  // writing the email, so they aren't stored twice.

  salesReports: SalesLine[];
  // Every sales report filed for the night. Empty means nobody submitted one,
  // which the email says plainly instead of showing $0.00 as if it were real.

  incidents: IncidentLine[];
  // That night's incidents.

  newIssues: IssueLine[];
  // Appliance faults reported that night, open or already fixed.

  olderOpenIssues: IssueLine[];
  // Faults from EARLIER nights that are still open, so nothing broken drops
  // out of the email just because it wasn't reported last night.
};

export type SalesLine = {
  submittedBy: string;
  createdAt: Date;
  total: string;
};

export type IncidentLine = {
  createdAt: Date;
  severity: 'low' | 'medium' | 'high';
  description: string;
  location: string | null;
  peopleInvolved: string | null;
  reportedBy: string;
};

export type IssueLine = {
  createdAt: Date;
  appliance: string;
  description: string;
  status: 'open' | 'fixed';
  reportedBy: string;
};


// Add up one night. Takes "YYYY-MM-DD", saves nothing, so I can also use this
// to preview a night.
export async function compileNight(businessDate: string): Promise<NightSummary> {
  // --- Sales ---
  const salesResult = await pool.query(
    `SELECT COALESCE(SUM(food_sales), 0)  AS food,
            COALESCE(SUM(drink_sales), 0) AS drink,
            COALESCE(SUM(total_sales), 0) AS total
     FROM sales_reports
     WHERE report_date = $1`,
    [businessDate]
  );
  // SUM over no rows gives NULL, not 0. COALESCE swaps it for a 0, so a night
  // with no report sent in gives three zeros instead of three blanks that would
  // break the email.

  const sales = salesResult.rows[0];

  // --- Incidents that night ---
  const incidentResult = await pool.query(
    `SELECT COUNT(*) AS count
     FROM incidents
     JOIN shifts ON shifts.id = incidents.shift_id
     WHERE ${BUSINESS_DATE_SQL} = $1`,
    [businessDate]
  );
  // incidents has no date column of its own - it records which shift it
  // happened on, and the shift knows when it started. So I join shifts and
  // apply the business-date rule to its start time.
  //
  // BUSINESS_DATE_SQL is pasted in as text, which is fine because it's my own
  // constant. The date itself goes through $1, where user input belongs.

  // --- Appliance faults still open ---
  const issueResult = await pool.query(
    `SELECT COUNT(*) AS count FROM appliance_issues WHERE status = 'open'`
  );
  // Deliberately not filtered by date. Management wants to know what's broken
  // right now, so a fryer that broke three nights ago and is still waiting
  // should be in today's count.

  // --- The detail for the email ---
  // Each of these is the full list behind one of the numbers above, with the
  // name of whoever filed it.

  const salesLines = await pool.query(
    `SELECT u.name AS submitted_by, s.created_at, s.total_sales
     FROM sales_reports s
     JOIN users u ON u.id = s.created_by
     WHERE s.report_date = $1
     ORDER BY s.created_at`,
    [businessDate]
  );

  const incidentLines = await pool.query(
    `SELECT i.created_at, i.severity, i.description, i.location, i.people_involved,
            u.name AS reported_by
     FROM incidents i
     JOIN shifts ON shifts.id = i.shift_id
     JOIN users u ON u.id = i.created_by
     WHERE ${BUSINESS_DATE_SQL} = $1
     ORDER BY i.created_at`,
    [businessDate]
  );

  const issueLines = await pool.query(
    `SELECT a.created_at, a.appliance, a.description, a.status,
            u.name AS reported_by,
            (${BUSINESS_DATE_SQL} = $1) AS from_this_night
     FROM appliance_issues a
     JOIN shifts ON shifts.id = a.shift_id
     JOIN users u ON u.id = a.created_by
     WHERE ${BUSINESS_DATE_SQL} = $1 OR a.status = 'open'
     ORDER BY a.created_at`,
    [businessDate]
  );
  // One query for both appliance lists: everything reported that night, plus
  // anything still open from before. from_this_night says which list each row
  // goes in.

  const toIssue = (r: any): IssueLine => ({
    createdAt: r.created_at,
    appliance: r.appliance,
    description: r.description,
    status: r.status,
    reportedBy: r.reported_by,
  });

  return {
    businessDate,
    foodSales: sales.food,
    drinkSales: sales.drink,
    totalSales: sales.total,
    incidentCount: Number(incidentResult.rows[0].count),
    openIssueCount: Number(issueResult.rows[0].count),
    // COUNT also arrives as a string, same reason as the money. These are small
    // enough to convert safely, and the app expects numbers.

    salesReports: salesLines.rows.map((r) => ({
      submittedBy: r.submitted_by,
      createdAt: r.created_at,
      total: r.total_sales,
    })),
    incidents: incidentLines.rows.map((r) => ({
      createdAt: r.created_at,
      severity: r.severity,
      description: r.description,
      location: r.location,
      peopleInvolved: r.people_involved,
      reportedBy: r.reported_by,
    })),
    newIssues: issueLines.rows.filter((r) => r.from_this_night).map(toIssue),
    olderOpenIssues: issueLines.rows.filter((r) => !r.from_this_night).map(toIssue),
  };
}


// Save the night, or update it if I've compiled it before.
export async function saveSummary(summary: NightSummary) {
  const result = await pool.query(
    `INSERT INTO nightly_summaries
       (business_date, food_sales, drink_sales, total_sales, incident_count, open_issue_count)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (business_date) DO UPDATE
       SET food_sales       = EXCLUDED.food_sales,
           drink_sales      = EXCLUDED.drink_sales,
           total_sales      = EXCLUDED.total_sales,
           incident_count   = EXCLUDED.incident_count,
           open_issue_count = EXCLUDED.open_issue_count,
           compiled_at      = now()
     RETURNING *`,
    [
      summary.businessDate,
      summary.foodSales,
      summary.drinkSales,
      summary.totalSales,
      summary.incidentCount,
      summary.openIssueCount,
    ]
  );
  // ON CONFLICT is the piece that makes SC5 true. business_date is the primary
  // key, so a second row for the same night is impossible - without this the
  // insert would just fail the second time. With it, the night gets rebuilt in
  // place, so the job can run twice or be re-run by hand after a fix and the
  // table stays correct.
  //
  // EXCLUDED means "the values I just tried to insert".

  return result.rows[0];
}


// ---- Writing the email ----
// Separate from sending so I can change or check the wording without touching
// any mail code. Two versions of the same email: HTML for mail apps that show
// formatting (nearly all of them), and plain text as the fallback.

const ZONE = 'America/Edmonton';

// "$12,345.67". Postgres hands money over as text, so it's converted here,
// only for display.
function money(value: string): string {
  return Number(value).toLocaleString('en-CA', { style: 'currency', currency: 'CAD' });
}

// "9:40 PM", in Edmonton time whatever zone the server runs in.
function clock(when: Date): string {
  return new Date(when).toLocaleTimeString('en-US', {
    timeZone: ZONE,
    hour: 'numeric',
    minute: '2-digit',
  });
}

// "Dec 3"
function shortDate(when: Date): string {
  return new Date(when).toLocaleDateString('en-US', {
    timeZone: ZONE,
    month: 'short',
    day: 'numeric',
  });
}

// "2026-12-05" -> "Saturday, December 5". Noon UTC so the date can't slip.
function longDate(businessDate: string): string {
  return new Date(businessDate + 'T12:00:00Z').toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

// Supervisors type the descriptions, so they go through this before going into
// the HTML. Without it, a description containing "<" could break the layout,
// or put a link or image into the managers' inbox.
function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SEVERITY_COLOR = { low: '#555555', medium: '#B45309', high: '#9B1C24' };
const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 };


export function renderSummary(summary: NightSummary): {
  subject: string;
  body: string;
  html: string;
} {
  const night = longDate(summary.businessDate);
  const hasSales = summary.salesReports.length > 0;
  const highCount = summary.incidents.filter((i) => i.severity === 'high').length;

  // The subject is the summary in one line, so the manager gets the gist from
  // the inbox without opening it.
  const subject =
    `Tommyfield ${night}: ` +
    (hasSales ? money(summary.totalSales) : 'NO SALES REPORT') +
    `, ${plural(summary.incidentCount, 'incident')}` +
    (highCount > 0 ? ` (${highCount} high)` : '') +
    `, ${summary.openIssueCount} open appliance ${summary.openIssueCount === 1 ? 'issue' : 'issues'}`;

  // Incidents worst first, then by time, so a high one is never buried at the
  // bottom of a busy night.
  const incidents = [...summary.incidents].sort(
    (a, b) =>
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const submittedBy = summary.salesReports
    .map((r) => `${r.submittedBy} at ${clock(r.createdAt)}`)
    .join(', ');

  // ---- Plain text ----
  const t: string[] = [];
  t.push(`Night of ${night}`, '');

  t.push('SALES');
  if (hasSales) {
    t.push(
      `  Food:  ${money(summary.foodSales)}`,
      `  Drink: ${money(summary.drinkSales)}`,
      `  Total: ${money(summary.totalSales)}`,
      `  Submitted by ${submittedBy}`
    );
  } else {
    t.push('  No sales report was submitted for this night.');
  }
  t.push('');

  t.push(`INCIDENTS (${summary.incidentCount})`);
  if (incidents.length === 0) t.push('  None reported.');
  for (const i of incidents) {
    t.push(`  [${i.severity.toUpperCase()}] ${clock(i.createdAt)} - ${i.description}`);
    if (i.location) t.push(`      Where: ${i.location}`);
    if (i.peopleInvolved) t.push(`      Who: ${i.peopleInvolved}`);
    t.push(`      Reported by: ${i.reportedBy}`);
  }
  t.push('');

  t.push(`APPLIANCE ISSUES REPORTED THIS NIGHT (${summary.newIssues.length})`);
  if (summary.newIssues.length === 0) t.push('  None reported.');
  for (const a of summary.newIssues) {
    t.push(`  [${a.status.toUpperCase()}] ${a.appliance}${a.description ? ' - ' + a.description : ''}`);
    t.push(`      Reported by ${a.reportedBy} at ${clock(a.createdAt)}`);
  }
  if (summary.olderOpenIssues.length > 0) {
    t.push('', `STILL OPEN FROM EARLIER NIGHTS (${summary.olderOpenIssues.length})`);
    for (const a of summary.olderOpenIssues) {
      t.push(`  ${a.appliance}${a.description ? ' - ' + a.description : ''}`);
      t.push(`      Reported by ${a.reportedBy} on ${shortDate(a.createdAt)}`);
    }
  }
  const body = t.join('\n') + '\n';

  // ---- HTML ----
  // Inline styles only - most mail apps throw away <style> blocks.
  const h2 = (title: string) =>
    `<h2 style="font-size:16px;margin:24px 0 8px;border-bottom:2px solid #9B1C24;padding-bottom:4px">${title}</h2>`;
  const card = (inner: string, accent = '#dddddd') =>
    `<div style="border-left:4px solid ${accent};background:#FAF6EE;padding:8px 12px;margin:0 0 8px">${inner}</div>`;
  const muted = (text: string) => `<div style="color:#555;font-size:13px">${text}</div>`;
  const none = muted('None reported.');

  let salesHtml: string;
  if (hasSales) {
    const row = (label: string, value: string, bold = false) =>
      `<tr><td style="padding:2px 16px 2px 0">${label}</td>` +
      `<td style="text-align:right;${bold ? 'font-weight:bold' : ''}">${value}</td></tr>`;
    salesHtml =
      `<table style="border-collapse:collapse;font-size:15px">` +
      row('Food', money(summary.foodSales)) +
      row('Drink', money(summary.drinkSales)) +
      row('Total', money(summary.totalSales), true) +
      `</table>` +
      muted(`Submitted by ${esc(submittedBy)}`);
  } else {
    salesHtml = card(
      `<strong style="color:#9B1C24">No sales report was submitted for this night.</strong>`,
      '#9B1C24'
    );
  }

  const incidentHtml =
    incidents.length === 0
      ? none
      : incidents
          .map((i) =>
            card(
              `<div style="font-size:12px"><strong style="color:${SEVERITY_COLOR[i.severity]}">` +
                `${i.severity.toUpperCase()}</strong> &middot; ${clock(i.createdAt)}</div>` +
                `<div style="font-weight:bold;margin:2px 0">${esc(i.description)}</div>` +
                (i.location ? muted(`Where: ${esc(i.location)}`) : '') +
                (i.peopleInvolved ? muted(`Who: ${esc(i.peopleInvolved)}`) : '') +
                muted(`Reported by ${esc(i.reportedBy)}`),
              SEVERITY_COLOR[i.severity]
            )
          )
          .join('');

  const issueCard = (a: IssueLine, when: string) =>
    card(
      `<div style="font-size:12px"><strong style="color:${a.status === 'open' ? '#9B1C24' : '#2E7D32'}">` +
        `${a.status.toUpperCase()}</strong></div>` +
        `<div style="font-weight:bold;margin:2px 0">${esc(a.appliance)}</div>` +
        (a.description ? `<div>${esc(a.description)}</div>` : '') +
        muted(`Reported by ${esc(a.reportedBy)} ${when}`),
      a.status === 'open' ? '#9B1C24' : '#2E7D32'
    );

  const newIssueHtml =
    summary.newIssues.length === 0
      ? none
      : summary.newIssues.map((a) => issueCard(a, `at ${clock(a.createdAt)}`)).join('');

  const olderHtml =
    summary.olderOpenIssues.length === 0
      ? ''
      : h2(`Still open from earlier nights (${summary.olderOpenIssues.length})`) +
        summary.olderOpenIssues.map((a) => issueCard(a, `on ${shortDate(a.createdAt)}`)).join('');

  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;color:#222;max-width:600px">` +
    `<h1 style="font-size:20px;margin:0">Tommyfield nightly summary</h1>` +
    muted(`Night of ${night}`) +
    h2('Sales') +
    salesHtml +
    h2(`Incidents (${summary.incidentCount})`) +
    incidentHtml +
    h2(`Appliance issues reported this night (${summary.newIssues.length})`) +
    newIssueHtml +
    olderHtml +
    `<p style="color:#888;font-size:12px;margin-top:24px">Sent automatically by Tommyfield Ops.</p>` +
    `</div>`;

  return { subject, body, html };
}


// The whole job: add the night up, save it, try to email it, record what
// happened.
export async function compileAndSend(businessDate: string) {
  const summary = await compileNight(businessDate);

  const saved = await saveSummary(summary);
  // Saved BEFORE I try the email. The order matters - the figures are the thing
  // that has to survive, and the email is a convenience on top. If the mail
  // server is down I still want the row.

  const { subject, body, html } = renderSummary(summary);

  const mail = await sendSummaryEmail(subject, body, html);
  // Comes back as { sent: true } or { sent: false, note }. It never throws, so a
  // mail problem can't undo the save above.

  if (mail.sent) {
    await pool.query(
      `UPDATE nightly_summaries
         SET emailed_at = now(), mail_note = NULL
       WHERE business_date = $1`,
      [businessDate]
    );
    // Stamp the time and clear any old note from a previous failed attempt.
  } else {
    await pool.query(
      `UPDATE nightly_summaries
         SET mail_note = $2
       WHERE business_date = $1`,
      [businessDate, mail.note]
    );
    // Write down why it didn't go, usually "No mail provider configured".
    //
    // This is the half of SC5 people skip. Failing quietly would leave nobody
    // able to tell whether the email was sent, and throwing would lose the
    // figures. Writing the reason down does neither.
  }

  return { summary: saved, email: mail };
}
