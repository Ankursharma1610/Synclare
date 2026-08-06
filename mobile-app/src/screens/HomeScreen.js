import React, { useContext, useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, 
  Dimensions, ActivityIndicator, ScrollView 
} from 'react-native';
import MapView, { Marker, Circle } from 'react-native-maps';
import * as Location from 'expo-location';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button, Card, Switch } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import { goOnline, goOffline, getProfile } from '../services/api';
import Toast from 'react-native-toast-message';

const { width, height } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const { user, setUser } = useContext(AuthContext);
  const { emit } = useContext(SocketContext);
  const [location, setLocation] = useState(null);
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isBusinessRide, setIsBusinessRide] = useState(false);
  const isDriver = user?.role === 'driver';
  const isCorporate = user?.accountType === 'corporate';

  useEffect(() => {
    getCurrentLocation();
    checkDriverStatus();
  }, []);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({ type: 'error', text1: 'Permission denied' });
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      setLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      });
      
      emit('update_location', {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
        userId: user?.id,
      });
    } catch (error) {
      console.error('Location error:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkDriverStatus = async () => {
    if (isDriver) {
      try {
        const profile = await getProfile();
        setIsOnline(profile.user?.driver_status === 'active' && profile.user?.is_online);
      } catch (error) {
        console.error('Status check error:', error);
      }
    }
  };

  const toggleOnline = async () => {
    try {
      if (isOnline) {
        await goOffline();
        setIsOnline(false);
        Toast.show({ type: 'success', text1: 'You are now offline' });
      } else {
        if (!location) {
          Toast.show({ type: 'error', text1: 'Location required' });
          return;
        }
        await goOnline({
          lat: location.latitude,
          lng: location.longitude,
        });
        setIsOnline(true);
        Toast.show({ type: 'success', text1: 'You are now online' });
      }
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message });
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a73e8" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        region={location}
        showsUserLocation
        showsMyLocationButton
      >
        {location && (
          <>
            <Marker coordinate={location}>
              <View style={styles.marker}>
                <Icon name="navigation" size={24} color="#1a73e8" />
              </View>
            </Marker>
            <Circle
              center={location}
              radius={1000}
              fillColor="rgba(26, 115, 232, 0.1)"
              strokeColor="rgba(26, 115, 232, 0.3)"
            />
          </>
        )}
      </MapView>

      {isDriver ? (
        <View style={styles.driverCard}>
          <View style={styles.driverHeader}>
            <View>
              <Text style={styles.driverTitle}>Driver Mode</Text>
              <Text style={styles.driverSubtitle}>
                {isOnline ? 'Online - Accepting rides' : 'Offline'}
              </Text>
            </View>
            <Switch
              value={isOnline}
              onValueChange={toggleOnline}
              color="#1a73e8"
            />
          </View>
        </View>
      ) : (
        <View style={styles.passengerCard}>
          {isCorporate && (
            <View style={styles.businessToggle}>
              <Text style={styles.businessText}>Business Ride</Text>
              <Switch
                value={isBusinessRide}
                onValueChange={setIsBusinessRide}
                color="#1a73e8"
              />
            </View>
          )}
          
          <TouchableOpacity
            style={styles.bookButton}
            onPress={() => navigation.navigate('BookRide', { isBusinessRide })}
          >
            <Icon name="magnify" size={24} color="#666" />
            <Text style={styles.bookButtonText}>Where to?</Text>
          </TouchableOpacity>

          <View style={styles.vehicleTypes}>
            {['bike', 'auto', 'cab', 'premium'].map((type) => (
              <TouchableOpacity key={type} style={styles.vehicleType}>
                <Icon 
                  name={type === 'bike' ? 'motorbike' : type === 'auto' ? 'rickshaw' : 'car'} 
                  size={28} 
                  color="#666" 
                />
                <Text style={styles.vehicleTypeText}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  map: {
    width,
    height: height * 0.65,
  },
  marker: {
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  driverCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  driverHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  driverTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  driverSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  passengerCard: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  businessToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  businessText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  bookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  bookButtonText: {
    fontSize: 16,
    color: '#666',
    marginLeft: 12,
  },
  vehicleTypes: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  vehicleType: {
    alignItems: 'center',
  },
  vehicleTypeText: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
});
