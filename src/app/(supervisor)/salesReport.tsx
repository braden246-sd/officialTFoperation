import { Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Header from '../../components/Header';
import Screen from '../../components/Screen';
import { Ionicons } from '@expo/vector-icons';
import { shiftLabel } from '../../constants/shift';
import { useLatestShift } from '../../hooks/useLatestShift';


// TODO:
// - Open the real camera to take a photo of the sales report
// - "Upload from photos" should open the photo library
// - Read the numbers from the photo (OCR)
// - "Enter manually" should go to a blank form instead of sample data

export default function SalesReport() {
  // The sales report needs the shift ENDED, because the figures cover the whole
  // night (the server answers 409 otherwise). Now that this is a tab you can
  // open any time, the screen has to check that itself.
  const { ended, loading } = useLatestShift();
  const ready = ended;

  function open() {
    if (ready) router.push('/confirm-data');
  }

  return (
    <Screen>
      <Header title="Sales report" back={false} />
      <View style={{ flex: 1, paddingHorizontal: 24, gap: 12 }}>
        {ready && (
          <Text style={{ color: '#555', fontSize: 12 }}>
            {shiftLabel()}
          </Text>
        )}

        {!loading && !ready && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="information-circle-outline" size={16} color="#555" />
            <Text style={{ color: '#555', fontSize: 13, flexShrink: 1 }}>
              End your shift on the Shift tab before submitting the night's sales.
            </Text>
          </View>
        )}

        <TouchableOpacity onPress={open} disabled={!ready} style={{ opacity: ready ? 1 : 0.4 }}>
          <Card dashed>
            <View style={{ height: 200, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Ionicons name="camera-outline" size={40} color="#555" />
            <Text style={{ fontWeight: 'bold', textAlign: 'center' }}>
                Take photo of end of day sales report
              </Text>
            </View>
          </Card>
        </TouchableOpacity>

        <Button title="Upload from photos" outline onPress={open} disabled={!ready} />

        <Text style={{ textAlign: 'center', color: '#555' }}>or</Text>

        <Button title="Enter manually" outline onPress={open} disabled={!ready} />
      </View>
    </Screen>
  );
}
