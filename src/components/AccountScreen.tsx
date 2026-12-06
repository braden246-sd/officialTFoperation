import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Button from './Button';
import Card from './Card';
import Screen from './Screen';
import { clearSession, getUser, type User } from '../constants/api';

// The Account tab, shared by the supervisor and manager tab bars: who is
// logged in, and a full-width Log out. Each group has its own small route file
// that renders this, because two groups cannot both own /account.
export default function AccountScreen() {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    getUser().then(setUser);
  }, []);

  async function handleLogout() {
    await clearSession();
    router.replace('/');
  }

  return (
    <Screen>
      <View style={{ flex: 1, padding: 24, gap: 12 }}>
        <Text style={{ fontSize: 22, fontWeight: 'bold' }}>Account</Text>

        <Card>
          <View style={{ gap: 4 }}>
            <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{user?.name ?? '...'}</Text>
            <Text style={{ color: '#555' }}>{user?.email}</Text>
            <Text style={{ color: '#555', textTransform: 'capitalize' }}>{user?.role}</Text>
          </View>
        </Card>

        <Button title="Log out" outline onPress={handleLogout} />
      </View>
    </Screen>
  );
}
