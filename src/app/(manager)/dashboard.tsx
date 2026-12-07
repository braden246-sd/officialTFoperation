import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import BackLink from '../../components/BackLink';
import BarChart from '../../components/BarChart';
import Card from '../../components/Card';
import DayDetails from '../../components/DayDetails';
import Header from '../../components/Header';
import Screen from '../../components/Screen';
import Stat from '../../components/Stat';
import Tabs from '../../components/Tabs';
import { getDashboardDays } from '../../constants/api';
import { colors } from '../../constants/colors';
import { useFocusData } from '../../hooks/useFocusData';
import {
  dayTitle,
  daysInMonth,
  incidentBars,
  lastDays,
  money,
  monthTitle,
  salesBars,
  shortMoney,
  sumDays,
} from '../../constants/stats';

export default function Dashboard() {
  const [period, setPeriod] = useState('Week');

  // Every night for the last year, from the server. Reloaded each time the tab
  // comes into view, so a sales report submitted a minute ago shows up.
  const { data, loading, error, reload } = useFocusData(getDashboardDays);
  const allDays = data ?? [];

  // Where you've drilled to. Empty means the normal Week / Month / Year screen.
  const [trail, setTrail] = useState<{ kind: string; id: string }[]>([]);
  const focus = trail.length > 0 ? trail[trail.length - 1] : null;

  function openBar(bar: any) {
    setTrail([...trail, { kind: bar.kind, id: bar.id }]);
  }

  function goBack() {
    setTrail(trail.slice(0, -1));
  }

  // The text on the Back link: where it will take you.
  const backTitle =
    trail.length > 1
      ? `Back to ${monthTitle(trail[trail.length - 2].id)}`
      : `Back to ${period}`;

  // A single day: its sales, incidents and appliance issues.
  if (focus && focus.kind === 'day') {
    const day = allDays.find((d) => d.date === focus.id);
    return (
      <Screen>
        <Header title="Dashboard" back={false} />
        <View style={{ flex: 1, paddingHorizontal: 24, gap: 12 }}>
          <BackLink title={backTitle} onPress={goBack} />
          <Text style={{ fontSize: 22, fontWeight: 'bold' }}>{dayTitle(focus.id)}</Text>
          {day ? (
            <DayDetails day={day} />
          ) : (
            <Text style={{ color: '#555' }}>No data for this day.</Text>
          )}
        </View>
      </Screen>
    );
  }

  // Are we looking at one calendar month? ("2026-11") or null if not.
  const monthId = focus && focus.kind === 'month' ? focus.id : null;

  const days = monthId ? daysInMonth(allDays, monthId) : lastDays(allDays, period);
  const chartPeriod = monthId ? 'Month' : period; // a month shows one bar per day
  const rangeLabel = monthId ? monthTitle(monthId) : `last ${days.length} days`;

  const totals = sumDays(days);
  const salesChartBars = salesBars(days, chartPeriod);
  const incidentChartBars = incidentBars(days, chartPeriod);

  // Nothing to draw until the first answer arrives. After that, a reload keeps
  // the old charts on screen instead of flashing back to "Loading".
  if (!data) {
    return (
      <Screen>
        <Header title="Dashboard" back={false} />
        <View style={{ padding: 24, gap: 12 }}>
          <Text style={{ color: error ? colors.red : '#555' }}>
            {error || (loading ? 'Loading...' : '')}
          </Text>
          {error !== '' && <Text style={{ color: colors.red }} onPress={reload}>Tap to try again</Text>}
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title="Dashboard" back={false} />
      <ScrollView contentContainerStyle={{ padding: 24, gap: 12 }}>
        {monthId ? (
          <>
            <BackLink title={backTitle} onPress={goBack} />
            <Text style={{ fontSize: 22, fontWeight: 'bold' }}>{monthTitle(monthId)}</Text>
          </>
        ) : (
          <>
            <Text style={{ fontSize: 22, fontWeight: 'bold' }}>Manager Dashboard</Text>
            <Tabs
              options={['Week', 'Month', 'Year']}
              selected={period}
              onChange={setPeriod}
            />
          </>
        )}

        <Card>
          <View style={{ gap: 12 }}>
            <Stat label={`Total sales, ${rangeLabel}`} value={money(totals.total)} big />
            <View style={{ flexDirection: 'row', gap: 32 }}>
              <Stat label="Food" value={money(totals.food)} />
              <Stat label="Drinks" value={money(totals.drink)} />
            </View>
            <BarChart
              bars={salesChartBars}
              color="#2E7D32"
              formatValue={shortMoney}
              showValues={chartPeriod === 'Week'}
              labelEvery={chartPeriod === 'Month' ? 5 : 1}
              onBarPress={openBar}
            />
          </View>
        </Card>

        <Card>
          <View style={{ gap: 12 }}>
            <Stat label={`Incidents, ${rangeLabel}`} value={String(totals.incidents)} />
            <BarChart
              bars={incidentChartBars}
              showValues={chartPeriod !== 'Month'}
              labelEvery={chartPeriod === 'Month' ? 5 : 1}
              onBarPress={openBar}
            />
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}