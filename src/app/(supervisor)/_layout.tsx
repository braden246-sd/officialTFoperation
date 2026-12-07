import { Tabs } from 'expo-router/js-tabs';
import { tabIcon, tabScreenOptions } from '../../components/tabBar';

// The supervisor's bottom tab bar: Shift / Report / Sales / Account.
//
// The (supervisor) folder name is a route group - the brackets keep it out of
// the URL, so home.tsx is still /home and salesReport.tsx is still
// /salesReport. Nothing else had to change its links.
//
// Screens that are steps inside a task (report-incident, appliance-issue,
// confirm-data) stay in src/app, outside this folder. They are pushed onto the
// root Stack, so they open on top of the tabs and the tab bar hides while you
// fill them in.
//
// JS tabs rather than native tabs: they work on web and in Expo Go, and take
// the same Ionicons the rest of the app uses.

export default function SupervisorTabs() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="home" options={{ title: 'Shift', tabBarIcon: tabIcon('time') }} />
      <Tabs.Screen name="report" options={{ title: 'Report', tabBarIcon: tabIcon('alert-circle') }} />
      <Tabs.Screen name="salesReport" options={{ title: 'Sales', tabBarIcon: tabIcon('cash') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: tabIcon('person-circle') }} />
    </Tabs>
  );
}
