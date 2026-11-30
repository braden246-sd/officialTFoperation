import { Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../constants/colors';

export default function BarChart({
  bars,
  height = 140,
  color = colors.red,
  showValues,
  formatValue = (value: number) => String(value),
  labelEvery = 1,
  onBarPress,
}: any) {
  // The biggest value fills the full height. At least 1, so we never divide by 0.
  const tallest = Math.max(1, ...bars.map((bar: any) => bar.value));
  const barArea = height - 18; // leave room for the number above a bar

  return (
    <View style={{ gap: 4 }}>
      {/* the bars */}
      <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
        {bars.map((bar: any, index: number) => (
          <TouchableOpacity
            key={index}
            disabled={!onBarPress}
            onPress={() => onBarPress(bar)}
            activeOpacity={0.6}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
          >
            {showValues ? (
              <Text numberOfLines={1} style={{ fontSize: 11 }}>{formatValue(bar.value)}</Text>
            ) : null}
            <View
              style={{
                width: '100%',
                height: Math.max(2, (bar.value / tallest) * barArea),
                backgroundColor: color,
                borderRadius: 2,
              }}
            />
          </TouchableOpacity>
        ))}
      </View>

      {/* the labels under each bar */}
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {bars.map((bar: any, index: number) => (
          <View key={index} style={{ flex: 1, alignItems: 'center' }}>
            <Text numberOfLines={1} style={{ fontSize: 10, color: '#555' }}>
              {index % labelEvery === 0 ? bar.label : ''}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}