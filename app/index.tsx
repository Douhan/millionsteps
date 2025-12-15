import 'react-native-reanimated';

import { Redirect } from 'expo-router';
import React from 'react';
import { useAuth } from '../src/providers/AuthProvider';


const index = () => {
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/auth/signin" />;
}

export default index
