import React, { useEffect, useState, useContext, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Alert } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Button, Card, ActivityIndicator } from 'react-native-paper';
import { getRideStatus, cancelRide, acceptRide, startRide, completeRide } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import { SocketContext } from '../context/SocketContext';
import Toast from 'react-native-toast-message';

const { width, height } = Dimensions.get('window');

export default function RideTrackingScreen({ route, navigation }) {
  const { rideId } = route.params;
  const { user } = useContext(AuthContext);
  const { on, off, emit } = useContext(SocketContext);
  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [driverLocation, setDriverLocation] = useState(null);
  const [mapRegion, setMapRegion] = useState(null);
  const isDriver = user?.role === 'driver';
  const mapRef = useRef(null);

  useEffect(() => {
    loadRideStatus();
    const interval = setInterval(loadRideStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    on('location_update', handleLocationUpdate);
    on('ride_accepted', handleRideAccepted);
    on('ride_started', handleRideStarted);
    on('ride_completed', handleRideCompleted);
    on('ride_cancelled', handleRideCancelled);

    return () => {
      off('location_update');
      off('ride_accepted');
      off('ride_started');
      off('ride_completed');
      off('ride_cancelled');
    };
  }, []);

  const loadRideStatus = async () => {
    try {
      const response = await getRideStatus(rideId);
      setRide(response.ride);
      
      if (response.ride.driver_lat && response.ride.driver_lng) {
        setDriverLocation({
          latitude: parseFloat(response.ride.driver_lat),
          longitude: parseFloat(response.ride.driver_lng),
        });
      }

      setMapRegion({
        latitude: parseFloat(response.ride.pickup_lat),
        longitude: parseFloat(response.ride.pickup_lng),
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });
    } catch (error) {
      console.error('Error loading ride:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLocationUpdate = (data) => {
    if (data.rideId === rideId) {
      setDriverLocation({
        latitude: data.lat,
        longitude: data.lng,
      });
    }
  };

  const handleRideAccepted = (data) => {
    if (data.ride.id === rideId) {
      setRide(data.ride);
      Toast.show({ type: 'success', text1: 'Driver assigned!', text2: 'Your driver is on the way' });
    }
  };

  const handleRideStarted = (data) => {
    if (data.rideId === rideId) {
      loadRideStatus();
      Toast.show({ type: 'success', text1: 'Ride started!' });
    }
  };

  const handleRideCompleted = (data) => {
    if (data.rideId === rideId) {
      loadRideStatus();
      Toast.show({ type: 'success', text1: 'Ride completed!', text2: `Fare: ₹${data.finalFare}` });
    }
  };

  const handleRideCancelled = (data) => {
    if (data.rideId === rideId) {
      Alert.alert('Ride Cancelled', data.reason || 'The ride has been cancelled');
      navigation.goBack();
    }
  };

  const handleAcceptRide = async () => {
    try {
      await acceptRide(rideId);
      emit('join_ride', { rideId, role: 'driver' });
      Toast.show({ type: 'success', text1: 'Ride accepted!' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error accepting ride' });
    }
  };

  const handleStartRide = async () => {
    try {
      await startRide(rideId);
      Toast.show({ type: 'success', text1: 'Ride started!' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error starting ride' });
    }
  };

  const handleCompleteRide = async () => {
    try {
      const { coords } = await Location.getCurrentPositionAsync({});
      await completeRide({
        rideId,
        finalLat: coords.latitude,
        finalLng: coords.longitude,
        actualDistance: ride.actual_distance || ride.estimated_distance,
        actualDuration: ride.actual_duration || ride.estimated_duration,
      });
      Toast.show({ type: 'success', text1: 'Ride completed!' });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error completing ride' });
    }
  };

  const handleCancelRide = () => {
    Alert.alert(
      'Cancel Ride',
      'Are you sure you want to cancel this ride?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            try {
              await cancelRide({ rideId, reason: 'User cancelled' });
              Toast.show({ type: 'success', text1: 'Ride cancelled' });
              navigation.goBack();
            } catch (error) {
              Toast.show({ type: 'error', text1: 'Error cancelling ride' });
            }
          },
        },
      ]
    );
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'searching': return 'Finding driver...';
      case 'accepted': return 'Driver assigned';
      case 'ongoing': return 'Ride in progress';
      case 'completed': return 'Ride completed';
      case 'cancelled': return 'Ride cancelled';
      default: return status;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'searching': return '#FF9800';
      case 'accepted': return '#2196F3';
      case 'ongoing': return '#4CAF50';
      case 'completed': return '#4CAF50';
      case 'cancelled': return '#F44336';
      default: return '#666';
    }
  };

  if (loading || !ride) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a73e8" />
        <Text style={styles.loadingText}>Loading ride details...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        region={mapRegion}
      >
        <Marker
          coordinate={{
            latitude: parseFloat(ride.pickup_lat),
            longitude: parseFloat(ride.pickup_lng),
          }}
          pinColor="green"
        >
          <View style={[styles.marker, { backgroundColor: '#4CAF50' }]}>
            <Text style={styles.markerText}>P</Text>
          </View>
        </Marker>

        <Marker
          coordinate={{
            latitude: parseFloat(ride.drop_lat),
            longitude: parseFloat(ride.drop_lng),
          }}
          pinColor="red"
        >
          <View style={[styles.marker, { backgroundColor: '#F44336' }]}>
            <Text style={styles.markerText}>D</Text>
          </View>
        </Marker>

        {driverLocation && (
          <Marker coordinate={driverLocation}>
            <View style={[styles.marker, { backgroundColor: '#1a73e8' }]}>
              <Icon name="car" size={16} color="#fff" />
            </View>
          </Marker>
        )}

        {driverLocation && (
          <Polyline
            coordinates={[
              driverLocation,
              {
                latitude: parseFloat(ride.drop_lat),
                longitude: parseFloat(ride.drop_lng),
              },
            ]}
            strokeColor="#1a73e8"
            strokeWidth={3}
          />
        )}
      </MapView>

      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.header}>
            <View>
              <Text style={styles.status}>
                {getStatusText(ride.status)}
              </Text>
              <Text style={styles.vehicleType}>
                {ride.vehicle_type?.toUpperCase()}
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(ride.status) }]}>
              <Text style={styles.statusBadgeText}>
                {ride.status.toUpperCase()}
              </Text>
            </View>
          </View>

          {!isDriver && ride.driver_name && (
            <View style={styles.driverInfo}>
              <View style={styles.driverAvatar}>
                <Icon name="account" size={32} color="#666" />
              </View>
              <View style={styles.driverDetails}>
                <Text style={styles.driverName}>{ride.driver_name}</Text>
                <Text style={styles.driverPhone}>{ride.driver_phone}</Text>
                {ride.vehicle_number && (
                  <Text style={styles.vehicleInfo}>
                    {ride.vehicle_model} • {ride.vehicle_number}
                  </Text>
                )}
              </View>
              <View style={styles.driverActions}>
                <TouchableOpacity style={styles.actionButton}>
                  <Icon name="phone" size={24} color="#1a73e8" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton}>
                  <Icon name="message" size={24} color="#1a73e8" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.fareContainer}>
            <Text style={styles.fareLabel}>Estimated Fare</Text>
            <Text style={styles.fare}>₹{ride.estimated_fare}</Text>
          </View>

          {isDriver ? (
            <View style={styles.driverActions}>
              {ride.status === 'searching' && (
                <Button
                  mode="contained"
                  onPress={handleAcceptRide}
                  style={[styles.actionBtn, { backgroundColor: '#4CAF50' }]}
                >
                  Accept Ride
                </Button>
              )}
              {ride.status === 'accepted' && (
                <Button
                  mode="contained"
                  onPress={handleStartRide}
                  style={[styles.actionBtn, { backgroundColor: '#2196F3' }]}
                >
                  Start Ride
                </Button>
              )}
              {ride.status === 'ongoing' && (
                <Button
                  mode="contained"
                  onPress={handleCompleteRide}
                  style={[styles.actionBtn, { backgroundColor: '#4CAF50' }]}
                >
                  Complete Ride
                </Button>
              )}
            </View>
          ) : (
            !['completed', 'cancelled'].includes(ride.status) && (
              <Button
                mode="outlined"
                onPress={handleCancelRide}
                style={styles.cancelButton}
                textColor="#F44336"
              >
                Cancel Ride
              </Button>
            )
          )}
        </Card.Content>
      </Card>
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
  loadingText: {
    marginTop: 12,
    color: '#666',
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
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    borderRadius: 16,
    elevation: 5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  status: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  vehicleType: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginBottom: 16,
  },
  driverAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  driverDetails: {
    flex: 1,
    marginLeft: 12,
  },
  driverName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  driverPhone: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  vehicleInfo: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  driverActions: {
    flexDirection: 'row',
  },
  actionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  fareContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  fareLabel: {
    fontSize: 14,
    color: '#666',
  },
  fare: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  actionBtn: {
    flex: 1,
    borderRadius: 12,
  },
  cancelButton: {
    borderRadius: 12,
    borderColor: '#F44336',
  },
});
