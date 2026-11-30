import { Text, View } from 'react-native';
import { colors } from '../constants/colors';

export default function Stat({ label, value, big }: any) {
  return (
    <View>
      <Text style={{ color: '#555', fontSize: 12 }}>{label}</Text>
      <Text
        style={{
          fontSize: big ? 32 : 18,
          fontWeight: 'bold',
          color: big ? colors.red : 'black',
        }}
      >
        {value}
      </Text>
    </View>
  );
}