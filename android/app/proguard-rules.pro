# React Native + Hermes
-keep class com.facebook.hermes.unicode.** { *; }
-keep class com.facebook.jni.** { *; }
-keep class com.facebook.react.** { *; }

# Reanimated / Worklets
-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.worklets.** { *; }

# Keychain / biometrics
-keep class com.oblador.keychain.** { *; }

# SVG / QR
-keep class com.horcrux.svg.** { *; }

# Keep native methods used via JNI
-keepclasseswithmembernames class * {
    native <methods>;
}
