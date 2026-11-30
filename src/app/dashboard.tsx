import { useState } from 'react';
import { Text, View } from 'react-native';
import Card from '../components/Card';
import Header from '../components/Header';
import Screen from '../components/Screen';
import Stat from '../components/Stat';
import Tabs from '../components/Tabs';
import { sampleDays } from '../constants/sampleData';
import { lastDays, money, sumDays } from '../constants/stats';

export default function Dashboard() {
  const [period, setPeriod] = useState('Week');

  const days = lastDays(sampleDays, period);
  const totals = sumDays(days);

  return (
    <Screen>
      <Header title="Dashboard" />
      <View style={{ flex: 1, padding: 24, gap: 12 }}>
        <Text style={{ fontSize: 22, fontWeight: 'bold' }}>Manager Dashboard</Text>

        <Tabs
          options={['Week', 'Month', 'Year']}
          selected={period}
          onChange={setPeriod}
        />

        <Card>
          <View style={{ gap: 12 }}>
            <Stat label={`Total sales, last ${days.length} days`} value={money(totals.total)} big />
            <View style={{ flexDirection: 'row', gap: 32 }}>
              <Stat label="Food" value={money(totals.food)} />
              <Stat label="Drinks" value={money(totals.drink)} />
            </View>
          </View>
        </Card>
      </View>
    </Screen>
  );
}