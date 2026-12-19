package expo.modules.niliqattendance

import android.bluetooth.BluetoothManager
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.content.SharedPreferences
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.provider.Settings
import android.util.Base64
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.nio.charset.StandardCharsets
import java.security.KeyPairGenerator
import java.security.KeyStore
import java.security.MessageDigest
import java.security.PrivateKey
import java.security.PublicKey
import java.security.SecureRandom
import java.security.Signature
import java.security.spec.ECGenParameterSpec
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.spec.GCMParameterSpec
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties

class NiliqAttendanceModule : Module() {
  private val keyStoreName = "niliq-attendance"
  private val keyAlias = "niliq-attendance-device-key"
  private val templateKeyAlias = "niliq-attendance-template-key"
  private val templatePreferenceName = "niliq-attendance-template"
  private val templatePreferenceKey = "encrypted-own-template"
  private val manufacturerId = 0x4E51
  private var expectedBleToken: String? = null
  private var lastBleResult: Map<String, Any>? = null
  private var geofenceLatitude = 0.0
  private var geofenceLongitude = 0.0
  private var geofenceRadius = 0.0
  private var lastLocation: Location? = null
  private var guestTemplateBytes: ByteArray? = null

  private val bleCallback = object : ScanCallback() {
    override fun onScanResult(callbackType: Int, result: ScanResult) {
      val token = result.scanRecord?.getManufacturerSpecificData(manufacturerId)
        ?.toString(StandardCharsets.UTF_8)
        ?: return
      if (token != expectedBleToken) return
      lastBleResult = mapOf(
        "sessionToken" to token,
        "rssi" to result.rssi,
        "address" to result.device.address
      )
    }
  }

  private val locationListener = LocationListener { location ->
    lastLocation = location
  }

  override fun definition() = ModuleDefinition {
    Name("NiliqAttendance")

    AsyncFunction("startBleScan") { sessionToken: String ->
      require(sessionToken.isNotBlank()) { "sessionToken is required" }
      val bluetoothManager = appContext.reactContext?.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        ?: throw UnsupportedOperationException("Bluetooth is unavailable")
      val adapter = bluetoothManager.adapter
        ?: throw UnsupportedOperationException("Bluetooth adapter is unavailable")
      val scanner = adapter.bluetoothLeScanner
        ?: throw UnsupportedOperationException("BLE scanner is unavailable")
      expectedBleToken = sessionToken
      lastBleResult = null
      val settings = ScanSettings.Builder()
        .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
        .build()
      val filters = listOf(ScanFilter.Builder().build())
      scanner.startScan(filters, settings, bleCallback)
    }

    AsyncFunction("stopBleScan") {
      val bluetoothManager = appContext.reactContext?.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
      bluetoothManager?.adapter?.bluetoothLeScanner?.stopScan(bleCallback)
      expectedBleToken = null
      Unit
    }

    AsyncFunction("scanOnce") {
      lastBleResult
    }

    AsyncFunction("startGeofence") { latitude: Double, longitude: Double, radiusMeters: Double ->
      require(latitude.isFinite() && longitude.isFinite() && radiusMeters > 0) {
        "Invalid geofence coordinates or radius"
      }
      val context = appContext.reactContext
        ?: throw UnsupportedOperationException("Android context is unavailable")
      val locationManager = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
      geofenceLatitude = latitude
      geofenceLongitude = longitude
      geofenceRadius = radiusMeters
      locationManager.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 1f, locationListener)
    }

    AsyncFunction("stopGeofence") {
      val context = appContext.reactContext
      (context?.getSystemService(Context.LOCATION_SERVICE) as? LocationManager)
        ?.removeUpdates(locationListener)
      lastLocation = null
      Unit
    }

    AsyncFunction("getGeofenceStatus") {
      val location = lastLocation
      val inGeofence = if (location == null) false else distanceTo(location) <= geofenceRadius
      mapOf(
        "inGeofence" to inGeofence,
        "latitude" to (location?.latitude ?: geofenceLatitude),
        "longitude" to (location?.longitude ?: geofenceLongitude),
        "radiusMeters" to geofenceRadius
      )
    }

    AsyncFunction("evaluateFace") { frameBase64: String, templateBase64: String, threshold: Double ->
      require(frameBase64.isNotBlank() && templateBase64.isNotBlank()) {
        "Face frame and template are required"
      }
      require(threshold >= 85.0 && threshold <= 100.0) {
        "Face threshold must be between 85 and 100"
      }
      mapOf<String, Any>(
        "pass" to false,
        "score" to 0.0,
        "supported" to false
      )
    }

    AsyncFunction("setOwnFaceTemplate") { templateBase64: String ->
      require(templateBase64.isNotBlank()) { "Face template is required" }
      val plaintext = Base64.decode(templateBase64, Base64.NO_WRAP)
      try {
        val secret = getOrCreateTemplateKey()
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        val iv = ByteArray(12)
        SecureRandom().nextBytes(iv)
        cipher.init(Cipher.ENCRYPT_MODE, secret, GCMParameterSpec(128, iv))
        val encrypted = cipher.doFinal(plaintext)
        plaintext.fill(0)
        val packed = iv + encrypted
        templatePreferences(context()).edit()
          .putString(templatePreferenceKey, Base64.encodeToString(packed, Base64.NO_WRAP))
          .apply()
      } finally {
        plaintext.fill(0)
      }
    }

