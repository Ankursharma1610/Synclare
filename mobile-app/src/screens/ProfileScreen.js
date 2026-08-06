import React, { useContext, useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Card, Button, Switch, List, Divider, Dialog, Portal } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { AuthContext } from '../context/AuthContext';
import { getProfile, switchRole, getWallet } from '../services/api';
import Toast from 'react-native-toast-message';

export default function ProfileScreen() {
  const { user, signOut, setUser } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [roleDialogVisible, setRoleDialogVisible] = useState(false);

  useEffect(() => {
    loadProfile();
    loadWallet();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await getProfile();
      setProfile(response.user);
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadWallet = async () => {
    try {
      const response = await getWallet();
      setWallet(response);
    } catch (error) {
      console.error('Error loading wallet:', error);
    }
  };

  const handleSwitchRole = async (newRole) => {
    try {
      setLoading(true);
      await switchRole(newRole);
      const updatedUser = { ...user, role: newRole };
      setUser(updatedUser);
      setRoleDialogVisible(false);
      Toast.show({
        type: 'success',
        text1: 'Role Switched',
        text2: `You are now in ${newRole} mode`
      });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
  };

  const menuItems = [
    { icon: 'wallet', title: 'Wallet', subtitle: `₹${wallet?.balance || 0}`, onPress: () => {} },
    { icon: 'history', title: 'Ride History', onPress: () => {} },
    { icon: 'credit-card', title: 'Payment Methods', onPress: () => {} },
    { icon: 'tag', title: 'Promotions', onPress: () => {} },
    { icon: 'help-circle', title: 'Help & Support', onPress: () => {} },
    { icon: 'settings', title: 'Settings', onPress: () => {} },
  ];

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            {profile?.profile_image ? (
              <Image source={{ uri: profile.profile_image }} style={styles.avatarImage} />
            ) : (
              <Icon name="account" size={40} color="#fff" />
            )}
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{profile?.name || 'User'}</Text>
            <Text style={styles.phone}>+91 {profile?.phone}</Text>
            <View style={styles.badgeContainer}>
              <View style={[styles.badge, { backgroundColor: profile?.account_type === 'corporate' ? '#e3f2fd' : '#f3e5f5' }]}>
                <Text style={[styles.badgeText, { color: profile?.account_type === 'corporate' ? '#1a73e8' : '#9c27b0' }]}>
                  {(profile?.account_type || 'commoner').toUpperCase()}
                </Text>
              </View>
              <View style={[styles.badge, { backgroundColor: '#e8f5e9' }]}>
                <Text style={[styles.badgeText, { color: '#4caf50' }]}>
                  {(profile?.role || 'passenger').toUpperCase()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <Button
          mode="outlined"
          onPress={() => setRoleDialogVisible(true)}
          style={styles.switchRoleButton}
          icon="swap-horizontal"
          textColor="#fff"
        >
          Switch to {profile?.role === 'driver' ? 'Passenger' : 'Driver'}
        </Button>
      </View>

      {profile?.account_type === 'corporate' && (
        <Card style={styles.corporateCard}>
          <Card.Content>
            <Text style={styles.corporateTitle}>{profile?.company_name}</Text>
            <Text style={styles.corporateEmail}>{profile?.company_domain}</Text>
            <View style={styles.corporateStats}>
              <View style={styles.stat}>
                <Text style={styles.statValue}>{profile?.total_rides || 0}</Text>
                <Text style={styles.statLabel}>Business Rides</Text>
              </View>
            </View>
          </Card.Content>
        </Card>
      )}

      <View style={styles.menuContainer}>
        {menuItems.map((item, index) => (
          <React.Fragment key={item.title}>
            <List.Item
              title={item.title}
              description={item.subtitle}
              left={() => <List.Icon icon={item.icon} color="#1a73e8" />}
              right={() => <List.Icon icon="chevron-right" />}
              onPress={item.onPress}
              style={styles.menuItem}
            />
            {index < menuItems.length - 1 && <Divider />}
          </React.Fragment>
        ))}
      </View>

      <Button
        mode="outlined"
        onPress={handleLogout}
        style={styles.logoutButton}
        icon="logout"
        textColor="#f44336"
      >
        Logout
      </Button>

      <Portal>
        <Dialog visible={roleDialogVisible} onDismiss={() => setRoleDialogVisible(false)}>
          <Dialog.Title>Switch Role</Dialog.Title>
          <Dialog.Content>
            <Text>Are you sure you want to switch to {profile?.role === 'driver' ? 'Passenger' : 'Driver'} mode?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRoleDialogVisible(false)}>Cancel</Button>
            <Button 
              onPress={() => handleSwitchRole(profile?.role === 'driver' ? 'passenger' : 'driver')}
              loading={loading}
            >
              Switch
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </ScrollView>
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
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  profileInfo: {
    marginLeft: 16,
    flex: 1,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  phone: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  badgeContainer: {
    flexDirection: 'row',
    marginTop: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  switchRoleButton: {
    marginTop: 16,
    borderColor: '#fff',
  },
  corporateCard: {
    margin: 16,
    borderRadius: 12,
    backgroundColor: '#e3f2fd',
  },
  corporateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1565c0',
  },
  corporateEmail: {
    fontSize: 14,
    color: '#1976d2',
    marginTop: 4,
  },
  corporateStats: {
    marginTop: 16,
    flexDirection: 'row',
  },
  stat: {
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1565c0',
  },
  statLabel: {
    fontSize: 12,
    color: '#1976d2',
    marginTop: 4,
  },
  menuContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    paddingVertical: 4,
  },
  logoutButton: {
    margin: 16,
    borderColor: '#f44336',
    borderRadius: 12,
  },
});
