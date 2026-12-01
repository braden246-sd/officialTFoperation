import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../constants/colors';

// The root layout. Every screen in this folder renders inside it.
//
// The underscore in the filename is what makes this a layout instead of a
// screen. Expo Router treats every other file in src/app as a route, so
// "layout.tsx" without it would become a page at /layout and the app would
// still have no navigator.
//
// Nothing in here decides who sees what. Role routing happens on the login
// screen, which sends you to /home or /dashboard depending on your role (see
// landingFor in constants/api.ts). Every route stays reachable by anyone, which
// is deliberate - it lets one person walk through both the supervisor and the
// manager flow in a demo without logging out.
//
// That is a convenience, not a security control. The app gets handed out to
// staff and anyone who installs it can poke at it. The real stop is the server,
// which checks the role on every protected route and answers 403 if it is wrong.

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Gesture handler has to wrap the whole app, or swipe-back and anything
          else gesture-driven silently does nothing. */}

      <SafeAreaProvider>
        {/* Our Screen component uses SafeAreaView, which needs this provider
            above it. Without it the screens render but crash or ignore the
            notch, depending on the platform. */}

        <StatusBar style="dark" />
        {/* Dark text in the status bar, because the app background is cream. */}

        <Stack
          screenOptions={{
            headerShown: false,
            // Off on purpose. Our screens draw their own Header component with
            // a back arrow, so turning this on gives you two back buttons.

            contentStyle: { backgroundColor: colors.background },
            // Stops a white flash between screens on the cream background.
          }}
        />
        {/* Stack with no children picks up every file in src/app automatically.
            Adding a screen is just adding a file - there is no list here to keep
            in step, which is the whole point of file-based routing. */}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
