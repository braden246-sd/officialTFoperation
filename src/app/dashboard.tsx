import {Text, View} from 'react-native';
import Header from '../components/Header';
import Screen from '../components/Screen';
import {sampleDays } from '../constants/sampleData';

export default function Dashboard() {
    const last = sampleDays[sampleDays.length - 1];
    return ( 
        <Screen>
            <Header title="Dashboard" />
            <View style= {{ flex: 1, padding: 24, gap: 12 }}>
                <Text style={{fontSize: 22, fontWeight: 'bold'}}> Manager dashboard </Text>
                <Text style={{color: '#555'}}> Sales and incidents will go here.</Text>
                <Text>{sampleDays.length} days of sample data</Text>
                <Text>Latest: {last.date}, total ${last.total}, {last.incidents} incidents</Text>
                </View>
        </Screen>

    );
}