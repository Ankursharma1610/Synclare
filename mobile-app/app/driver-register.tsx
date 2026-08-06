import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, Shadows } from '../constants/theme';
import { SafeAreaView } from 'react-native-safe-area-context';

type VehicleType = 'bike' | 'auto' | 'cab';

const VEHICLE_OPTIONS: { key: VehicleType; icon: string; label: string; desc: string }[] = [
  { key: 'bike', icon: 'bicycle', label: 'Bike', desc: 'Two-wheeler' },
  { key: 'auto', icon: 'car', label: 'Auto Rickshaw', desc: 'Three-wheeler' },
  { key: 'cab', icon: 'car-sport', label: 'Cab', desc: 'Four-wheeler' },
];

export default function DriverRegisterScreen() {
  const { refreshUser } = useAuth();
  const [vehicleType, setVehicleType] = useState<VehicleType>('cab');
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleColor, setVehicleColor] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!vehicleNumber.trim() || !licenseNumber.trim()) {
      Alert.alert('Error', 'Vehicle number and license are required');
      return;
    }

    setLoading(true);
    try {
      await api.driver.register({
        vehicleType, vehicleMake, vehicleModel,
        vehicleNumber, vehicleColor, licenseNumber,
      });
      await refreshUser();
      Alert.alert('Success! 🎉', 'You are now registered as a driver. Switch to Driver mode from your profile.', [
        { text: 'Got it', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
              <Ionicons name="close" size={24} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.title}>Become a Driver</Text>
            <Text style={styles.subtitle}>Register your vehicle and start earning</Text>
          </View>

          {/* Vehicle Type */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vehicle Type</Text>
            <View style={styles.vehicleRow}>
              {VEHICLE_OPTIONS.map(opt => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.vehicleCard, vehicleType === opt.key && styles.vehicleCardActive]}
                  onPress={() => setVehicleType(opt.key)}
                >
                  <Ionicons name={opt.icon as any} size={28}
                    color={vehicleType === opt.key ? Colors.primary : Colors.textMuted} />
                  <Text style={[styles.vehicleName, vehicleType === opt.key && { color: Colors.primary }]}>
                    {opt.label}
                  </Text>
                  <Text style={styles.vehicleDesc}>{opt.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Vehicle Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Vehicle Details</Text>
            {[
              { label: 'Vehicle Make', placeholder: 'e.g. Maruti', value: vehicleMake, setter: setVehicleMake, icon: 'build-outline' },
              { label: 'Vehicle Model', placeholder: 'e.g. Swift Dzire', value: vehicleModel, setter: setVehicleModel, icon: 'car-outline' },
              { label: 'Vehicle Number *', placeholder: 'e.g. KA 01 AB 1234', value: vehicleNumber, setter: setVehicleNumber, icon: 'document-text-outline' },
              { label: 'Vehicle Color', placeholder: 'e.g. White', value: vehicleColor, setter: setVehicleColor, icon: 'color-palette-outline' },
              { label: 'License Number *', placeholder: 'e.g. KA0120210012345', value: licenseNumber, setter: setLicenseNumber, icon: 'id-card-outline' },
            ].map(field => (
              <View key={field.label} style={styles.field}>
                <Text style={styles.fieldLabel}>{field.label}</Text>
                <View style={styles.inputRow}>
                  <Ionicons name={field.icon as any} size={20} color={Colors.textMuted} />
                  <TextInput
                    style={styles.input}
                    placeholder={field.placeholder}
                    placeholderTextColor={Colors.textMuted}
                    value={field.value}
                    onChangeText={field.setter}
                    autoCapitalize="characters"
                  />
                </View>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.registerButton, loading && { opacity: 0.6 }]}
            onPress={handleRegister}
            disabled={loading}
          >
            <Ionicons name="checkmark-circle" size={22} color="#FFF" />
            <Text style={styles.registerButtonText}>
              {loading ? 'Registering...' : 'Register as Driver'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.xxl, paddingBottom: 100 },
  header: { marginBottom: Spacing.xxxl },
  closeButton: {
    width: 44, height: 44, borderRadius: BorderRadius.md,
    backgroundColor: Colors.bgElevated, justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: 4 },
  section: { marginBottom: Spacing.xxxl },
  sectionTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text, marginBottom: Spacing.md },
  vehicleRow: { flexDirection: 'row', gap: Spacing.md },
  vehicleCard: {
    flex: 1, alignItems: 'center', padding: Spacing.lg,
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  vehicleCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primary + '10' },
  vehicleName: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.sm },
  vehicleDesc: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  field: { marginBottom: Spacing.lg },
  fieldLabel: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.bgInput, borderRadius: BorderRadius.md,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  input: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  registerButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm,
    backgroundColor: Colors.success, paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.lg, ...Shadows.md,
  },
  registerButtonText: { color: '#FFF', fontSize: FontSize.lg, fontWeight: '700' },
});
