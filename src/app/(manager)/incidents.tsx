import { FlatList, RefreshControl, Text, View } from 'react-native';
import Card from '../../components/Card';
import Header from '../../components/Header';
import Screen from '../../components/Screen';
import { colors } from '../../constants/colors';
import { getIncidents, type Incident } from '../../constants/api';
import { useFocusData } from '../../hooks/useFocusData';

// Incidents tab: every incident supervisors have reported, newest first.
// Real data from the server (unlike the dashboard charts, which are still
// sample data). Pull down to refresh.

const SEVERITY_COLORS = {
  low: '#555',
  medium: '#B45309',
  high: colors.red,
};

// "Sat, Dec 5, 9:40 PM"
function when(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: true,
  });
}

export default function Incidents() {
  const { data, loading, error, reload } = useFocusData(getIncidents);

  return (
    <Screen>
      <Header title="Incidents" back={false} />
      <FlatList
        data={data ?? []}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading && data !== null} onRefresh={reload} />}
        ListHeaderComponent={
          error !== '' ? <Text style={{ color: colors.red }}>{error}</Text> : undefined
        }
        ListEmptyComponent={
          <Text style={{ color: '#555' }}>
            {loading ? 'Loading...' : error ? '' : 'No incidents reported yet.'}
          </Text>
        }
        renderItem={({ item }) => <IncidentCard incident={item} />}
      />
    </Screen>
  );
}

function IncidentCard({ incident }: { incident: Incident }) {
  return (
    <Card>
      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: '#555', fontSize: 12 }}>{when(incident.created_at)}</Text>
          <Text
            style={{
              color: SEVERITY_COLORS[incident.severity],
              fontSize: 12,
              fontWeight: 'bold',
              textTransform: 'uppercase',
            }}
          >
            {incident.severity}
          </Text>
        </View>
        <Text style={{ fontWeight: 'bold' }}>{incident.description}</Text>
        {incident.location ? <Detail label="Where" value={incident.location} /> : null}
        {incident.people_involved ? <Detail label="Who" value={incident.people_involved} /> : null}
        {incident.reported_by ? <Detail label="Reported by" value={incident.reported_by} /> : null}
      </View>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <Text style={{ fontSize: 13 }}>
      <Text style={{ color: '#555' }}>{label}: </Text>
      {value}
    </Text>
  );
}
