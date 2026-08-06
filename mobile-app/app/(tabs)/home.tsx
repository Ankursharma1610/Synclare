import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Dimensions, Animated, Platform, Modal, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRide } from '../../contexts/RideContext';
import { api } from '../../services/api';
import { Colors, Spacing, BorderRadius, FontSize, Shadows } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  GURUGRAM_LOCATIONS,
  SERVICE_ZONES,
  METRO_STATIONS,
  CORPORATE_OFFICES,
  PICKUP_HOTSPOTS,
  isPeakHour,
  getZoneForCoordinates,
  getNearestMetro,
  getSmartSuggestions,
  getZoneDemand,
  haversineDistance,
  type LocationSuggestion,
  type ServiceZone,
} from '../../constants/gurugram';

const { width } = Dimensions.get('window');

type RideType = 'bike' | 'auto' | 'cab';

const RIDE_TYPES: { key: RideType; icon: string; label: string; color: string }[] = [
  { key: 'bike', icon: 'bicycle', label: 'Bike', color: Colors.bike },
  { key: 'auto', icon: 'car', label: 'Auto', color: Colors.auto },
  { key: 'cab', icon: 'car-sport', label: 'Cab', color: Colors.cab },
];

// Default user location: Sector 56, Gurugram
const DEFAULT_LAT = 28.4350;
const DEFAULT_LNG = 77.0920;

// Mock saved locations for demo
const DEMO_SAVED_LOCATIONS = [
  { label: 'home', name: 'Sector 56, Gurugram', lat: 28.4350, lng: 77.0920 },
  { label: 'office', name: 'DLF Cyber City', lat: 28.4945, lng: 77.0886 },
];

