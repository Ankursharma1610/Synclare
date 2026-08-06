import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Dimensions, RefreshControl, TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../services/api';
import { Colors, Spacing, BorderRadius, FontSize, Shadows } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SERVICE_ZONES, getZoneDemand } from '../../constants/gurugram';

const { width } = Dimensions.get('window');

// Zone earning simulation data
const ZONE_EARNINGS = [
  { zone: 'Cyber City', rides: 12, earnings: 3800, icon: 'business', color: '#10B981' },
  { zone: 'Udyog Vihar', rides: 8, earnings: 2200, icon: 'construct', color: '#3B82F6' },
  { zone: 'Golf Course Rd', rides: 5, earnings: 1500, icon: 'golf', color: '#F59E0B' },
  { zone: 'MG Road', rides: 6, earnings: 1100, icon: 'storefront', color: '#8B5CF6' },
  { zone: 'Sohna Road', rides: 3, earnings: 650, icon: 'trail-sign', color: '#EF4444' },
];

export default function EarningsScreen() {
  const [earnings, setEarnings] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'today' | 'week' | 'month'>('today');

  const fetchEarnings = async () => {
    try {
      const data = await api.driver.earnings();
      setEarnings(data);
    } catch (e) {
      console.error(e);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => { fetchEarnings(); }, []);

  const getActiveData = () => {
    if (!earnings) return { rides: 0, earnings: 0 };
    return earnings[activeTab] || { rides: 0, earnings: 0 };
  };

  const activeData = getActiveData();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchEarnings(); }} tintColor={Colors.primary} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>Earnings</Text>
          <View style={styles.ratingBadge}>
            <Ionicons name="star" size={14} color={Colors.warning} />
            <Text style={styles.ratingText}>{earnings?.rating || '5.0'}</Text>
          </View>
        </View>

        {/* Total Earnings Card */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Lifetime Earnings</Text>
          <Text style={styles.totalAmount}>₹{((earnings?.totalEarnings || 0)).toLocaleString('en-IN')}</Text>
          <View style={styles.totalMeta}>
            <View style={styles.totalMetaItem}>
              <Ionicons name="car" size={16} color={Colors.primaryLight} />
              <Text style={styles.totalMetaText}>{earnings?.totalRides || 0} rides completed</Text>
            </View>
          </View>
        </View>

        {/* Period Tabs */}
        <View style={styles.tabContainer}>
          {(['today', 'week', 'month'] as const).map(tab => (
            <TouchableOpacity key={tab} style={[styles.tab, activeTab === tab && styles.tabActive]} onPress={() => setActiveTab(tab)}>
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Period Stats */}
        <View style={styles.periodCard}>
          <View style={styles.periodRow}>
            <View style={styles.periodStat}>
              <Text style={styles.periodStatValue}>₹{Math.round(activeData.earnings).toLocaleString('en-IN')}</Text>
              <Text style={styles.periodStatLabel}>Earnings</Text>
            </View>
            <View style={styles.periodDivider} />
            <View style={styles.periodStat}>
              <Text style={styles.periodStatValue}>{activeData.rides}</Text>
              <Text style={styles.periodStatLabel}>Rides</Text>
            </View>
            <View style={styles.periodDivider} />
            <View style={styles.periodStat}>
              <Text style={styles.periodStatValue}>
                ₹{activeData.rides > 0 ? Math.round(activeData.earnings / activeData.rides) : 0}
              </Text>
              <Text style={styles.periodStatLabel}>Avg/Ride</Text>
            </View>
          </View>
        </View>

        {/* Peak vs Off-Peak Comparison */}
        <View style={styles.peakComparisonCard}>
          <Text style={styles.sectionTitle}>⏰ Peak vs Off-Peak</Text>
          <View style={styles.peakRow}>
            <View style={styles.peakItem}>
              <View style={[styles.peakIndicator, { backgroundColor: Colors.danger + '20' }]}>
                <Ionicons name="trending-up" size={18} color={Colors.danger} />
              </View>
              <Text style={styles.peakValue}>₹{Math.round(activeData.earnings * 0.65).toLocaleString('en-IN')}</Text>
              <Text style={styles.peakLabel}>Peak Hours</Text>
              <Text style={styles.peakTime}>8–11 AM, 5–9 PM</Text>
            </View>
            <View style={styles.peakDivider} />
            <View style={styles.peakItem}>
              <View style={[styles.peakIndicator, { backgroundColor: Colors.success + '20' }]}>
                <Ionicons name="trending-down" size={18} color={Colors.success} />
              </View>
              <Text style={styles.peakValue}>₹{Math.round(activeData.earnings * 0.35).toLocaleString('en-IN')}</Text>
              <Text style={styles.peakLabel}>Off-Peak</Text>
              <Text style={styles.peakTime}>Other hours</Text>
            </View>
          </View>
        </View>

        {/* Zone-Based Earnings */}
        <View style={styles.zoneEarningsSection}>
          <Text style={styles.sectionTitle}>📍 Earnings by Zone</Text>
          <Text style={styles.sectionSubtitle}>See where you earn the most in Gurugram</Text>
          {ZONE_EARNINGS.map((zone, index) => {
            const maxEarnings = ZONE_EARNINGS[0].earnings;
            const barWidth = (zone.earnings / maxEarnings) * 100;
            return (
              <View key={zone.zone} style={styles.zoneEarningRow}>
                <View style={styles.zoneEarningLeft}>
                  <View style={[styles.zoneEarningIcon, { backgroundColor: zone.color + '15' }]}>
                    <Ionicons name={zone.icon as any} size={16} color={zone.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.zoneEarningName}>{zone.zone}</Text>
                    <Text style={styles.zoneEarningRides}>{zone.rides} rides</Text>
                  </View>
                  <Text style={styles.zoneEarningAmount}>₹{zone.earnings.toLocaleString('en-IN')}</Text>
                </View>
                <View style={styles.zoneBarBg}>
                  <View style={[styles.zoneBarFill, { width: `${barWidth}%`, backgroundColor: zone.color }]} />
                </View>
              </View>
            );
          })}
        </View>

        {/* Earnings Bars (Visual) */}
        <View style={styles.chartSection}>
          <Text style={styles.sectionTitle}>📊 Weekly Trend</Text>
          <View style={styles.chartContainer}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
              // Simulate higher earnings on weekdays (Gurugram office traffic)
              const isWeekday = i < 5;
              const height = isWeekday ? 50 + Math.random() * 50 : 20 + Math.random() * 30;
              const isToday = i === new Date().getDay() - 1;
              return (
                <View key={day} style={styles.barColumn}>
                  <View style={[
                    styles.bar,
                    { height: height },
                    isToday && styles.barActive,
                  ]} />
                  <Text style={[styles.barLabel, isToday && styles.barLabelActive]}>{day}</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Incentive Tracker */}
        <View style={styles.incentiveTracker}>
          <View style={styles.incentiveTrackerHeader}>
            <Ionicons name="trophy" size={20} color={Colors.warning} />
            <Text style={styles.incentiveTrackerTitle}>Incentive Tracker</Text>
          </View>
          <View style={styles.incentiveTrackerRow}>
            <View style={styles.incentiveTrackerItem}>
              <Text style={styles.incentiveTrackerValue}>₹150</Text>
              <Text style={styles.incentiveTrackerLabel}>Peak Bonus</Text>
            </View>
            <View style={styles.incentiveTrackerDivider} />
            <View style={styles.incentiveTrackerItem}>
              <Text style={styles.incentiveTrackerValue}>₹200</Text>
              <Text style={styles.incentiveTrackerLabel}>Corp Bonus</Text>
            </View>
            <View style={styles.incentiveTrackerDivider} />
            <View style={styles.incentiveTrackerItem}>
              <Text style={styles.incentiveTrackerValue}>₹0</Text>
              <Text style={styles.incentiveTrackerLabel}>Milestone</Text>
            </View>
          </View>
        </View>

        {/* Tips */}
        <View style={styles.tipsCard}>
          <View style={styles.tipsHeader}>
            <Ionicons name="bulb" size={20} color={Colors.warning} />
            <Text style={styles.tipsTitle}>Gurugram Earning Tips</Text>
          </View>
          <Text style={styles.tipsText}>
            🏢 Cyber City & Udyog Vihar have the highest demand during 8–11 AM and 5–9 PM.{'\n\n'}
            🚇 Station pickups from Sikanderpur & HUDA City Centre are quick turnaround rides.{'\n\n'}
            💼 Corporate rides pay +₹50 bonus — focus on Cyber City during office hours!{'\n\n'}
            🌙 MG Road area has high demand on weekend evenings for dining and entertainment.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
  },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  ratingBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.warning + '15', paddingVertical: 4,
    paddingHorizontal: Spacing.md, borderRadius: BorderRadius.full,
  },
  ratingText: { fontSize: FontSize.sm, fontWeight: '700', color: Colors.warning },

  totalCard: {
    marginHorizontal: Spacing.xl, padding: Spacing.xxl,
    backgroundColor: Colors.primary, borderRadius: BorderRadius.xl,
    ...Shadows.glow,
  },
  totalLabel: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.7)', fontWeight: '500' },
  totalAmount: { fontSize: FontSize.display, fontWeight: '800', color: '#FFF', marginTop: Spacing.xs },
  totalMeta: { marginTop: Spacing.lg },
  totalMetaItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  totalMetaText: { fontSize: FontSize.sm, color: 'rgba(255,255,255,0.8)' },

  tabContainer: {
    flexDirection: 'row', gap: Spacing.sm,
    paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl,
    marginBottom: Spacing.md,
  },
  tab: {
    flex: 1, paddingVertical: Spacing.md, alignItems: 'center',
    borderRadius: BorderRadius.md, backgroundColor: Colors.bgCard,
    borderWidth: 1, borderColor: Colors.border,
  },
  tabActive: { backgroundColor: Colors.primary + '15', borderColor: Colors.primary },
  tabText: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMuted },
  tabTextActive: { color: Colors.primary },

  periodCard: {
    marginHorizontal: Spacing.xl, backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border,
  },
  periodRow: { flexDirection: 'row', alignItems: 'center' },
  periodStat: { flex: 1, alignItems: 'center' },
  periodStatValue: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  periodStatLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  periodDivider: { width: 1, height: 40, backgroundColor: Colors.border },

  // Peak Comparison
  peakComparisonCard: {
    marginHorizontal: Spacing.xl, marginTop: Spacing.xxl,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border,
  },
  peakRow: { flexDirection: 'row', alignItems: 'center' },
  peakItem: { flex: 1, alignItems: 'center', paddingVertical: Spacing.md },
  peakIndicator: {
    width: 40, height: 40, borderRadius: BorderRadius.md,
    justifyContent: 'center', alignItems: 'center', marginBottom: Spacing.sm,
  },
  peakValue: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  peakLabel: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary, marginTop: 2 },
  peakTime: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 1 },
  peakDivider: { width: 1, height: 70, backgroundColor: Colors.border },

  // Zone Earnings
  zoneEarningsSection: {
    paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl,
  },
  sectionTitle: {
    fontSize: FontSize.lg, fontWeight: '700', color: Colors.text,
    marginBottom: Spacing.md,
  },
  sectionSubtitle: {
    fontSize: FontSize.sm, color: Colors.textMuted, marginTop: -Spacing.sm,
    marginBottom: Spacing.lg,
  },
  zoneEarningRow: {
    marginBottom: Spacing.lg,
  },
  zoneEarningLeft: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.sm,
  },
  zoneEarningIcon: {
    width: 32, height: 32, borderRadius: BorderRadius.sm,
    justifyContent: 'center', alignItems: 'center',
  },
  zoneEarningName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.text },
  zoneEarningRides: { fontSize: FontSize.xs, color: Colors.textMuted },
  zoneEarningAmount: { fontSize: FontSize.md, fontWeight: '700', color: Colors.primary },
  zoneBarBg: {
    height: 6, backgroundColor: Colors.bgElevated, borderRadius: 3,
    overflow: 'hidden',
  },
  zoneBarFill: {
    height: '100%', borderRadius: 3,
  },

  // Chart
  chartSection: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  chartContainer: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm, height: 120 },
  barColumn: { flex: 1, alignItems: 'center' },
  bar: {
    width: '80%', borderRadius: BorderRadius.sm,
    backgroundColor: Colors.bgElevated,
  },
  barActive: { backgroundColor: Colors.primary },
  barLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: Spacing.xs },
  barLabelActive: { color: Colors.primary, fontWeight: '600' },

  // Incentive Tracker
  incentiveTracker: {
    marginHorizontal: Spacing.xl, marginTop: Spacing.xxl,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border,
  },
  incentiveTrackerHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.md,
  },
  incentiveTrackerTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.text },
  incentiveTrackerRow: { flexDirection: 'row', alignItems: 'center' },
  incentiveTrackerItem: { flex: 1, alignItems: 'center' },
  incentiveTrackerValue: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.success },
  incentiveTrackerLabel: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  incentiveTrackerDivider: { width: 1, height: 30, backgroundColor: Colors.border },

  tipsCard: {
    marginHorizontal: Spacing.xl, marginTop: Spacing.xxl, marginBottom: 100,
    backgroundColor: Colors.warning + '10', borderRadius: BorderRadius.lg,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.warning + '30',
  },
  tipsHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm },
  tipsTitle: { fontSize: FontSize.md, fontWeight: '600', color: Colors.warning },
  tipsText: { fontSize: FontSize.sm, color: Colors.textSecondary, lineHeight: 20 },
});
