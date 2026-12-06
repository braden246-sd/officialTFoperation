import { useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import Card from '../../components/Card';
import Header from '../../components/Header';
import Screen from '../../components/Screen';
import Tabs from '../../components/Tabs';
import { colors } from '../../constants/colors';
import { getApplianceIssues, setApplianceStatus, type ApplianceIssue } from '../../constants/api';
import { useFocusData } from '../../hooks/useFocusData';

// Appliances tab: broken equipment supervisors have reported. Open faults
// first, and a manager can mark one fixed (or reopen it if it broke again).

// Always fetch everything and filter here, so switching Open / All is instant
// and the counts on the toggle are right.
const fetchAll = () => getApplianceIssues(false);

function when(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export default function Appliances() {
  const { data, loading, error, reload, setData } = useFocusData(fetchAll);
  const [filter, setFilter] = useState('Open');
  const [saving, setSaving] = useState<string | null>(null); // id being updated
  const [saveError, setSaveError] = useState('');

  const all = data ?? [];
  const open = all.filter((a) => a.status === 'open');
  // Open ones on top, then fixed, each newest first (the server's order).
  const shown = filter === 'Open' ? open : [...open, ...all.filter((a) => a.status === 'fixed')];

  async function toggle(issue: ApplianceIssue) {
    setSaving(issue.id);
    setSaveError('');
    try {
      const updated = await setApplianceStatus(issue.id, issue.status === 'open' ? 'fixed' : 'open');
      // Swap the changed row in place instead of reloading the whole list.
      // The PATCH reply has no reported_by, so keep the one we already had.
      setData((prev) =>
        (prev ?? []).map((a) =>
          a.id === updated.id ? { ...a, ...updated, reported_by: a.reported_by } : a
        )
      );
    } catch (e: any) {
      setSaveError(e.message);
    } finally {
      setSaving(null);
    }
  }

  return (
    <Screen>
      <Header title="Appliances" back={false} />
      <FlatList
        data={shown}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24, gap: 12 }}
        refreshControl={<RefreshControl refreshing={loading && data !== null} onRefresh={reload} />}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Tabs
              options={['Open', 'All']}
              selected={filter}
              onChange={setFilter}
            />
            {error !== '' && <Text style={{ color: colors.red }}>{error}</Text>}
            {saveError !== '' && <Text style={{ color: colors.red }}>{saveError}</Text>}
          </View>
        }
        ListEmptyComponent={
          <Text style={{ color: '#555' }}>
            {loading
              ? 'Loading...'
              : error
                ? ''
                : filter === 'Open'
                  ? 'Nothing broken right now.'
                  : 'No appliance issues reported yet.'}
          </Text>
        }
        renderItem={({ item }) => (
          <ApplianceCard issue={item} busy={saving === item.id} onToggle={() => toggle(item)} />
        )}
      />
    </Screen>
  );
}

function ApplianceCard({
  issue,
  busy,
  onToggle,
}: {
  issue: ApplianceIssue;
  busy: boolean;
  onToggle: () => void;
}) {
  const isOpen = issue.status === 'open';
  return (
    <Card>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: 'bold', flexShrink: 1 }}>{issue.appliance}</Text>
          <Text style={{ color: isOpen ? colors.red : '#2E7D32', fontSize: 12, fontWeight: 'bold' }}>
            {isOpen ? 'OPEN' : 'FIXED'}
          </Text>
        </View>
        {issue.description ? <Text style={{ color: '#555' }}>{issue.description}</Text> : null}
        <Text style={{ color: '#555', fontSize: 12 }}>
          Reported {when(issue.created_at)}
          {issue.reported_by ? ` by ${issue.reported_by}` : ''}
          {issue.resolved_at ? ` · fixed ${when(issue.resolved_at)}` : ''}
        </Text>

        <TouchableOpacity
          onPress={onToggle}
          disabled={busy}
          style={{
            alignSelf: 'flex-start',
            marginTop: 4,
            paddingVertical: 8,
            paddingHorizontal: 12,
            borderRadius: 8,
            borderWidth: 1,
            borderColor: isOpen ? colors.red : colors.border,
            backgroundColor: isOpen ? colors.red : colors.field,
            opacity: busy ? 0.5 : 1,
          }}
        >
          <Text style={{ color: isOpen ? 'white' : 'black', fontWeight: 'bold', fontSize: 13 }}>
            {busy ? 'Saving...' : isOpen ? 'Mark fixed' : 'Reopen'}
          </Text>
        </TouchableOpacity>
      </View>
    </Card>
  );
}
