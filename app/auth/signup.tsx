import 'react-native-reanimated';

import { Redirect, router } from 'expo-router';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth } from '../../src/api/firebase/FirebaseConfig';
import { useAuth } from '../../src/providers/AuthProvider';


const SignUp = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { user, loading } = useAuth();

  if (!loading && user) {
    return <Redirect href="/(tabs)" />;
  }
  
  const signIn = async () => {
    try {
      const user = await signInWithEmailAndPassword(auth, email, password)
      if (user) router.replace('/(tabs)');
    } catch (error: any) {
      console.log(error)
      alert('Sign in failed: ' + error.message);
    }
  }

  const signUp = async () => {
    try {
      const user = await createUserWithEmailAndPassword(auth, email, password)
      if (user) router.replace('/(tabs)');
    } catch (error: any) {
      console.log(error)
      alert('Sign in failed: ' + error.message);
    }
  }


  return (
    <SafeAreaView style={styles.container}>
      <Image 
        source={require('../../assets/images/million-logo.png')} 
        style={styles.logo}
      />
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Million Steps</Text>
        <Text style={styles.subtitle1}>Birlikte yürüyelim.</Text>
        <Text style={styles.subtitle2}>Sen yürü, adımların bir çocuğa umut olsun.</Text>
      </View>
      <TextInput style={styles.textInput} placeholder="Email" value={email} onChangeText={setEmail} />
      <TextInput style={styles.textInput} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry/>
      <TouchableOpacity style={styles.button} onPress={signIn}>
        <Text style={styles.text}>SignUp</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.button} onPress={() => router.back()}>
        <Text style={styles.text}>Back</Text>
      </TouchableOpacity>
    </SafeAreaView>
  )
}

export default SignUp;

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
  textInput: {
    height: 50,
    width: '90%',
    backgroundColor: '#FFFFFF',
    borderColor: '#E8EAF6',
    borderWidth: 2,
    borderRadius: 15,
    marginVertical: 15,
    paddingHorizontal: 25,
    fontSize: 16,
    color: '#3C4858',
    shadowColor: '#9E9E9E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  button: {
    width: '90%',
    marginVertical: 15,
    backgroundColor: '#5C6BC0',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#5C6BC0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  }
});