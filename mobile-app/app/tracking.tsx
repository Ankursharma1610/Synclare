import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useRide } from '../contexts/RideContext';
import { api } from '../services/api';
import { Colors, Spacing, BorderRadius, FontSize, Shadows } from '../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const STATUS_FLOW = {
  passenger: ['searching', 'matched', 'accepted', 'arriving', 'in_progress', 'completed'],
  driver: ['accepted', 'arriving', 'in_progress', 'completed'],
};

const STATUS_MESSAGES: Record<string, { title: string; subtitle: string; icon: string }> = {
  searching: { title: 'Finding your driver...', subtitle: 'Matching you with the nearest available driver', icon: 'search' },
  matched: { title: 'Driver matched!', subtitle: 'Waiting for driver to accept', icon: 'people' },
  accepted: { title: 'Ride Confirmed!', subtitle: 'Your driver is on the way', icon: 'checkmark-circle' },
  arriving: { title: 'Driver arriving...', subtitle: 'Almost at your pickup point', icon: 'navigate' },
  in_progress: { title: 'Ride in progress', subtitle: 'Enjoy your ride! 🚗', icon: 'car-sport' },
  completed: { title: 'Ride completed! 🎉', subtitle: 'Thank you for riding with Synclare', icon: 'flag' },
  cancelled: { title: 'Ride cancelled', subtitle: 'This ride was cancelled', icon: 'close-circle' },
};

