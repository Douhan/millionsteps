export default {
  name: "millionsteps",
  slug: "millionsteps",

  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "millionsteps",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  
  splash: {
    image: "./assets/images/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#ffffff"
  },

  android: {
    package: "com.d0guhan.millionsteps",
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#ffffff"
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    permissions: [
      "CAMERA",
      "READ_EXTERNAL_STORAGE",
      "WRITE_EXTERNAL_STORAGE",
      "android.permission.CAMERA",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE"
    ]
  },

  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.d0guhan.millionsteps",
    infoPlist: {
      // HealthKit için
      NSHealthShareUsageDescription: "Uygulamanın sağlık verilerini okuması için izne ihtiyacı var.",
      NSHealthUpdateUsageDescription: "Uygulamanın sağlık verilerini yazması için izne ihtiyacı var.",
      
      // Galeri ve Kamera için (YENİ EKLENEN)
      NSPhotoLibraryUsageDescription: "Uygulama, profil fotoğrafı ayarlamak için fotoğraflarınıza erişir.",
      NSCameraUsageDescription: "Uygulama, profil fotoğrafı çekmek için kameranıza erişir.",
      NSPhotoLibraryAddUsageDescription: "Uygulama, çektiğiniz fotoğrafları galerinize kaydeder.",
      NSMicrophoneUsageDescription: "Uygulama, video kaydı için mikrofonunuza erişir."
    },
    entitlements: {
      "com.apple.developer.healthkit": true
    }
  },

  web: {
    bundler: "metro",
    output: "static",
    favicon: "./assets/images/favicon.png"
  },

  plugins: [
    "expo-router",
    "react-native-health",
    [
      "expo-image-picker",
      {
        photosPermission: "Uygulama, profil fotoğrafı ayarlamak için fotoğraflarınıza erişir.",
        cameraPermission: "Uygulama, profil fotoğrafı çekmek için kameranıza erişir."
      }
    ]
  ],

  experiments: {
    typedRoutes: true
  },

  extra: {
    // Firebase config vs. ekstra değişkenler buraya
  }
};