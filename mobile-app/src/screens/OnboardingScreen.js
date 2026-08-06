import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Button, TextInput } from 'react-native-paper';
import { AuthContext } from '../context/AuthContext';
import { updateProfile } from '../services/api';
import Toast from 'react-native-toast-message';

export default function OnboardingScreen({ route, navigation }) {
  const { user } = route.params;
  const { signIn } = useContext(AuthContext);
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [accountType, setAccountType] = useState('commoner');
  const [role, setRole] = useState('passenger');
  const [companyName, setCompanyName] = useState('');
  const [workEmail, setWorkEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleNext = () => {
    if (step === 1 && !name.trim()) {
      Toast.show({ type: 'error', text1: 'Please enter your name' });
      return;
    }
    setStep(step + 1);
  };

  const handleComplete = async () => {
    if (accountType === 'corporate' && (!companyName || !workEmail)) {
      Toast.show({ type: 'error', text1: 'Please fill all company details' });
      return;
    }

    setLoading(true);
    try {
      const updates = { 
        name, 
        email,
        accountType,
        role
      };
      
      if (accountType === 'corporate') {
        updates.companyName = companyName;
        updates.workEmail = workEmail;
      }

      await updateProfile(updates);
      
      const updatedUser = { ...user, name, email, accountType, role };
      await signIn(user.token || await getToken(), updatedUser);
      
      Toast.show({
        type: 'success',
        text1: 'Welcome to Synclare!',
        text2: `You're all set to ride`
      });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'Error', text2: error.message });
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View>
      <Text style={styles.title}>Let's get to know you</Text>
      <Text style={styles.subtitle}>Step 1 of 3</Text>

      <TextInput
        label="Full Name"
        value={name}
        onChangeText={setName}
        mode="outlined"
        style={styles.input}
      />

      <TextInput
        label="Email (Optional)"
        value={email}
        onChangeText={setEmail}
        mode="outlined"
        style={styles.input}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <Button mode="contained" onPress={handleNext} style={styles.button}>
        Next
      </Button>
    </View>
  );

  const renderStep2 = () => (
    <View>
      <Text style={styles.title}>Choose Account Type</Text>
      <Text style={styles.subtitle}>Step 2 of 3</Text>

      <TouchableOpacity
        style={[styles.optionCard, accountType === 'commoner' && styles.selectedCard]}
        onPress={() => setAccountType('commoner')}
      >
        <Text style={styles.optionTitle}>Commoner</Text>
        <Text style={styles.optionDesc}>Personal rides and payments</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.optionCard, accountType === 'corporate' && styles.selectedCard]}
        onPress={() => setAccountType('corporate')}
      >
        <Text style={styles.optionTitle}>Corporate</Text>
        <Text style={styles.optionDesc}>Business rides with company billing</Text>
      </TouchableOpacity>

      <Button mode="contained" onPress={handleNext} style={styles.button}>
        Next
      </Button>
    </View>
  );

  const renderStep3 = () => (
    <View>
      <Text style={styles.title}>Select Your Role</Text>
      <Text style={styles.subtitle}>Step 3 of 3</Text>

      <TouchableOpacity
        style={[styles.optionCard, role === 'passenger' && styles.selectedCard]}
        onPress={() => setRole('passenger')}
      >
        <Text style={styles.optionTitle}>Passenger</Text>
        <Text style={styles.optionDesc}>Book rides and travel comfortably</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.optionCard, role === 'driver' && styles.selectedCard]}
        onPress={() => setRole('driver')}
      >
        <Text style={styles.optionTitle}>Driver</Text>
        <Text style={styles.optionDesc}>Earn money by driving</Text>
      </TouchableOpacity>

      {accountType === 'corporate' && (
        <View style={styles.companyForm}>
          <Text style={styles.sectionTitle}>Company Details</Text>
          <TextInput
            label="Company Name"
            value={companyName}
            onChangeText={setCompanyName}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Work Email"
            value={workEmail}
            onChangeText={setWorkEmail}
            mode="outlined"
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        </View>
      )}

      <Button 
        mode="contained" 
        onPress={handleComplete} 
        style={styles.button}
        loading={loading}
      >
        Complete Setup
      </Button>
    </View>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 32,
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 16,
    borderRadius: 12,
  },
  optionCard: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
  },
  selectedCard: {
    borderColor: '#1a73e8',
    backgroundColor: '#e3f2fd',
  },
  optionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  optionDesc: {
    fontSize: 14,
    color: '#666',
  },
  companyForm: {
    marginTop: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#333',
  },
});
