plugins {
    id("com.android.application")
}

android {
    namespace = "au.zombified.lookout"
    compileSdk = 34

    defaultConfig {
        applicationId = "au.zombified.lookout.tv"
        minSdk = 21
        targetSdk = 34
        versionCode = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()
        versionName = "1.0"
    }

    // A fixed key kept in the repo, so every build is signed the same and installs over the last one.
    // This is a private, LAN-only hobby app; do not reuse this key for anything else.
    signingConfigs {
        create("release") {
            storeFile = file("../lookout.keystore")
            storePassword = "lookout123"
            keyAlias = "lookout"
            keyPassword = "lookout123"
        }
    }

    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = false
        checkReleaseBuilds = false
    }
}