export default function HomeScreen() {
  const { user } = useAuth();
  const { setActiveRide, setIsBooking } = useRide();
  const isDriver = user?.activeRole === 'driver';

  // ============== PASSENGER STATE ==============
  const [pickup, setPickup] = useState('');
  const [drop, setDrop] = useState('');
  const [selectedRideType, setSelectedRideType] = useState<RideType>('cab');
  const [estimates, setEstimates] = useState<any>(null);
  const [isBusiness, setIsBusiness] = useState(false);
  const [isCommuteMode, setIsCommuteMode] = useState(false);
  const [pickupSuggestions, setPickupSuggestions] = useState<LocationSuggestion[]>([]);
  const [dropSuggestions, setDropSuggestions] = useState<LocationSuggestion[]>([]);
  const [selectedPickup, setSelectedPickup] = useState<LocationSuggestion | null>(null);
  const [selectedDrop, setSelectedDrop] = useState<LocationSuggestion | null>(null);
  const [loading, setLoading] = useState(false);
  const [smartSuggestions, setSmartSuggestions] = useState<LocationSuggestion[]>([]);
  const [currentZone, setCurrentZone] = useState<ServiceZone | null>(null);
  const [peakInfo, setPeakInfo] = useState(isPeakHour());
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  // ============== DRIVER STATE ==============
  const [isOnline, setIsOnline] = useState(false);
  const [pendingRides, setPendingRides] = useState<any[]>([]);
  const [zoneDemands, setZoneDemands] = useState<{ zone: ServiceZone; demand: ReturnType<typeof getZoneDemand> }[]>([]);

  // Animations
  const peakBannerAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // ============== INITIALIZATION ==============
  useEffect(() => {
    // Determine current zone locally (fast, no network needed)
    const zone = getZoneForCoordinates(DEFAULT_LAT, DEFAULT_LNG);
    setCurrentZone(zone);

    // Peak hour — local clock check
    const peak = isPeakHour();
    setPeakInfo(peak);

    if (peak.isPeak) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(peakBannerAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
          Animated.timing(peakBannerAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
        ])
      ).start();
    }

    // Pulse animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 1500, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    ).start();

    // ── PASSENGER: Fetch smart suggestions from backend ──
    if (!isDriver) {
      api.zone.getSuggestions(DEFAULT_LAT, DEFAULT_LNG)
        .then((data: any) => {
          if (data?.suggestions?.length) {
            const backendSuggestions: LocationSuggestion[] = data.suggestions.map((s: any) => ({
              name: s.name,
              lat: s.lat,
              lng: s.lng,
              type: (s.type as LocationSuggestion['type']) || 'hotspot',
              icon: s.type === 'metro' ? 'subway' : s.type === 'zone' ? 'business' : 'location',
              subtitle: s.subtitle,
              color: s.type === 'metro' ? '#F59E0B' : s.type === 'zone' ? '#10B981' : '#64748B',
            }));
            setSmartSuggestions(backendSuggestions);
          } else {
            // Fallback to local helpers
            setSmartSuggestions(getSmartSuggestions(DEFAULT_LAT, DEFAULT_LNG, DEMO_SAVED_LOCATIONS));
          }
        })
        .catch(() => {
          // Network unavailable — use local static data
          setSmartSuggestions(getSmartSuggestions(DEFAULT_LAT, DEFAULT_LNG, DEMO_SAVED_LOCATIONS));
        });
    }

    // ── DRIVER: Fetch live zone demand heatmap from backend ──
    if (isDriver) {
      api.zone.getZones()
        .then((data: any) => {
          if (data?.zones?.length) {
            // Map backend zones to the frontend ServiceZone shape with live surge
            const liveDemands = (data.zones as any[])
              .filter((z: any) => z.priority !== 'low')
              .map((z: any) => {
                const localZone = SERVICE_ZONES.find(lz => lz.slug === z.slug);
                const surge: number = z.currentSurge ?? 1.0;
                const level: 'high' | 'medium' | 'low' =
                  surge >= 1.5 ? 'high' : surge >= 1.2 ? 'medium' : 'low';
                const label =
                  level === 'high' ? '🔴 High Demand' :
                  level === 'medium' ? '🟡 Moderate Demand' : '🟢 Normal Demand';
                return {
                  zone: localZone ?? {
                    id: z.slug,
                    name: z.name,
                    slug: z.slug,
                    priority: z.priority,
                    centerLat: 28.4595,
                    centerLng: 77.0886,
                    radiusKm: 2,
                    color: '#10B981',
                    icon: 'business',
                  },
                  demand: { level, surge, label },
                };
              })
              .sort((a: any, b: any) => b.demand.surge - a.demand.surge);
            setZoneDemands(liveDemands);
          } else {
            // Fallback to local demand calculator
            const fallback = SERVICE_ZONES
              .filter(z => z.priority !== 'low')
              .map(z => ({ zone: z, demand: getZoneDemand(z.slug) }))
              .sort((a, b) => b.demand.surge - a.demand.surge);
            setZoneDemands(fallback);
          }
        })
        .catch(() => {
          const fallback = SERVICE_ZONES
            .filter(z => z.priority !== 'low')
            .map(z => ({ zone: z, demand: getZoneDemand(z.slug) }))
            .sort((a, b) => b.demand.surge - a.demand.surge);
          setZoneDemands(fallback);
        });
    }
  }, [isDriver]);

  // ============== LOCATION SEARCH ==============
  const filterLocations = (text: string): LocationSuggestion[] => {
    if (!text || text.length < 2) return [];
    const lower = text.toLowerCase();
    return GURUGRAM_LOCATIONS
      .filter(l => l.name.toLowerCase().includes(lower) || l.subtitle?.toLowerCase().includes(lower))
      .slice(0, 6);
  };

  const handlePickupChange = (text: string) => {
    setPickup(text);
    setPickupSuggestions(filterLocations(text));
    setSelectedPickup(null);
    setEstimates(null);
  };

  const handleDropChange = (text: string) => {
    setDrop(text);
    setDropSuggestions(filterLocations(text));
    setSelectedDrop(null);
    setEstimates(null);
  };

  const selectPickup = (loc: LocationSuggestion) => {
    setPickup(loc.name);
    setSelectedPickup(loc);
    setPickupSuggestions([]);
  };

  const selectDrop = (loc: LocationSuggestion) => {
    setDrop(loc.name);
    setSelectedDrop(loc);
    setDropSuggestions([]);
  };

  // ============== QUICK ACTIONS ==============
  const handleSmartSuggestion = (suggestion: LocationSuggestion) => {
    selectDrop(suggestion);
    // Auto-set pickup to current location
    if (!selectedPickup) {
      const current: LocationSuggestion = {
        name: 'Current Location',
        lat: DEFAULT_LAT,
        lng: DEFAULT_LNG,
        type: 'saved',
        icon: 'locate',
        subtitle: currentZone?.name || 'Gurugram',
      };
      setPickup('Current Location');
      setSelectedPickup(current);
    }
  };

  const handleCommuteToggle = () => {
    if (!isCommuteMode) {
      // Enable commute: auto-set home → office for morning, office → home for evening
      const peak = isPeakHour();
      const home = DEMO_SAVED_LOCATIONS[0];
      const office = DEMO_SAVED_LOCATIONS[1];

      if (peak.period === 'evening') {
        selectPickup({ name: office.name, lat: office.lat, lng: office.lng, type: 'saved', icon: 'briefcase' });
        selectDrop({ name: home.name, lat: home.lat, lng: home.lng, type: 'saved', icon: 'home' });
      } else {
        selectPickup({ name: home.name, lat: home.lat, lng: home.lng, type: 'saved', icon: 'home' });
        selectDrop({ name: office.name, lat: office.lat, lng: office.lng, type: 'saved', icon: 'briefcase' });
      }
      setIsCommuteMode(true);
    } else {
      setPickup('');
      setDrop('');
      setSelectedPickup(null);
      setSelectedDrop(null);
      setEstimates(null);
      setIsCommuteMode(false);
    }
  };

  const handleRideToMetro = () => {
    const metro = getNearestMetro(DEFAULT_LAT, DEFAULT_LNG);
    selectDrop({ name: metro.name, lat: metro.lat, lng: metro.lng, type: 'metro', icon: 'subway', subtitle: metro.line });
    if (!selectedPickup) {
      setPickup('Current Location');
      setSelectedPickup({
        name: 'Current Location', lat: DEFAULT_LAT, lng: DEFAULT_LNG, type: 'saved', icon: 'locate',
      });
    }
  };

  // ============== FARE ESTIMATE ==============
  const getEstimate = async () => {
    if (!selectedPickup || !selectedDrop) return;
    setLoading(true);
    try {
      const result = await api.ride.estimate({
        pickupLat: selectedPickup.lat, pickupLng: selectedPickup.lng,
        dropLat: selectedDrop.lat, dropLng: selectedDrop.lng,
        rideType: selectedRideType,
      });
      setEstimates(result);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedPickup && selectedDrop) {
      getEstimate();
    }
  }, [selectedPickup, selectedDrop, selectedRideType]);

  // ============== BOOKING ==============
  const bookRide = async () => {
    if (!selectedPickup || !selectedDrop || !estimates) return;
    setLoading(true);
    try {
      const result = await api.ride.book({
        pickupAddress: selectedPickup.name,
        dropAddress: selectedDrop.name,
        pickupLat: selectedPickup.lat,
        pickupLng: selectedPickup.lng,
        dropLat: selectedDrop.lat,
        dropLng: selectedDrop.lng,
        rideType: selectedRideType,
        isBusiness,
      });
      setActiveRide(result.ride);
      router.push('/tracking');
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // ============== SCHEDULE RIDE HANDLERS ==============
  const scheduleMorningCommute = async () => {
    const home = DEMO_SAVED_LOCATIONS[0];
    const office = DEMO_SAVED_LOCATIONS[1];
    try {
      await api.schedule.create({
        pickupAddress: home.name,
        dropAddress: office.name,
        pickupLat: home.lat,
        pickupLng: home.lng,
        dropLat: office.lat,
        dropLng: office.lng,
        rideType: 'cab',
        isBusiness: false,
        scheduleTime: '08:30',
        scheduleDays: 'Mon,Tue,Wed,Thu,Fri',
        isRecurring: true,
      });
      setShowScheduleModal(false);
      Alert.alert(
        '✅ Schedule Created',
        'Morning Office Commute scheduled for 8:30 AM on weekdays.',
        [{ text: 'OK' }]
      );
    } catch (e) {
      console.error('Schedule create failed:', e);
      Alert.alert('Error', 'Could not create schedule. Please try again.');
    }
  };

  const scheduleEveningReturn = async () => {
    const home = DEMO_SAVED_LOCATIONS[0];
    const office = DEMO_SAVED_LOCATIONS[1];
    try {
      await api.schedule.create({
        pickupAddress: office.name,
        dropAddress: home.name,
        pickupLat: office.lat,
        pickupLng: office.lng,
        dropLat: home.lat,
        dropLng: home.lng,
        rideType: 'cab',
        isBusiness: false,
        scheduleTime: '18:30',
        scheduleDays: 'Mon,Tue,Wed,Thu,Fri',
        isRecurring: true,
      });
      setShowScheduleModal(false);
      Alert.alert(
        '✅ Schedule Created',
        'Evening Return scheduled for 6:30 PM on weekdays.',
        [{ text: 'OK' }]
      );
    } catch (e) {
      console.error('Schedule create failed:', e);
      Alert.alert('Error', 'Could not create schedule. Please try again.');
    }
  };

  const handleCustomSchedule = () => {
    setShowScheduleModal(false);
    // Pre-fill booking card with a note to the user
    Alert.alert(
      '📅 Custom Schedule',
      'Select your pickup and drop locations below, then tap "Book Now" to proceed with scheduling.',
      [{ text: 'OK' }]
    );
  };

  // ============== DRIVER FUNCTIONS ==============
  const toggleOnline = async () => {
    try {
      if (isOnline) {
        await api.driver.goOffline();
        setIsOnline(false);
        setPendingRides([]);
      } else {
        await api.driver.goOnline(DEFAULT_LAT, DEFAULT_LNG);
        setIsOnline(true);
        const { rides } = await api.driver.pendingRides();
        setPendingRides(rides);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const acceptRide = async (rideId: string) => {
    try {
      await api.driver.acceptRide(rideId);
      const ride = await api.ride.get(rideId);
      setActiveRide(ride);
      router.push('/tracking');
    } catch (e) {
      console.error(e);
    }
  };

  // ========================================================
  // =================== DRIVER VIEW ========================
  // ========================================================
  if (isDriver) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
          {/* Driver Header */}
          <View style={styles.driverHeader}>
            <View>
              <Text style={styles.greeting}>Driver Mode</Text>
              <Text style={styles.userName}>{user?.name || 'Driver'}</Text>
            </View>
            <TouchableOpacity
              style={[styles.onlineToggle, isOnline && styles.onlineToggleActive]}
              onPress={toggleOnline}
              activeOpacity={0.8}
            >
              <View style={[styles.onlineDot, isOnline && styles.onlineDotActive]} />
              <Text style={[styles.onlineText, isOnline && styles.onlineTextActive]}>
                {isOnline ? 'Online' : 'Offline'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Zone Indicator */}
          <View style={styles.zoneIndicatorCard}>
            <View style={styles.zoneIndicatorRow}>
              <View style={[styles.zonePriorityDot, { backgroundColor: currentZone?.color || Colors.textMuted }]} />
              <View style={{ flex: 1 }}>
                <Text style={styles.zoneIndicatorLabel}>You're in</Text>
                <Text style={styles.zoneIndicatorName}>{currentZone?.name || 'Gurugram'}</Text>
              </View>
              {currentZone && (() => {
                const demand = getZoneDemand(currentZone.slug);
                return (
                  <View style={[styles.demandBadge, {
                    backgroundColor: demand.level === 'high' ? Colors.danger + '20' :
                      demand.level === 'medium' ? Colors.warning + '20' : Colors.success + '20'
                  }]}>
                    <Text style={[styles.demandBadgeText, {
                      color: demand.level === 'high' ? Colors.danger :
                        demand.level === 'medium' ? Colors.warning : Colors.success
                    }]}>
                      {demand.label}
                    </Text>
                  </View>
                );
              })()}
            </View>
          </View>

          {/* Map Placeholder */}
          <View style={styles.mapPlaceholder}>
            <View style={styles.mapContent}>
              <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
                <Ionicons name="navigate-circle" size={64} color={Colors.primary + '40'} />
              </Animated.View>
              <Text style={styles.mapText}>
                {isOnline ? 'Waiting for ride requests...' : 'Go online to start accepting rides'}
              </Text>
              <Text style={styles.mapSubText}>📍 Gurugram, Haryana</Text>
            </View>
            {isOnline && (
              <View style={styles.pulseRing}>
                <View style={styles.pulseInner} />
              </View>
            )}
          </View>

          {/* Demand Heatmap */}
          <View style={styles.heatmapSection}>
            <Text style={styles.sectionTitle}>🔥 Zone Demand</Text>
            <Text style={styles.sectionSubtitle}>Move to high-demand areas to earn more</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 20 }}>
              {zoneDemands.map(({ zone, demand }) => (
                <View key={zone.id} style={[styles.demandCard, {
                  borderColor: demand.level === 'high' ? Colors.danger + '40' :
                    demand.level === 'medium' ? Colors.warning + '40' : Colors.border,
                }]}>
                  <View style={styles.demandCardHeader}>
                    <Ionicons name={zone.icon as any} size={18} color={
                      demand.level === 'high' ? Colors.danger :
                        demand.level === 'medium' ? Colors.warning : Colors.textMuted
                    } />
                    <Text style={styles.demandCardZone}>{zone.name}</Text>
                  </View>
                  <Text style={[styles.demandCardSurge, {
                    color: demand.level === 'high' ? Colors.danger :
                      demand.level === 'medium' ? Colors.warning : Colors.success
                  }]}>{demand.surge}x surge</Text>
                  <Text style={styles.demandCardLevel}>{demand.label}</Text>
                  {demand.level === 'high' && (
                    <View style={styles.demandBonusBadge}>
                      <Text style={styles.demandBonusText}>+₹50 bonus</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>
          </View>

          {/* Repositioning Suggestion */}
          {isOnline && zoneDemands.length > 0 && zoneDemands[0].demand.level === 'high' && (
            <View style={styles.repositionCard}>
              <Ionicons name="trending-up" size={22} color={Colors.warning} />
              <View style={{ flex: 1, marginLeft: Spacing.md }}>
                <Text style={styles.repositionTitle}>🔥 Move to {zoneDemands[0].zone.name}</Text>
                <Text style={styles.repositionSubtitle}>
                  {zoneDemands[0].demand.surge}x surge active • Earn +₹50 bonus per ride
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={18} color={Colors.primary} />
            </View>
          )}

          {/* Pending Rides */}
          {isOnline && pendingRides.length > 0 && (
            <View style={styles.pendingSection}>
              <Text style={styles.sectionTitle}>Incoming Rides</Text>
              {pendingRides.map(ride => (
                <View key={ride.id} style={styles.rideRequestCard}>
                  <View style={styles.rideRequestInfo}>
                    <View style={styles.rideRequestRow}>
                      <View style={styles.pickupDot} />
                      <Text style={styles.rideRequestAddress} numberOfLines={1}>{ride.pickupAddress}</Text>
                    </View>
                    <View style={styles.routeLine} />
                    <View style={styles.rideRequestRow}>
                      <View style={styles.dropDot} />
                      <Text style={styles.rideRequestAddress} numberOfLines={1}>{ride.dropAddress}</Text>
                    </View>
                    <View style={styles.rideRequestMeta}>
                      <Text style={styles.rideRequestFare}>₹{ride.totalFare}</Text>
                      <Text style={styles.rideRequestDistance}>{ride.distance} km</Text>
                      {ride.isBusiness && (
                        <View style={styles.corpBadgeSmall}>
                          <Ionicons name="briefcase" size={10} color={Colors.accent} />
                          <Text style={styles.corpBadgeSmallText}>Corp</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.rideRequestActions}>
                    <TouchableOpacity
                      style={styles.acceptButton}
                      onPress={() => acceptRide(ride.id)}
                    >
                      <Ionicons name="checkmark" size={24} color="#FFF" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.rejectButton}>
                      <Ionicons name="close" size={24} color={Colors.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Incentives Card */}
          <View style={styles.incentivesCard}>
            <View style={styles.incentivesHeader}>
              <Ionicons name="gift" size={20} color={Colors.warning} />
              <Text style={styles.incentivesTitle}>Today's Incentives</Text>
            </View>
            <View style={styles.incentivesList}>
              <View style={styles.incentiveItem}>
                <Text style={styles.incentiveEmoji}>⏰</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.incentiveLabel}>Peak Hour Bonus</Text>
                  <Text style={styles.incentiveDesc}>8–11 AM & 5–9 PM</Text>
                </View>
                <Text style={styles.incentiveValue}>+₹30/ride</Text>
              </View>
              <View style={styles.incentiveItem}>
                <Text style={styles.incentiveEmoji}>💼</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.incentiveLabel}>Corporate Ride Bonus</Text>
                  <Text style={styles.incentiveDesc}>Cyber City & Udyog Vihar</Text>
                </View>
                <Text style={styles.incentiveValue}>+₹50/ride</Text>
              </View>
              <View style={styles.incentiveItem}>
                <Text style={styles.incentiveEmoji}>🎯</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.incentiveLabel}>Complete 10 rides today</Text>
                  <Text style={styles.incentiveDesc}>Earn a milestone bonus</Text>
                </View>
                <Text style={styles.incentiveValue}>+₹200</Text>
              </View>
            </View>
          </View>

          {/* Quick Stats */}
          <View style={styles.quickStats}>
            <View style={styles.statCard}>
              <Ionicons name="star" size={20} color={Colors.warning} />
              <Text style={styles.statValue}>{user?.driver?.rating || '5.0'}</Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="car" size={20} color={Colors.primary} />
              <Text style={styles.statValue}>{user?.driver?.totalRides || 0}</Text>
              <Text style={styles.statLabel}>Total Rides</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="wallet" size={20} color={Colors.success} />
              <Text style={styles.statValue}>₹{((user?.driver?.totalEarnings || 0) / 1000).toFixed(1)}K</Text>
              <Text style={styles.statLabel}>Earned</Text>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ========================================================
  // ================== PASSENGER VIEW ======================
  // ========================================================
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {new Date().getHours() < 12 ? 'Good Morning' : new Date().getHours() < 18 ? 'Good Afternoon' : 'Good Evening'} ✨
            </Text>
            <Text style={styles.userName}>{user?.name || 'Rider'}</Text>
          </View>
          <TouchableOpacity style={styles.avatarButton}>
            <Ionicons name="notifications-outline" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>

        {/* Peak Hour Banner */}
        {peakInfo.isPeak && (
          <Animated.View style={[styles.peakBanner, {
            opacity: peakBannerAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }),
          }]}>
            <View style={styles.peakBannerContent}>
              <Text style={styles.peakBannerEmoji}>
                {peakInfo.period === 'morning' ? '🌅' : '🌆'}
              </Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.peakBannerTitle}>
                  {peakInfo.period === 'morning' ? 'Morning Rush Hour' : 'Evening Rush Hour'}
                </Text>
                <Text style={styles.peakBannerSubtitle}>
                  Surge pricing active in Cyber City & MG Road
                </Text>
              </View>
              <View style={styles.peakSurgeBadge}>
                <Text style={styles.peakSurgeText}>1.5x–1.8x</Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Zone Indicator */}
        <View style={styles.zoneBar}>
          <View style={[styles.zonePriorityDot, { backgroundColor: currentZone?.color || Colors.textMuted }]} />
          <Text style={styles.zoneBarText}>
            📍 {currentZone?.name || 'Gurugram'}, Haryana
          </Text>
          {currentZone && (
            <Text style={styles.zoneBarDemand}>
              {getZoneDemand(currentZone.slug).label}
            </Text>
          )}
        </View>

        {/* Smart Suggestions */}
        <View style={styles.suggestionsSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestionsRow}>
            {smartSuggestions.map((suggestion, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.suggestionChip, { borderColor: (suggestion.color || Colors.border) + '40' }]}
                onPress={() => handleSmartSuggestion(suggestion)}
                activeOpacity={0.7}
              >
                <View style={[styles.suggestionChipIcon, { backgroundColor: (suggestion.color || Colors.primary) + '15' }]}>
                  <Ionicons name={suggestion.icon as any} size={16} color={suggestion.color || Colors.primary} />
                </View>
                <View style={styles.suggestionChipText}>
                  <Text style={styles.suggestionChipName} numberOfLines={1}>{suggestion.name}</Text>
                  {suggestion.subtitle && (
                    <Text style={styles.suggestionChipSubtitle} numberOfLines={1}>{suggestion.subtitle}</Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Map Placeholder */}
        <View style={styles.mapPlaceholder}>
          <View style={styles.mapContent}>
            <Ionicons name="map" size={48} color={Colors.primary + '60'} />
            <Text style={styles.mapText}>Gurugram, Haryana</Text>
          </View>
          <View style={styles.mapOverlay}>
            <View style={styles.currentLocationBadge}>
              <View style={styles.currentLocationDot} />
              <Text style={styles.currentLocationText}>You are here</Text>
            </View>
          </View>
        </View>

        {/* Booking Card */}
        <View style={styles.bookingCard}>
          <View style={styles.bookingTitleRow}>
            <Text style={styles.bookingTitle}>Where to?</Text>
            {/* Commute Mode Toggle */}
            <TouchableOpacity
              style={[styles.commuteToggle, isCommuteMode && styles.commuteToggleActive]}
              onPress={handleCommuteToggle}
              activeOpacity={0.7}
            >
              <Ionicons name="repeat" size={14} color={isCommuteMode ? '#FFF' : Colors.primary} />
              <Text style={[styles.commuteToggleText, isCommuteMode && { color: '#FFF' }]}>
                Office Commute
              </Text>
            </TouchableOpacity>
          </View>

          {/* Pickup */}
          <View style={styles.locationInput}>
            <View style={[styles.locationDot, { backgroundColor: Colors.success }]} />
            <TextInput
              style={styles.locationText}
              placeholder="Enter pickup location"
              placeholderTextColor={Colors.textMuted}
              value={pickup}
              onChangeText={handlePickupChange}
            />
            <TouchableOpacity onPress={() => {
              setPickup('Current Location');
              selectPickup({
                name: 'Current Location', lat: DEFAULT_LAT, lng: DEFAULT_LNG,
                type: 'saved', icon: 'locate', subtitle: currentZone?.name || 'Gurugram',
              });
            }}>
              <Ionicons name="locate" size={20} color={Colors.primary} />
            </TouchableOpacity>
          </View>
          {pickupSuggestions.length > 0 && (
            <View style={styles.suggestions}>
              {pickupSuggestions.map((loc, i) => (
                <TouchableOpacity key={i} style={styles.suggestionItem} onPress={() => selectPickup(loc)}>
                  <View style={[styles.suggItemIcon, { backgroundColor: (loc.color || Colors.primary) + '15' }]}>
                    <Ionicons name={loc.icon as any} size={14} color={loc.color || Colors.textMuted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.suggestionText}>{loc.name}</Text>
                    {loc.subtitle && <Text style={styles.suggestionSubtext}>{loc.subtitle}</Text>}
                  </View>
                  <Text style={styles.suggestionType}>{loc.type}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.locationDivider} />

          {/* Drop */}
          <View style={styles.locationInput}>
            <View style={[styles.locationDot, { backgroundColor: Colors.danger }]} />
            <TextInput
              style={styles.locationText}
              placeholder="Enter drop location"
              placeholderTextColor={Colors.textMuted}
              value={drop}
              onChangeText={handleDropChange}
            />
          </View>
          {dropSuggestions.length > 0 && (
            <View style={styles.suggestions}>
              {dropSuggestions.map((loc, i) => (
                <TouchableOpacity key={i} style={styles.suggestionItem} onPress={() => selectDrop(loc)}>
                  <View style={[styles.suggItemIcon, { backgroundColor: (loc.color || Colors.primary) + '15' }]}>
                    <Ionicons name={loc.icon as any} size={14} color={loc.color || Colors.textMuted} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.suggestionText}>{loc.name}</Text>
                    {loc.subtitle && <Text style={styles.suggestionSubtext}>{loc.subtitle}</Text>}
                  </View>
                  <Text style={styles.suggestionType}>{loc.type}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Corporate Toggle */}
          {user?.accountType === 'corporate' && (
            <TouchableOpacity
              style={[styles.businessToggle, isBusiness && styles.businessToggleActive]}
              onPress={() => setIsBusiness(!isBusiness)}
            >
              <Ionicons name="briefcase" size={18} color={isBusiness ? '#FFF' : Colors.textMuted} />
              <Text style={[styles.businessToggleText, isBusiness && { color: '#FFF' }]}>
                Business Ride
              </Text>
              <View style={[styles.toggleSwitch, isBusiness && styles.toggleSwitchActive]}>
                <View style={[styles.toggleThumb, isBusiness && styles.toggleThumbActive]} />
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* Ride Type Selection */}
        {selectedPickup && selectedDrop && (
          <View style={styles.rideTypeSection}>
            <Text style={styles.sectionTitle}>Choose Ride Type</Text>
            <View style={styles.rideTypeRow}>
              {RIDE_TYPES.map(type => {
                const est = estimates?.estimates?.[type.key];
                return (
                  <TouchableOpacity
                    key={type.key}
                    style={[styles.rideTypeCard, selectedRideType === type.key && { borderColor: type.color }]}
                    onPress={() => setSelectedRideType(type.key)}
                    activeOpacity={0.8}
                  >
                    {selectedRideType === type.key && (
                      <View style={[styles.rideTypeCheck, { backgroundColor: type.color }]}>
                        <Ionicons name="checkmark" size={12} color="#FFF" />
                      </View>
                    )}
                    <Ionicons name={type.icon as any} size={28} color={selectedRideType === type.key ? type.color : Colors.textMuted} />
                    <Text style={[styles.rideTypeName, selectedRideType === type.key && { color: type.color }]}>
                      {type.label}
                    </Text>
                    {est && (
                      <>
                        <Text style={styles.rideTypeFare}>₹{est.fare}</Text>
                        <Text style={styles.rideTypeEta}>{est.eta} min</Text>
                      </>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* Fare Summary */}
        {estimates && selectedPickup && selectedDrop && (
          <View style={styles.fareSummary}>
            {/* Surge info */}
            {estimates.surgeFactor > 1.0 && (
              <View style={styles.surgeWarning}>
                <Ionicons name="trending-up" size={16} color={Colors.warning} />
                <Text style={styles.surgeWarningText}>
                  {estimates.surgeFactor}x surge — {peakInfo.isPeak ? peakInfo.label : 'High demand area'}
                </Text>
              </View>
            )}
            <View style={styles.fareRow}>
              <Text style={styles.fareLabel}>Distance</Text>
              <Text style={styles.fareValue}>{estimates.distance} km</Text>
            </View>
            <View style={styles.fareRow}>
              <Text style={styles.fareLabel}>Duration</Text>
              <Text style={styles.fareValue}>~{estimates.duration} min</Text>
            </View>
            {isCommuteMode && (
              <View style={styles.fareRow}>
                <Text style={[styles.fareLabel, { color: Colors.success }]}>Commute discount</Text>
                <Text style={[styles.fareValue, { color: Colors.success }]}>-10%</Text>
              </View>
            )}
            <View style={styles.fareDivider} />
            <View style={styles.fareRow}>
              <Text style={styles.fareTotalLabel}>Total Fare</Text>
              <Text style={styles.fareTotalValue}>₹{estimates.selectedEstimate?.fare || 0}</Text>
            </View>

            <TouchableOpacity
              style={styles.bookButton}
              onPress={bookRide}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.bookButtonText}>
                {loading ? 'Booking...' : 'Book Now'}
              </Text>
              <Ionicons name="arrow-forward" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionRow}>
            {[
              { icon: 'subway', label: 'Ride to\nMetro', color: Colors.warning, onPress: handleRideToMetro },
              { icon: 'repeat', label: 'Office\nCommute', color: Colors.primary, onPress: handleCommuteToggle },
              { icon: 'calendar', label: 'Schedule\nRide', color: Colors.accent, onPress: () => setShowScheduleModal(true) },
              { icon: 'bookmark', label: 'Saved\nPlaces', color: Colors.success, onPress: () => {} },
            ].map((action) => (
              <TouchableOpacity key={action.label} style={styles.actionCard} onPress={action.onPress}>
                <View style={[styles.actionIcon, { backgroundColor: action.color + '15' }]}>
                  <Ionicons name={action.icon as any} size={22} color={action.color} />
                </View>
                <Text style={styles.actionLabel}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Metro Stations Section */}
        <View style={styles.metroSection}>
          <Text style={styles.sectionTitle}>🚇 Metro Stations</Text>
          <Text style={styles.sectionSubtitle}>Quick ride to metro</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 20 }}>
            {METRO_STATIONS.map(metro => {
              const dist = haversineDistance(DEFAULT_LAT, DEFAULT_LNG, metro.lat, metro.lng);
              return (
                <TouchableOpacity
                  key={metro.id}
                  style={styles.metroCard}
                  activeOpacity={0.7}
                  onPress={() => handleSmartSuggestion({
                    name: metro.name, lat: metro.lat, lng: metro.lng,
                    type: 'metro', icon: 'subway', subtitle: metro.line,
                  })}
                >
                  <View style={styles.metroCardIcon}>
                    <Ionicons name="subway" size={20} color={Colors.warning} />
                  </View>
                  <Text style={styles.metroCardName} numberOfLines={1}>{metro.name}</Text>
                  <Text style={styles.metroCardLine}>{metro.line}</Text>
                  <Text style={styles.metroCardDist}>{dist.toFixed(1)} km</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Corporate Offices Section */}
        <View style={styles.corpSection}>
          <Text style={styles.sectionTitle}>🏢 Corporate Offices</Text>
          <Text style={styles.sectionSubtitle}>Popular destinations in Gurugram</Text>
          {CORPORATE_OFFICES.slice(0, 4).map(office => (
            <TouchableOpacity
              key={office.id}
              style={styles.corpCard}
              activeOpacity={0.7}
              onPress={() => handleSmartSuggestion({
                name: `${office.companyName} — ${office.campus}`,
                lat: office.lat, lng: office.lng,
                type: 'office', icon: 'business', subtitle: office.address,
              })}
            >
              <View style={styles.corpCardIcon}>
                <Ionicons name="business" size={18} color={Colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.corpCardName}>{office.companyName}</Text>
                <Text style={styles.corpCardAddr} numberOfLines={1}>{office.address}</Text>
              </View>
              <View style={styles.corpCardZoneBadge}>
                <Text style={styles.corpCardZoneText}>{office.zoneName}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

      </ScrollView>

      {/* Schedule Ride Modal */}
      <Modal
        visible={showScheduleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowScheduleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📅 Schedule a Ride</Text>
              <TouchableOpacity onPress={() => setShowScheduleModal(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Set up daily or weekly recurring rides</Text>

            <TouchableOpacity style={styles.scheduleOption} onPress={scheduleMorningCommute} activeOpacity={0.75}>
              <Ionicons name="sunny" size={20} color={Colors.warning} />
              <View style={{ flex: 1, marginLeft: Spacing.md }}>
                <Text style={styles.scheduleOptionTitle}>Morning Office Commute</Text>
                <Text style={styles.scheduleOptionDesc}>Home → Office • 8:30 AM • Weekdays</Text>
              </View>
              <View style={styles.scheduleAddBtn}>
                <Ionicons name="add" size={18} color="#FFF" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.scheduleOption} onPress={scheduleEveningReturn} activeOpacity={0.75}>
              <Ionicons name="moon" size={20} color={Colors.accent} />
              <View style={{ flex: 1, marginLeft: Spacing.md }}>
                <Text style={styles.scheduleOptionTitle}>Evening Return</Text>
                <Text style={styles.scheduleOptionDesc}>Office → Home • 6:30 PM • Weekdays</Text>
              </View>
              <View style={styles.scheduleAddBtn}>
                <Ionicons name="add" size={18} color="#FFF" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.scheduleOption} onPress={handleCustomSchedule} activeOpacity={0.75}>
              <Ionicons name="create" size={20} color={Colors.primary} />
              <View style={{ flex: 1, marginLeft: Spacing.md }}>
                <Text style={styles.scheduleOptionTitle}>Custom Schedule</Text>
                <Text style={styles.scheduleOptionDesc}>Choose your own route & time</Text>
              </View>
              <View style={styles.scheduleAddBtn}>
                <Ionicons name="arrow-forward" size={18} color="#FFF" />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowScheduleModal(false)}
            >
              <Text style={styles.modalCloseButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ==========================================
// STYLES
// ==========================================
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },

  // ========== Header ==========
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
  },
  greeting: { fontSize: FontSize.sm, color: Colors.textSecondary },
  userName: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  avatarButton: {
    width: 44, height: 44, borderRadius: BorderRadius.full,
    backgroundColor: Colors.bgElevated, justifyContent: 'center', alignItems: 'center',
  },

  // ========== Peak Hour Banner ==========
  peakBanner: {
    marginHorizontal: Spacing.xl, marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg, overflow: 'hidden',
    borderWidth: 1, borderColor: Colors.warning + '30',
    backgroundColor: Colors.warning + '10',
  },
  peakBannerContent: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  peakBannerEmoji: { fontSize: 24 },
  peakBannerTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.warning },
  peakBannerSubtitle: { fontSize: FontSize.xs, color: Colors.textSecondary, marginTop: 1 },
  peakSurgeBadge: {
    backgroundColor: Colors.warning + '25', paddingHorizontal: Spacing.sm,
    paddingVertical: 3, borderRadius: BorderRadius.sm,
  },
  peakSurgeText: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.warning },

  // ========== Zone Indicator ==========
  zoneBar: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingHorizontal: Spacing.xl, marginBottom: Spacing.md,
  },
  zoneBarText: { fontSize: FontSize.sm, color: Colors.textSecondary, flex: 1 },
  zoneBarDemand: { fontSize: FontSize.xs, color: Colors.textMuted },
  zonePriorityDot: { width: 8, height: 8, borderRadius: 4 },

  // ========== Smart Suggestions ==========
  suggestionsSection: { marginBottom: Spacing.md },
  suggestionsRow: {
    paddingHorizontal: Spacing.xl, gap: Spacing.sm,
  },
  suggestionChip: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md, paddingHorizontal: Spacing.md,
    borderWidth: 1, gap: Spacing.sm, minWidth: 160, maxWidth: 220,
  },
  suggestionChipIcon: {
    width: 32, height: 32, borderRadius: BorderRadius.sm,
    justifyContent: 'center', alignItems: 'center',
  },
  suggestionChipText: { flex: 1 },
  suggestionChipName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },
  suggestionChipSubtitle: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },

  // ========== Map ==========
  mapPlaceholder: {
    height: 180, marginHorizontal: Spacing.xl, borderRadius: BorderRadius.xl,
    backgroundColor: Colors.bgCard, overflow: 'hidden', position: 'relative',
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.xl,
  },
  mapContent: {
    flex: 1, justifyContent: 'center', alignItems: 'center',
  },
  mapText: { color: Colors.textMuted, fontSize: FontSize.sm, marginTop: Spacing.sm },
  mapSubText: { color: Colors.textMuted, fontSize: FontSize.xs, marginTop: 2 },
  mapOverlay: { position: 'absolute', bottom: Spacing.md, left: Spacing.md },
  currentLocationBadge: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    backgroundColor: Colors.bgGlass, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm, borderRadius: BorderRadius.full,
  },
  currentLocationDot: {
    width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary,
  },
  currentLocationText: { fontSize: FontSize.xs, color: Colors.text, fontWeight: '500' },

  // ========== Booking Card ==========
  bookingCard: {
    marginHorizontal: Spacing.xl, backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.xl, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.xl,
  },
  bookingTitleRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  bookingTitle: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  commuteToggle: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingVertical: 5, paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full, borderWidth: 1,
    borderColor: Colors.primary + '40', backgroundColor: Colors.primary + '10',
  },
  commuteToggleActive: {
    backgroundColor: Colors.primary, borderColor: Colors.primary,
  },
  commuteToggleText: {
    fontSize: FontSize.xs, fontWeight: '600', color: Colors.primary,
  },

  // ========== Location Inputs ==========
  locationInput: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  locationDot: { width: 10, height: 10, borderRadius: 5 },
  locationText: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  locationDivider: {
    borderBottomWidth: 1, borderBottomColor: Colors.border,
    marginLeft: 26, marginVertical: Spacing.xs,
  },
  suggestions: {
    backgroundColor: Colors.bgElevated, borderRadius: BorderRadius.md,
    marginLeft: 26, marginBottom: Spacing.sm, overflow: 'hidden',
  },
  suggestionItem: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingVertical: Spacing.md, paddingHorizontal: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  suggItemIcon: {
    width: 28, height: 28, borderRadius: BorderRadius.sm,
    justifyContent: 'center', alignItems: 'center',
  },
  suggestionText: { fontSize: FontSize.sm, color: Colors.text },
  suggestionSubtext: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },
  suggestionType: {
    fontSize: FontSize.xs, color: Colors.textMuted, textTransform: 'uppercase',
    backgroundColor: Colors.bgCard, paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: BorderRadius.sm, overflow: 'hidden',
  },

  // ========== Business Toggle ==========
  businessToggle: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    marginTop: Spacing.lg, paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.bgElevated, borderRadius: BorderRadius.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  businessToggleActive: { borderColor: Colors.accent, backgroundColor: Colors.accent + '15' },
  businessToggleText: { flex: 1, fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMuted },
  toggleSwitch: {
    width: 40, height: 22, borderRadius: 11,
    backgroundColor: Colors.bgInput, padding: 2,
  },
  toggleSwitchActive: { backgroundColor: Colors.accent },
  toggleThumb: {
    width: 18, height: 18, borderRadius: 9,
    backgroundColor: Colors.textMuted,
  },
  toggleThumbActive: { backgroundColor: '#FFF', alignSelf: 'flex-end' },

  // ========== Ride Type ==========
  rideTypeSection: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  sectionTitle: {
    fontSize: FontSize.lg, fontWeight: '700', color: Colors.text,
    marginBottom: Spacing.md,
  },
  sectionSubtitle: {
    fontSize: FontSize.sm, color: Colors.textMuted, marginTop: -Spacing.sm, marginBottom: Spacing.md,
  },
  rideTypeRow: { flexDirection: 'row', gap: Spacing.md },
  rideTypeCard: {
    flex: 1, alignItems: 'center', padding: Spacing.lg,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    borderWidth: 1.5, borderColor: Colors.border, position: 'relative',
  },
  rideTypeCheck: {
    position: 'absolute', top: 6, right: 6,
    width: 18, height: 18, borderRadius: 9,
    justifyContent: 'center', alignItems: 'center',
  },
  rideTypeName: {
    fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary,
    marginTop: Spacing.sm,
  },
  rideTypeFare: {
    fontSize: FontSize.lg, fontWeight: '700', color: Colors.text, marginTop: Spacing.xs,
  },
  rideTypeEta: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },

  // ========== Fare Summary ==========
  fareSummary: {
    marginHorizontal: Spacing.xl, backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.xl, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.xl,
  },
  surgeWarning: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.warning + '10', paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md, borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.warning + '20',
  },
  surgeWarningText: { fontSize: FontSize.xs, color: Colors.warning, fontWeight: '500' },
  fareRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Spacing.sm },
  fareLabel: { fontSize: FontSize.sm, color: Colors.textSecondary },
  fareValue: { fontSize: FontSize.sm, color: Colors.text, fontWeight: '600' },
  fareDivider: { borderBottomWidth: 1, borderBottomColor: Colors.border, marginVertical: Spacing.md },
  fareTotalLabel: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  fareTotalValue: { fontSize: FontSize.xl, fontWeight: '800', color: Colors.primary },
  bookButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.primary, paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg, marginTop: Spacing.lg, ...Shadows.glow,
  },
  bookButtonText: { color: '#FFF', fontSize: FontSize.lg, fontWeight: '700' },

  // ========== Quick Actions ==========
  quickActions: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  actionRow: { flexDirection: 'row', gap: Spacing.md },
  actionCard: { flex: 1, alignItems: 'center' },
  actionIcon: {
    width: 52, height: 52, borderRadius: BorderRadius.lg,
    justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.sm,
  },
  actionLabel: { fontSize: FontSize.xs, color: Colors.textSecondary, fontWeight: '500', textAlign: 'center' },

  // ========== Metro Section ==========
  metroSection: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  metroCard: {
    width: 140, backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border, alignItems: 'center',
  },
  metroCardIcon: {
    width: 40, height: 40, borderRadius: BorderRadius.md,
    backgroundColor: Colors.warning + '15', justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  metroCardName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text, textAlign: 'center' },
  metroCardLine: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  metroCardDist: { fontSize: FontSize.xs, color: Colors.primary, fontWeight: '600', marginTop: Spacing.sm },

  // ========== Corporate Section ==========
  corpSection: { marginHorizontal: Spacing.xl, marginBottom: Spacing.xxxl },
  corpCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  corpCardIcon: {
    width: 36, height: 36, borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primary + '15', justifyContent: 'center', alignItems: 'center',
  },
  corpCardName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },
  corpCardAddr: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },
  corpCardZoneBadge: {
    backgroundColor: Colors.bgElevated, paddingHorizontal: Spacing.sm,
    paddingVertical: 3, borderRadius: BorderRadius.sm,
  },
  corpCardZoneText: { fontSize: FontSize.xs, color: Colors.textSecondary },

  // ========== Driver: Header & Toggle ==========
  driverHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
  },
  onlineToggle: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    paddingVertical: Spacing.md, paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.full, backgroundColor: Colors.bgElevated,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  onlineToggleActive: { borderColor: Colors.success, backgroundColor: Colors.success + '15' },
  onlineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.textMuted },
  onlineDotActive: { backgroundColor: Colors.success },
  onlineText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.textMuted },
  onlineTextActive: { color: Colors.success },

  // ========== Driver: Zone Indicator ==========
  zoneIndicatorCard: {
    marginHorizontal: Spacing.xl, marginBottom: Spacing.md,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border,
  },
  zoneIndicatorRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  zoneIndicatorLabel: { fontSize: FontSize.xs, color: Colors.textMuted },
  zoneIndicatorName: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },

  // ========== Driver: Demand Heatmap ==========
  heatmapSection: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl },
  demandCard: {
    width: 150, backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1,
  },
  demandCardHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  demandCardZone: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },
  demandCardSurge: { fontSize: FontSize.xl, fontWeight: '800', marginBottom: 2 },
  demandCardLevel: { fontSize: FontSize.xs, color: Colors.textMuted },
  demandBadge: {
    paddingHorizontal: Spacing.sm, paddingVertical: 3, borderRadius: BorderRadius.sm,
  },
  demandBadgeText: { fontSize: FontSize.xs, fontWeight: '600' },
  demandBonusBadge: {
    marginTop: Spacing.sm, backgroundColor: Colors.warning + '15',
    paddingVertical: 3, paddingHorizontal: Spacing.sm, borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
  },
  demandBonusText: { fontSize: FontSize.xs, fontWeight: '600', color: Colors.warning },

  // ========== Driver: Reposition Card ==========
  repositionCard: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: Spacing.xl, marginBottom: Spacing.xl,
    backgroundColor: Colors.warning + '10', borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.warning + '25',
  },
  repositionTitle: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.text },
  repositionSubtitle: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },

  // ========== Driver: Pending Rides ==========
  pendingSection: { paddingHorizontal: Spacing.xl, marginTop: Spacing.lg },
  rideRequestCard: {
    flexDirection: 'row', backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg, padding: Spacing.lg, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  rideRequestInfo: { flex: 1 },
  rideRequestRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  pickupDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success },
  dropDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.danger },
  routeLine: {
    width: 1, height: 12, backgroundColor: Colors.border,
    marginLeft: 3, marginVertical: 2,
  },
  rideRequestAddress: { fontSize: FontSize.sm, color: Colors.text, flex: 1 },
  rideRequestMeta: { flexDirection: 'row', gap: Spacing.lg, marginTop: Spacing.md, alignItems: 'center' },
  rideRequestFare: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.primary },
  rideRequestDistance: { fontSize: FontSize.sm, color: Colors.textSecondary, alignSelf: 'center' },
  corpBadgeSmall: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: Colors.accent + '15', paddingHorizontal: 6,
    paddingVertical: 2, borderRadius: BorderRadius.sm,
  },
  corpBadgeSmallText: { fontSize: FontSize.xs, color: Colors.accent, fontWeight: '500' },
  rideRequestActions: { justifyContent: 'center', gap: Spacing.sm, marginLeft: Spacing.md },
  acceptButton: {
    width: 44, height: 44, borderRadius: BorderRadius.md,
    backgroundColor: Colors.success, justifyContent: 'center', alignItems: 'center',
  },
  rejectButton: {
    width: 44, height: 44, borderRadius: BorderRadius.md,
    backgroundColor: Colors.bgElevated, justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: Colors.danger + '30',
  },

  // ========== Driver: Incentives ==========
  incentivesCard: {
    marginHorizontal: Spacing.xl, marginBottom: Spacing.xl,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border,
  },
  incentivesHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md },
  incentivesTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.text },
  incentivesList: { gap: Spacing.md },
  incentiveItem: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.bgElevated, borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md, paddingHorizontal: Spacing.md,
  },
  incentiveEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
  incentiveLabel: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },
  incentiveDesc: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },
  incentiveValue: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.success },

  // ========== Driver: Quick Stats ==========
  quickStats: {
    flexDirection: 'row', gap: Spacing.md,
    paddingHorizontal: Spacing.xl, marginBottom: Spacing.xxxl,
  },
  statCard: {
    flex: 1, alignItems: 'center', backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border,
  },
  statValue: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text, marginTop: Spacing.sm },
  statLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },

  // ========== Driver: Pulse ==========
  pulseRing: {
    position: 'absolute', top: '50%', left: '50%',
    marginTop: -40, marginLeft: -40,
    width: 80, height: 80, borderRadius: 40,
    borderWidth: 2, borderColor: Colors.primary + '30',
  },
  pulseInner: {
    width: '100%', height: '100%', borderRadius: 40,
    backgroundColor: Colors.primary + '10',
  },

  // ========== Schedule Modal ==========
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bgCard,
    borderTopLeftRadius: BorderRadius.xxl, borderTopRightRadius: BorderRadius.xxl,
    padding: Spacing.xxl, paddingBottom: 40,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  modalTitle: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  modalSubtitle: { fontSize: FontSize.sm, color: Colors.textMuted, marginBottom: Spacing.xxl },
  scheduleOption: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.bgElevated, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.md,
    borderWidth: 1, borderColor: Colors.border,
  },
  scheduleOptionTitle: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },
  scheduleOptionDesc: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  scheduleAddBtn: {
    width: 32, height: 32, borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  modalCloseButton: {
    marginTop: Spacing.lg, paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  modalCloseButtonText: { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: '600' },
});
