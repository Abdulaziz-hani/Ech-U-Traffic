import React from 'react';
import {View, Text, StyleSheet} from 'react-native';

interface CustomIconProps {
  name: string;
  size?: number;
  color?: string;
  focused?: boolean;
}

const CustomIcon: React.FC<CustomIconProps> = ({
  name,
  size = 24,
  color = '#000',
  focused = false,
}) => {
  const getIconText = () => {
    switch (name) {
      case 'camera':
        return '🚦';
      case 'feedback':
        return '💬';
      case 'emergency':
        return '🚨';
      case 'instructions':
        return '📋';
      case 'home':
        return '🏠';
      case 'music':
        return '🎧';
      default:
        return '•';
    }
  };

  return (
    <View style={[styles.container, {width: size, height: size}]}>
      <Text style={[styles.icon, {fontSize: size * 0.8, color}]}>
        {getIconText()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  icon: {
    textAlign: 'center',
  },
});

export default CustomIcon;
