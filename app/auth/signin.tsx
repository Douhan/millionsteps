import 'react-native-reanimated';

import { router, Stack } from 'expo-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth } from '../../src/api/firebase/FirebaseConfig';
import { useAuth } from '../../src/providers/AuthProvider';

const SignIn = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { user, loading } = useAuth();

  const signIn = async () => {
    try {
      const user = await signInWithEmailAndPassword(auth, email, password)
      if (user) router.replace('/(tabs)');
    } catch (error: any) {
      console.log(error)
      alert('Sign in failed: ' + error.message);
    }
  }
  const gradientColors = ['#A855F7', '#EC4899'];
  const startPoint = { x: 0, y: 0 };
  const endPoint = { x: 1, y: 0 };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <Image 
        source={require('../../assets/images/million-logo.png')} 
        style={styles.logo}
      />
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Million Steps</Text>
        <Text style={styles.subtitle1}>Bir adım, bir özgürlük.</Text>
        <Text style={styles.subtitle2}>Sen yürürken, bir çocuk hayata katılıyor.</Text>
      </View>
      <Text style={styles.label}>E-posta</Text>
      <TextInput style={styles.textInput} placeholder="E-posta adresinizi girin" placeholderTextColor="#212025" value={email} onChangeText={setEmail} />
      <Text style={styles.label}>Şifre</Text>
      <TextInput style={styles.textInput} placeholder="Şifrenizi yazın" placeholderTextColor="#212025" value={password} onChangeText={setPassword} secureTextEntry/>
      <LinearGradient
        colors={gradientColors}
        start={startPoint}
        end={endPoint}
        style={styles.gradient}
      >
      <TouchableOpacity style={styles.button} onPress={signIn}>
        <Text style={styles.text}>Giriş Yap</Text>
      </TouchableOpacity>
      </LinearGradient>
      <Text style={styles.text}>ya da</Text>
      <TouchableOpacity style={[styles.button, { marginTop: 15, backgroundColor: 'transparent', borderColor: '#5C6BC0', borderWidth: 1, width: '90%' }]} onPress={() => alert('Cok yakinda')}>
        <Text style={styles.text}>Google ile Devam Et</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.signUpButton} onPress={() => router.push('/auth/signup')}>
        <Text style={styles.text}>Yeni bir hesap oluşturun</Text>
      </TouchableOpacity> 
    </SafeAreaView>
  )
}

export default SignIn;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#212025',
  },
  logo: {
    width: 160,
    height: 80,
    resizeMode: 'contain',
    marginBottom: 30,
    marginTop: 10,
  },
  titleContainer:{
    alignItems: 'center',
    marginBottom: 40,
    position: 'relative',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 20,
    color: '#E8EAF6',
  },
  subtitle1:{
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 5,
    color: '#E8EAF6',
  },
  subtitle2:{
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 5,
    color: '#E8EAF6',
  },
  label:{
    fontSize: 18,
    fontWeight: '400',
    color: '#E8EAF6',
    textAlign: 'left',
    width: '90%',
    position: 'relative',
    top: '0.5%'
  },
  textInput: {
    height: 50,
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderColor: '#E8EAF6',
    borderWidth: 2,
    borderRadius: 15,
    marginVertical: 15,
    paddingHorizontal: 15,
    fontSize: 16,
    color: '#212025',
    shadowColor: '#9E9E9E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  button: {
    backgroundColor: 'transparent',
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
    paddingVertical: 10,
    height: 'auto',

  },
  text: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  gradient: {
    borderRadius: 8,
    width: '90%',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 15,
    elevation: 10,
    marginTop: 20,
    textAlign: 'center',
    marginBottom: 15,
  },
  signUpButton:{
    marginTop: 40
  }
});