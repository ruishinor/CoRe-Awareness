export interface AndroidFile {
  path: string;
  name: string;
  category: 'build' | 'manifest' | 'domain' | 'data' | 'service' | 'ui' | 'utils' | 'res' | 'docs';
  language: 'kotlin' | 'xml' | 'groovy' | 'markdown';
  description: string;
  code: string;
}

export const ANDROID_PROJECT_FILES: AndroidFile[] = [
  {
    path: 'build.gradle.kts',
    name: 'build.gradle.kts (Project)',
    category: 'build',
    language: 'kotlin',
    description: 'Root Gradle buildscript with Kotlin 1.9.0, AGP 8.2.0, Hilt 2.48, and KSP.',
    code: `plugins {
    id("com.android.application") version "8.2.0" apply false
    id("org.jetbrains.kotlin.android") version "1.9.0" apply false
    id("com.google.dagger.hilt.android") version "2.48" apply false
    id("com.google.devtools.ksp") version "1.9.0-1.0.13" apply false
}`
  },
  {
    path: 'app/build.gradle.kts',
    name: 'app/build.gradle.kts (Module)',
    category: 'build',
    language: 'kotlin',
    description: 'App module dependencies: Jetpack Compose, OSMDroid 6.1.18, OSMBonusPack 6.9.0, GraphHopper 4.0, Room 2.6.1, HiveMQ, and Play Services Location.',
    code: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("com.google.dagger.hilt.android")
    id("com.google.devtools.ksp")
    id("org.jetbrains.kotlin.plugin.serialization") version "1.9.0"
}

android {
    namespace = "com.civtak"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.civtak"
        minSdk = 26
        targetSdk = 34
        versionCode = 1
        versionName = "1.0-CIVILIAN-SAR"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        
        // OSMDroid requires unique user agent
        buildConfigField("String", "USER_AGENT", "\\"CivTak-SAR/1.0\\"")
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    composeOptions {
        kotlinCompilerExtensionVersion = "1.5.1"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBomVersion = "2023.10.01"
    val roomVersion = "2.6.1"
    val lifecycleVersion = "2.6.2"

    // Core Android & Compose
    implementation("androidx.core:core-ktx:1.12.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:$lifecycleVersion")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:$lifecycleVersion")
    implementation("androidx.activity:activity-compose:1.8.0")
    
    implementation(platform("androidx.compose:compose-bom:$composeBomVersion"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:$lifecycleVersion")

    // OSMDroid & OSMBonusPack Mapping Engine
    implementation("org.osmdroid:osmdroid-android:6.1.18")
    implementation("org.osmdroid:osmdroid-wms:6.1.18")
    implementation("org.osmdroid:osmdroid-mapsforge:6.1.18")
    implementation("com.github.MKergall:osmbonuspack:6.9.0")
    implementation("com.google.code.gson:gson:2.10.1")

    // Offline GraphHopper 3D Routing Engine
    implementation("com.graphhopper:graphhopper-core:4.0")
    implementation("com.graphhopper:graphhopper-reader-osm:4.0")

    // Location Services
    implementation("com.google.android.gms:play-services-location:21.0.1")

    // MQTT Clients: Eclipse Paho & HiveMQ Client
    implementation("org.eclipse.paho:org.eclipse.paho.client.mqttv3:1.2.5")
    implementation("com.hivemq:hivemq-mqtt-client:1.3.3")

    // Room Database - Local SQLite Caching
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    ksp("androidx.room:room-compiler:$roomVersion")

    // Dependency Injection - Hilt
    implementation("com.google.dagger:hilt-android:2.48")
    ksp("com.google.dagger:hilt-android-compiler:2.48")
    implementation("androidx.hilt:hilt-navigation-compose:1.1.0")

    // Coroutines & Serialization
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.7.3")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.6.0")

    // Permissions
    implementation("com.google.accompanist:accompanist-permissions:0.32.0")
}`
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    name: 'AndroidManifest.xml',
    category: 'manifest',
    language: 'xml',
    description: 'Android 14 (API 34) compliant permissions, foreground service location & dataSync, largeHeap for GraphHopper.',
    code: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Network and Telemetry -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <!-- Precise Location & Geofencing -->
    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />

    <!-- Android 14 Foreground Service Policies -->
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_DATA_SYNC" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Hardware Sensors & Storage -->
    <uses-permission android:name="android.permission.WAKE_LOCK" />
    <uses-feature android:name="android.hardware.sensor.compass" android:required="true" />
    <uses-feature android:name="android.hardware.location.gps" android:required="true" />

    <application
        android:name=".CivTakApp"
        android:allowBackup="true"
        android:largeHeap="true"
        android:icon="@mipmap/ic_launcher"
        android:label="CivTak SAR"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize"
            android:theme="@android:style/Theme.Material.NoActionBar">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Persistent Blue Force Tracking & MQTT sync service -->
        <service
            android:name=".service.CivTakBackgroundService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="location|dataSync" />

    </application>

</manifest>`
  },
  {
    path: 'app/src/main/java/com/civtak/CivTakApp.kt',
    name: 'CivTakApp.kt',
    category: 'data',
    language: 'kotlin',
    description: 'Application class initializing Hilt and Scoped Storage for OSMDroid map tile cache.',
    code: `package com.civtak

import android.app.Application
import dagger.hilt.android.HiltAndroidApp
import org.osmdroid.config.Configuration
import java.io.File

@HiltAndroidApp
class CivTakApp : Application() {
    override fun onCreate() {
        super.onCreate()

        // Configure OSMDroid Scoped Storage (Android 10+)
        val osmConfig = Configuration.getInstance()
        osmConfig.userAgentValue = BuildConfig.USER_AGENT

        val basePath = getExternalFilesDir(null) ?: filesDir
        val osmdroidBasePath = File(basePath, "osmdroid")
        if (!osmdroidBasePath.exists()) osmdroidBasePath.mkdirs()

        val osmdroidTileCache = File(osmdroidBasePath, "tiles")
        if (!osmdroidTileCache.exists()) osmdroidTileCache.mkdirs()

        osmConfig.osmdroidBasePath = osmdroidBasePath
        osmConfig.osmdroidTileCache = osmdroidTileCache
    }
}`
  },
  {
    path: 'app/src/main/java/com/civtak/MainActivity.kt',
    name: 'MainActivity.kt',
    category: 'ui',
    language: 'kotlin',
    description: 'Root Activity enforcing High-Contrast Dark Mode and two-step permission gating before loading MapRoute.',
    code: `package com.civtak

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import com.civtak.service.startCivTakService
import com.civtak.ui.components.PermissionRequirementScreen
import com.civtak.ui.map.MapRoute
import dagger.hilt.android.AndroidEntryPoint

private val TacticalDarkColorScheme = darkColorScheme(
    primary = Color(0xFF64B5F6),
    onPrimary = Color(0xFF003258),
    primaryContainer = Color(0xFF00497D),
    onPrimaryContainer = Color(0xFFD1E4FF),
    error = Color(0xFFFF5252),
    onError = Color(0xFF690005),
    errorContainer = Color(0xFF93000A),
    onErrorContainer = Color(0xFFFFDAD6),
    background = Color(0xFF0F141C),
    surface = Color(0xFF161F2C),
    surfaceVariant = Color(0xFF232E3E),
    onBackground = Color(0xFFE2E8F0),
    onSurface = Color(0xFFE2E8F0),
    onSurfaceVariant = Color(0xFF94A3B8)
)

@AndroidEntryPoint
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        setContent {
            MaterialTheme(colorScheme = TacticalDarkColorScheme) {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    var permissionsGranted by remember { mutableStateOf(false) }

                    if (permissionsGranted) {
                        LaunchedEffect(Unit) {
                            applicationContext.startCivTakService()
                        }
                        MapRoute()
                    } else {
                        PermissionRequirementScreen(
                            onAllPermissionsGranted = {
                                permissionsGranted = true
                            }
                        )
                    }
                }
            }
        }
    }
}`
  },
  {
    path: 'app/src/main/java/com/civtak/domain/models/PeerLocation.kt',
    name: 'PeerLocation.kt',
    category: 'domain',
    language: 'kotlin',
    description: 'Blue Force Tracking (BFT) serialized telemetry payload.',
    code: `package com.civtak.domain.models

import kotlinx.serialization.Serializable

@Serializable
data class PeerLocation(
    val uid: String,
    val callsign: String,
    val latitude: Double,
    val longitude: Double,
    val altitude: Double,
    val accuracy: Float,
    val batteryLevel: Int,
    val isEmergency: Boolean, // SOS active
    val timestamp: Long,
    val speedKmh: Float = 0f,
    val headingDeg: Float = 0f
)`
  },
  {
    path: 'app/src/main/java/com/civtak/domain/models/MapMarker.kt',
    name: 'MapMarker.kt',
    category: 'domain',
    language: 'kotlin',
    description: 'ICS / NATO civilian standardized marker model and MarkerType enum.',
    code: `package com.civtak.domain.models

import kotlinx.serialization.Serializable
import java.util.UUID

@Serializable
enum class MarkerType {
    HAZARD,
    VICTIM,
    STAGING_AREA,
    MEDICAL,
    WATER,
    SUPPLY,
    RALLY
}

@Serializable
data class MapMarker(
    val id: String = UUID.randomUUID().toString(),
    val type: MarkerType,
    val latitude: Double,
    val longitude: Double,
    val createdBy: String,
    val timestamp: Long = System.currentTimeMillis(),
    val remarks: String = "",
    val elevationMeters: Double = 0.0
)`
  },
  {
    path: 'app/src/main/java/com/civtak/domain/models/ChatMessage.kt',
    name: 'ChatMessage.kt',
    category: 'domain',
    language: 'kotlin',
    description: 'Broadcast chat message payload with emergency flag.',
    code: `package com.civtak.domain.models

import kotlinx.serialization.Serializable
import java.util.UUID

@Serializable
data class ChatMessage(
    val id: String = UUID.randomUUID().toString(),
    val senderUid: String,
    val callsign: String,
    val message: String,
    val timestamp: Long = System.currentTimeMillis(),
    val isEmergency: Boolean = false
)`
  },
  {
    path: 'app/src/main/java/com/civtak/data/remote/MqttSyncManager.kt',
    name: 'MqttSyncManager.kt',
    category: 'data',
    language: 'kotlin',
    description: 'MQTT client wrapper for low-bandwidth, high-latency sync of BFT, markers, and chat.',
    code: `package com.civtak.data.remote

import android.util.Log
import com.civtak.domain.models.ChatMessage
import com.civtak.domain.models.MapMarker
import com.civtak.domain.models.PeerLocation
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import org.eclipse.paho.client.mqttv3.*
import org.eclipse.paho.client.mqttv3.persist.MemoryPersistence
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class MqttSyncManager @Inject constructor() {

    private val brokerUri = "tcp://broker.hivemq.com:1883" // Replace with private mesh/NGO broker
    private val clientId = MqttAsyncClient.generateClientId()
    
    private val topicMarkers = "civtak/ops/alpha/markers"
    private val topicChat = "civtak/ops/alpha/chat"
    private val topicBft = "civtak/ops/alpha/bft"

    private val mqttClient = MqttAsyncClient(brokerUri, clientId, MemoryPersistence())
    private val scope = CoroutineScope(Dispatchers.IO)

    private val _incomingMarkers = MutableSharedFlow<MapMarker>(replay = 10)
    val incomingMarkers: SharedFlow<MapMarker> = _incomingMarkers.asSharedFlow()

    private val _incomingMessages = MutableSharedFlow<ChatMessage>(replay = 20)
    val incomingMessages: SharedFlow<ChatMessage> = _incomingMessages.asSharedFlow()

    private val _incomingPeers = MutableSharedFlow<PeerLocation>(replay = 10)
    val incomingPeers: SharedFlow<PeerLocation> = _incomingPeers.asSharedFlow()

    init {
        setupCallback()
    }

    fun connect() {
        val options = MqttConnectOptions().apply {
            isAutomaticReconnect = true
            isCleanSession = false
            connectionTimeout = 10
            keepAliveInterval = 20
        }

        try {
            mqttClient.connect(options, null, object : IMqttActionListener {
                override fun onSuccess(asyncActionToken: IMqttToken?) {
                    subscribeToTopics()
                }

                override fun onFailure(asyncActionToken: IMqttToken?, exception: Throwable?) {
                    Log.e("MqttSync", "Connection failed: \${exception?.message}")
                }
            })
        } catch (e: Exception) {
            Log.e("MqttSync", "Error during connect", e)
        }
    }

    private fun subscribeToTopics() {
        try {
            mqttClient.subscribe(topicMarkers, 1)
            mqttClient.subscribe(topicChat, 1)
            mqttClient.subscribe(topicBft, 0)
        } catch (e: Exception) {
            Log.e("MqttSync", "Subscription failed", e)
        }
    }

    private fun setupCallback() {
        mqttClient.setCallback(object : MqttCallbackExtended {
            override fun connectComplete(reconnect: Boolean, serverURI: String?) {
                if (reconnect) subscribeToTopics()
            }

            override fun connectionLost(cause: Throwable?) {
                Log.w("MqttSync", "Connection lost")
            }

            override fun messageArrived(topic: String?, message: MqttMessage?) {
                if (message == null) return
                val payload = String(message.payload)

                scope.launch {
                    try {
                        when (topic) {
                            topicMarkers -> {
                                val marker = Json.decodeFromString<MapMarker>(payload)
                                _incomingMarkers.emit(marker)
                            }
                            topicChat -> {
                                val chat = Json.decodeFromString<ChatMessage>(payload)
                                _incomingMessages.emit(chat)
                            }
                            topicBft -> {
                                val peer = Json.decodeFromString<PeerLocation>(payload)
                                _incomingPeers.emit(peer)
                            }
                        }
                    } catch (e: Exception) {
                        Log.e("MqttSync", "Payload parse error on topic: $topic", e)
                    }
                }
            }

            override fun deliveryComplete(token: IMqttDeliveryToken?) {}
        })
    }

    fun publishMarker(marker: MapMarker) {
        if (!mqttClient.isConnected) return
        try {
            val json = Json.encodeToString(marker)
            val msg = MqttMessage(json.toByteArray()).apply {
                qos = 1
                isRetained = true
            }
            mqttClient.publish(topicMarkers, msg)
        } catch (e: Exception) {
            Log.e("MqttSync", "Publish marker error", e)
        }
    }

    fun publishChatMessage(chat: ChatMessage) {
        if (!mqttClient.isConnected) return
        try {
            val json = Json.encodeToString(chat)
            val msg = MqttMessage(json.toByteArray()).apply {
                qos = 1
                isRetained = false
            }
            mqttClient.publish(topicChat, msg)
        } catch (e: Exception) {
            Log.e("MqttSync", "Publish chat error", e)
        }
    }

    fun publishBft(peer: PeerLocation) {
        if (!mqttClient.isConnected) return
        try {
            val json = Json.encodeToString(peer)
            val msg = MqttMessage(json.toByteArray()).apply {
                qos = 0
                isRetained = true
            }
            mqttClient.publish(topicBft, msg)
        } catch (e: Exception) {
            Log.e("MqttSync", "Publish BFT error", e)
        }
    }

    fun disconnect() {
        try {
            if (mqttClient.isConnected) mqttClient.disconnect()
        } catch (e: Exception) {
            Log.e("MqttSync", "Disconnect error", e)
        }
    }
}`
  },
  {
    path: 'app/src/main/java/com/civtak/service/CivTakBackgroundService.kt',
    name: 'CivTakBackgroundService.kt',
    category: 'service',
    language: 'kotlin',
    description: 'Foreground Service running BFT GPS broadcast and MQTT sync continuously.',
    code: `package com.civtak.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.lifecycle.LifecycleService
import androidx.lifecycle.lifecycleScope
import com.civtak.MainActivity
import com.civtak.data.remote.MqttSyncManager
import com.civtak.domain.repository.LocationRepository
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import javax.inject.Inject

@AndroidEntryPoint
class CivTakBackgroundService : LifecycleService() {

    @Inject lateinit var locationRepository: LocationRepository
    @Inject lateinit var mqttSyncManager: MqttSyncManager

    companion object {
        const val ACTION_START = "ACTION_START_SERVICE"
        const val ACTION_STOP = "ACTION_STOP_SERVICE"
        private const val NOTIFICATION_ID = 101
        private const val CHANNEL_ID = "civtak_ops_channel"
        private const val BFT_INTERVAL_MS = 10000L // 10s default
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        super.onStartCommand(intent, flags, startId)
        when (intent?.action) {
            ACTION_START -> startTracking()
            ACTION_STOP -> stopTracking()
        }
        return START_STICKY
    }

    private fun startTracking() {
        createNotificationChannel()
        val notification = createNotification()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceCompat.startForeground(
                this,
                NOTIFICATION_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION or ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC
            )
        } else {
            startForeground(NOTIFICATION_ID, notification)
        }

        mqttSyncManager.connect()

        locationRepository.getLocationUpdates(BFT_INTERVAL_MS)
            .onEach { peerLocation ->
                mqttSyncManager.publishBft(peerLocation)
                Log.d("CivTakService", "BFT Transmitted: \${peerLocation.latitude}, \${peerLocation.longitude}")
            }
            .catch { e ->
                Log.e("CivTakService", "Location update stream error", e)
            }
            .launchIn(lifecycleScope)
    }

    private fun stopTracking() {
        mqttSyncManager.disconnect()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun createNotification(): Notification {
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
            },
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("CivTak Operational Tracking Active")
            .setContentText("Broadcasting Blue Force GPS and syncing Common Operating Picture")
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .build()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "CivTak Operations Channel",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Keeps location tracking and network sync alive during NGO operations"
            }
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.createNotificationChannel(channel)
        }
    }
}

fun Context.startCivTakService() {
    val intent = Intent(this, CivTakBackgroundService::class.java).apply {
        action = CivTakBackgroundService.ACTION_START
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        startForegroundService(intent)
    } else {
        startService(intent)
    }
}

fun Context.stopCivTakService() {
    val intent = Intent(this, CivTakBackgroundService::class.java).apply {
        action = CivTakBackgroundService.ACTION_STOP
    }
    startService(intent)
}`
  },
  {
    path: 'app/src/main/java/com/civtak/utils/OfflineRouter.kt',
    name: 'OfflineRouter.kt',
    category: 'utils',
    language: 'kotlin',
    description: 'GraphHopper 4.0 embedded offline routing engine with 3D SRTM elevation support.',
    code: `package com.civtak.utils

import android.content.Context
import android.util.Log
import com.graphhopper.GraphHopper
import com.graphhopper.GHRequest
import com.graphhopper.GHResponse
import com.graphhopper.config.CHProfile
import com.graphhopper.config.Profile
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.osmdroid.util.GeoPoint
import java.io.File

class OfflineRouter(private val context: Context) {

    private var graphHopper: GraphHopper? = null
    var isReady = false
        private set

    suspend fun initialize(graphFolder: File) {
        withContext(Dispatchers.IO) {
            try {
                if (!graphFolder.exists() || !graphFolder.isDirectory) {
                    throw IllegalArgumentException("Graph folder not found at: \${graphFolder.absolutePath}")
                }

                val hopper = GraphHopper().forMobile()
                hopper.graphHopperLocation = graphFolder.absolutePath
                hopper.setProfiles(Profile("foot").setVehicle("foot").setWeighting("fastest"))
                hopper.chProfiles = listOf(CHProfile("foot"))

                hopper.importOrLoad()
                graphHopper = hopper
                isReady = true
                Log.d("OfflineRouter", "GraphHopper offline router ready.")
            } catch (e: Exception) {
                Log.e("OfflineRouter", "Initialization failed", e)
                isReady = false
            }
        }
    }

    suspend fun calculateRoute(start: GeoPoint, end: GeoPoint): GHResponse? {
        return withContext(Dispatchers.Default) {
            val hopper = graphHopper ?: return@withContext null
            val req = GHRequest(start.latitude, start.longitude, end.latitude, end.longitude)
                .setProfile("foot")
                .setLocale("en")
            try {
                hopper.route(req)
            } catch (e: Exception) {
                Log.e("OfflineRouter", "Routing error", e)
                null
            }
        }
    }

    fun shutdown() {
        graphHopper?.close()
        graphHopper = null
        isReady = false
    }
}`
  },
  {
    path: 'app/src/main/java/com/civtak/ui/map/SectorStyler.kt',
    name: 'SectorStyler.kt',
    category: 'ui',
    language: 'kotlin',
    description: 'OSMBonusPack GeoJSON Styler styling search sectors and attaching ModernInfoWindow.',
    code: `package com.civtak.ui.map

import android.graphics.Color
import org.osmdroid.bonuspack.kml.KmlFeature
import org.osmdroid.bonuspack.kml.KmlLineString
import org.osmdroid.bonuspack.kml.KmlPlacemark
import org.osmdroid.bonuspack.kml.KmlPoint
import org.osmdroid.bonuspack.kml.KmlPolygon
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.Marker
import org.osmdroid.views.overlay.Overlay
import org.osmdroid.views.overlay.Polygon
import org.osmdroid.views.overlay.Polyline

class SectorStyler(private val mapView: MapView) : KmlFeature.Styler {

    private val modernInfoWindow = ModernInfoWindow(mapView = mapView)

    override fun onFeature(overlay: Overlay?, kmlFeature: KmlFeature?) {}

    override fun onPoint(marker: Marker, kmlPlacemark: KmlPlacemark, kmlPoint: KmlPoint) {
        marker.title = kmlPlacemark.getExtendedData("name") ?: "Waypoint"
        marker.snippet = kmlPlacemark.getExtendedData("description")
        marker.infoWindow = modernInfoWindow
    }

    override fun onLineString(polyline: Polyline, kmlPlacemark: KmlPlacemark, kmlLineString: KmlLineString) {
        polyline.color = Color.parseColor("#38BDF8")
        polyline.width = 6.0f
        polyline.title = kmlPlacemark.getExtendedData("route_name") ?: "Search Route"
        polyline.infoWindow = modernInfoWindow
    }

    override fun onPolygon(polygon: Polygon, kmlPlacemark: KmlPlacemark, kmlPolygon: KmlPolygon) {
        val sectorId = kmlPlacemark.getExtendedData("sector_id") ?: "Sector"
        val status = kmlPlacemark.getExtendedData("status") ?: "unsearched"

        polygon.strokeWidth = 3.5f
        polygon.strokeColor = Color.BLACK

        polygon.fillColor = when (status) {
            "cleared" -> Color.argb(80, 34, 197, 94)      // Emerald Green
            "in_progress" -> Color.argb(80, 234, 179, 8)  // Warning Amber
            else -> Color.argb(80, 239, 68, 68)          // Critical Red
        }

        polygon.title = "Sector: $sectorId"
        polygon.snippet = "Status: \${status.uppercase()}"
        polygon.infoWindow = modernInfoWindow

        polygon.setOnClickListener { tappedPolygon, _, _ ->
            tappedPolygon.showInfoWindow()
            true
        }
    }
}`
  },
  {
    path: 'app/src/main/res/layout/custom_info_window.xml',
    name: 'custom_info_window.xml',
    category: 'res',
    language: 'xml',
    description: 'Material 3 Dark Card layout for Map Marker and Sector InfoWindows with 48dp dismiss target.',
    code: `<?xml version="1.0" encoding="utf-8"?>
<com.google.android.material.card.MaterialCardView
    xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:app="http://schemas.android.com/apk/res-auto"
    android:layout_width="260dp"
    android:layout_height="wrap_content"
    app:cardBackgroundColor="#161F2C"
    app:cardCornerRadius="16dp"
    app:cardElevation="10dp"
    app:strokeColor="#334155"
    app:strokeWidth="1.5dp">

    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical"
        android:padding="16dp">

        <TextView
            android:id="@+id/bubble_title"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:textColor="#F8FAFC"
            android:textSize="17sp"
            android:textStyle="bold"
            android:fontFamily="sans-serif-medium"
            android:maxLines="1"
            android:ellipsize="end" />

        <TextView
            android:id="@+id/bubble_description"
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="8dp"
            android:textColor="#94A3B8"
            android:textSize="13sp"
            android:fontFamily="sans-serif"
            android:lineSpacingExtra="2dp" />

        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="wrap_content"
            android:layout_marginTop="12dp"
            android:gravity="end"
            android:orientation="horizontal">

            <com.google.android.material.button.MaterialButton
                android:id="@+id/bubble_btn_close"
                style="@style/Widget.Material3.Button.TextButton"
                android:layout_width="wrap_content"
                android:layout_height="wrap_content"
                android:minHeight="48dp"
                android:minWidth="48dp"
                android:text="Dismiss"
                android:textColor="#64B5F6" />
        </LinearLayout>

    </LinearLayout>
</com.google.android.material.card.MaterialCardView>`
  },
  {
    path: 'README.md',
    name: 'README.md (Field Manual)',
    category: 'docs',
    language: 'markdown',
    description: 'Field engineer instructions for compiling the APK, preparing offline MBTiles, and creating GraphHopper .ghz 3D graphs.',
    code: `# CivTak: Civilian Common Operating Picture (COP)
### Lightweight ATAK Alternative for NGO Emergency Responders & Search & Rescue (SAR)

Designed for volunteers and rapid disaster teams (Team Rubicon, Red Cross SAR, Mountain Rescue).

## Key Architecture
- **Language**: Kotlin 1.9.0 + Jetpack Compose (Material 3 Dark)
- **Map Engine**: OSMDroid 6.1.18 + OSMBonusPack 6.9.0
- **Routing**: GraphHopper 4.0 (Embedded 3D SRTM terrain routing)
- **Database**: Room Database 2.6.1 (local caching for markers, chat, tiles)
- **Telemetry**: MQTT (Eclipse Paho / HiveMQ) over low-bandwidth cellular/mesh
- **Foreground Service**: Android 14 compliant \`location|dataSync\`

## Preparing Offline Maps (.mbtiles)
1. Use QGIS or Mobile Atlas Creator (MOBAC) to export an \`.mbtiles\` database of your operational area (Zoom 11 - 17).
2. Side-load the file into device storage or use the in-app "Import Offline Package" FAB.
3. Tiles are cached locally in Scoped Storage (\`/Android/data/com.civtak/files/osmdroid/tiles\`).

## Preparing GraphHopper 3D Routing Graph (.ghz)
1. Download regional OpenStreetMap \`.osm.pbf\` (e.g. from Geofabrik).
2. Configure \`config.yml\`:
   \`\`\`yaml
   graphhopper:
     datareader.file: area-latest.osm.pbf
     graph.location: area-routing-graph
     graph.elevation.provider: srtm
     profiles:
       - name: foot
         vehicle: foot
         weighting: fastest
     profiles_ch:
       - profile: foot
   \`\`\`
3. Compile graph:
   \`java -Xmx4g -jar graphhopper-web-4.0.jar import config.yml\`
4. Zip the output directory as \`area-routing.zip\` and load into the CivTak device.
`
  }
];
