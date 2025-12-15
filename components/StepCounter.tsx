import React from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { useStepCount } from "../src/hooks/useStepCount";

export default function StepCounter() {
  const { steps, loading } = useStepCount();

  if(loading){
    return <ActivityIndicator />
  }

  return (
    <View style={{ padding: 20, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ paddingHorizontal:50, fontSize: 18, marginBottom: 10, textAlign:'center' }}>Bağış yapabilmen için tamamlaman gereken adım</Text>
      {!loading && (
        <Text style={{ fontSize: 48, fontWeight: "bold" }}>
          {Math.abs((steps ?? 0) - 10000)}
        </Text>
      )}
    </View>
  );
}
