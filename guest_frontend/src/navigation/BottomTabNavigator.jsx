import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { ROUTES } from '../constants/routes';
import HomeStack from './HomeStack';
import SpacesStack from './SpacesStack';
import ProfileStack from './ProfileStack';
import BottomTabBar from './BottomTabBar';
const Tab = createBottomTabNavigator();

// Extract tabBar render function to avoid nested component warning
const renderTabBar = props => <BottomTabBar {...props} />;
const BottomTabNavigator = () => {
  return <Tab.Navigator screenOptions={{
    headerShown: false,
    tabBarStyle: {
      position: 'absolute',
      backgroundColor: 'transparent',
      borderTopWidth: 0,
      elevation: 0,
      shadowOpacity: 0
    },
    tabBarBackground: () => null
  }} tabBar={renderTabBar}>
      <Tab.Screen name={ROUTES.HOME_STACK} component={HomeStack} options={{
      title: 'Home'
    }} />
      <Tab.Screen name={ROUTES.SPACES_STACK} component={SpacesStack} options={{
      title: 'Spaces'
    }} />
      <Tab.Screen name={ROUTES.PROFILE_STACK} component={ProfileStack} options={{
      title: 'Profile'
    }} />
    </Tab.Navigator>;
};
export default BottomTabNavigator;
