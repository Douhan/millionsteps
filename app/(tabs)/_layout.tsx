import FontAwesome from '@expo/vector-icons/FontAwesome';
import { Link, Tabs, router } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, TouchableOpacity } from 'react-native';

import { useClientOnlyValue } from '@/components/useClientOnlyValue';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { AntDesign, Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/providers/AuthProvider';

function TabBarIcon(props: {
  name: React.ComponentProps<typeof FontAwesome>['name'];
  color: string;
}) {
  return <FontAwesome size={28} style={{ marginBottom: -3 }} {...props} />;
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/");
    }
  }, [loading, user]);

  if (loading) return null;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: useClientOnlyValue(false, true),
        tabBarIconStyle: { position: 'relative', top: '30%' },
        tabBarLabelStyle: { position: 'relative', top: '30%' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Million Steps',
          tabBarIcon: ({ color }) => <TabBarIcon name="home" color={color} />,
          headerRight: () => (
            <Link href="/modal" asChild>
              <Pressable style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 16 }}>
                <Ionicons name="person-circle-outline" size={32} />
              </Pressable>
            </Link>
          ),
        }}
      />

      <Tabs.Screen
        name="beneficiary"
        options={{
          title: 'Beneficiaries',
          tabBarIcon: ({ color }) => <AntDesign name="audit" size={24} color={color} />,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()}>
              <Ionicons name="chevron-back-outline" size={28} color="black" />
            </TouchableOpacity>
          ),
        }}
      />
    </Tabs>
  );
}
