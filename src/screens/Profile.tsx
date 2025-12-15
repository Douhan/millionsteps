import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import {
  getAuth,
  updateEmail,
  updatePassword,
  updateProfile
} from 'firebase/auth';
import { getDownloadURL, getStorage, ref, uploadString } from 'firebase/storage';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Global base64 storage (temporary solution)
declare global {
  var profileImageBase64: string | null;
  var lastSelectedImageUri: string | null;
}

global.profileImageBase64 = null;
global.lastSelectedImageUri = null;

// Types
interface FormData {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

// Debug logger
const debugLog = (message: string, data?: any) => {
  if (__DEV__) {
    console.log(`[Profile Debug] ${message}`, data ? data : '');
  }
};

const Profile = () => {
  const auth = getAuth();
  const storage = getStorage();
  const user = auth.currentUser;
  
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [imageChanged, setImageChanged] = useState(false);
  const [debugInfo, setDebugInfo] = useState<string>('');

  const { control, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      displayName: user?.displayName || '',
      email: user?.email || '',
      password: '',
      confirmPassword: '',
    },
  });

  // Load current profile image on mount
  useEffect(() => {
    debugLog('Component mounted');
    if (user?.photoURL) {
      debugLog('Setting profile image from user.photoURL', user.photoURL);
      setProfileImage(user.photoURL);
    } else {
      debugLog('No photoURL found for user');
    }
  }, [user]);

  // Request permissions on mount
  useEffect(() => {
    const requestPermissions = async () => {
      if (Platform.OS !== 'web') {
        try {
          debugLog('Checking permissions...');
          const { status: cameraStatus } = await ImagePicker.getCameraPermissionsAsync();
          const { status: libraryStatus } = await ImagePicker.getMediaLibraryPermissionsAsync();
          
          debugLog('Camera permission status:', cameraStatus);
          debugLog('Library permission status:', libraryStatus);
          
          if (cameraStatus !== 'granted' || libraryStatus !== 'granted') {
            debugLog('Requesting permissions...');
            await ImagePicker.requestCameraPermissionsAsync();
            await ImagePicker.requestMediaLibraryPermissionsAsync();
          }
        } catch (error) {
          debugLog('Permission error:', error);
        }
      }
    };
    
    requestPermissions();
  }, []);

  const pickImage = async () => {
    try {
      debugLog('Launching image picker...');
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
        exif: false,
      });

      debugLog('Image picker result:', result);

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        debugLog('Selected asset:', {
          uri: asset.uri,
          hasBase64: !!asset.base64,
          width: asset.width,
          height: asset.height,
          base64Length: asset.base64?.length || 0
        });

        setProfileImage(asset.uri);
        
        // Store base64 globally for upload
        if (asset.base64) {
          global.profileImageBase64 = asset.base64;
          global.lastSelectedImageUri = asset.uri;
          debugLog('Base64 stored, first 100 chars:', asset.base64.substring(0, 100));
        } else {
          debugLog('WARNING: No base64 data received from ImagePicker');
          global.profileImageBase64 = null;
          global.lastSelectedImageUri = asset.uri;
        }
        
        setImageChanged(true);
      } else {
        debugLog('Image selection cancelled');
      }
    } catch (error) {
      debugLog('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const takePhoto = async () => {
    try {
      debugLog('Launching camera...');
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Sorry, we need camera permissions!');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
        exif: false,
      });

      debugLog('Camera result:', result);

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        debugLog('Captured asset:', {
          uri: asset.uri,
          hasBase64: !!asset.base64,
          width: asset.width,
          height: asset.height,
          base64Length: asset.base64?.length || 0
        });

        setProfileImage(asset.uri);
        
        // Store base64 globally for upload
        if (asset.base64) {
          global.profileImageBase64 = asset.base64;
          global.lastSelectedImageUri = asset.uri;
          debugLog('Base64 stored from camera, first 100 chars:', asset.base64?.substring(0, 100));
        } else {
          debugLog('WARNING: No base64 data received from Camera');
          global.profileImageBase64 = null;
          global.lastSelectedImageUri = asset.uri;
        }
        
        setImageChanged(true);
      }
    } catch (error) {
      debugLog('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const uploadProfileImage = async (userId: string): Promise<string | null> => {
    debugLog('=== UPLOAD PROFILE IMAGE START ===');
    debugLog('User ID:', userId);
    debugLog('Profile Image URI:', profileImage);
    debugLog('Image Changed:', imageChanged);
    debugLog('Has Base64:', !!global.profileImageBase64);
    debugLog('Platform:', Platform.OS);
    
    if (!profileImage || !imageChanged) {
      debugLog('No upload needed, returning null');
      return null;
    }

    try {
      setImageLoading(true);
      setDebugInfo('Starting upload...');
      
      let uploadMethod = '';
      let dataToUpload: string = '';
      let contentType = 'image/jpeg';
      
      // METHOD 1: Use Base64 if available
      if (global.profileImageBase64) {
        uploadMethod = 'Base64 Direct Upload';
        debugLog('Using Base64 direct upload method');
        debugLog('Base64 length:', global.profileImageBase64.length);
        
        // Check if base64 has data:image prefix
        if (global.profileImageBase64.startsWith('data:image')) {
          debugLog('Base64 has data URL prefix');
          dataToUpload = global.profileImageBase64;
        } else {
          // Add data URL prefix if missing
          debugLog('Adding data URL prefix to base64');
          dataToUpload = `data:image/jpeg;base64,${global.profileImageBase64}`;
        }
        
        debugLog('Data to upload prepared, first 150 chars:', dataToUpload.substring(0, 150));
      } 
      // METHOD 2: Try fetch as fallback
      else {
        uploadMethod = 'Fetch API';
        debugLog('Using Fetch API method');
        debugLog('Fetching image from URI:', profileImage);
        
        try {
          setDebugInfo('Fetching image...');
          const response = await fetch(profileImage);
          
          if (!response.ok) {
            debugLog('Fetch response not OK:', {
              status: response.status,
              statusText: response.statusText
            });
            throw new Error(`HTTP error! status: ${response.status}`);
          }
          
          // Convert to base64 for upload
          const blob = await response.blob();
          debugLog('Blob created from fetch', {
            size: blob.size,
            type: blob.type
          });
          
          // Convert blob to base64
          const reader = new FileReader();
          const base64Promise = new Promise<string>((resolve, reject) => {
            reader.onloadend = () => {
              if (typeof reader.result === 'string') {
                resolve(reader.result);
              } else {
                reject(new Error('Failed to convert blob to base64'));
              }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          
          dataToUpload = await base64Promise;
          debugLog('Converted blob to base64, length:', dataToUpload.length);
        } catch (fetchError) {
          debugLog('Fetch error:', fetchError);
          throw new Error('Failed to fetch and convert image');
        }
      }
      
      if (!dataToUpload) {
        throw new Error('No data to upload');
      }
      
      // Create storage reference
      const timestamp = Date.now();
      const fileName = `profile-${timestamp}.jpg`;
      const storagePath = `profile-images/${userId}/${fileName}`;
      const storageRef = ref(storage, storagePath);
      
      debugLog('Uploading to Firebase Storage:', {
        path: storagePath,
        method: uploadMethod,
        dataLength: dataToUpload.length
      });
      
      setDebugInfo(`Uploading (${Math.round(dataToUpload.length / 1024)}KB)...`);
      
      // Upload to Firebase Storage using uploadString for base64
      debugLog('Starting uploadString...');
      await uploadString(storageRef, dataToUpload, 'data_url');
      
      debugLog('Upload successful! Getting download URL...');
      
      // Get download URL
      setDebugInfo('Getting download URL...');
      const downloadURL = await getDownloadURL(storageRef);
      
      debugLog('Download URL obtained:', downloadURL);
      debugLog('=== UPLOAD PROFILE IMAGE COMPLETE ===');
      
      // Clear temporary storage
      global.profileImageBase64 = null;
      global.lastSelectedImageUri = null;
      setDebugInfo('');
      
      return downloadURL;

    } catch (error: any) {
      debugLog('=== UPLOAD ERROR ===', error);
      debugLog('Error details:', {
        name: error.name,
        message: error.message,
        code: error.code,
        stack: error.stack?.substring(0, 500) // Limit stack trace
      });
      
      setDebugInfo(`Upload failed: ${error.message || 'Unknown error'}`);
      
      // Provide user-friendly error message
      let errorMessage = 'Failed to upload profile image. ';
      
      if (error.message.includes('network') || error.message.includes('fetch')) {
        errorMessage += 'Please check your internet connection and try again.';
      } else if (error.message.includes('permission') || error.message.includes('access')) {
        errorMessage += 'Please check app permissions and try again.';
      } else if (error.message.includes('storage/unauthorized')) {
        errorMessage += 'Storage permission denied. Please check Firebase Storage rules.';
      } else if (error.message.includes('storage/retry-limit-exceeded')) {
        errorMessage += 'Upload failed after multiple attempts. Please try again later.';
      } else {
        errorMessage += 'Please try selecting a different image or reducing the image size.';
      }
      
      throw new Error(errorMessage);
    } finally {
      setImageLoading(false);
      debugLog('Upload process finished');
    }
  };

  const handleRemoveImage = () => {
    Alert.alert(
      'Remove Profile Picture',
      'Are you sure you want to remove your profile picture?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            debugLog('Removing profile image');
            setProfileImage(null);
            setImageChanged(true);
            global.profileImageBase64 = null;
            global.lastSelectedImageUri = null;
          },
        },
      ]
    );
  };

  const testImageUpload = async () => {
    if (!user) return;
    
    try {
      setImageLoading(true);
      debugLog('=== TEST UPLOAD START ===');
      
      // Create a simple test image (1x1 red pixel)
      const testBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
      const dataUrl = `data:image/png;base64,${testBase64}`;
      
      const storageRef = ref(storage, `test-images/${user.uid}/test.png`);
      await uploadString(storageRef, dataUrl, 'data_url');
      
      const downloadURL = await getDownloadURL(storageRef);
      debugLog('Test upload successful:', downloadURL);
      Alert.alert('Test Success', 'Image upload test passed!');
      
    } catch (error) {
      debugLog('Test upload failed:', error);
      Alert.alert('Test Failed', `Test upload failed: ${error}`);
    } finally {
      setImageLoading(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    debugLog('=== FORM SUBMISSION START ===');
    debugLog('Form data:', data);
    
    if (!user) {
      Alert.alert('Error', 'No user found. Please sign in again.');
      return;
    }

    try {
      setLoading(true);
      setDebugInfo('Updating profile...');
      
      // Upload profile image if changed
      let photoURL = user.photoURL;
      if (imageChanged) {
        debugLog('Image changed, uploading...');
        if (profileImage) {
          try {
            photoURL = await uploadProfileImage(user.uid);
            debugLog('New photoURL:', photoURL);
          } catch (uploadError: any) {
            debugLog('Upload failed in onSubmit:', uploadError);
            Alert.alert('Upload Error', uploadError.message || 'Failed to upload image');
            setLoading(false);
            return;
          }
        } else {
          debugLog('User removed image, setting photoURL to null');
          photoURL = null;
        }
      }

      // Collect updates
      const updates: Promise<any>[] = [];
      let updateLog: string[] = [];
      
      if (data.displayName !== user.displayName || photoURL !== user.photoURL) {
        updateLog.push(`Updating profile: name=${data.displayName}, photo=${!!photoURL}`);
        updates.push(
          updateProfile(user, {
            displayName: data.displayName,
            photoURL: photoURL || undefined,
          })
        );
      }

      if (data.email !== user.email) {
        updateLog.push(`Updating email: ${data.email}`);
        updates.push(updateEmail(user, data.email));
      }

      if (data.password && data.password === data.confirmPassword) {
        updateLog.push('Updating password');
        updates.push(updatePassword(user, data.password));
      } else if (data.password && data.password !== data.confirmPassword) {
        Alert.alert('Error', 'Passwords do not match.');
        setLoading(false);
        return;
      }

      debugLog('Updates to perform:', updateLog);
      
      if (updates.length === 0) {
        debugLog('No updates to perform');
        Alert.alert('Info', 'No changes to save.');
        setLoading(false);
        return;
      }

      // Execute all updates
      setDebugInfo('Saving changes...');
      await Promise.all(updates);
      
      debugLog('=== FORM SUBMISSION SUCCESS ===');
      Alert.alert('Success', 'Profile updated successfully!');
      
      // Clear form state
      setImageChanged(false);
      global.profileImageBase64 = null;
      global.lastSelectedImageUri = null;
      
      router.back();
      
    } catch (error: any) {
      debugLog('=== FORM SUBMISSION ERROR ===', error);
      debugLog('Error details:', {
        name: error.name,
        message: error.message,
        code: error.code
      });
      
      // Handle specific Firebase errors
      let errorMessage = 'Failed to update profile. Please try again.';
      
      if (error.code === 'auth/requires-recent-login') {
        errorMessage = 'For security, please sign in again to update your email or password.';
      } else if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already in use by another account.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Please enter a valid email address.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Password is too weak. Please use at least 6 characters.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = 'This operation is not allowed. Please contact support.';
      } else if (error.code === 'auth/network-request-failed') {
        errorMessage = 'Network error. Please check your internet connection.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
      setDebugInfo('');
      debugLog('Form submission process finished');
    }
  };

  const showDebugInfo = () => {
    if (!__DEV__) return null;
    
    return (
      <View style={styles.debugContainer}>
        <Text style={styles.debugText}>Debug Info: {debugInfo}</Text>
        <Text style={styles.debugText}>
          Image: {profileImage ? 'Set' : 'Not set'} | 
          Changed: {imageChanged ? 'Yes' : 'No'} | 
          Base64: {global.profileImageBase64 ? 'Yes' : 'No'}
        </Text>
        <TouchableOpacity 
          style={[styles.imageButton, { backgroundColor: '#666', marginTop: 5 }]}
          onPress={testImageUpload}
          disabled={imageLoading}
        >
          <Text style={styles.imageButtonText}>Test Upload</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Update Profile</Text>

        {/* Profile Image Section */}
        <View style={styles.imageSection}>
          <View style={styles.imageContainer}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.profileImage} />
            ) : (
              <View style={styles.defaultImage}>
                <Ionicons name="person" size={60} color="#5C6BC0" />
              </View>
            )}
            
            {imageLoading && (
              <View style={styles.imageOverlay}>
                <ActivityIndicator size="large" color="#FFFFFF" />
                {debugInfo ? (
                  <Text style={styles.uploadStatusText}>{debugInfo}</Text>
                ) : null}
              </View>
            )}
          </View>

          <View style={styles.imageButtons}>
            <TouchableOpacity 
              style={[styles.imageButton, styles.primaryButton]}
              onPress={pickImage}
              disabled={imageLoading}
            >
              <Ionicons name="image-outline" size={20} color="#FFFFFF" />
              <Text style={styles.imageButtonText}>Gallery</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.imageButton, styles.secondaryButton]}
              onPress={takePhoto}
              disabled={imageLoading}
            >
              <Ionicons name="camera-outline" size={20} color="#FFFFFF" />
              <Text style={styles.imageButtonText}>Camera</Text>
            </TouchableOpacity>

            {profileImage && (
              <TouchableOpacity 
                style={[styles.imageButton, styles.dangerButton]}
                onPress={handleRemoveImage}
                disabled={imageLoading}
              >
                <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
                <Text style={styles.imageButtonText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Debug Info (Development only) */}
        {showDebugInfo()}

        {/* Form Section */}
        <View style={styles.formSection}>
          <Controller
            control={control}
            name="displayName"
            rules={{ required: "Name is required" }}
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter your name"
                  value={value}
                  onChangeText={onChange}
                />
                {errors.displayName && (
                  <Text style={styles.error}>{errors.displayName.message}</Text>
                )}
              </View>
            )}
          />

          <Controller
            control={control}
            name="email"
            rules={{ 
              required: "Email is required",
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: "Invalid email address"
              }
            }}
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Email Address</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter your email"
                  value={value}
                  onChangeText={onChange}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {errors.email && (
                  <Text style={styles.error}>{errors.email.message}</Text>
                )}
              </View>
            )}
          />

          <Controller
            control={control}
            name="password"
            rules={{
              minLength: {
                value: 6,
                message: "Password must be at least 6 characters"
              }
            }}
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>New Password (optional)</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter new password"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                />
                {errors.password && (
                  <Text style={styles.error}>{errors.password.message}</Text>
                )}
              </View>
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            rules={{
              validate: (val) => {
                const password = watch("password");
                if (password && val !== password) {
                  return "Passwords do not match";
                }
                return true;
              }
            }}
            render={({ field: { value, onChange } }) => (
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Confirm Password</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Confirm new password"
                  secureTextEntry
                  value={value}
                  onChangeText={onChange}
                />
                {errors.confirmPassword && (
                  <Text style={styles.error}>{errors.confirmPassword.message}</Text>
                )}
              </View>
            )}
          />

          {/* Save Button */}
          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleSubmit(onSubmit)}
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator color="#FFFFFF" />
                <Text style={[styles.buttonText, { marginLeft: 10 }]}>Saving...</Text>
              </>
            ) : (
              <>
                <Ionicons name="save-outline" size={24} color="#FFFFFF" />
                <Text style={styles.buttonText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Sign Out Button */}
          <TouchableOpacity
            style={[styles.button, styles.signOutButton]}
            onPress={() => {
              Alert.alert(
                'Sign Out',
                'Are you sure you want to sign out?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign Out', style: 'destructive', onPress: () => {
                    debugLog('User signed out');
                    auth.signOut();
                  }}
                ]
              );
            }}
          >
            <Ionicons name="log-out-outline" size={24} color="#FFFFFF" />
            <Text style={styles.buttonText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    marginVertical: 30,
    color: '#1A237E',
    textAlign: 'center',
  },
  imageSection: {
    alignItems: 'center',
    marginBottom: 30,
    paddingHorizontal: 20,
  },
  imageContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  profileImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 4,
    borderColor: '#5C6BC0',
  },
  defaultImage: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#E8EAF6',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#5C6BC0',
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 75,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadStatusText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 10,
    textAlign: 'center',
    paddingHorizontal: 10,
  },
  imageButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  imageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 100,
    justifyContent: 'center',
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#5C6BC0',
  },
  secondaryButton: {
    backgroundColor: '#42A5F5',
  },
  dangerButton: {
    backgroundColor: '#EF5350',
  },
  imageButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  debugContainer: {
    backgroundColor: '#F5F5F5',
    padding: 10,
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  debugText: {
    fontSize: 10,
    color: '#666',
    fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
    marginBottom: 2,
  },
  formSection: {
    paddingHorizontal: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A237E',
    marginBottom: 8,
    marginLeft: 5,
  },
  textInput: {
    height: 55,
    backgroundColor: '#FFFFFF',
    borderColor: '#E8EAF6',
    borderWidth: 2,
    borderRadius: 15,
    paddingHorizontal: 20,
    fontSize: 16,
    color: '#3C4858',
    shadowColor: '#9E9E9E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  error: {
    color: '#EF5350',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 5,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#5C6BC0',
    padding: 18,
    borderRadius: 15,
    marginVertical: 10,
    shadowColor: '#5C6BC0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  signOutButton: {
    backgroundColor: '#EF5350',
    shadowColor: '#EF5350',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default Profile;