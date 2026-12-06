import { Router } from 'express';
import { pool } from '../db';
import { requireAuth, requireRole } from '../middleware/auth';
import { BUSINESS_DATE_SQL, businessDateNow, dayBefore, ZONE } from '../lib/business-date';

// GET /dashboard/days?days=365
//
// Everything the manager dashboard draws, one entry per night, oldest first,
// ending with the current night. Same shape the app's sample data used
// (DayData in src/constants/dayData.ts), so the charts and the day page didn't
// have to change.
//
// Every night in the range is in the list, including empty ones, so the charts
// get a zero bar instead of a gap.

const router = Router();
router.use(requireAuth);

type DayIncident = {
  id: string;
  time: string;
  description: string;
  location: string | null;
  people_involved: string | null;
  severity: 'low' | 'medium' | 'high';
};

type DayApplianceIssue = {
  id: string;
  appliance: string;
  description: string;
  status: 'open' | 'fixed';
};

type DayData = {
  date: string;
  food: number;
  drink: number;
  total: number;
  incidents: number;
  incidentList: DayIncident[];
  applianceIssues: DayApplianceIssue[];
};

router.get('/days', requireRole('manager', 'administrator'), async (req, res) => {
  try {
    const count = Math.min(Math.max(Number(req.query.days) || 365, 1), 366);
    // Capped so a typo in the URL can't ask for ten years of rows.

    // Build the list of nights, newest last, with nothing in them yet.
    const newest = businessDateNow();
    const dates = [newest];
    while (dates.length < count) dates.unshift(dayBefore(dates[0]));
    const oldest = dates[0];

    const byDate = new Map<string, DayData>(
      dates.map((date) => [
        date,
        { date, food: 0, drink: 0, total: 0, incidents: 0, incidentList: [], applianceIssues: [] },
      ])
    );

    // --- Sales, added up per night ---
    const sales = await pool.query(
      `SELECT to_char(report_date, 'YYYY-MM-DD') AS date,
              SUM(food_sales) AS food, SUM(drink_sales) AS drink, SUM(total_sales) AS total
       FROM sales_reports
       WHERE report_date BETWEEN $1 AND $2
       GROUP BY report_date`,
      [oldest, newest]
    );
    for (const r of sales.rows) {
      const day = byDate.get(r.date);
      if (!day) continue;
      day.food = Number(r.food);
      day.drink = Number(r.drink);
      day.total = Number(r.total);
      // Money arrives as text (see services/summary.ts). Fine to make numbers
      // here - it's for drawing charts, not for doing the accounts.
    }

    // --- Incidents, with the night worked out from the shift ---
    const incidents = await pool.query(
      `SELECT i.id, i.description, i.location, i.people_involved, i.severity,
              to_char(i.created_at AT TIME ZONE '${ZONE}', 'FMHH12:MI AM') AS time,
              to_char(${BUSINESS_DATE_SQL}, 'YYYY-MM-DD') AS date
       FROM incidents i
       JOIN shifts ON shifts.id = i.shift_id
       WHERE ${BUSINESS_DATE_SQL} BETWEEN $1 AND $2
       ORDER BY i.created_at`,
      [oldest, newest]
    );
    // FMHH12 drops the leading zero, so it reads "9:40 PM", not "09:40 PM".
    for (const r of incidents.rows) {
      const day = byDate.get(r.date);
      if (!day) continue;
      day.incidentList.push({
        id: r.id,
        time: r.time,
        description: r.description,
        location: r.location,
        people_involved: r.people_involved,
        severity: r.severity,
      });
      day.incidents += 1;
    }

    // --- Appliance faults, on the night they were reported ---
    const issues = await pool.query(
      `SELECT a.id, a.appliance, a.description, a.status,
              to_char(${BUSINESS_DATE_SQL}, 'YYYY-MM-DD') AS date
       FROM appliance_issues a
       JOIN shifts ON shifts.id = a.shift_id
       WHERE ${BUSINESS_DATE_SQL} BETWEEN $1 AND $2
       ORDER BY a.created_at`,
      [oldest, newest]
    );
    for (const r of issues.rows) {
      byDate.get(r.date)?.applianceIssues.push({
        id: r.id,
        appliance: r.appliance,
        description: r.description,
        status: r.status,
      });
    }

    res.json(dates.map((d) => byDate.get(d)));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
