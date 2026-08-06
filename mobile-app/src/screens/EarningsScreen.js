import React, { useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl } from 'react-native';
import { Card, Button, SegmentedButtons } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { getEarnings } from '../services/api';
import { AuthContext } from '../context/AuthContext';
import Toast from 'react-native-toast-message';

export default function EarningsScreen() {
  const { user } = useContext(AuthContext);
  const [period, setPeriod] = useState('daily');
  const [earnings, setEarnings] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadEarnings();
  }, [period]);

  const loadEarnings = async () => {
    try {
      const response = await getEarnings(period);
      setEarnings(response);
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error loading earnings' });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEarnings();
    setRefreshing(false);
  };

  const renderTripItem = ({ item }) => (
    <Card style={styles.tripCard}>
      <Card.Content>
        <View style={styles.tripHeader}>
          <View>
            <Text style={styles.tripDate}>
              {new Date(item.completed_at).toLocaleDateString()}
            </Text>
            <Text style={styles.passengerName}>
              {item.passenger_name}
            </Text>
          </View>
          <Text style={styles.tripFare}>₹{item.final_fare}</Text>
        </View>
        <View style={styles.tripDetails}>
          <Text style={styles.tripInfo}>
            {item.actual_distance?.toFixed(1)} km • {item.actual_duration} min
          </Text>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Earnings</Text>
      </View>

      <SegmentedButtons
        value={period}
        onValueChange={setPeriod}
        buttons={[
          { value: 'daily', label: 'Daily' },
          { value: 'weekly', label: 'Weekly' },
          { value: 'monthly', label: 'Monthly' },
        ]}
        style={styles.periodSelector}
      />

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              ₹{earnings?.summary?.total_earnings || 0}
            </Text>
            <Text style={styles.summaryLabel}>Total Earnings</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              {earnings?.summary?.total_trips || 0}
            </Text>
            <Text style={styles.summaryLabel}>Trips</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryValue}>
              ₹{Math.round(earnings?.summary?.avg_fare || 0)}
            </Text>
            <Text style={styles.summaryLabel}>Avg Fare</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Recent Trips</Text>

      <FlatList
        data={earnings?.trips || []}
        renderItem={renderTripItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="cash-remove" size={60} color="#ddd" />
            <Text style={styles.emptyText}>No trips in this period</Text>
          </View>
        }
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
    backgroundColor: '#1a73e8',
    padding: 20,
    paddingTop: 60,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  periodSelector: {
    margin: 16,
  },
  summaryCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  summaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  divider: {
    width: 1,
    height: 40,
    backgroundColor: '#eee',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  listContent: {
    padding: 16,
    paddingTop: 0,
  },
  tripCard: {
    marginBottom: 12,
    borderRadius: 12,
  },
  tripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tripDate: {
    fontSize: 12,
    color: '#666',
  },
  passengerName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginTop: 4,
  },
  tripFare: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a73e8',
  },
  tripDetails: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  tripInfo: {
    fontSize: 12,
    color: '#666',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#666',
    marginTop: 12,
  },
});
