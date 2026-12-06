# WebRTC's native code calls back into these classes by name over JNI.
-keep class org.webrtc.** { *; }
# ML Kit builds its parts from class names listed in the manifest, by
# reflection. Without this R8 strips the registrars' constructors and
# BarcodeScanning.getClient() fails with a NullPointerException.
-keep class * implements com.google.firebase.components.ComponentRegistrar { <init>(); *; }
