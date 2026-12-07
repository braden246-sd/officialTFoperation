// The shape of one night on the manager dashboard. The server sends a list of
// these from GET /dashboard/days (server/src/routes/dashboard.ts), oldest
// first, ending with the current night.

// One incident on the day page. Same field names as the server's Incident
// (constants/api.ts).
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
  date: string; // the night, like "2026-11-30"
  food: number;
  drink: number;
  total: number;
  incidents: number; // always incidentList.length - kept for the charts
  incidentList: DayIncident[];
  applianceIssues: DayApplianceIssue[];
};
