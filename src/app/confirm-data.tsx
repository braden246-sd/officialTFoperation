import { useState } from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Button from '../components/Button';
import Card from '../components/Card';
import Header from '../components/Header';
import Input from '../components/Input';
import Screen from '../components/Screen';
import { submitSales } from '../constants/api';

// TODO:
// - Show the real photo in the preview box
// - Fill the fields with the numbers read from the photo

// Turns whatever was typed into a plain number.
// People type "$12,345.67" out of habit, so I strip the dollar sign and the
// commas before handing it to the server, which only wants 12345.67.
function toNumber(text: string) {
  return Number(text.replace(/[$,\s]/g, ''));
}

export default function ConfirmData() {
  // One piece of state per box, so I can read what was typed when Confirm is
  // pressed. They start empty rather than with sample figures - the old
  // placeholder numbers did not add up, so the server would have rejected them.
  const [food, setFood] = useState('');
  const [drink, setDrink] = useState('');

  // The total fills itself in from food + drink. typedTotal is only set if
  // someone types over it - null means "use the worked-out one".
  //
  // Still editable on purpose: once the photo reading is built, the total will
  // come off the printed report, and checking it against food + drink is how a
  // misread digit gets caught.
  const [typedTotal, setTypedTotal] = useState<string | null>(null);

  // food + drink, as "1234.50". Blank until something is typed, and blank if
  // either box has something that isn't a number, so it never shows "NaN".
  const foodNum = food === '' ? 0 : toNumber(food);
  const drinkNum = drink === '' ? 0 : toNumber(drink);
  const autoTotal =
    (food === '' && drink === '') || !Number.isFinite(foodNum) || !Number.isFinite(drinkNum)
      ? ''
      : (foodNum + drinkNum).toFixed(2);

  const total = typedTotal ?? autoTotal;
  const totalIsAuto = typedTotal === null;

  function changeTotal(text: string) {
    // Clearing the box hands it back to the automatic total.
    setTypedTotal(text === '' ? null : text);
  }

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Does food + drink match the total? I work this out as they type so the
  // warning appears before they press anything.
  //
  // Only check once all three boxes have something in them, otherwise it shouts
  // at you for a half-filled form.
  const filledIn = food !== '' && drink !== '' && total !== '';
  const addsUp = Math.abs(toNumber(food) + toNumber(drink) - toNumber(total)) < 0.01;
  // Comparing with < 0.01 rather than === because these are decimal numbers, and
  // 12.10 + 0.20 does not come out exactly 12.30 in a computer. Anything inside
  // a cent counts as matching.
  const mismatch = filledIn && !addsUp;

  async function handleConfirm() {
    setError('');
    setSaving(true);
    try {
      await submitSales(toNumber(food), toNumber(drink), toNumber(total));
      router.dismissTo('/home');
    } catch (e: any) {
      // Whatever the server said, shown as it is. The likely ones:
      //   "End your shift before submitting the sales report" - shift still open
      //   "Food + drink must equal the total"                 - the maths
      //   "A sales report was already submitted for this shift"
      setError(e.message);
    } finally {
      setSaving(false);
      // finally runs whether it worked or not, so the button never stays stuck
      // on "Saving...".
    }
  }

  return (
    <Screen>
      <Header title="Check the numbers" />
      <View style={{ flex: 1, padding: 24, gap: 12 }}>
        <Text style={{ color: '#555', fontSize: 12 }}>
          Fix anything that looks wrong
        </Text>

        <Card>
          <View style={{ height: 100, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#555' }}>Report photo preview</Text>
          </View>
        </Card>

        <Input
          label="Food sales"
          placeholder="0.00"
          keyboardType="decimal-pad"
          // decimal-pad brings up the number keyboard on a phone, so nobody has
          // to hunt for the digits.
          value={food}
          onChangeText={setFood}
          // value plus onChangeText is what hands control of the box to the
          // state above. Without both, typing does nothing.
        />

        <Input
          label="Drink sales"
          placeholder="0.00"
          keyboardType="decimal-pad"
          value={drink}
          onChangeText={setDrink}
        />

        <Input
          label="Total"
          placeholder="0.00"
          keyboardType="decimal-pad"
          value={total}
          onChangeText={changeTotal}
        />
        {totalIsAuto && total !== '' && (
          <Text style={{ color: '#555', fontSize: 12, marginTop: -8 }}>
            Worked out from food + drink. Type over it to change it.
          </Text>
        )}

        {/* The warning that used to be fixed text under Drink sales. Now it
            only shows when the numbers actually disagree, and it disappears as
            soon as they are corrected. Icon plus words, never colour on its own,
            so it still reads for someone who is colour blind. */}
        {mismatch && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="warning-outline" size={14} color="#B45309" />
            <Text style={{ color: '#B45309', fontSize: 12 }}>
              Food and drink do not add up to the total
            </Text>
          </View>
        )}

        {/* Anything the server refused. */}
        {error !== '' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="alert-circle-outline" size={14} color={'#9B1C24'} />
            <Text style={{ color: '#9B1C24', fontSize: 12 }}>{error}</Text>
          </View>
        )}

        <Button
          title={saving ? 'Saving...' : 'Confirm and save'}
          onPress={handleConfirm}
          disabled={saving || !filledIn}
          // Off while saving, so a double tap cannot file the night twice, and
          // off until all three boxes have something in them.
          //
          // Not disabled when the numbers disagree, but the server will refuse
          // the save with "Food + drink must equal the total" - it doesn't
          // accept a report that doesn't add up. The warning above is there so
          // they can fix it before pressing.
        />
      </View>
    </Screen>
  );
}
