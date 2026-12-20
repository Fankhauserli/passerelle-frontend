# Add project specific ProGuard rules here.
# You can control the set of applied configuration files using the
# proguardFiles setting in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# If your project uses WebView with JS, uncomment the following
# and specify the fully qualified class name to the JavaScript interface
# class:
#-keepclassmembers class fqcn.of.javascript.interface.for.webview {
#   public *;
#}

# Hide original Java/Kotlin source file names in release stack traces while
# keeping a crash-usable retrace mapping (build/outputs/mapping/release/mapping.txt,
# also packaged in the release artifacts). R8 retains LineNumberTable entries
# for retracing even in release mode; there is no supported ProGuard/R8 flag to
# strip line-number positions without losing retrace line info.
-renamesourcefileattribute SourceFile

# Keep attributes required for reflection/annotations/crash reporting; the
# default proguard-android-optimize.txt keeps AnnotationDefault, EnclosingMethod,
# InnerClasses, Signature and Runtime*Annotations, so only explicit exceptions
# and source-file metadata are re-affirmed here.
-keepattributes Exceptions,SourceFile
