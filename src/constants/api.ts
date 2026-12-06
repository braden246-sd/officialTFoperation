import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import type { DayData } from './dayData';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';

const TOKEN_KEY = 'tf_token';
const USER_KEY = 'tf_user';

export type User = {
  id: string;
  name: string;
  email: string;
  role: 'supervisor' | 'manager' | 'administrator';
};

export type Shift = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
};

// Which screen a role lands on after logging in.
//
// Kept here so there is one answer to that question. The login screen and the
// layout both ask this, and if they ever disagreed you would get a flicker, or
// a manager dropped on the supervisor home screen.
//
// Managers and administrators share the dashboard, which is what the Phase 2
// report says. Administrators are meant to get a Users screen as well, but that
// is not built yet.
export function landingFor(role: User['role']): '/home' | '/dashboard' {
  return role === 'supervisor' ? '/home' : '/dashboard';
}

// ---- saved login ----
export async function saveSession(token: string, user: User) {
  await AsyncStorage.multiSet([[TOKEN_KEY, token], [USER_KEY, JSON.stringify(user)]]);
}

export async function getUser(): Promise<User | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as User) : null;
}

export async function clearSession() {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

// ---- one function for every server call ----
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await AsyncStorage.getItem(TOKEN_KEY);

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers as Record<string, string>),
      },
    });
  } catch {
    throw new Error('Cannot reach the server. Is it running, and is the API address right?');
  }

  const data = await res.json().catch(() => ({}));

  // 401 on a call that carried a token means the token is no good any more -
  // it expired (they last 12 hours) or the server's JWT_SECRET changed. Forget
  // the saved login and go back to the login screen, instead of leaving them
  // on a screen where every button fails.
  //
  // Only when a token was sent: a wrong password at login is also a 401, and
  // that one should just show "Invalid email or password".
  if (res.status === 401 && token) {
    await clearSession();
    router.replace({ pathname: '/', params: { expired: '1' } });
  }

  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

// ---- the calls your screens use ----
export const login = (email: string, password: string) =>
  request<{ token: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const getLatestShift = () => request<{ shift: Shift | null }>('/shifts/latest');
export const startShift = () => request<Shift>('/shifts/start', { method: 'POST' });
export const endShift = () => request<Shift>('/shifts/end', { method: 'POST' });

// Checks the saved token is still good. The server reads it straight out of the
// token, so this is a cheap way to find out on launch whether we are still
// logged in, instead of waiting for the next real call to fail with a 401.
export const getMe = () => request<{ user: User }>('/auth/me');


// ---- what the supervisor sends in ----

export type SalesReport = {
  id: string;
  report_date: string;
  food_sales: string;
  drink_sales: string;
  total_sales: string;
  source: 'manual' | 'ocr';
  submitted_by?: string;
  created_at: string;
};

export type Incident = {
  id: string;
  title: string;
  description: string;
  location: string | null;
  people_involved: string | null;
  severity: 'low' | 'medium' | 'high';
  reported_by?: string;
  created_at: string;
};

export type ApplianceIssue = {
  id: string;
  appliance: string;
  description: string;
  status: 'open' | 'fixed';
  reported_by?: string;
  created_at: string;
  resolved_at: string | null;
};

// The night's figures. Send plain numbers, not "$12,345.67" - the server does
// its own maths on them and will reject anything it cannot add up.
//
// Only works once the shift has ENDED. The server returns 409 while it is still
// running.
export const submitSales = (foodSales: number, drinkSales: number, totalSales: number) =>
  request<SalesReport>('/sales', {
    method: 'POST',
    body: JSON.stringify({ foodSales, drinkSales, totalSales, source: 'manual' }),
  });

// An incident during the shift. Only works while the shift is still OPEN -
// the opposite of the sales report, so the order matters during a demo.
//
// severity is 'low' | 'medium' | 'high'. Leave it out and the server uses 'low'.
export const submitIncident = (
  description: string,
  location?: string,
  peopleInvolved?: string,
  severity?: Incident['severity']
) =>
  request<Incident>('/incidents', {
    method: 'POST',
    body: JSON.stringify({ description, location, peopleInvolved, severity }),
  });

// A broken appliance. Also needs the shift open.
export const submitApplianceIssue = (appliance: string, description: string) =>
  request<ApplianceIssue>('/appliances', {
    method: 'POST',
    body: JSON.stringify({ appliance, description }),
  });


// ---- what the manager reads back ----
// All three are manager and administrator only. A supervisor's token gets a 403.

export const getSales = () => request<SalesReport[]>('/sales');

export const getIncidents = () => request<Incident[]>('/incidents');

// Pass true for just the faults still open, which is what the dashboard tile
// wants. Leave it out to get everything.
export const getApplianceIssues = (onlyOpen = false) =>
  request<ApplianceIssue[]>(onlyOpen ? '/appliances?status=open' : '/appliances');

// Mark a fault fixed, or reopen it. The server shows resolved_at when it is
// fixed and clears it when reopened, and sends back the updated row.
export const setApplianceStatus = (id: string, status: ApplianceIssue['status']) =>
  request<ApplianceIssue>(`/appliances/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

// Every night for the dashboard, oldest first, ending with tonight. A year by
// default, which covers the Week, Month and Year tabs in one call.
export const getDashboardDays = () => request<DayData[]>('/dashboard/days?days=365');
