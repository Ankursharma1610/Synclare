import React, { useEffect, useState, useContext } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Card, Button, Chip } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getRideHistory, getCompanyRides } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import Toast from 'react-native-toast-message';

export default function RideScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isCorporate = user?.accountType === 'corporate';

  useEffect(() => {
    loadRides();
  }, []);

  const loadRides = async () => {
    try {
      setLoading(true);
      let response;
      
      if (isCorporate) {
        response = await getCompanyRides();
      } else {
        response = await getRideHistory();
      }
      
      setRides(response.rides || []);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error loading rides' });
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRides();
    setRefreshing(false);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#4CAF50';
      case 'cancelled': return '#F44336';
      case 'ongoing': return '#2196F3';
      case 'accepted': return '#FF9800';
      default: return '#9E9E9E';
    }
  };

  const renderRideItem = ({ item }) => (
    <Card style={styles.rideCard}>
      <Card.Content>
        <View style={styles.rideHeader}>
          <Chip 
            style={[styles.statusChip, { backgroundColor: getStatusColor(item.status) + '20' }]}
            textStyle={{ color: getStatusColor(item.status) }}
          >
            {item.status.toUpperCase()}
          </Chip>
          <Text style={styles.rideDate}>
            {new Date(item.created_at).toLocaleDateString()}
          </Text>
        </View>

        <View style={styles.locationContainer}>
          <View style={styles.locationRow}>
            <Icon name="map-marker" size={20} color="#4CAF50" />
            <Text style={styles.locationText} numberOfLines={1}>
              {item.pickup_address || 'Pickup Location'}
            </Text>
          </View>
          <View style={styles.locationLine} />
          <View style={styles.locationRow}>
            <Icon name="map-marker" size={20} color="#F44336" />
            <Text style={styles.locationText} numberOfLines={1}>
              {item.drop_address || 'Drop Location'}
            </Text>
          </View>
        </View>

        <View style={styles.rideFooter}>
          <View>
            <Text style={styles.vehicleType}>
              {item.vehicle_type?.toUpperCase()}
            </Text>
            {item.is_business_ride && (
              <Text style={styles.businessBadge}>Business</Text>
            )}
          </View>
          <Text style={styles.fare}>
            ₹{item.final_fare || item.estimated_fare}
          </Text>
        </View>

        {['accepted', 'ongoing'].includes(item.status) && (
          <Button
            mode="contained"
            onPress={() => navigation.navigate('RideTracking', { rideId: item.id })}
            style={styles.trackButton}
          >
            Track Ride
          </Button>
        )}
      </Card.Content>
    </Card>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Icon name="car-off" size={80} color="#ddd" />
      <Text style={styles.emptyTitle}>No rides yet</Text>
      <Text style={styles.emptySubtitle}>
        {isCorporate ? 'No business rides found' : 'Book your first ride now'}
      </Text>
      {!isCorporate && (
        <Button
          mode="contained"
          onPress={() => navigation.navigate('Home')}
          style={styles.bookButton}
        >
          Book a Ride
        </Button>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {isCorporate ? 'Company Rides' : 'My Rides'}
        </Text>
      </View>

      <FlatList
        data={rides}
        renderItem={renderRideItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  listContent: {
    padding: 16,
  },
  rideCard: {
    marginBottom: 16,
    borderRadius: 12,
  },
  rideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusChip: {
    height: 28,
  },
  rideDate: {
    fontSize: 12,
    color: '#666',
  },
  locationContainer: {
    marginBottom: 12,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  locationLine: {
    width: 2,
    height: 20,
    backgroundColor: '#ddd',
    marginLeft: 9,
    marginVertical: 4,
  },
  rideFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vehicleType: {
    fontSize: 12,
    color: '#666',
  },
  businessBadge: {
    fontSize: 10,
    color: '#1a73e8',
    marginTop: 2,
  },
  fare: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  trackButton: {
    marginTop: 12,
    borderRadius: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    marginBottom: 24,
  },
  bookButton: {
    borderRadius: 12,
  },
});
