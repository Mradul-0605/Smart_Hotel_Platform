import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SpacesScreen from '../features/spaces/screens/SpacesScreen';
import SpaceDetailScreen from '../features/spaces/screens/SpaceDetailScreen';
const Stack = createNativeStackNavigator();
const SpacesStack = () => {
  return <Stack.Navigator screenOptions={{
    headerShown: false
  }}>
      <Stack.Screen name="SpacesScreen" component={SpacesScreen} />
      <Stack.Screen name="SpaceDetailScreen" component={SpaceDetailScreen} />
    </Stack.Navigator>;
};
export default SpacesStack;