export default function TrackingScreen() {
  const { user } = useAuth();
  const { activeRide, setActiveRide } = useRide();
  const [rideStatus, setRideStatus] = useState(activeRide?.status || 'searching');
  const [eta, setEta] = useState(5);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const isDriver = user?.activeRole === 'driver';

  useEffect(() => {
    // Pulse animation for searching/arriving
    if (['searching', 'arriving'].includes(rideStatus)) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 0, duration: 1200, useNativeDriver: true }),
        ])
      ).start();
    }

    // Simulate status progression for demo
    if (rideStatus === 'searching') {
      const t = setTimeout(() => setRideStatus('matched'), 3000);
      return () => clearTimeout(t);
    }
    if (rideStatus === 'matched') {
      const t = setTimeout(() => setRideStatus('accepted'), 2000);
      return () => clearTimeout(t);
    }
    if (rideStatus === 'accepted') {
      const t = setTimeout(() => { setRideStatus('arriving'); setEta(3); }, 3000);
      return () => clearTimeout(t);
    }
  }, [rideStatus]);

  // ETA countdown
  useEffect(() => {
    if (['accepted', 'arriving'].includes(rideStatus) && eta > 0) {
      const interval = setInterval(() => setEta(prev => Math.max(0, prev - 1)), 60000);
      return () => clearInterval(interval);
    }
  }, [rideStatus, eta]);

  const handleDriverAction = async () => {
    if (!activeRide) return;
    try {
      if (rideStatus === 'accepted') {
        setRideStatus('arriving');
        setEta(2);
      } else if (rideStatus === 'arriving') {
        await api.driver.startRide(activeRide.id);
        setRideStatus('in_progress');
      } else if (rideStatus === 'in_progress') {
        await api.driver.completeRide(activeRide.id);
        setRideStatus('completed');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const cancelRide = async () => {
    if (!activeRide) return;
    try {
      await api.ride.cancel(activeRide.id, 'Changed my mind');
      setRideStatus('cancelled');
      setTimeout(() => {
        setActiveRide(null);
        router.replace('/(tabs)/home');
      }, 1500);
    } catch (e) {
      console.error(e);
    }
  };

  const goHome = () => {
    setActiveRide(null);
    router.replace('/(tabs)/home');
  };

  const statusInfo = STATUS_MESSAGES[rideStatus] || STATUS_MESSAGES.searching;
  const pulseScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.3] });
  const pulseOpacity = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.6, 0] });

  return (
    <SafeAreaView style={styles.container}>
      {/* Map Area */}
      <View style={styles.mapArea}>
        <View style={styles.mapPlaceholder}>
          {/* Animated center point */}
          <View style={styles.mapCenter}>
            <Animated.View style={[styles.pulse, {
              transform: [{ scale: pulseScale }],
              opacity: pulseOpacity,
            }]} />
            <View style={styles.centerDot}>
              <Ionicons name={isDriver ? 'car' : 'person'} size={20} color="#FFF" />
            </View>
          </View>

          {/* Route indicator */}
          {activeRide && (
            <View style={styles.routeOverlay}>
              <View style={styles.routePoint}>
                <View style={[styles.routeMarker, { backgroundColor: Colors.success }]} />
                <Text style={styles.routePointText}>{activeRide.pickupAddress}</Text>
              </View>
              <View style={styles.routeDash} />
              <View style={styles.routePoint}>
                <View style={[styles.routeMarker, { backgroundColor: Colors.danger }]} />
                <Text style={styles.routePointText}>{activeRide.dropAddress}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Back button */}
        <TouchableOpacity style={styles.backButton} onPress={goHome}>
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </TouchableOpacity>

        {/* ETA Badge */}
        {['accepted', 'arriving'].includes(rideStatus) && (
          <View style={styles.etaBadge}>
            <Text style={styles.etaValue}>{eta}</Text>
            <Text style={styles.etaLabel}>min away</Text>
          </View>
        )}
      </View>

      {/* Bottom Card */}
      <View style={styles.bottomCard}>
        {/* Status Progress */}
        <View style={styles.statusSection}>
          <View style={[styles.statusIcon, { backgroundColor: rideStatus === 'completed' ? Colors.success + '20' : Colors.primary + '20' }]}>
            <Ionicons
              name={statusInfo.icon as any}
              size={28}
              color={rideStatus === 'completed' ? Colors.success : Colors.primary}
            />
          </View>
          <Text style={styles.statusTitle}>{statusInfo.title}</Text>
          <Text style={styles.statusSubtitle}>{statusInfo.subtitle}</Text>
        </View>

        {/* Progress Steps */}
        <View style={styles.progressBar}>
          {STATUS_FLOW.passenger.slice(0, -1).map((step, i) => (
            <React.Fragment key={step}>
              <View style={[
                styles.progressDot,
                STATUS_FLOW.passenger.indexOf(rideStatus) >= i && styles.progressDotActive,
              ]} />
              {i < STATUS_FLOW.passenger.length - 2 && (
                <View style={[
                  styles.progressLine,
                  STATUS_FLOW.passenger.indexOf(rideStatus) > i && styles.progressLineActive,
                ]} />
              )}
            </React.Fragment>
          ))}
        </View>

        {/* Ride Details */}
        {activeRide && (
          <View style={styles.rideInfo}>
            <View style={styles.rideInfoRow}>
              <View style={styles.rideInfoItem}>
                <Ionicons name="cash-outline" size={18} color={Colors.textSecondary} />
                <Text style={styles.rideInfoValue}>₹{activeRide.totalFare}</Text>
              </View>
              <View style={styles.rideInfoItem}>
                <Ionicons name="navigate-outline" size={18} color={Colors.textSecondary} />
                <Text style={styles.rideInfoValue}>{activeRide.distance} km</Text>
              </View>
              <View style={styles.rideInfoItem}>
                <Ionicons name="time-outline" size={18} color={Colors.textSecondary} />
                <Text style={styles.rideInfoValue}>~{activeRide.duration} min</Text>
              </View>
            </View>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actions}>
          {isDriver && ['accepted', 'arriving', 'in_progress'].includes(rideStatus) ? (
            <TouchableOpacity style={styles.primaryButton} onPress={handleDriverAction}>
              <Text style={styles.primaryButtonText}>
                {rideStatus === 'accepted' ? "I'm Arriving" :
                 rideStatus === 'arriving' ? 'Start Trip' : 'Complete Trip'}
              </Text>
            </TouchableOpacity>
          ) : rideStatus === 'completed' ? (
            <TouchableOpacity style={[styles.primaryButton, { backgroundColor: Colors.success }]} onPress={goHome}>
              <Text style={styles.primaryButtonText}>Done</Text>
            </TouchableOpacity>
          ) : rideStatus !== 'cancelled' ? (
            <View style={styles.actionRow}>
              {['accepted', 'arriving'].includes(rideStatus) && (
                <>
                  <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="call" size={22} color={Colors.success} />
                    <Text style={styles.actionButtonLabel}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="chatbubble" size={22} color={Colors.primary} />
                    <Text style={styles.actionButtonLabel}>Chat</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionButton}>
                    <Ionicons name="share-social" size={22} color={Colors.accent} />
                    <Text style={styles.actionButtonLabel}>Share</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          ) : null}

          {!['completed', 'cancelled', 'in_progress'].includes(rideStatus) && !isDriver && (
            <TouchableOpacity style={styles.cancelButton} onPress={cancelRide}>
              <Text style={styles.cancelButtonText}>Cancel Ride</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  mapArea: { flex: 1, position: 'relative' },
  mapPlaceholder: {
    flex: 1, backgroundColor: Colors.bgCard,
    justifyContent: 'center', alignItems: 'center',
  },
  mapCenter: { alignItems: 'center', justifyContent: 'center' },
  pulse: {
    position: 'absolute', width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.primary + '30',
  },
  centerDot: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    ...Shadows.glow,
  },
  routeOverlay: {
    position: 'absolute', bottom: 20, left: 20, right: 20,
    backgroundColor: Colors.bgGlass, borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  routePoint: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  routeMarker: { width: 8, height: 8, borderRadius: 4 },
  routePointText: { fontSize: FontSize.xs, color: Colors.text },
  routeDash: {
    width: 1, height: 12, backgroundColor: Colors.border,
    marginLeft: 3, marginVertical: 2,
  },
  backButton: {
    position: 'absolute', top: 16, left: 16,
    width: 44, height: 44, borderRadius: BorderRadius.md,
    backgroundColor: Colors.bgGlass, justifyContent: 'center', alignItems: 'center',
  },
  etaBadge: {
    position: 'absolute', top: 16, right: 16,
    backgroundColor: Colors.primary, borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.sm, paddingHorizontal: Spacing.lg,
    alignItems: 'center', ...Shadows.glow,
  },
  etaValue: { fontSize: FontSize.xxl, fontWeight: '800', color: '#FFF' },
  etaLabel: { fontSize: FontSize.xs, color: 'rgba(255,255,255,0.8)' },

  bottomCard: {
    backgroundColor: Colors.bgCard, borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl, padding: Spacing.xxl,
    borderTopWidth: 1, borderColor: Colors.border,
  },
  statusSection: { alignItems: 'center', marginBottom: Spacing.xl },
  statusIcon: {
    width: 60, height: 60, borderRadius: 30,
    justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.md,
  },
  statusTitle: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  statusSubtitle: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 4, textAlign: 'center' },

  progressBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.xl, paddingHorizontal: Spacing.xxl,
  },
  progressDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: Colors.bgElevated,
  },
  progressDotActive: { backgroundColor: Colors.primary },
  progressLine: { flex: 1, height: 2, backgroundColor: Colors.bgElevated, maxWidth: 40 },
  progressLineActive: { backgroundColor: Colors.primary },

  rideInfo: {
    backgroundColor: Colors.bgElevated, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.lg,
  },
  rideInfoRow: { flexDirection: 'row', justifyContent: 'space-around' },
  rideInfoItem: { alignItems: 'center', gap: 4 },
  rideInfoValue: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },

  actions: {},
  actionRow: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.xxl, marginBottom: Spacing.lg },
  actionButton: { alignItems: 'center', gap: Spacing.xs },
  actionButtonLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  primaryButton: {
    backgroundColor: Colors.primary, paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg, alignItems: 'center', ...Shadows.glow,
  },
  primaryButtonText: { color: '#FFF', fontSize: FontSize.lg, fontWeight: '700' },
  cancelButton: {
    paddingVertical: Spacing.md, alignItems: 'center',
    marginTop: Spacing.sm,
  },
  cancelButtonText: { color: Colors.danger, fontSize: FontSize.sm, fontWeight: '600' },
});
