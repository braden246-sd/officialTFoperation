import { ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from './Card';
import Stat from './Stat';
import { colors } from '../constants/colors';
import { DayData } from '../constants/sampleData';
import { money } from '../constants/stats';

// Everything that happened on one night: the sales, each incident, and any
// appliance faults. Opened by tapping a day's bar on the dashboard.

// Kept dark enough to read on the cream cards. Low is plain grey on purpose,
// so the eye goes to the serious ones first.
const SEVERITY_COLORS = {
  low: '#555',
  medium: '#B45309', // amber, same as the warning on the confirm-data screen
  high: colors.red,
};

export default function DayDetails({ day }: { day: DayData }) {
  return (
    <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
      {/* Sales */}
      <Card>
        <View style={{ gap: 12 }}>
          <Stat label="Total sales" value={money(day.total)} big />
          <View style={{ flexDirection: 'row', gap: 32 }}>
            <Stat label="Food" value={money(day.food)} />
            <Stat label="Drinks" value={money(day.drink)} />
          </View>
        </View>
      </Card>

      {/* Incidents */}
      <SectionTitle icon="alert-circle-outline" title={`Incidents (${day.incidentList.length})`} />
      {day.incidentList.length === 0 ? (
        <EmptyLine text="No incidents reported." />
      ) : (
        day.incidentList.map((inc) => (
          <Card key={inc.id}>
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#555', fontSize: 12 }}>{inc.time}</Text>
                {/* Severity in words, not just colour, so it reads for everyone. */}
                <Text
                  style={{
                    color: SEVERITY_COLORS[inc.severity],
                    fontSize: 12,
                    fontWeight: 'bold',
                    textTransform: 'uppercase',
                  }}
                >
                  {inc.severity}
                </Text>
              </View>
              <Text style={{ fontWeight: 'bold' }}>{inc.description}</Text>
              {inc.location && <Detail label="Where" value={inc.location} />}
              {inc.people_involved && <Detail label="Who" value={inc.people_involved} />}
            </View>
          </Card>
        ))
      )}

      {/* Appliance issues */}
      <SectionTitle
        icon="construct-outline"
        title={`Appliance issues (${day.applianceIssues.length})`}
      />
      {day.applianceIssues.length === 0 ? (
        <EmptyLine text="No appliance issues reported." />
      ) : (
        day.applianceIssues.map((issue) => (
          <Card key={issue.id}>
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: 'bold' }}>{issue.appliance}</Text>
                <Text
                  style={{
                    color: issue.status === 'open' ? colors.red : '#2E7D32',
                    fontSize: 12,
                    fontWeight: 'bold',
                  }}
                >
                  {issue.status === 'open' ? 'OPEN' : 'FIXED'}
                </Text>
              </View>
              <Text style={{ color: '#555' }}>{issue.description}</Text>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

function SectionTitle({ icon, title }: { icon: any; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
      <Ionicons name={icon} size={18} color="black" />
      <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{title}</Text>
    </View>
  );
}

function EmptyLine({ text }: { text: string }) {
  return <Text style={{ color: '#555' }}>{text}</Text>;
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <Text style={{ fontSize: 13 }}>
      <Text style={{ color: '#555' }}>{label}: </Text>
      {value}
    </Text>
  );
}
