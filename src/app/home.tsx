import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import Button from '../components/Button';
import Card from '../components/Card';
import LogoutButton from '../components/LogoutButton';
import Screen from '../components/Screen';
import { colors } from '../constants/colors';
import { shift } from '../constants/shift';
import { endShift, getLatestShift, getUser, startShift, type Shift } from '../constants/api';

// The supervisor's home screen. Start a shift, end it, and get to the three
// end-of-night jobs.
//
// The shift lives on the server now instead of in this screen. That is the
// whole point of the change - before, it was a variable in memory, so closing
// the app lost it and nobody else could see it. Now I ask the server what the
// shift is when the screen opens, so it survives a reload and the manager sees
// the same thing I do.

// Turns the server's date text into something readable, like "3:10 PM".
// The server sends dates as ISO strings ("2026-11-30T22:10:00.000Z"), so I have
// to make a Date out of it before I can format it.
function clockTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: 'numeric',
    hour12: true,
  });
}

// Same thing with the day on the front, for "Started on Sat, Nov 30, 3:10 PM".
function dayAndTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: true,
  });
}

export default function Home() {
  // The shift the server knows about. null means it has not answered yet, or
  // this person has never started one.
  const [current, setCurrent] = useState<Shift | null>(null);

  // Who is logged in, so the greeting uses their name instead of a hardcoded one.
  const [name, setName] = useState('');

  // true while I am waiting on the server, so the button can say "Working..."
  // instead of letting you tap it twice.
  const [busy, setBusy] = useState(true);

  const [error, setError] = useState('');

  // A shift is running if the server gave me one and it has no end time yet.
  // ended_at is the server's own flag for this, so I do not have to track it
  // myself - which is exactly what went wrong before.
  const running = current !== null && current.ended_at === null;

  // Keeps constants/shift.ts in step with the server.
  //
  // The other three screens call shiftLabel() from that file to show the shift
  // at the top. I did not want to rewrite all of them, so I just keep that
  // object pointing at the real times and their labels come out right.
  function syncSharedShift(s: Shift | null) {
    if (!s) return;
    shift.start = new Date(s.started_at);
    shift.end = s.ended_at ? new Date(s.ended_at) : null;
  }

  // Runs once when the screen opens. Asks two things: who am I, and is there a
  // shift open?
  useEffect(() => {
    async function load() {
      try {
        // The name comes off the device, not the server, so it shows up even
        // while the server is still answering.
        const user = await getUser();
        if (user) setName(user.name);

        // getLatestShift returns { shift: ... } because the shift can be null,
        // and a wrapped null reads better than an empty body.
        const { shift: latest } = await getLatestShift();
        setCurrent(latest);
        syncSharedShift(latest);
      } catch (e: any) {
        // Most likely the server is not running, or the token expired. Either
        // way I show it rather than leaving the card stuck on "Checking".
        setError(e.message);
      } finally {
        setBusy(false);
      }
    }
    load();
  }, []);

  // One button does both jobs, the same as before - it just talks to the server
  // now instead of setting a variable.
  async function toggleShift() {
    setError('');
    setBusy(true);
    try {
      // endShift and startShift both hand back the shift they just changed, so
      // I put that straight into state and the card updates itself.
      const updated = running ? await endShift() : await startShift();
      setCurrent(updated);
      syncSharedShift(updated);
    } catch (e: any) {
      // The server refuses a second open shift, so tapping Start twice lands
      // here instead of quietly making a mess in the database.
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  // Today's date for the greeting line. Built here inside the component, not at
  // the top of the file - up there it would be frozen at the moment the app
  // loaded and would never change again.
  const now = new Date();
  const dateString = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // What the status card says under the heading.
  let statusLine = 'No shift yet. Tap Start shift to begin.';
  if (busy && !current) statusLine = 'Checking with the server...';
  else if (running && current) statusLine = `Started on ${dayAndTime(current.started_at)}`;
  else if (current?.ended_at) statusLine = `Ended at ${clockTime(current.ended_at)}`;

  return (
    <Screen>
      <View style={{ flex: 1, padding: 24, gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Text style={{ fontSize: 22, fontWeight: 'bold' }}>
              {/* Falls back to a plain greeting while the name loads, so there is
                  never a blank "Hi,". */}
              {name ? `Hi, ${name}` : 'Hi'}
            </Text>
            <Text style={{ color: '#555' }}>{dateString}</Text>
          </View>
          {/* Home has no Header, so it gets its own Log out in the same spot. */}
          <LogoutButton />
        </View>

        <Card color={running ? colors.green : colors.field}>
          <Text style={{ fontWeight: 'bold', color: running ? '#2E7D32' : '#555' }}>
            {running ? 'Shift running' : 'Shift ended'}
          </Text>
          <Text style={{ color: running ? '#2E7D32' : '#555', fontSize: 12 }}>
            {statusLine}
          </Text>
        </Card>

        <Button
          title={busy ? 'Working...' : running ? 'End shift' : 'Start shift'}
          outline
          onPress={toggleShift}
          disabled={busy}
          // Off while a call is in flight. Without this you can tap End shift
          // twice and the second one comes back as an error for no reason.
        />

        {error !== '' && (
          <Text style={{ color: colors.red, fontSize: 12 }}>{error}</Text>
        )}

        <Text style={{ color: '#555', fontSize: 12, marginTop: 12 }}>
          End-of-night tasks
        </Text>

        {/* Incidents and appliance issues need the shift OPEN - the server
            attaches them to it and refuses them otherwise. So these stay off
            until a shift is running. */}
        <Button
          title="Report Incident"
          onPress={() => router.push('/report-incident')}
          disabled={!running}
        />
        <Button
          title="Report Appliance Issue"
          onPress={() => router.push('/appliance-issue')}
          disabled={!running}
        />

        {/* The sales report is the other way round - it needs the shift ENDED,
            because the figures cover the whole night. So this one is off while
            the shift is running, and also before there has been a shift at all. */}
        <Button
          title="Submit Sales Report"
          disabled={running || current === null}
          onPress={() => router.push('/salesReport')}
        />

        {/* TEMPORARY MANAGER DASHBOARD BUTTON MUST DELETE */}
        <Button title="Manager dashboard" outline onPress={() => router.push('/dashboard')} />
      </View>
    </Screen>
  );
}
