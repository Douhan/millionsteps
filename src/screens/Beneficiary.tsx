import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Button, Platform, Text, TextInput, TouchableOpacity, View } from "react-native";
import { auth, db } from "../api/firebase/FirebaseConfig";
import { DailyLimitExceededError, donateSteps } from "../services/donation/donation.service";
import { BeneficiaryType } from '../types/beneficiary';
import { RootStackParamList } from "../types/navigation";

type BeneficiaryScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, '[id]'>;

export default function BeneficiaryScreen() {
  const { id } = useLocalSearchParams();
  const navigation = useNavigation<BeneficiaryScreenNavigationProp>();
  const [beneficiary, setBeneficiary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [steps, setSteps] = useState("");
  const keyboardType = Platform.OS === 'ios' ? 'number-pad' : 'numeric';
  const handleStepsChange = (text: string) => {
    const numericText = text.replace(/[^0-9]/g, '');
    setSteps(numericText);
  };

  useEffect(() => {
    async function fetchBeneficiary() {
      const snap = await getDoc(doc(db, "beneficiary", String(id)));
      if (snap.exists()) {
        setBeneficiary({ id: snap.id, ...snap.data() });
        const fetchedData = { id: snap.id, ...snap.data() } as BeneficiaryType;
        const title = `${fetchedData.name || ''} ${fetchedData.surname || ''}`;
        navigation.setOptions({ 
            title: `${title}`,
            headerBackTitle: '',
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()}>
                <Ionicons name="chevron-back-outline" size={28} color="black" />
              </TouchableOpacity>
            ),
        });
      }
      setLoading(false);
    }
    fetchBeneficiary();
  }, [id]);

  if (loading) return <ActivityIndicator size="large" />;

  async function handleDonate() {
    await auth.currentUser?.getIdToken(true);
    if (!auth.currentUser) {
      throw new Error("Kullanıcı giriş yapmamış");
    }
    const userId = auth.currentUser?.uid;
    
    if (!userId) {
      Alert.alert("Giriş gerekli", "Bağış yapmak için giriş yapmalısınız.");
      return;
    }

    if (!steps || Number(steps) <= 0) {
      Alert.alert("Hata", "Lütfen geçerli bir adım sayısı girin.");
      return;
    }

    try {
      await donateSteps({
        userId,
        beneficiaryId: String(id),
        steps: Number(steps),
      });
      const beneficiarySnap = await getDoc(doc(db, "beneficiary", String(id)));
      if (beneficiarySnap.exists()) {
        setBeneficiary({ id: beneficiarySnap.id, ...beneficiarySnap.data() });
      }

      Alert.alert("Başarılı 🎉", `${steps} adım bağışladınız!`);
      setSteps("");
      router.back();

    } catch (err: any) {
      if (err instanceof DailyLimitExceededError) {
        Alert.alert("Limit Aşıldı", "Bugün 10.000 adım bağış sınırını aştınız.");
      } else if (err.code === 'permission-denied') {
        Alert.alert("İzin Hatası", "Bu işlem için yetkiniz bulunmuyor.");
      } else {
        Alert.alert("Hata", err.message);
      }
    }
  }

  return (
    <View style={{ padding: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: "bold" }}>
        {beneficiary.name} {beneficiary.surname}
      </Text>

      <Text style={{ marginTop: 8 }}>{beneficiary.bio}</Text>
      <Text style={{ marginTop: 8, fontWeight: "600" }}>
        Address: {beneficiary.address}
      </Text>

      <Text style={{ marginTop: 12, fontSize: 18, fontWeight: "700" }}>
        Total Steps Donated: {beneficiary.steps}
      </Text>

      <TextInput
        placeholder="Bağışlanacak adım sayısı"
        keyboardType={keyboardType}
        returnKeyType="done"
        value={steps}
        maxLength={5}
        onChangeText={handleStepsChange}
        style={{
          marginTop: 20,
          borderWidth: 1,
          borderRadius: 8,
          padding: 10,
        }}
      />

      <Button title="Adım Bağışla" onPress={handleDonate} />
    </View>
  );
}
