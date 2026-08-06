import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { Colors, Spacing, BorderRadius, FontSize, Shadows } from '../../constants/theme';

type AccountType = 'commoner' | 'corporate';

export default function OnboardingScreen() {
  const { completeOnboarding } = useAuth();
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('commoner');
  const [companyName, setCompanyName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleComplete = async () => {
    if (!name.trim()) { setError('Please enter your name'); return; }
    if (accountType === 'corporate') {
      if (!companyName.trim()) { setError('Please enter company name'); return; }
      if (!workEmail.trim() || !workEmail.includes('@')) { setError('Please enter valid work email'); return; }
    }

    setLoading(true);
    setError('');
    try {
      await completeOnboarding({ name, accountType, companyName, workEmail, employeeId });
      router.replace('/(tabs)/home');
    } catch (e: any) {
      setError(e.message || 'Failed to complete setup');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.emoji}>👋</Text>
          <Text style={styles.title}>Let's set up your profile</Text>
          <Text style={styles.subtitle}>Tell us a bit about yourself</Text>
        </View>

        {/* Name Input */}
        <View style={styles.field}>
          <Text style={styles.label}>Your Name</Text>
          <View style={styles.inputRow}>
            <Ionicons name="person-outline" size={20} color={Colors.textMuted} />
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor={Colors.textMuted}
              value={name}
              onChangeText={setName}
            />
          </View>
        </View>

        {/* Account Type Selection */}
        <View style={styles.field}>
          <Text style={styles.label}>Account Type</Text>
          <View style={styles.typeRow}>
            <TouchableOpacity
              style={[styles.typeCard, accountType === 'commoner' && styles.typeCardActive]}
              onPress={() => setAccountType('commoner')}
              activeOpacity={0.8}
            >
              <View style={[styles.typeIcon, accountType === 'commoner' && styles.typeIconActive]}>
                <Ionicons name="person" size={24} color={accountType === 'commoner' ? '#FFF' : Colors.textMuted} />
              </View>
              <Text style={[styles.typeName, accountType === 'commoner' && styles.typeNameActive]}>Commoner</Text>
              <Text style={styles.typeDesc}>Personal rides</Text>
              {accountType === 'commoner' && (
                <View style={styles.checkBadge}>
                  <Ionicons name="checkmark" size={14} color="#FFF" />
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.typeCard, accountType === 'corporate' && styles.typeCardActive]}
              onPress={() => setAccountType('corporate')}
              activeOpacity={0.8}
            >
              <View style={[styles.typeIcon, accountType === 'corporate' && styles.typeIconActive]}>
                <Ionicons name="business" size={24} color={accountType === 'corporate' ? '#FFF' : Colors.textMuted} />
              </View>
              <Text style={[styles.typeName, accountType === 'corporate' && styles.typeNameActive]}>Corporate</Text>
              <Text style={styles.typeDesc}>Business rides</Text>
              {accountType === 'corporate' && (
                <View style={styles.checkBadge}>
                  <Ionicons name="checkmark" size={14} color="#FFF" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Corporate Fields */}
        {accountType === 'corporate' && (
          <View style={styles.corporateSection}>
            <View style={styles.corporateHeader}>
              <Ionicons name="briefcase" size={18} color={Colors.accent} />
              <Text style={styles.corporateTitle}>Corporate Details</Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Company Name</Text>
              <View style={styles.inputRow}>
                <Ionicons name="business-outline" size={20} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. TechCorp Solutions"
                  placeholderTextColor={Colors.textMuted}
                  value={companyName}
                  onChangeText={setCompanyName}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Work Email</Text>
              <View style={styles.inputRow}>
                <Ionicons name="mail-outline" size={20} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="you@company.com"
                  placeholderTextColor={Colors.textMuted}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={workEmail}
                  onChangeText={setWorkEmail}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Employee ID <Text style={styles.optional}>(Optional)</Text></Text>
              <View style={styles.inputRow}>
                <Ionicons name="card-outline" size={20} color={Colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. TC-1042"
                  placeholderTextColor={Colors.textMuted}
                  value={employeeId}
                  onChangeText={setEmployeeId}
                />
              </View>
            </View>
          </View>
        )}

        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle" size={16} color={Colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.completeButton, loading && { opacity: 0.6 }]}
          onPress={handleComplete}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={styles.completeButtonText}>
            {loading ? 'Setting up...' : 'Get Started'}
          </Text>
          <Ionicons name="rocket" size={20} color="#FFF" />
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: Spacing.xxl, paddingTop: 60 },
  header: { alignItems: 'center', marginBottom: Spacing.xxxl },
  emoji: { fontSize: 48, marginBottom: Spacing.md },
  title: { fontSize: FontSize.xxl, fontWeight: '700', color: Colors.text },
  subtitle: { fontSize: FontSize.md, color: Colors.textSecondary, marginTop: Spacing.xs },
  field: { marginBottom: Spacing.xl },
  label: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm },
  optional: { color: Colors.textMuted, fontWeight: '400' },
  inputRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.bgInput, borderRadius: BorderRadius.md,
    borderWidth: 1, borderColor: Colors.border, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md,
  },
  input: { flex: 1, fontSize: FontSize.md, color: Colors.text },
  typeRow: { flexDirection: 'row', gap: Spacing.md },
  typeCard: {
    flex: 1, padding: Spacing.lg, borderRadius: BorderRadius.lg,
    backgroundColor: Colors.bgCard, borderWidth: 1.5, borderColor: Colors.border,
    alignItems: 'center', position: 'relative',
  },
  typeCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primary + '10' },
  typeIcon: {
    width: 48, height: 48, borderRadius: BorderRadius.md,
    backgroundColor: Colors.bgElevated, justifyContent: 'center', alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  typeIconActive: { backgroundColor: Colors.primary },
  typeName: { fontSize: FontSize.md, fontWeight: '600', color: Colors.textSecondary },
  typeNameActive: { color: Colors.text },
  typeDesc: { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  checkBadge: {
    position: 'absolute', top: 8, right: 8,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
  },
  corporateSection: {
    backgroundColor: Colors.bgCard, borderRadius: BorderRadius.lg,
    padding: Spacing.lg, marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: Colors.accent + '30',
  },
  corporateHeader: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  corporateTitle: { fontSize: FontSize.md, fontWeight: '600', color: Colors.accent },
  errorContainer: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.lg,
  },
  errorText: { color: Colors.danger, fontSize: FontSize.sm },
  completeButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: Colors.primary,
    paddingVertical: Spacing.lg, borderRadius: BorderRadius.lg,
    marginTop: Spacing.md, ...Shadows.md,
  },
  completeButtonText: { color: '#FFF', fontSize: FontSize.lg, fontWeight: '700' },
});
