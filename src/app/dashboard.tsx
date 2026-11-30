import {Text, View} from 'react-native';
import Header from '../components/Header';
import Screen from '../components/Screen';
import {sampleDays } from '../constants/sampleData';
import Tabs from '../components/Tabs';
import {useState} from 'react';

export default function Dashboard() {
    const last = sampleDays[sampleDays.length - 1];
    const [period, setPeriod] = useState('Week');
    return ( 
        <Screen>
            <Header title="Dashboard" />
            <View style= {{ flex: 1, padding: 24, gap: 12 }}>
                <Text style={{fontSize: 22, fontWeight: 'bold'}}> Manager dashboard </Text>
                <Tabs options={['Week', 'Month', 'Year']} selected={period} onChange={setPeriod}/>
                <Text style={{ color: '#555' }}>Showing: {period}</Text>
                </View>
        </Screen>

    );
}