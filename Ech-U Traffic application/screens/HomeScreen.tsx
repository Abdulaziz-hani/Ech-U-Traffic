import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import CustomIcon from '../components/CustomIcon';
import {TabParamList} from '../tabs/MainTabs';
import {BottomTabNavigationProp} from '@react-navigation/bottom-tabs';

type HomeScreenNavigationProp = BottomTabNavigationProp<TabParamList>;

interface WidgetData {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  bgColor: string;
  screen: keyof TabParamList;
}

const widgets: WidgetData[] = [
  {
    id: '1',
    title: 'Camera',
    subtitle: 'Capture moments',
    icon: 'camera',
    color: '#2196F3',
    bgColor: '#E3F2FD',
    screen: 'Camera',
  },
  {
    id: '2',
    title: 'Emergency',
    subtitle: 'Quick help',
    icon: 'emergency',
    color: '#F44336',
    bgColor: '#FFEBEE',
    screen: 'Emergency',
  },
  {
    id: '3',
    title: 'Instructions',
    subtitle: 'Learn how to use',
    icon: 'instructions',
    color: '#4CAF50',
    bgColor: '#E8F5E8',
    screen: 'Instructions',
  },
  {
    id: '4',
    title: 'Feedback',
    subtitle: 'Share your thoughts',
    icon: 'feedback',
    color: '#FF9800',
    bgColor: '#FFF3E0',
    screen: 'Feedback',
  },
];

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const screenWidth = Dimensions.get('window').width;

  const handleWidgetPress = (screen: keyof TabParamList) => {
    navigation.navigate(screen);
  };

  const renderWidget = (widget: WidgetData) => (
    <TouchableOpacity
      key={widget.id}
      style={[styles.widget, {backgroundColor: widget.bgColor}]}
      onPress={() => handleWidgetPress(widget.screen)}
      activeOpacity={0.7}>
      <View style={[styles.iconContainer, {backgroundColor: widget.color}]}>
        <CustomIcon
          name={widget.icon}
          size={24}
          color="#ffffff"
          focused={false}
        />
      </View>
      <Text style={styles.widgetTitle}>{widget.title}</Text>
      <Text style={styles.widgetSubtitle}>{widget.subtitle}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>Welcome Back!</Text>
        <Text style={styles.subtitleText}>
          What would you like to do today?
        </Text>
      </View>

      <View style={styles.widgetsContainer}>{widgets.map(renderWidget)}</View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    paddingTop: 40,
    backgroundColor: '#ffffff',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '400',
    textAlign: 'center',
  },
  widgetsContainer: {
    padding: 20,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  widget: {
    width: '48%',
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  widgetTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
  },
  widgetSubtitle: {
    fontSize: 12,
    color: '#7f8c8d',
    textAlign: 'center',
  },
  quickActionsContainer: {
    padding: 20,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickAction: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  quickActionText: {
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '600',
    color: '#2c3e50',
  },
});

export default HomeScreen;
