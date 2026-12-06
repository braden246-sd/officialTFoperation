import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from '../../components/Button';
import Header from '../../components/Header';
import Screen from '../../components/Screen';
import { colors } from '../../constants/colors';
import { useLatestShift } from '../../hooks/useLatestShift';

// Report tab: the two things a supervisor logs during a shift.
//
// Both need the shift OPEN - the server attaches the report to it and refuses
// otherwise - so the buttons stay off until a shift is running, with a line
// saying why.
export default function Report() {
  const { running, loading, error } = useLatestShift();

  return (
    <Screen>
      <Header title="Report" back={false} />
      <View style={{ flex: 1, paddingHorizontal: 24, gap: 12 }}>
        {!loading && !running && error === '' && (
          <Hint text="Start a shift on the Shift tab before reporting anything." />
        )}
        {error !== '' && <Hint text={error} color={colors.red} />}

        <Button
          title="Report incident"
          onPress={() => router.push('/report-incident')}
          disabled={!running}
        />
        <Button
          title="Report appliance issue"
          onPress={() => router.push('/appliance-issue')}
          disabled={!running}
        />
      </View>
    </Screen>
  );
}

function Hint({ text, color = '#555' }: { text: string; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name="information-circle-outline" size={16} color={color} />
      <Text style={{ color, fontSize: 13, flexShrink: 1 }}>{text}</Text>
    </View>
  );
}
