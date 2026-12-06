import { Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { clearSession } from '../constants/api';

// Top-right "Log out" link. Used by Header (every inner screen) and by the
// home screen, which has no Header.
//
// Logging out only forgets the token and user saved on this device. The token
// itself is not revoked on the server; it just stops being sent.
export default function LogoutButton() {
  async function handleLogout() {
    await clearSession();
    // replace, not push, so the back button cannot return to a logged-in screen.
    router.replace('/');
  }

  return (
    <TouchableOpacity
      onPress={handleLogout}
      accessibilityRole="button"
      accessibilityLabel="Log out"
      hitSlop={8}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
    >
      <Ionicons name="log-out-outline" size={18} color="#555" />
      <Text style={{ color: '#555', fontSize: 14 }}>Log out</Text>
    </TouchableOpacity>
  );
}
