import React, {useState, useEffect} from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Platform,
  Linking,
  ActivityIndicator,
  KeyboardAvoidingView,
  PermissionsAndroid,
  ScrollView,
  Modal,
  FlatList,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Geolocation, {
  GeoPosition,
  GeoError,
} from 'react-native-geolocation-service';

interface EmergencyContact {
  id: string;
  name: string;
  phoneNumber: string;
  isPrimary: boolean;
}

const EmergencyScreen: React.FC = () => {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState<boolean>(false);

  // Modal states
  const [isAddContactModalVisible, setIsAddContactModalVisible] =
    useState<boolean>(false);
  const [isContactListModalVisible, setIsContactListModalVisible] =
    useState<boolean>(false);
  const [editingContact, setEditingContact] = useState<EmergencyContact | null>(
    null,
  );
  const [selectedContactId, setSelectedContactId] = useState<string | null>(
    null,
  );

  // Form states
  const [contactName, setContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');

  // Load saved contacts from storage
  useEffect(() => {
    const loadContacts = async () => {
      try {
        const savedContacts = await AsyncStorage.getItem('emergency_contacts');
        if (savedContacts) {
          const contactsArray = JSON.parse(savedContacts);
          setContacts(contactsArray);

          // Set primary contact as selected by default
          const primaryContact = contactsArray.find(
            (c: EmergencyContact) => c.isPrimary,
          );
          if (primaryContact) {
            setSelectedContactId(primaryContact.id);
          }
        }
      } catch (error) {
        console.error('Error loading contacts:', error);
      }
    };

    loadContacts();
  }, []);

  const saveContacts = async (contactsArray: EmergencyContact[]) => {
    try {
      await AsyncStorage.setItem(
        'emergency_contacts',
        JSON.stringify(contactsArray),
      );
      setContacts(contactsArray);
    } catch (error) {
      console.error('Error saving contacts:', error);
      Alert.alert('Error', 'Failed to save contacts. Please try again.');
    }
  };

  const generateId = () => {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  };

  const resetForm = () => {
    setContactName('');
    setContactPhone('');
    setEditingContact(null);
  };

  const openAddContactModal = () => {
    resetForm();
    setIsAddContactModalVisible(true);
  };

  const openEditContactModal = (contact: EmergencyContact) => {
    setEditingContact(contact);
    setContactName(contact.name);
    setContactPhone(contact.phoneNumber);
    setIsAddContactModalVisible(true);
  };

  const validateContactForm = () => {
    if (!contactName.trim()) {
      Alert.alert('Error', 'Please enter a contact name');
      return false;
    }

    if (!contactPhone.trim()) {
      Alert.alert('Error', 'Please enter a phone number');
      return false;
    }

    const cleanNumber = contactPhone.replace(/\D/g, '');
    if (cleanNumber.length < 10) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return false;
    }

    return true;
  };

  const saveContact = async () => {
    if (!validateContactForm()) return;

    setIsLoading(true);

    try {
      const cleanNumber = contactPhone.replace(/\D/g, '');

      if (editingContact) {
        // Update existing contact
        const updatedContacts = contacts.map(contact =>
          contact.id === editingContact.id
            ? {...contact, name: contactName.trim(), phoneNumber: cleanNumber}
            : contact,
        );
        await saveContacts(updatedContacts);
        Alert.alert('Success', 'Contact updated successfully');
      } else {
        // Add new contact
        const newContact: EmergencyContact = {
          id: generateId(),
          name: contactName.trim(),
          phoneNumber: cleanNumber,
          isPrimary: contacts.length === 0, // First contact is primary
        };

        const updatedContacts = [...contacts, newContact];
        await saveContacts(updatedContacts);

        // Select the new contact if it's the first one
        if (contacts.length === 0) {
          setSelectedContactId(newContact.id);
        }

        Alert.alert('Success', 'Contact added successfully');
      }

      setIsAddContactModalVisible(false);
      resetForm();
    } catch (error) {
      console.error('Error saving contact:', error);
      Alert.alert('Error', 'Failed to save contact. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteContact = async (contactId: string) => {
    Alert.alert(
      'Delete Contact',
      'Are you sure you want to delete this contact?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const updatedContacts = contacts.filter(c => c.id !== contactId);
              await saveContacts(updatedContacts);

              // If deleted contact was selected, select another one
              if (selectedContactId === contactId) {
                setSelectedContactId(
                  updatedContacts.length > 0 ? updatedContacts[0].id : null,
                );
              }

              Alert.alert('Success', 'Contact deleted successfully');
            } catch (error) {
              console.error('Error deleting contact:', error);
              Alert.alert(
                'Error',
                'Failed to delete contact. Please try again.',
              );
            }
          },
        },
      ],
    );
  };

  const setPrimaryContact = async (contactId: string) => {
    try {
      const updatedContacts = contacts.map(contact => ({
        ...contact,
        isPrimary: contact.id === contactId,
      }));
      await saveContacts(updatedContacts);
      setSelectedContactId(contactId);
      Alert.alert('Success', 'Primary contact updated successfully');
    } catch (error) {
      console.error('Error setting primary contact:', error);
      Alert.alert(
        'Error',
        'Failed to update primary contact. Please try again.',
      );
    }
  };

  const requestLocationPermission = async () => {
    console.log('[EmergencyScreen] Requesting location permission...');
    if (Platform.OS === 'ios') {
      console.log(
        '[EmergencyScreen] iOS platform, permission assumed or handled by system.',
      );
      return true;
    }

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Location Permission',
          message:
            'This app needs access to your location to send emergency alerts.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );
      const result = granted === PermissionsAndroid.RESULTS.GRANTED;
      console.log(`[EmergencyScreen] Location permission granted: ${result}`);
      return result;
    } catch (err) {
      console.error(
        '[EmergencyScreen] Error requesting location permission:',
        err,
      );
      return false;
    }
  };

  const getCurrentLocation = async () => {
    console.log('[EmergencyScreen] Attempting to get current location...');
    const hasPermission = await requestLocationPermission();

    if (!hasPermission) {
      Alert.alert('Error', 'Location permission not granted');
      console.log('[EmergencyScreen] Location permission denied.');
      return;
    }

    console.log('[EmergencyScreen] Permission granted. Getting location...');
    setIsGettingLocation(true);

    try {
      Geolocation.getCurrentPosition(
        (position: GeoPosition) => {
          console.log(
            '[EmergencyScreen] Location successfully retrieved:',
            position,
          );
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
          setIsGettingLocation(false);
        },
        (error: GeoError) => {
          console.error(
            '[EmergencyScreen] Geolocation.getCurrentPosition Error:',
            error.code,
            error.message,
          );
          Alert.alert(
            'Error',
            `Unable to get location. Code: ${error.code}, Message: ${error.message}`,
          );
          setIsGettingLocation(false);
        },
        {enableHighAccuracy: true, timeout: 15000, maximumAge: 10000},
      );
    } catch (error) {
      console.error(
        '[EmergencyScreen] Unexpected error calling Geolocation.getCurrentPosition:',
        error,
      );
      Alert.alert(
        'Error',
        'An unexpected error occurred while getting location.',
      );
      setIsGettingLocation(false);
    }
  };

  const getSelectedContact = () => {
    return contacts.find(contact => contact.id === selectedContactId);
  };

  const sendMessage = async (platform: 'whatsapp' | 'sms') => {
    const selectedContact = getSelectedContact();

    if (!selectedContact) {
      Alert.alert('Error', 'Please select a contact first');
      return;
    }

    if (!location) {
      Alert.alert('Error', 'Please get your current location first');
      return;
    }

    const mapsLink = `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`;
    const message = `🚨 EMERGENCY ALERT 🚨\n\nI need help! Please check on me.\n\nMy current location: ${mapsLink}\n\nSent from Emergency App`;

    try {
      const cleanNumber = selectedContact.phoneNumber.replace(/\D/g, '');

      if (cleanNumber.length < 7) {
        Alert.alert('Error', 'Invalid phone number format');
        return;
      }

      console.log(
        `[EmergencyScreen] Sending ${platform} message to:`,
        cleanNumber,
      );

      let url: string;
      if (platform === 'whatsapp') {
        url = `https://api.whatsapp.com/send?phone=${cleanNumber}&text=${encodeURIComponent(
          message,
        )}`;
      } else {
        url = `sms:${cleanNumber}?body=${encodeURIComponent(message)}`;
      }

      console.log(`[EmergencyScreen] Opening ${platform} with URL:`, url);
      await Linking.openURL(url);
    } catch (error) {
      console.error(`[EmergencyScreen] Error opening ${platform}:`, error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    }
  };

  const renderContactItem = ({item}: {item: EmergencyContact}) => (
    <View style={styles.contactItem}>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.name}</Text>
        <Text style={styles.contactNumber}>{item.phoneNumber}</Text>
        {item.isPrimary && <Text style={styles.primaryBadge}>Primary</Text>}
      </View>
      <View style={styles.contactActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => openEditContactModal(item)}>
          <Text style={styles.actionButtonText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.primaryButton]}
          onPress={() => setPrimaryContact(item.id)}>
          <Text style={styles.actionButtonText}>Primary</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, styles.deleteButton]}
          onPress={() => deleteContact(item.id)}>
          <Text style={styles.actionButtonText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const selectedContact = getSelectedContact();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.contentContainer}>
          {/* Header Section */}
          <View style={styles.headerSection}>
            <Text style={styles.mainTitle}>Emergency Assistant</Text>
            <Text style={styles.subtitle}>
              Quick emergency contact and location sharing
            </Text>
          </View>

          {/* Contacts Management Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.iconContainer}>
                <Text style={styles.iconText}>👥</Text>
              </View>
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Emergency Contacts</Text>
                <Text style={styles.cardDescription}>
                  Manage your emergency contacts
                </Text>
              </View>
            </View>

            <View style={styles.contactsSection}>
              <View style={styles.contactsHeader}>
                <Text style={styles.contactsCount}>
                  {contacts.length} contact{contacts.length !== 1 ? 's' : ''}
                </Text>
                <TouchableOpacity
                  style={styles.addContactButton}
                  onPress={openAddContactModal}>
                  <Text style={styles.addContactButtonText}>+ Add Contact</Text>
                </TouchableOpacity>
              </View>

              {contacts.length > 0 && (
                <TouchableOpacity
                  style={styles.manageContactsButton}
                  onPress={() => setIsContactListModalVisible(true)}>
                  <Text style={styles.manageContactsButtonText}>
                    Manage Contacts
                  </Text>
                </TouchableOpacity>
              )}

              {selectedContact && (
                <View style={styles.selectedContactContainer}>
                  <Text style={styles.selectedContactLabel}>
                    Selected Contact:
                  </Text>
                  <Text style={styles.selectedContactName}>
                    {selectedContact.name}
                  </Text>
                  <Text style={styles.selectedContactNumber}>
                    {selectedContact.phoneNumber}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Emergency Alert Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.iconContainer}>
                <Text style={styles.iconText}>🚨</Text>
              </View>
              <View style={styles.cardTitleContainer}>
                <Text style={styles.cardTitle}>Send Emergency Alert</Text>
                <Text style={styles.cardDescription}>
                  Share your location with your selected contact
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.locationButton}
              onPress={getCurrentLocation}
              disabled={isGettingLocation}>
              {isGettingLocation ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Text style={styles.locationButtonIcon}>📍</Text>
                  <Text style={styles.buttonText}>Get Current Location</Text>
                </>
              )}
            </TouchableOpacity>

            {location && (
              <View style={styles.locationContainer}>
                <Text style={styles.locationLabel}>📍 Location Retrieved</Text>
                <View style={styles.locationCoordContainer}>
                  <Text style={styles.locationCoords}>
                    Lat: {location.latitude.toFixed(6)}
                  </Text>
                  <Text style={styles.locationCoords}>
                    Lng: {location.longitude.toFixed(6)}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[
                  styles.whatsappButton,
                  (!selectedContact || !location) && styles.disabledButton,
                ]}
                onPress={() => sendMessage('whatsapp')}
                disabled={!selectedContact || !location}>
                <Text style={styles.whatsappIcon}>💬</Text>
                <Text style={styles.buttonText}>Send via WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.smsButton,
                  (!selectedContact || !location) && styles.disabledButton,
                ]}
                onPress={() => sendMessage('sms')}
                disabled={!selectedContact || !location}>
                <Text style={styles.smsIcon}>📱</Text>
                <Text style={styles.buttonText}>Send via SMS</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Instructions Card */}
          <View style={styles.instructionsCard}>
            <Text style={styles.instructionsTitle}>How it works</Text>
            <View style={styles.instructionsList}>
              <View style={styles.instructionItem}>
                <Text style={styles.instructionNumber}>1</Text>
                <Text style={styles.instructionText}>
                  Add and manage your emergency contacts
                </Text>
              </View>
              <View style={styles.instructionItem}>
                <Text style={styles.instructionNumber}>2</Text>
                <Text style={styles.instructionText}>
                  Select your primary contact or choose from the list
                </Text>
              </View>
              <View style={styles.instructionItem}>
                <Text style={styles.instructionNumber}>3</Text>
                <Text style={styles.instructionText}>
                  Get your current location
                </Text>
              </View>
              <View style={styles.instructionItem}>
                <Text style={styles.instructionNumber}>4</Text>
                <Text style={styles.instructionText}>
                  Send emergency alert via WhatsApp or SMS
                </Text>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </ScrollView>

      {/* Add/Edit Contact Modal */}
      <Modal
        visible={isAddContactModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsAddContactModalVisible(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setIsAddContactModalVisible(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>
              {editingContact ? 'Edit Contact' : 'Add Contact'}
            </Text>
            <TouchableOpacity
              style={styles.modalSaveButton}
              onPress={saveContact}
              disabled={isLoading}>
              {isLoading ? (
                <ActivityIndicator size="small" color="#2563EB" />
              ) : (
                <Text style={styles.modalSaveText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Contact Name</Text>
              <TextInput
                style={styles.input}
                value={contactName}
                onChangeText={setContactName}
                placeholder="Enter contact name"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="Enter phone number with country code"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
              />
            </View>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Contact List Modal */}
      <Modal
        visible={isContactListModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setIsContactListModalVisible(false)}>
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              style={styles.modalCancelButton}
              onPress={() => setIsContactListModalVisible(false)}>
              <Text style={styles.modalCancelText}>Done</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Emergency Contacts</Text>
            <TouchableOpacity
              style={styles.modalSaveButton}
              onPress={openAddContactModal}>
              <Text style={styles.modalSaveText}>Add</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={contacts}
            renderItem={renderContactItem}
            keyExtractor={item => item.id}
            style={styles.contactsList}
            contentContainerStyle={styles.contactsListContent}
          />
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  contentContainer: {
    flex: 1,
    padding: 20,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 30,
    paddingTop: 20,
  },
  mainTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 24,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  cardDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  contactsSection: {
    gap: 12,
  },
  contactsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contactsCount: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  addContactButton: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addContactButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  manageContactsButton: {
    backgroundColor: '#F1F5F9',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  manageContactsButtonText: {
    color: '#2563EB',
    fontSize: 16,
    fontWeight: '600',
  },
  selectedContactContainer: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  selectedContactLabel: {
    fontSize: 14,
    color: '#1D4ED8',
    fontWeight: '500',
    marginBottom: 4,
  },
  selectedContactName: {
    fontSize: 16,
    color: '#1E293B',
    fontWeight: '600',
    marginBottom: 2,
  },
  selectedContactNumber: {
    fontSize: 14,
    color: '#64748B',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    color: '#1E293B',
    height: 52,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  locationButton: {
    backgroundColor: '#2563EB',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    flexDirection: 'row',
  },
  locationButtonIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  buttonContainer: {
    gap: 12,
  },
  whatsappButton: {
    backgroundColor: '#25D366',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  whatsappIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  smsButton: {
    backgroundColor: '#2563EB',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  smsIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  disabledButton: {
    backgroundColor: '#CBD5E1',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  locationContainer: {
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  locationLabel: {
    fontSize: 14,
    color: '#1D4ED8',
    marginBottom: 8,
    fontWeight: '500',
  },
  locationCoordContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  locationCoords: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '500',
  },
  instructionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: {width: 0, height: 2},
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 16,
  },
  instructionsList: {
    gap: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  instructionNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#2563EB',
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 24,
    marginRight: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#64748B',
    flex: 1,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  modalCancelButton: {
    minWidth: 60,
  },
  modalCancelText: {
    color: '#64748B',
    fontSize: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
  },
  modalSaveButton: {
    minWidth: 60,
    alignItems: 'flex-end',
  },
  modalSaveText: {
    color: '#2563EB',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  contactsList: {
    flex: 1,
  },
  contactsListContent: {
    padding: 20,
  },
  contactItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOffset: {width: 0, height: 1},
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  contactInfo: {
    marginBottom: 12,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  contactNumber: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 4,
  },
  primaryBadge: {
    fontSize: 12,
    color: '#2563EB',
    fontWeight: '600',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  contactActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  primaryButton: {
    backgroundColor: '#EFF6FF',
  },
  deleteButton: {
    backgroundColor: '#FEE2E2',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
});

export default EmergencyScreen;
