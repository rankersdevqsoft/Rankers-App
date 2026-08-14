import React from 'react';

import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import { Text } from 'react-native';

import DashboardScreen from '../screens/DashboardScreen';

import PYQScreen from '../screens/PYQScreen';

import UserSidebarScreen from '../screens/UserSidebarScreen';

import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

const Tab = createBottomTabNavigator();

const BottomTabNavigator = () => {
  const { theme } = useTheme();

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor: theme.primary,

        tabBarInactiveTintColor: theme.textMuted,

        tabBarStyle: {
          height: 65,
          paddingBottom: 8,
          paddingTop: 8,
          backgroundColor: theme.card,
          borderTopWidth: 1,
          borderTopColor: theme.border,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,

          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Dashboard',

          tabBarIcon: ({ color }) => (
            <MaterialIcons name="home" size={24} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="PYQ"
        component={PYQScreen}
        options={{
          tabBarLabel: 'PYQ',

          tabBarIcon: ({ color }) => (
            <MaterialIcons name="library-books" size={24} color={color} />
          ),
        }}
      />

      <Tab.Screen
        name="Account"
        component={UserSidebarScreen}
        options={{
          tabBarLabel: 'Account',

          tabBarIcon: ({ color }) => (
            <MaterialIcons name="account-circle" size={24} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;
