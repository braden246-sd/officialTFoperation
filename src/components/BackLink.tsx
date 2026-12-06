import { Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../constants/colors';

export default function BackLink({ title, onPress }: any) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
    >
      <Ionicons name="chevron-back" size={18} color={colors.red} />
      <Text style={{ color: colors.red, fontWeight: 'bold' }}>{title}</Text>
    </TouchableOpacity>
  );
}