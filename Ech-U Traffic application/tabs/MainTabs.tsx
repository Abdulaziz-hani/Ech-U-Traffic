import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {View, StyleSheet} from 'react-native';
import CustomIcon from '../components/CustomIcon';
import CameraScreen from '../screens/cameraScreen';
import FeedbackScreen from '../screens/feedbackScreen';
import EmergencyScreen from '../screens/emergencyScreen';
import InstructionsScreen from '../screens/instructionsScreen';
import HomeScreen from '../screens/HomeScreen';

export type TabParamList = {
  Camera: undefined;
  Emergency: undefined;
  Home: undefined;
  Instructions: undefined;
  Feedback: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

const MainTabs: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#2196F3',
        tabBarInactiveTintColor: '#9e9e9e',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopWidth: 0,
          height: 70,
          paddingBottom: 10,
          paddingTop: 10,
          shadowColor: '#000',
          shadowOffset: {width: 0, height: -2},
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarItemStyle: {
          paddingVertical: 5,
        },
        headerStyle: {
          backgroundColor: '#ffffff',
          shadowColor: '#000',
          shadowOffset: {width: 0, height: 2},
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 5,
        },
        headerTitleStyle: {
          fontSize: 18,
          fontWeight: 'bold',
          color: '#2c3e50',
        },
      }}>
      <Tab.Screen
        name="Camera"
        component={CameraScreen}
        options={{
          title: 'Camera',
          tabBarIcon: ({color, size, focused}) => (
            <View
              style={[
                styles.tabIconContainer,
                focused && styles.activeTabIcon,
              ]}>
              <CustomIcon
                name="camera"
                size={focused ? 26 : 24}
                color={color}
                focused={focused}
              />
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="Emergency"
        component={EmergencyScreen}
        options={{
          title: 'Emergency',
          tabBarIcon: ({color, size, focused}) => (
            <View
              style={[
                styles.tabIconContainer,
                focused && styles.activeTabIcon,
              ]}>
              <CustomIcon
                name="emergency"
                size={focused ? 26 : 24}
                color={color}
                focused={focused}
              />
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({color, size, focused}) => (
            <View
              style={[
                styles.homeIconContainer,
                focused && styles.activeHomeIcon,
              ]}>
              <CustomIcon
                name="home"
                size={focused ? 32 : 30}
                color={focused ? '#ffffff' : color}
                focused={focused}
              />
            </View>
          ),
        }}
      />


      <Tab.Screen
        name="Instructions"
        component={InstructionsScreen}
        options={{
          title: 'Instructions',
          tabBarIcon: ({color, size, focused}) => (
            <View
              style={[
                styles.tabIconContainer,
                focused && styles.activeTabIcon,
              ]}>
              <CustomIcon
                name="instructions"
                size={focused ? 26 : 24}
                color={color}
                focused={focused}
              />
            </View>
          ),
        }}
      />

      <Tab.Screen
        name="Feedback"
        component={FeedbackScreen}
        options={{
          title: 'Feedback',
          tabBarIcon: ({color, size, focused}) => (
            <View
              style={[
                styles.tabIconContainer,
                focused && styles.activeTabIcon,
              ]}>
              <CustomIcon
                name="feedback"
                size={focused ? 26 : 24}
                color={color}
                focused={focused}
              />
            </View>
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  tabIconContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  activeTabIcon: {
    backgroundColor: '#E3F2FD',
    transform: [{scale: 1.1}],
  },
  homeIconContainer: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 25,
    backgroundColor: '#f0f0f0',
    marginBottom: 8,
  },
  activeHomeIcon: {
    backgroundColor: '#2196F3',
    transform: [{scale: 1.1}],
    shadowColor: '#2196F3',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default MainTabs;
