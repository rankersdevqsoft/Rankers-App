import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DashboardScreen from '../screens/DashboardScreen';
import PYQScreen from '../screens/PYQScreen';
import UserSidebarScreen from '../screens/UserSidebarScreen';
import { useTheme } from '../context/ThemeContext';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import { AnimatedPressable } from '../animations/AnimatedPressable';

const TAB_CONFIG = {
  Dashboard: {
    activeIcon: 'space-dashboard',
    inactiveIcon: 'space-dashboard',
    label: 'Dashboard',
  },
  PYQ: {
    activeIcon: 'menu-book',
    inactiveIcon: 'menu-book',
    label: 'PYQ',
  },
  Account: {
    activeIcon: 'person',
    inactiveIcon: 'person-outline',
    label: 'Account',
  },
};

const CustomTabBar = ({ state, descriptors, navigation }) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.tabBarWrapper,
        {
          bottom: Math.max(insets.bottom, 14),
        },
      ]}
    >
      <View
        style={[
          styles.floatingPill,
          {
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            borderColor: isDark
              ? 'rgba(255, 255, 255, 0.10)'
              : 'rgba(0, 0, 0, 0.06)',
            shadowColor: '#000',
            shadowOpacity: isDark ? 0.40 : 0.12,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name] || {
            activeIcon: 'circle',
            inactiveIcon: 'circle',
            label: route.name,
          };

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          const iconName = isFocused ? config.activeIcon : config.inactiveIcon;
          const activeColor = theme.primary;
          const inactiveColor = isDark ? '#64748B' : '#94A3B8';

          return (
            <AnimatedPressable
              key={route.key}
              scaleTo={0.92}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.tabItem}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={config.label}
            >
              <MaterialIcons
                name={iconName}
                size={23}
                color={isFocused ? activeColor : inactiveColor}
                style={styles.tabIcon}
              />

              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? activeColor : inactiveColor,
                    fontWeight: isFocused ? '700' : '500',
                  },
                ]}
              >
                {config.label}
              </Text>
            </AnimatedPressable>
          );
        })}
      </View>
    </View>
  );
};

const Tab = createBottomTabNavigator();

const renderCustomTabBar = (props) => <CustomTabBar {...props} />;

const BottomTabNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      tabBar={renderCustomTabBar}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="PYQ" component={PYQScreen} />
      <Tab.Screen name="Account" component={UserSidebarScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabBarWrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 100,
  },
  floatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: 62,
    borderRadius: 31,
    borderWidth: 1,
    elevation: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    paddingHorizontal: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabIcon: {
    marginBottom: 3,
  },
  tabLabel: {
    fontSize: 10.5,
    letterSpacing: 0.15,
  },
});

export default BottomTabNavigator;
