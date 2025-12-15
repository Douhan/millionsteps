import { Text, View } from '@/components/Themed';
import { User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { auth } from "../api/firebase/FirebaseConfig";

import AdvancedCircularProgress from '@/components/CircularProgress';
import StepCounter from '@/components/StepCounter';
import { getTodaySteps, initializeHealthKit } from "../../src/services/health/healthService";
import { useStepCount } from '../hooks/useStepCount';
import {
  MAX_DAILY_LIMIT,
  subscribeToTodayDonation
} from '../services/donation/totalDonated.service';

export default function HomeScreen() {
  const [donatedStep, setDonatedStep] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { steps, loading, setSteps, setLoading } = useStepCount();

  useEffect(() => {
    async function load() {
      try {
        await initializeHealthKit();
        const today = await getTodaySteps();
        setSteps(today);
      } catch (err: any) {
        setError(err.message ?? "Unknown error");
      } finally {
        // setLoading(false);
        console.log('finally')
      }
    }

    load();
  }, []);

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) {
      setSteps(0);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribeDonation = subscribeToTodayDonation(user.uid, (data) => {
      setLoading(false);
      if (data) {
        setDonatedStep(data.totalDonated);
      } else {
        setSteps(0);
      }
    });

    return () => unsubscribeDonation();
  }, [user]);

  

  const progressValue = (steps ?? 0) - donatedStep

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Veri Yükleniyor...</Text>
      </View>
    );
  }
  if (!user) {
    return (
      <View style={styles.container}>
        <Text style={styles.infoText}>Lütfen oturum açın.</Text>
      </View>
    );
  }
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.statsContainer}>
          <Text style={styles.stepsText}>
            {donatedStep} / {MAX_DAILY_LIMIT} Adım
          </Text>
          <Text style={styles.infoText}>
            Bugün bağışlanan toplam adımınız
          </Text>
        </View>

      </View>
      <View style={styles.center}>
        <AdvancedCircularProgress 
          value={progressValue ?? 0}
          size={220} 
          duration={5000} 
        />
      </View>
      <View style={styles.footer}>
        <StepCounter />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  header:{
    height: '15%',
    minWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center'
  },
  center:{
    height: '30%',
    minWidth: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer:{
    height: '55%',
    minWidth: '100%',
  },

  statsContainer: {
    alignItems: 'center',
  },
  stepsText: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  infoText: {
    fontSize: 16,
    color: 'gray',
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: 'blue',
  }
  // Diğer stiller...
});