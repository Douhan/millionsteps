import { useRouter } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from "react-native";
import { useBeneficiaries } from "../hooks/useBeneficiaries";

export default function BeneficiaryList() {
  const { beneficiaries, loading } = useBeneficiaries();
  if (loading) return <ActivityIndicator size="large" />;
  const router = useRouter();
  return (
    <FlatList
      data={beneficiaries}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <TouchableOpacity
          onPress={() =>
            router.push(`/beneficiary/${item.id}`)

          }
        >
        <View style={{ padding: 10, borderBottomWidth: 1 }}>
          <Text>Name: {item.name} {item.surname}</Text>
          <Text>Address:{item.address}</Text>
          <Text>Biography{item.bio}</Text>
          <Text>Steps: {item.steps}</Text>
        </View>
        </TouchableOpacity>
      )}
    />
  );
}
