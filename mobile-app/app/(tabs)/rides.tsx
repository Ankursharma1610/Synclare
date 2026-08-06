import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, Shadows } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

const STATUS_COLORS: Record<string, string> = {
  completed: Colors.success,
  cancelled: Colors.danger,
  in_progress: Colors.primary,
  searching: Colors.warning,
  matched: Colors.accent,
  accepted: Colors.accent,
};

const STATUS_ICONS: Record<string, string> = {
  completed: 'checkmark-circle',
  cancelled: 'close-circle',
  in_progress: 'navigate',
  searching: 'search',
  matched: 'people',
  accepted: 'thumbs-up',
};

export default function RidesScreen() {
  const { user } = useAuth();
  const [rides, setRides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRides = async () => {
    try {
      const result = await api.ride.history();
      setRides(result.rides || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchRides(); }, []);

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const formatTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const renderRide = ({ item }: { item: any }) => {
    const statusColor = STATUS_COLORS[item.status] || Colors.textMuted;
    const statusIcon = STATUS_ICONS[item.status] || 'ellipsis-horizontal';

    return (
      <View style={styles.rideCard}>
        <View style={styles.rideHeader}>
          <View style={styles.rideTypeContainer}>
            <Ionicons
              name={item.rideType === 'bike' ? 'bicycle' : item.rideType === 'auto' ? 'car' : 'car-sport'}
              size={18}
              color={Colors.primary}
            />
            <Text style={styles.rideType}>{item.rideType.charAt(0).toUpperCase() + item.rideType.slice(1)}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Ionicons name={statusIcon as any} size={12} color={statusColor} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {item.status.replace('_', ' ').charAt(0).toUpperCase() + item.status.replace('_', ' ').slice(1)}
            </Text>
          </View>
        </View>

        <View style={styles.routeContainer}>
          <View style={styles.routeIndicator}>
            <View style={[styles.routeDot, { backgroundColor: Colors.success }]} />
            <View style={styles.routeDash} />
            <View style={[styles.routeDot, { backgroundColor: Colors.danger }]} />
          </View>
          <View style={styles.routeTexts}>
            <Text style={styles.routeAddress} numberOfLines={1}>{item.pickupAddress}</Text>
            <Text style={styles.routeAddress} numberOfLines={1}>{item.dropAddress}</Text>
          </View>
        </View>

        <View style={styles.rideFooter}>
          <View style={styles.rideMeta}>
            <Text style={styles.rideDate}>{formatDate(item.createdAt)} • {formatTime(item.createdAt)}</Text>
            <Text style={styles.rideDistance}>{item.distance} km</Text>
          </View>
          <Text style={styles.rideFare}>₹{item.totalFare}</Text>
        </View>

        {item.isBusiness && (
          <View style={styles.businessBadge}>
            <Ionicons name="briefcase" size={12} color={Colors.accent} />
            <Text style={styles.businessBadgeText}>Business</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Rides</Text>
        <Text style={styles.subtitle}>{rides.length} rides total</Text>
      </View>

      <FlatList
        data={rides}
        renderItem={renderRide}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); fetchRides(); }}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="car-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>No rides yet</Text>
            <Text style={styles.emptySubtitle}>Your ride history will appear here</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  list: { paddingHorizontal: Spacing.xl, paddingBottom: 100 },
  rideCard: {
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  rideHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: Spacing.md,
  },
  rideTypeContainer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rideType: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 4, paddingHorizontal: Spacing.sm, borderRadius: BorderRadius.full,
  },
  statusText: { fontSize: FontSize.xs, fontWeight: '600' },
  routeContainer: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.md },
  routeIndicator: { alignItems: 'center', paddingTop: 4 },
  routeDot: { width: 8, height: 8, borderRadius: 4 },
  routeDash: {
    width: 1, height: 20, backgroundColor: Colors.border, marginVertical: 2,
  },
  routeTexts: { flex: 1, justifyContent: 'space-between', gap: Spacing.md },
  routeAddress: { fontSize: FontSize.sm, color: Colors.text },
  rideFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: Spacing.md,
  },
  rideMeta: {},
  rideDate: { fontSize: FontSize.xs, color: Colors.textMuted },
  rideDistance: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 2 },
  rideFare: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.primary },
  businessBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    position: 'absolute', top: Spacing.md, right: 80,
    backgroundColor: Colors.accent + '15', paddingVertical: 2,
    paddingHorizontal: Spacing.sm, borderRadius: BorderRadius.full,
  },
  businessBadgeText: { fontSize: FontSize.xs, color: Colors.accent, fontWeight: '500' },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: FontSize.lg, fontWeight: '600', color: Colors.text, marginTop: Spacing.lg },
  emptySubtitle: { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: Spacing.xs },
});
