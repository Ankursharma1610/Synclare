import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, Shadows } from '../../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function ProfileScreen() {
  const { user, logout, switchRole } = useAuth();
  const [switching, setSwitching] = useState(false);

  const handleSwitchRole = async () => {
    if (!user?.isDriver && user?.activeRole === 'passenger') {
      router.push('/driver-register');
      return;
    }

    setSwitching(true);
    try {
      await switchRole();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to switch role');
    } finally {
      setSwitching(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => { logout(); router.replace('/(auth)/login'); } },
    ]);
  };

  const isDriver = user?.activeRole === 'driver';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={[styles.roleBadge, isDriver ? styles.driverBadge : styles.passengerBadge]}>
              <Ionicons name={isDriver ? 'car' : 'person'} size={10} color="#FFF" />
            </View>
          </View>
          <Text style={styles.profileName}>{user?.name || 'User'}</Text>
          <Text style={styles.profilePhone}>{user?.phone}</Text>
          <View style={styles.profileTags}>
            <View style={[styles.tag, { backgroundColor: Colors.primary + '15' }]}>
              <Text style={[styles.tagText, { color: Colors.primary }]}>
                {isDriver ? '🚗 Driver Mode' : '🧑 Passenger Mode'}
              </Text>
            </View>
            {user?.accountType === 'corporate' && (
              <View style={[styles.tag, { backgroundColor: Colors.accent + '15' }]}>
                <Text style={[styles.tagText, { color: Colors.accent }]}>🏢 Corporate</Text>
              </View>
            )}
          </View>
        </View>

        {/* Role Switch */}
        <TouchableOpacity style={styles.switchCard} onPress={handleSwitchRole} disabled={switching}>
          <View style={styles.switchIcon}>
            <Ionicons name="swap-horizontal" size={24} color={Colors.primary} />
          </View>
          <View style={styles.switchContent}>
            <Text style={styles.switchTitle}>
              {user?.isDriver ? 'Switch to ' + (isDriver ? 'Passenger' : 'Driver') + ' Mode' : 'Become a Driver'}
            </Text>
            <Text style={styles.switchSubtitle}>
              {user?.isDriver
                ? `Currently in ${isDriver ? 'Driver' : 'Passenger'} mode`
                : 'Register your vehicle and start earning'}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
        </TouchableOpacity>

        {/* Menu Sections */}
        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>Account</Text>
          {[
            { icon: 'person-outline', label: 'Edit Profile', screen: '' },
            { icon: 'card-outline', label: 'Payment Methods', screen: '' },
            { icon: 'location-outline', label: 'Saved Places', subtitle: 'Home, Office & more', screen: '' },
            { icon: 'calendar-outline', label: 'Scheduled Rides', subtitle: 'Daily commute & recurring', screen: '' },
            { icon: 'business-outline', label: 'Corporate Account', subtitle: 'Cyber City, Udyog Vihar', screen: '' },
            { icon: 'gift-outline', label: 'Refer & Earn', screen: '' },
          ].map(item => (
            <TouchableOpacity key={item.label} style={styles.menuItem}>
              <Ionicons name={item.icon as any} size={22} color={Colors.textSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                {item.subtitle && <Text style={{ fontSize: 11, color: Colors.textMuted, marginTop: 1 }}>{item.subtitle}</Text>}
              </View>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.menuSection}>
          <Text style={styles.menuSectionTitle}>Support</Text>
          {[
            { icon: 'help-circle-outline', label: 'Help Center' },
            { icon: 'shield-checkmark-outline', label: 'Safety' },
            { icon: 'document-text-outline', label: 'Terms of Service' },
            { icon: 'lock-closed-outline', label: 'Privacy Policy' },
          ].map(item => (
            <TouchableOpacity key={item.label} style={styles.menuItem}>
              <Ionicons name={item.icon as any} size={22} color={Colors.textSecondary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color={Colors.danger} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>Synclare v1.0.0 — Gurugram Edition</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  header: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.lg },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },

  profileCard: {
    alignItems: 'center', marginHorizontal: Spacing.xl,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.xl,
    padding: Spacing.xxl, borderWidth: 1, borderColor: Colors.border,
    marginBottom: Spacing.lg,
  },
  avatarContainer: { position: 'relative', marginBottom: Spacing.md },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  avatarText: { fontSize: FontSize.xxxl, fontWeight: '700', color: '#FFF' },
  roleBadge: {
    position: 'absolute', bottom: 0, right: -4,
    width: 24, height: 24, borderRadius: 12,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: Colors.bgCard,
  },
  driverBadge: { backgroundColor: Colors.success },
  passengerBadge: { backgroundColor: Colors.primary },
  profileName: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text },
  profilePhone: { fontSize: FontSize.sm, color: Colors.textSecondary, marginTop: 2 },
  profileTags: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  tag: { paddingVertical: 4, paddingHorizontal: Spacing.md, borderRadius: BorderRadius.full },
  tagText: { fontSize: FontSize.xs, fontWeight: '600' },

  switchCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    marginHorizontal: Spacing.xl, backgroundColor: Colors.bgCard,
    borderRadius: BorderRadius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.primary + '30', marginBottom: Spacing.xxl,
  },
  switchIcon: {
    width: 48, height: 48, borderRadius: BorderRadius.md,
    backgroundColor: Colors.primary + '15', justifyContent: 'center', alignItems: 'center',
  },
  switchContent: { flex: 1 },
  switchTitle: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  switchSubtitle: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },

  menuSection: { paddingHorizontal: Spacing.xl, marginBottom: Spacing.xxl },
  menuSectionTitle: {
    fontSize: FontSize.sm, fontWeight: '600', color: Colors.textMuted,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: Spacing.md,
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingVertical: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  menuLabel: { flex: 1, fontSize: FontSize.md, color: Colors.text },

  logoutButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, marginHorizontal: Spacing.xl, paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg, backgroundColor: Colors.danger + '10',
    borderWidth: 1, borderColor: Colors.danger + '30',
  },
  logoutText: { fontSize: FontSize.md, fontWeight: '600', color: Colors.danger },
  version: {
    textAlign: 'center', fontSize: FontSize.xs, color: Colors.textMuted,
    marginTop: Spacing.xl, marginBottom: Spacing.xxxl,
  },
});