    AsyncFunction("getOwnFaceTemplate") {
      val packedBase64 = templatePreferences(context()).getString(templatePreferenceKey, null)
        ?: return@AsyncFunction null
      val packed = Base64.decode(packedBase64, Base64.NO_WRAP)
      if (packed.size < 13) return@AsyncFunction null
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      val iv = packed.copyOfRange(0, 12)
      cipher.init(Cipher.DECRYPT_MODE, getOrCreateTemplateKey(), GCMParameterSpec(128, iv))
      val plaintext = cipher.doFinal(packed.copyOfRange(12, packed.size))
      try {
        Base64.encodeToString(plaintext, Base64.NO_WRAP)
      } finally {
        plaintext.fill(0)
        packed.fill(0)
      }
    }

    AsyncFunction("clearOwnFaceTemplate") {
      templatePreferences(context()).edit().remove(templatePreferenceKey).apply()
      Unit
    }

    AsyncFunction("setGuestTemplate") { templateBase64: String ->
      require(templateBase64.isNotBlank()) { "Guest face template is required" }
      guestTemplateBytes?.fill(0)
      guestTemplateBytes = Base64.decode(templateBase64, Base64.NO_WRAP)
    }

    AsyncFunction("clearGuestTemplate") {
      guestTemplateBytes?.fill(0)
      guestTemplateBytes = null
      Unit
    }

    AsyncFunction("getIntegrityStatus") {
      val context = context()
      val developerOptionsEnabled = Settings.Global.getInt(
        context.contentResolver,
        Settings.Global.DEVELOPMENT_SETTINGS_ENABLED,
        0
      ) == 1
      val locationIsMock = lastLocation?.let { location ->
        if (Build.VERSION.SDK_INT >= 31) location.isMock else location.isFromMockProvider
      } ?: false
      mapOf(
        "mockLocationEnabled" to locationIsMock,
        "developerOptionsEnabled" to developerOptionsEnabled
      )
    }

    AsyncFunction("getDeviceKeyId") {
      ensureDeviceKey()
      getKeyId(loadPublicKey())
    }

    AsyncFunction("signCheckInPayload") { payloadJson: String ->
      require(payloadJson.isNotBlank()) { "payloadJson is required" }
      ensureDeviceKey()
      val privateKey = loadPrivateKey()
      val signature = Signature.getInstance("SHA256withECDSA")
      signature.initSign(privateKey)
      signature.update(payloadJson.toByteArray(Charsets.UTF_8))
      val keyId = getKeyId(loadPublicKey())
      mapOf(
        "keyId" to keyId,
        "payloadJson" to payloadJson,
        "signatureBase64" to Base64.encodeToString(signature.sign(), Base64.NO_WRAP)
      )
    }
  }

  private fun context(): Context =
    appContext.reactContext ?: throw UnsupportedOperationException("Android context is unavailable")

  private fun distanceTo(location: Location): Float {
    val results = FloatArray(1)
    Location.distanceBetween(
      geofenceLatitude,
      geofenceLongitude,
      location.latitude,
      location.longitude,
      results
    )
    return results[0]
  }

  private fun templatePreferences(context: Context): SharedPreferences =
    context.getSharedPreferences(templatePreferenceName, Context.MODE_PRIVATE)

  private fun getOrCreateTemplateKey(): javax.crypto.SecretKey {
    val keyStore = KeyStore.getInstance("AndroidKeyStore")
    keyStore.load(null)
    keyStore.getKey(templateKeyAlias, null)?.let { return it as javax.crypto.SecretKey }

    val generator = KeyGenerator.getInstance("AES", "AndroidKeyStore")
    val spec = KeyGenParameterSpec.Builder(
      templateKeyAlias,
      KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
    )
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .build()
    generator.init(spec)
    return generator.generateKey()
  }

  private fun ensureDeviceKey() {
    val keyStore = KeyStore.getInstance("AndroidKeyStore")
    keyStore.load(null)
    if (keyStore.containsAlias(keyAlias)) return

    val generator = KeyPairGenerator.getInstance("EC", "AndroidKeyStore")
    val spec = KeyGenParameterSpec.Builder(
      keyAlias,
      KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY
    )
      .setDigests(KeyProperties.DIGEST_SHA256)
      .setAlgorithmParameterSpec(ECGenParameterSpec("secp256r1"))
      .setUserAuthenticationRequired(false)
      .build()
    generator.initialize(spec)
    generator.generateKeyPair()
  }

  private fun loadPrivateKey(): PrivateKey {
    val keyStore = KeyStore.getInstance("AndroidKeyStore")
    keyStore.load(null)
    return keyStore.getKey(keyAlias, null) as PrivateKey
  }

  private fun loadPublicKey(): PublicKey {
    val keyStore = KeyStore.getInstance("AndroidKeyStore")
    keyStore.load(null)
    return keyStore.getCertificate(keyAlias).publicKey
  }

  private fun getKeyId(publicKey: PublicKey): String {
    val digest = MessageDigest.getInstance("SHA-256").digest(publicKey.encoded)
    return Base64.encodeToString(digest, Base64.NO_WRAP).take(32)
  }
}
