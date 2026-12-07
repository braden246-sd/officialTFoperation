import { Ionicons } from '@expo/vector-icons';
import type { ColorValue } from 'react-native';
import { colors } from '../constants/colors';

// Shared by the supervisor and manager tab bars, so the two look the same.

type IconName = keyof typeof Ionicons.glyphMap;

// Give it an Ionicons base name like 'time'; the selected tab gets the filled
// icon and the others get the '-outline' version.
export function tabIcon(name: string) {
  return ({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) => (
    <Ionicons
      name={(focused ? name : `${name}-outline`) as IconName}
      size={size}
      color={color as string} // the tab bar always passes a plain colour string
    />
  );
}

export const tabScreenOptions = {
  headerShown: false, // every screen draws its own header
  tabBarActiveTintColor: colors.red,
  tabBarInactiveTintColor: '#555',
  tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.border },
  sceneStyle: { backgroundColor: colors.background },
};
