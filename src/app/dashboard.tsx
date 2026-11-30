import {Text, View} from 'react-native';
import Header from '../components/Header';
import Screen from '../components/Screen';

export default function Dashboard() {
    return ( 
        <Screen>
            <Header title="Dashboard" />
            <View style= {{ flex: 1, padding: 24, gap: 12 }}>
                <Text style={{fontSize: 22, fontWeight: 'bold'}}> Manager dashboard </Text>
                <Text style={{color: '#555'}}> Sales and incidents will go here.</Text>
                </View>
        </Screen>

    );
}