import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, Stack } from 'expo-router';
import { ActivityIndicator, TouchableOpacity } from 'react-native';
import { useAuth } from '../../src/providers/AuthProvider';

export default function AuthLayout() {
  const { user, loading } = useAuth();
  
  if (loading) {
    return <ActivityIndicator size="large" style={{ flex: 1, justifyContent: 'center' }} />;
  }

  if (user) {
    return <Redirect href="/(tabs)" />;
  }
  
  return (
    <Stack>
      <Stack.Screen 
        name="signin" 
        options={{ 
          headerShown: false 
        }} 
      />
     <Stack.Screen 
        name="signup" 
        options={{ 
          headerShown: true,
          headerTitle: '',
          headerShadowVisible: false,
          headerStyle: {
            backgroundColor: '#212025',
          },
          headerLeft: () => (
            <TouchableOpacity 
              onPress={() => router.back()}
              style={{ marginLeft: 5 }}
            >
              <Ionicons name="arrow-back" size={24} color="#E8EAF6" />
            </TouchableOpacity>
          ),
        }} 
      />

    </Stack>
  );
}