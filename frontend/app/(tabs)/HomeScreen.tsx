import React from 'react';
import { SafeAreaView, View, Text, TextInput, Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { FontAwesome } from '@expo/vector-icons';

export interface HistoryItem {
  id: number;
  title: string;
  timeRange: string;
  duration: string;
}

interface HistoryProps {
  items: HistoryItem[];
}

const History: React.FC<HistoryProps> = ({ items }) => {
  return (
    <View>
      <Text className="text-black text-lg font-bold text-center mb-2">History</Text>
      {items.map((item, index) => (
        <View key={item.id}>
          <Pressable className="hover:bg-gray-100 p-2">
            <View className="flex flex-row justify-between items-center">
              <View>
                <Text className="text-sm font-semibold text-black">{item.title}</Text>
                <Text className="text-xs text-gray-500">{item.timeRange}</Text>
              </View>
              <Text className="text-xl font-bold text-black">{item.duration}</Text>
            </View>
          </Pressable>
          {index !== items.length - 1 && <View className="border-t border-gray-200 my-2" />}
        </View>
      ))}
    </View>
  );
};

const historyItems: HistoryItem[] = [
  { id: 1, title: 'Bus 25B', timeRange: '14:10 - 14:42', duration: '32 min' },
  { id: 2, title: 'Bus 16', timeRange: '12:30 - 13:02', duration: '32 min' },
  { id: 3, title: 'Train DART', timeRange: '13:05 - 13:35', duration: '30 min' },
  { id: 4, title: 'Luas Red', timeRange: '11:15 - 11:45', duration: '30 min' }
];

const HomeScreen: React.FC = () => {
  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar style="dark" />
      <View className="md:hidden flex-1">
        <View className="mt-3 flex justify-center items-center">
          <View className="relative rounded-full p-2 bg-white shadow-lg w-11/12 flex flex-row items-center border border-gray-300">
            <FontAwesome name="search" size={20} color="black" style={{ position: 'absolute', left: 16 }} />
            <TextInput
              className="flex-1 pl-10 pr-4 py-2 text-black outline-none"
              placeholder="Search"
              placeholderTextColor="gray"
            />
          </View>
        </View>
        <View className="absolute bottom-0 w-full bg-white rounded-t-lg shadow-lg p-4 border-t border-gray-300">
          <History items={historyItems} />
        </View>
      </View>
      <View className="hidden md:flex flex-1 flex-row">
        <View className="flex-1 flex items-start justify-start p-4">
          <View className="w-1/2">
            <View className="relative rounded-full p-2 bg-white shadow-lg flex flex-row items-center border border-gray-300">
              <FontAwesome name="search" size={20} color="black" style={{ position: 'absolute', left: 16 }} />
              <TextInput
                className="flex-1 pl-10 pr-4 py-2 text-black outline-none"
                placeholder="Search"
                placeholderTextColor="gray"
              />
            </View>
          </View>
        </View>
        <View className="w-1/3 bg-white border-l border-gray-300 p-4">
          <History items={historyItems} />
        </View>
      </View>
    </SafeAreaView>
  );
};

export default HomeScreen;
