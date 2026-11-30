import { Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../constants/colors';

//options is the list of labels, selected is the one that's highlighted, and onChange is what runs when you tap one.
//options.map(...) makes one button for each label. flex: 1 makes them equal width.
//active ? red : plain colors the selected tab red and leaves the others cream. It's the same

export default function Tabs({ options, selected, onChange }: any) {
    return (
        <View style={{ flexDirection: 'row', gap: 8 }}>
            {options.map((option: string) => {
                const active = option === selected;
                return (
                    <TouchableOpacity key={option} onPress={() => onChange(option)}
                        style={{
                            flex: 1,
                            padding: 10,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: active ? colors.red : colors.border,
                            backgroundColor: active ? colors.red : colors.field,
                            alignItems: 'center',
                        }}>
                        <Text style={{ fontWeight: 'bold', color: active ? 'white' : 'black' }}>
                            {option}
                        </Text>
                    </TouchableOpacity>
                );
            })}

        </View>
    );
}