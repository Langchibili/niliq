package expo.modules.niliqadvertiser

import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.content.Context
import android.os.ParcelUuid
import android.view.WindowManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.nio.charset.StandardCharsets
import java.util.UUID

class NiliqBluetoothAdvertiserModule : Module() {
  private val manufacturerId = 0x4E51
  private val serviceUuid = UUID.fromString("c0de4e51-0000-1000-8000-00805f9b34fb")

  private val advertiseCallback = object : AdvertiseCallback() {}

  override fun definition() = ModuleDefinition {
    Name("NiliqBluetoothAdvertiser")

    AsyncFunction("startAdvertising") { sessionToken: String, keepScreenAwake: Boolean ->
      require(sessionToken.isNotBlank()) { "The backend-provided sessionToken is required" }
      val byteCount = sessionToken.toByteArray(StandardCharsets.UTF_8).size
      require(byteCount <= 20) { "Session token is too long for the BLE manufacturer payload" }

      val context = appContext.reactContext
        ?: throw UnsupportedOperationException("Android context is unavailable")
      val bluetoothManager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        ?: throw UnsupportedOperationException("Bluetooth is unavailable")
      val adapter = bluetoothManager.adapter
        ?: throw UnsupportedOperationException("Bluetooth adapter is unavailable")
      val advertiser = adapter.bluetoothLeAdvertiser
        ?: throw UnsupportedOperationException("BLE advertising is unavailable")

      val activity = appContext.currentActivity
      if (keepScreenAwake) {
        activity?.window?.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      } else {
        activity?.window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      }

      val settings = AdvertiseSettings.Builder()
        .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
        .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_MEDIUM)
        .setConnectable(false)
        .setTimeout(0)
        .build()
      val data = AdvertiseData.Builder()
        .setIncludeDeviceName(false)
        .addServiceUuid(ParcelUuid(serviceUuid))
        .addManufacturerData(
          manufacturerId,
          sessionToken.toByteArray(StandardCharsets.UTF_8)
        )
        .build()
      advertiser.startAdvertising(settings, data, advertiseCallback)
    }

    AsyncFunction("stopAdvertising") {
      val context = appContext.reactContext
      val bluetoothManager = context?.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
      bluetoothManager?.adapter?.bluetoothLeAdvertiser?.stopAdvertising(advertiseCallback)
      appContext.currentActivity?.window?.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      Unit
    }
  }
}
