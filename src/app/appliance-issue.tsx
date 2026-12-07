import { useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import Button from '../components/Button';
import Header from '../components/Header';
import Screen from '../components/Screen';
import { Ionicons } from '@expo/vector-icons';
import Input from '@/components/Input';
import { shiftLabel } from '../constants/shift';
import { submitApplianceIssue } from '../constants/api';

export default function applianceIssue() {
    const [appliance, setAppliance] = useState('');
    const [description, setDescription] = useState('');

    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    async function handleSubmit() {
        setError('');
        setSaving(true);
        try {
            await submitApplianceIssue(appliance, description);
            // I do not send a status. The database sets it to 'open' by itself,
            // which is right for every new fault - a manager marks it fixed later.
            router.dismissTo('/report');
        } catch (e: any) {
            // Most likely "Start a shift before reporting an appliance issue",
            // which means the shift was already ended.
            setError(e.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <Screen>
            <Header title="Report appliance issue" />
            <View style={{ flex: 1, padding: 24, gap: 12 }}>
                <Text style={{ color: '#555', fontSize: 12 }}>
                    {shiftLabel()}
                </Text>

                <Input
                    label="Appliance"
                    placeholder="Which appliance is having an issue?"
                    value={appliance}
                    onChangeText={setAppliance}
                />

                <Input
                    label="Description"
                    placeholder="Describe the issue in detail"
                    multiline
                    value={description}
                    onChangeText={setDescription}
                />

                {error !== '' && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Ionicons name="alert-circle-outline" size={14} color="#9B1C24" />
                        <Text style={{ color: '#9B1C24', fontSize: 12 }}>{error}</Text>
                    </View>
                )}

                <Button
                    title={saving ? 'Submitting...' : 'Submit appliance issue report'}
                    onPress={handleSubmit}
                    disabled={saving || appliance.trim() === ''}
                    // The appliance name is the only required field - without
                    // knowing which machine broke, the record is useless. The
                    // description can be empty.
                />
            </View>
        </Screen>
    );
}
