import React, {useState, useRef, useEffect} from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  Alert,
  Dimensions,
  ActivityIndicator,
  ScrollView,
  Animated,
} from 'react-native';
import {
  Camera,
  useCameraDevices,
  useCameraFormat,
} from 'react-native-vision-camera';
import Modal from 'react-native-modal';
import SoundPlayer from 'react-native-sound-player';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface Detection {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  class: string;
  confidence: number;
  distance_cm?: number;
}

interface ServerResponse {
  detections: Detection[];
  error?: string;
}

const SOUND_FILES = {
  red: 'stop',
  yellow: 'wait',
  green: 'go',
};

const SERVER_IMAGE_WIDTH = 1920;
const SERVER_IMAGE_HEIGHT = 1080;
const DETECTION_CONFIDENCE_THRESHOLD = 0.6;

const CameraScreen: React.FC = () => {
  const [serverIP, setServerIP] = useState<string>('192.168.1.103');
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [detections, setDetections] = useState<Detection[]>([]);
  const [hasCameraPermission, setHasCameraPermission] =
    useState<boolean>(false);
  const [cameraViewDims, setCameraViewDims] = useState({width: 0, height: 0});
  const [photoResolution, setPhotoResolution] = useState({width: 0, height: 0});
  const [showIPModal, setShowIPModal] = useState<boolean>(false);
  const [lastPlayedSound, setLastPlayedSound] = useState<string | null>(null);
  const [lastSoundTime, setLastSoundTime] = useState<number>(0);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);

  const cameraRef = useRef<Camera | null>(null);
  const websocketRef = useRef<WebSocket | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const devices = useCameraDevices();
  const device = devices.find(device => device.position === 'back');
  const format = useCameraFormat(device, [
    {photoResolution: {width: SERVER_IMAGE_WIDTH, height: SERVER_IMAGE_HEIGHT}},
  ]);

  useEffect(() => {
    const loadSavedIP = async () => {
      try {
        const savedIP = await AsyncStorage.getItem('last_server_ip');
        if (savedIP) {
          setServerIP(savedIP);
        }
      } catch (error) {
        console.error('Error loading saved IP:', error);
      }
    };

    loadSavedIP();
  }, []);

  useEffect(() => {
    // Pulse animation for connect button
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    );

    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1000,
      useNativeDriver: true,
    }).start();

    pulseAnimation.start();

    return () => {
      pulseAnimation.stop();
    };
  }, []);

  const saveIPAddress = async (ip: string) => {
    try {
      await AsyncStorage.setItem('last_server_ip', ip);
    } catch (error) {
      console.error('Error saving IP address:', error);
    }
  };

  const handleIPChange = (ip: string) => {
    setServerIP(ip);
    saveIPAddress(ip);
  };

  useEffect(() => {
    (async () => {
      const cameraPermission = await Camera.requestCameraPermission();
      setHasCameraPermission(cameraPermission === 'granted');
    })();
  }, []);

  useEffect(() => {
    let frameTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let isActive = true;

    const frameLoop = () => {
      if (!isActive || !isConnected || !device || !hasCameraPermission) return;

      captureFrame().finally(() => {
        if (isActive) {
          frameTimeoutId = setTimeout(frameLoop, 200);
        }
      });
    };

    if (isConnected && device && hasCameraPermission) {
      frameTimeoutId = setTimeout(frameLoop, 500);
    }

    return () => {
      isActive = false;
      if (frameTimeoutId) {
        clearTimeout(frameTimeoutId);
      }
    };
  }, [isConnected, device, hasCameraPermission]);

  useEffect(() => {
    return () => {
      console.log('Camera screen unmounting. Cleaning up WebSocket.');
      if (websocketRef.current) {
        const ws = websocketRef.current;
        websocketRef.current = null;
        ws.close();
      }
    };
  }, []);

  useEffect(() => {
    const ws = websocketRef.current;
    if (!ws) return;

    const messageHandler = (event: any) => {
      try {
        const data: ServerResponse = JSON.parse(event.data);

        if (data.detections) {
          if (JSON.stringify(data.detections) !== JSON.stringify(detections)) {
            console.log(
              `Change detected: Found ${data.detections.length} objects`,
            );
          }

          setDetections(data.detections);

          if (data.detections.length > 0) {
            const sortedDetections = [...data.detections].sort(
              (a, b) => (b.confidence || 0) - (a.confidence || 0),
            );

            const topDetection = sortedDetections[0];
            const currentTime = Date.now();
            const timeSinceLastSound = currentTime - lastSoundTime;
            const lightColor = topDetection.class.toLowerCase();

            if (
              topDetection.confidence > DETECTION_CONFIDENCE_THRESHOLD &&
              lightColor !== lastPlayedSound &&
              timeSinceLastSound > 2000
            ) {
              if (lightColor in SOUND_FILES) {
                playSound(lightColor);
                setLastPlayedSound(lightColor);
                setLastSoundTime(currentTime);
              }
            }
          }
        } else if (data.error) {
          console.error('Server error received:', data.error);
        }
        setIsProcessing(false);
      } catch (error) {
        console.error(
          'Error parsing WebSocket message or processing data:',
          error,
        );
        setIsProcessing(false);
      }
    };

    ws.onmessage = messageHandler;

    return () => {
      if (ws) {
        ws.onmessage = null;
      }
    };
  }, [websocketRef.current, lastPlayedSound, lastSoundTime]);

  const connectWebSocket = (): void => {
    try {
      setIsConnecting(true);
      const webSocketUrl = `ws://${serverIP}:8765`;
      console.log(`Connecting to WebSocket at ${webSocketUrl}`);

      websocketRef.current = new WebSocket(webSocketUrl);

      websocketRef.current.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        setIsConnecting(false);
        setShowIPModal(false);
      };

      websocketRef.current.onmessage = event => {
        try {
          const data: ServerResponse = JSON.parse(event.data);

          if (data.detections) {
            setDetections(data.detections);
          } else if (data.error) {
            console.error('Server error received:', data.error);
          }

          setIsProcessing(false);
        } catch (error) {
          console.error(
            'Error parsing WebSocket message or processing data:',
            error,
          );
          setIsProcessing(false);
        }
      };

      websocketRef.current.onerror = event => {
        const errorInfo = {
          message: event.message || 'Unknown error',
          readyState: websocketRef.current?.readyState,
          serverIP: serverIP,
          url: `ws://${serverIP}:8765`,
        };

        console.error('WebSocket error:', errorInfo);
        setIsConnected(false);
        setIsConnecting(false);
        Alert.alert('Connection Error', `Could not connect to ${serverIP}`);
      };

      websocketRef.current.onclose = event => {
        console.log(
          'WebSocket disconnected. Code:',
          event.code,
          'Reason:',
          event.reason,
        );
        setIsConnected(false);
        setIsConnecting(false);
        setDetections([]);

        if (websocketRef.current) {
          console.log('Attempting to reconnect in 30 seconds...');
          setTimeout(() => {
            if (websocketRef.current?.readyState === WebSocket.CLOSED) {
              connectWebSocket();
            } else {
              console.log(
                'Reconnect attempt skipped: WebSocket state is not CLOSED.',
              );
            }
          }, 30000);
        } else {
          console.log('Manual disconnect, not attempting to reconnect.');
        }
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
      setIsConnecting(false);
      Alert.alert(
        'Connection Error',
        'Failed to create WebSocket connection. Check IP address format.',
      );
    }
  };

  const disconnectWebSocket = (): void => {
    if (websocketRef.current) {
      const ws = websocketRef.current;
      websocketRef.current = null;
      ws.close();
      setIsConnected(false);
      setDetections([]);
    }
  };

  const captureFrame = async (): Promise<void> => {
    if (cameraRef.current && isConnected) {
      setIsProcessing(true);
      try {
        const photo = await cameraRef.current.takePhoto({
          flash: 'off',
          enableShutterSound: false,
        });

        setPhotoResolution({
          width: photo.width || 0,
          height: photo.height || 0,
        });

        const response = await fetch(`file://${photo.path}`);
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              const base64String = reader.result.includes('base64,')
                ? reader.result.split('base64,')[1]
                : reader.result;
              resolve(base64String);
            } else {
              reject(new Error('FileReader result is not a string'));
            }
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        if (websocketRef.current?.readyState === WebSocket.OPEN) {
          websocketRef.current.send(
            JSON.stringify({
              image: base64,
              image_width: photo.width,
              image_height: photo.height,
            }),
          );
        } else {
          console.log('WebSocket not ready to send frame');
          setIsProcessing(false);
        }
      } catch (error) {
        console.error('Error capturing frame:', error);
        setIsProcessing(false);
      }
    }
  };

  const handleCameraLayout = (event: any) => {
    const {width, height} = event.nativeEvent.layout;
    console.log(`Camera view layout dimensions: ${width}x${height}`);
    setCameraViewDims({width, height});
  };

  const getBoxColor = (className: string): string => {
    switch (className.toLowerCase()) {
      case 'green':
        return '#00FF00';
      case 'red':
        return '#FF0000';
      case 'yellow':
        return '#FFFF00';
      default:
        return '#FFFFFF';
    }
  };

  const mapDetectionToView = (detection: Detection) => {
    const {width: viewWidth, height: viewHeight} = cameraViewDims;
    if (viewWidth <= 0 || viewHeight <= 0) return null;

    const actualWidth = photoResolution.width || SERVER_IMAGE_WIDTH;
    const actualHeight = photoResolution.height || SERVER_IMAGE_HEIGHT;

    const scaleX = viewWidth / actualWidth;
    const scaleY = viewHeight / actualHeight;

    return {
      left: detection.x1 * scaleX,
      top: detection.y1 * scaleY,
      width: (detection.x2 - detection.x1) * scaleX,
      height: (detection.y2 - detection.y1) * scaleY,
    };
  };

  const playSound = async (color: string) => {
    try {
      if (!(color in SOUND_FILES)) {
        console.warn(`No sound file for color: ${color}`);
        return;
      }

      console.log(`Sound should play now: ${color} traffic light detected`);

      try {
        const soundFile = SOUND_FILES[color as keyof typeof SOUND_FILES];
        SoundPlayer.playSoundFile(soundFile, 'mp3');
        console.log(`Playing sound for ${color} light`);
      } catch (error) {
        console.error('Error playing sound:', error);
      }
    } catch (error) {
      console.error('Error in playSound function:', error);
    }
  };

  if (!device) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>
            Camera not available on this device.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!hasCameraPermission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Camera permission not granted.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!isConnected) {
    return (
      <SafeAreaView style={styles.welcomeContainer}>
        <Animated.View style={[styles.welcomeContent, {opacity: fadeAnim}]}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* Header Section */}
            <View style={styles.headerSection}>
              <View style={styles.logoContainer}>
                <View style={styles.logoIcon}>
                  <Text style={styles.logoText}>🚦</Text>
                </View>
                <Text style={styles.appTitle}>Traffic Light Detector</Text>
                <Text style={styles.appSubtitle}>
                  AI-Powered Vision Assistant
                </Text>
              </View>
            </View>
            {/* Connection Info */}
            <View style={styles.connectionSection}>
              <Text style={styles.sectionTitle}>Connection Status</Text>
              <View style={styles.statusCard}>
                <View style={styles.statusIndicator}>
                  <View style={[styles.statusDot, styles.statusDisconnected]} />
                  <Text style={styles.statusText}>Disconnected</Text>
                </View>
                <Text style={styles.statusDescription}>
                  Connect to your detection server to start analyzing traffic
                  lights
                </Text>
              </View>
            </View>

            {/* Connect Button */}
            <View style={styles.buttonSection}>
              <Animated.View
                style={[
                  styles.connectButtonContainer,
                  {transform: [{scale: pulseAnim}]},
                ]}>
                <TouchableOpacity
                  style={styles.bigConnectButton}
                  onPress={() => setShowIPModal(true)}
                  disabled={isConnecting}>
                  {isConnecting ? (
                    <ActivityIndicator color="#fff" size="large" />
                  ) : (
                    <>
                      <Text style={styles.bigConnectButtonText}>
                        Connect to Server
                      </Text>
                      <Text style={styles.connectButtonSubtext}>
                        Tap to configure connection
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              </Animated.View>
            </View>
            {/* Features Section */}
            <View style={styles.featuresSection}>
              <Text style={styles.sectionTitle}>Features</Text>
              <View style={styles.featuresList}>
                <View style={styles.featureItem}>
                  <View style={styles.featureIcon}>
                    <Text style={styles.featureIconText}>👁️</Text>
                  </View>
                  <View style={styles.featureContent}>
                    <Text style={styles.featureTitle}>Real-time Detection</Text>
                    <Text style={styles.featureDescription}>
                      Instant traffic light recognition with high accuracy
                    </Text>
                  </View>
                </View>

                <View style={styles.featureItem}>
                  <View style={styles.featureIcon}>
                    <Text style={styles.featureIconText}>🔊</Text>
                  </View>
                  <View style={styles.featureContent}>
                    <Text style={styles.featureTitle}>Audio Alerts</Text>
                    <Text style={styles.featureDescription}>
                      Voice notifications for red, yellow, and green lights
                    </Text>
                  </View>
                </View>

                <View style={styles.featureItem}>
                  <View style={styles.featureIcon}>
                    <Text style={styles.featureIconText}>📏</Text>
                  </View>
                  <View style={styles.featureContent}>
                    <Text style={styles.featureTitle}>
                      Distance Measurement
                    </Text>
                    <Text style={styles.featureDescription}>
                      Calculate approximate distance to traffic lights
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </ScrollView>
        </Animated.View>

        {/* Connection Modal */}
        <Modal
          isVisible={showIPModal}
          backdropOpacity={0.7}
          animationIn="slideInUp"
          animationOut="slideOutDown"
          backdropTransitionOutTiming={0}
          style={styles.modal}
          onBackdropPress={() => setShowIPModal(false)}
          onBackButtonPress={() => setShowIPModal(false)}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Server Connection</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowIPModal(false)}>
                <Text style={styles.closeButtonText}>×</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Enter your server IP address to establish connection
            </Text>

            <View style={styles.modalInputContainer}>
              <Text style={styles.inputLabel}>Server IP Address</Text>
              <TextInput
                style={styles.modalInput}
                value={serverIP}
                onChangeText={handleIPChange}
                placeholder="e.g. 192.168.1.100"
                placeholderTextColor="#999"
                keyboardType="numeric"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={styles.inputHint}>
                Default port: 8765 (WebSocket)
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.modalConnectButton,
                isConnecting && styles.buttonDisabled,
              ]}
              onPress={connectWebSocket}
              disabled={isConnecting}>
              {isConnecting ? (
                <>
                  <ActivityIndicator color="#fff" style={styles.buttonLoader} />
                  <Text style={styles.modalConnectButtonText}>
                    Connecting...
                  </Text>
                </>
              ) : (
                <Text style={styles.modalConnectButtonText}>
                  Connect to Server
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.cameraContainer} onLayout={handleCameraLayout}>
        <Camera
          ref={cameraRef}
          style={styles.camera}
          device={device}
          isActive={true}
          photo={true}
          format={format}
          resizeMode="cover"
        />

        <View style={styles.debugInfo}>
          <Text style={styles.debugText}>
            Camera: {cameraViewDims.width}x{cameraViewDims.height}
          </Text>
          <Text style={styles.debugText}>
            Photo: {photoResolution.width}x{photoResolution.height}
          </Text>
        </View>

        <View style={styles.overlay} pointerEvents="none">
          {detections.map((detection, index) => {
            const coords = mapDetectionToView(detection);

            if (!coords || coords.width <= 0 || coords.height <= 0) return null;

            return (
              <View
                key={index}
                style={[
                  styles.detectionBox,
                  {
                    borderColor: getBoxColor(detection.class),
                    left: coords.left,
                    top: coords.top,
                    width: coords.width,
                    height: coords.height,
                  },
                ]}>
                <Text style={styles.detectionText}>
                  {detection.class.toUpperCase()} (
                  {Math.round(detection.confidence * 100)}%)
                </Text>
                {detection.distance_cm !== undefined &&
                  detection.distance_cm !== -1 && (
                    <Text style={styles.distanceText}>
                      {detection.distance_cm.toFixed(1)} cm
                    </Text>
                  )}
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.statusText}>
          Status: {isProcessing ? 'Processing...' : 'Ready'}
        </Text>
        <Text style={styles.detectionCountText}>
          Detections: {detections.length}
        </Text>
        <TouchableOpacity
          style={styles.disconnectButton}
          onPress={disconnectWebSocket}>
          <Text style={styles.disconnectButtonText}>Disconnect</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e1e1e',
  },
  welcomeContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  welcomeContent: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logoIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3048ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#3048ff',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  logoText: {
    fontSize: 40,
  },
  appTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
    textAlign: 'center',
  },
  appSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  featuresSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  featuresList: {
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  featureIconText: {
    fontSize: 24,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  connectionSection: {
    marginBottom: 30,
  },
  statusCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusDisconnected: {
    backgroundColor: '#ff4444',
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  statusDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  buttonSection: {
    marginBottom: 30,
    alignItems: 'center',
  },
  connectButtonContainer: {
    width: '100%',
  },
  bigConnectButton: {
    backgroundColor: '#3048ff',
    paddingVertical: 20,
    paddingHorizontal: 40,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3048ff',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  bigConnectButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  connectButtonSubtext: {
    color: '#cce0ff',
    fontSize: 14,
  },
  modal: {
    margin: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#666',
    fontWeight: 'bold',
  },
  modalSubtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 24,
    textAlign: 'center',
    lineHeight: 22,
  },
  modalInputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  modalInput: {
    backgroundColor: '#f8f9fa',
    color: '#1a1a1a',
    height: 52,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 2,
    borderColor: '#e9ecef',
    marginBottom: 8,
  },
  inputHint: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  modalConnectButton: {
    backgroundColor: '#3048ff',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    shadowColor: '#3048ff',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0.1,
  },
  buttonLoader: {
    marginRight: 8,
  },
  modalConnectButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cameraContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: 'black',
    overflow: 'hidden',
  },
  camera: {
    ...StyleSheet.absoluteFillObject,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5,
  },
  detectionBox: {
    position: 'absolute',
    borderWidth: 3,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    zIndex: 6,
  },
  detectionText: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    padding: 4,
    position: 'absolute',
    top: -24,
    left: 0,
    zIndex: 7,
  },
  distanceText: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
    padding: 4,
    position: 'absolute',
    bottom: -24,
    left: 0,
    zIndex: 7,
  },
  debugInfo: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    borderRadius: 4,
    zIndex: 8,
  },
  debugText: {
    color: 'white',
    fontSize: 10,
  },
  footer: {
    padding: 16,
    backgroundColor: '#2d2d2d',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 10,
  },
  statusTextFooter: {
    color: '#fff',
    fontSize: 14,
  },
  detectionCountText: {
    color: '#fff',
    fontSize: 14,
  },
  disconnectButton: {
    backgroundColor: '#F44336',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
  disconnectButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    marginHorizontal: 20,
  },
});

export default CameraScreen; 