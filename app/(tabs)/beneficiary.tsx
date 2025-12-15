import { StyleSheet } from 'react-native';

import { View } from '@/components/Themed';
import BeneficiaryList from '@/src/screens/BeneficiaryList';

export default function Beneficiary() {
  return (
    <View style={styles.container}>
      <BeneficiaryList />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10
  },
});
