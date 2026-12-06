import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import Button from '../components/Button';
import { shiftLabel } from '../constants/shift';
import Header from '../components/Header';
import Screen from '../components/Screen';
import { Ionicons } from '@expo/vector-icons';
import Input from '@/components/Input';
import { submitIncident } from '../constants/api';

export default function ReportIncident() {
    // One piece of state per box so I can read them back when Submit is pressed.
    const [description, setDescription] = useState('');
    const [location, setLocation] = useState('');
    const [people, setPeople] = useState('');

    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    async function handleSubmit() {
        setError('');
        setSaving(true);
        try {
            await submitIncident(description, location, people);
            // The server works out which shift this belongs to by itself, from
            // who is logged in. I do not send a shift id - the app should not be
            // trusted to pick one.
            router.dismissTo('/report');
        } catch (e: any) {
            // The one to expect is "Start a shift before reporting an incident",
            // which happens if the shift was already ended. Incidents need the
            // shift open; the sales report needs it ended.
            setError(e.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <Screen>
            <Header title="Report incident" />
            <View style={{ flex: 1, padding: 24, gap: 12 }}>
                <Text style={{ color: '#555', fontSize: 12 }}>
                    {shiftLabel()}
                </Text>

                <Input
                    label="Description"
                    placeholder="Describe the incident in detail"
                    multiline
                    value={description}
                    onChangeText={setDescription}
                />

                <Input
                    label="Location"
                    placeholder="Where did the incident occur?"
                    value={location}
                    onChangeText={setLocation}
                />

                <Input
                    label="People involved"
                    placeholder="Who was involved in the incident?"
                    value={people}
                    onChangeText={setPeople}
                />

                {/* Anything the server refused, in its own words. */}
                {error !== '' && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="alert-circle-outline" size={14} color="#9B1C24" />
                        <Text style={{ color: '#9B1C24', fontSize: 12 }}>{error}</Text>
                    </View>
                )}

                <Button
                    title={saving ? 'Submitting...' : 'Submit incident report'}
                    onPress={handleSubmit}
                    disabled={saving || description.trim() === ''}
                    // Description is the only field the server insists on, so the
                    // button stays off until there is one. Location and people are
                    // optional - sometimes nobody knows.
                />
            </View>
        </Screen>
    );
}
