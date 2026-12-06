import { Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import LogoutButton from './LogoutButton';

// Back arrow and title on the left, Log out on the right.
// Only the left side is the back button, so tapping Log out does not also go back.
//
// Pass back={false} on screens with nothing behind them (tab screens), so
// there is no arrow that does nothing.
export default function Header({ title, back = true }: any) {
  if (!back) {
    return (
      <View
        style={{
          padding: 16,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: 'bold', flexShrink: 1 }} numberOfLines={1}>
          {title}
        </Text>
        <LogoutButton />
      </View>
    );
  }

  return (
    <View
      style={{
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <TouchableOpacity
        onPress={() => router.back()}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}
      >
        <Ionicons name="arrow-back" size={20} color="black" />
        <Text style={{ fontSize: 16, fontWeight: 'bold' }} numberOfLines={1}>
          {title}
        </Text>
      </TouchableOpacity>

      <LogoutButton />
    </View>
  );
}
