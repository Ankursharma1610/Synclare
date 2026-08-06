import React, { useState, useContext, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import MapView, { Marker, MapPressEvent } from 'react-native-maps';
import * as Location from 'expo-location';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button, Card, RadioButton, ActivityIndicator } from 'react-native-paper';
import { estimateFare, bookRide } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import Toast from 'react-native-toast-message';

export default function BookRideScreen({ route, navigation }) {
  const { isBusinessRide } = route.params || {};
  const { user } = useContext(AuthContext);
  const [step, setStep] = useState('pickup');
  const [pickup, setPickup] = useState(null);
  const [drop, setDrop] = useState(null);
  const [vehicleType, setVehicleType] = useState('cab');
  const [estimates, setEstimates] = useState(null);
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === 'granted') {
      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      if (step === 'pickup') {
        setPickup(coords);
      }
    }
  };

  const handleMapPress = (e) => {
    const { coordinate } = e.nativeEvent;
    if (step === 'pickup') {
      setPickup(coordinate);
    } else {
      setDrop(coordinate);
    }
  };

  const handleConfirmLocation = async () => {
    if (step === 'pickup') {
      setStep('drop');
    } else if (step === 'drop') {
      await getEstimates();
      setStep('vehicle');
    }
  };

  const getEstimates = async () => {
    if (!pickup || !drop) return;
    
    setLoading(true);
    try {
      const response = await estimateFare({
        pickupLat: pickup.latitude,
        pickupLng: pickup.longitude,
        dropLat: drop.latitude,
        dropLng: drop.longitude,
        vehicleType,
      });
      setEstimates(response.estimates);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error getting estimates' });
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async () => {
    setBooking(true);
    try {
      const response = await bookRide({
        pickupLat: pickup.latitude,
        pickupLng: pickup.longitude,
        dropLat: drop.latitude,
        dropLng: drop.longitude,
        pickupAddress: 'Selected Pickup',
        dropAddress: 'Selected Drop',
        vehicleType,
        isBusinessRide,
      });
      
      Toast.show({
        type: 'success',
        text1: 'Ride Booked!',
        text2: 'Finding nearby drivers...'
      });
      
      navigation.replace('RideTracking', { rideId: response.ride.id });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Booking failed', text2: error.message });
    } finally {
      setBooking(false);
    }
  };

  const vehicleOptions = [
    { id: 'bike', name: 'Bike', icon: 'motorbike', capacity: 1 },
    { id: 'auto', name: 'Auto', icon: 'rickshaw', capacity: 3 },
    { id: 'cab', name: 'Cab', icon: 'car', capacity: 4 },
    { id: 'premium', name: 'Premium', icon: 'car-estate', capacity: 4 },
  ];

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        region={pickup || {
          latitude: 20.5937,
          longitude: 78.9629,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        onPress={handleMapPress}
      >
        {pickup && (
          <Marker coordinate={pickup} pinColor="green">
            <View style={[styles.marker, { backgroundColor: '#4CAF50' }]}>
              <Text style={styles.markerText}>P</Text>
            </View>
          </Marker>
        )}
        {drop && (
          <Marker coordinate={drop} pinColor="red">
            <View style={[styles.marker, { backgroundColor: '#F44336' }]}>
              <Text style={styles.markerText}>D</Text>
            </View>
          </Marker>
        )}
      </MapView>

      <View style={styles.card}>
        <View style={styles.stepIndicator}>
          <View style={[styles.step, step === 'pickup' && styles.activeStep]}>
            <Text style={styles.stepText}>1</Text>
          </View>
          <View style={styles.stepLine} />
          <View style={[styles.step, step === 'drop' && styles.activeStep]}>
            <Text style={styles.stepText}>2</Text>
          </View>
          <View style={styles.stepLine} />
          <View style={[styles.step, step === 'vehicle' && styles.activeStep]}>
            <Text style={styles.stepText}>3</Text>
          </View>
        </View>

        {step === 'pickup' && (
          <View>
            <Text style={styles.title}>Set Pickup Location</Text>
            <Text style={styles.subtitle}>Tap on the map to set pickup</Text>
            <Button
              mode="contained"
              onPress={handleConfirmLocation}
              disabled={!pickup}
              style={styles.button}
            >
              Confirm Pickup
            </Button>
          </View>
        )}

        {step === 'drop' && (
          <View>
            <Text style={styles.title}>Set Drop Location</Text>
            <Text style={styles.subtitle}>Tap on the map to set destination</Text>
            <Button
              mode="contained"
              onPress={handleConfirmLocation}
              disabled={!drop}
              style={styles.button}
            >
              Confirm Destination
            </Button>
          </View>
        )}

        {step === 'vehicle' && (
          <ScrollView>
            <Text style={styles.title}>Select Vehicle</Text>
            
            <RadioButton.Group onValueChange={setVehicleType} value={vehicleType}>
              {vehicleOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.vehicleOption,
                    vehicleType === option.id && styles.selectedVehicle
                  ]}
                  onPress={() => setVehicleType(option.id)}
                >
                  <View style={styles.vehicleInfo}>
                    <Icon name={option.icon} size={32} color="#666" />
                    <View style={styles.vehicleDetails}>
                      <Text style={styles.vehicleName}>{option.name}</Text>
                      <Text style={styles.vehicleCapacity}>
                        {option.capacity} seats
                      </Text>
                    </View>
                  </View>
                  <View style={styles.vehiclePrice}>
                    {estimates && (
                      <Text style={styles.priceText}>
                        ₹{estimates[option.id]?.baseFare}
                      </Text>
                    )}
                    <RadioButton value={option.id} />
                  </View>
                </TouchableOpacity>
              ))}
            </RadioButton.Group>

            {estimates && estimates[vehicleType] && (
              <View style={styles.estimateCard}>
                <Text style={styles.estimateTitle}>Trip Estimate</Text>
                <View style={styles.estimateRow}>
                  <Text>Distance</Text>
                  <Text>{estimates[vehicleType].distance} km</Text>
                </View>
                <View style={styles.estimateRow}>
                  <Text>Duration</Text>
                  <Text>{estimates[vehicleType].duration} min</Text>
                </View>
                <View style={[styles.estimateRow, styles.totalRow]}>
                  <Text style={styles.totalText}>Total Fare</Text>
                  <Text style={styles.totalPrice}>
                    ₹{estimates[vehicleType].baseFare}
                  </Text>
                </View>
              </View>
            )}

            <Button
              mode="contained"
              onPress={handleBook}
              loading={booking}
              disabled={booking || loading}
              style={styles.bookButton}
            >
              {isBusinessRide ? 'Book Business Ride' : 'Book Now'}
            </Button>
          </ScrollView>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  marker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  markerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  card: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '50%',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  step: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeStep: {
    backgroundColor: '#1a73e8',
  },
  stepText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 20,
  },
  button: {
    borderRadius: 12,
  },
  vehicleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    marginBottom: 12,
  },
  selectedVehicle: {
    borderColor: '#1a73e8',
    backgroundColor: '#e3f2fd',
  },
  vehicleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleDetails: {
    marginLeft: 12,
  },
  vehicleName: {
    fontSize: 16,
    fontWeight: '600',
  },
  vehicleCapacity: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  vehiclePrice: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceText: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  estimateCard: {
    backgroundColor: '#f5f5f5',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 16,
  },
  estimateTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  estimateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    paddingTop: 12,
    marginTop: 8,
  },
  totalText: {
    fontSize: 16,
    fontWeight: '600',
  },
  totalPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a73e8',
  },
  bookButton: {
    borderRadius: 12,
    marginBottom: 20,
  },
});
