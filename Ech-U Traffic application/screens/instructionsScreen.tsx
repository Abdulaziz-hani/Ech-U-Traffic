import React from 'react';
import {
  StyleSheet,
  View,
  Text,
  SafeAreaView,
  ScrollView,
  Platform,
} from 'react-native';
// import Navbar from '../components/navbar';

const InstructionsScreen: React.FC = () => {
  return (
    <SafeAreaView style={styles.container}>
      {/* <Navbar title="Instructions" /> */}

      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Header with gradient background */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <Text style={styles.title}>How to Use the App?</Text>
          </View>
          <View style={styles.headerDecoration} />
        </View>

        <View style={styles.sectionContainer}>
          {/* Camera Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.iconContainer}>
                <Text style={styles.sectionIcon}>📸</Text>
              </View>
              <Text style={styles.sectionTitle}>Camera Features</Text>
            </View>
            <View style={styles.pointContainer}>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Point your camera at traffic situations to get real-time AI
                  analysis
                </Text>
              </View>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Hold steady for best results and ensure good lighting
                  conditions
                </Text>
              </View>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  View instant traffic alerts and warnings on your screen
                </Text>
              </View>
            </View>
          </View>

          {/* Emergency Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.iconContainer}>
                <Text style={styles.sectionIcon}>🚨</Text>
              </View>
              <Text style={styles.sectionTitle}>Emergency Services</Text>
            </View>
            <View style={styles.pointContainer}>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Quickly report traffic incidents with one-tap emergency button
                </Text>
              </View>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Share your location and incident details with emergency
                  services
                </Text>
              </View>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Receive real-time updates about emergency response status
                </Text>
              </View>
            </View>
          </View>

          {/* Feedback Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.iconContainer}>
                <Text style={styles.sectionIcon}>💬</Text>
              </View>
              <Text style={styles.sectionTitle}>Feedback System</Text>
            </View>
            <View style={styles.pointContainer}>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Share your experience and suggestions through the feedback
                  form
                </Text>
              </View>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Help us improve the app by reporting any issues you encounter
                </Text>
              </View>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>
                  Get updates about new features and improvements
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 0,
  },
  header: {
    backgroundColor: '#2563eb',
    paddingTop: 32,
    paddingBottom: 40,
    paddingHorizontal: 20,
    marginBottom: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  headerContent: {
    zIndex: 1,
  },
  headerDecoration: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
    textAlign:'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#e2e8f0',
    lineHeight: 22,
  },
  sectionContainer: {
    paddingHorizontal: 20,
    gap: 16,
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    ...Platform.select({
      ios: {
        shadowColor: '#64748b',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sectionIcon: {
    fontSize: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    flex: 1,
  },
  pointContainer: {
    gap: 12,
  },
  pointItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingLeft: 8,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563eb',
    marginTop: 9,
    marginRight: 12,
    flexShrink: 0,
  },
  pointText: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 24,
    flex: 1,
  },
  footer: {
    marginTop: 32,
    marginBottom: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
});

export default InstructionsScreen;
