import { Tabs } from 'expo-router/js-tabs';
import { tabIcon, tabScreenOptions } from '../../components/tabBar';

// The manager and administrator bottom tab bar:
// Dashboard / Incidents / Appliances / Account.
//
// Same setup as the supervisor tabs - the (manager) folder is a route group, so
// dashboard.tsx is still at /dashboard. Administrators share these tabs for now;
// their Users screen is not built yet.

export default function ManagerTabs() {
  return (
    <Tabs screenOptions={tabScreenOptions}>
      <Tabs.Screen name="dashboard" options={{ title: 'Dashboard', tabBarIcon: tabIcon('bar-chart') }} />
      <Tabs.Screen name="incidents" options={{ title: 'Incidents', tabBarIcon: tabIcon('alert-circle') }} />
      <Tabs.Screen name="appliances" options={{ title: 'Appliances', tabBarIcon: tabIcon('construct') }} />
      <Tabs.Screen name="manager-account" options={{ title: 'Account', tabBarIcon: tabIcon('person-circle') }} />
    </Tabs>
  );
}
