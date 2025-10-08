# iOS App Deployment Guide

## 🎉 Your iOS App is Ready!

ResearchAce Visual Programmer is now set up as an iOS app with **full Bluetooth support** for iPhone and iPad!

---

## Prerequisites

### 1. Install Required Software

**Xcode** (Required - Mac only)
```bash
# Install from Mac App Store (free)
# Search for "Xcode" and install
```

**CocoaPods** (Dependency manager)
```bash
sudo gem install cocoapods
```

**Verify Installation:**
```bash
xcode-select --install  # If needed
pod --version  # Should show version number
```

### 2. Get Apple Developer Account

- **For Testing on Your iPhone:** Free (7-day certificates)
- **For App Store:** $99/year

Sign up at: https://developer.apple.com

---

## Building the iOS App

### Step 1: Install CocoaPods Dependencies

```bash
cd ios/App
pod install
cd ../..
```

### Step 2: Open in Xcode

```bash
npx cap open ios
```

This opens `ios/App/App.xcworkspace` in Xcode.

### Step 3: Configure Project in Xcode

#### A. Set Your Team

1. Click on **"App"** project in left sidebar
2. Select **"App"** target
3. Go to **"Signing & Capabilities"** tab
4. Under **"Team"**, select your Apple ID
5. Xcode will auto-generate a bundle ID

#### B. Add Bluetooth Permissions

1. Click **"Info"** tab
2. Find `NSBluetoothAlwaysUsageDescription`
3. Should already be set to: "Allow ResearchAce to connect to ESP32 via Bluetooth"
4. If not, add it manually:
   - Right-click → Add Row
   - Key: `Privacy - Bluetooth Always Usage Description`
   - Value: `Allow ResearchAce to connect to ESP32 via Bluetooth`

### Step 4: Run on Your iPhone

1. Connect your iPhone via USB
2. Unlock iPhone and **Trust This Computer**
3. In Xcode, select your iPhone from device dropdown (top bar)
4. Click **▶ Run** button (or Cmd+R)
5. First time: Xcode will ask to register your device
6. **On iPhone:** Go to Settings → General → VPN & Device Management
7. **Trust** your developer account
8. App will launch! 🎉

---

## Testing Bluetooth

### ESP32 Firmware Setup

Upload this to your ESP32 (via USB first):

```python
from machine import Pin
import bluetooth
from micropython import const

_IRQ_CENTRAL_CONNECT = const(1)
_IRQ_CENTRAL_DISCONNECT = const(2)
_IRQ_GATTS_WRITE = const(3)

_UART_UUID = bluetooth.UUID("6E400001-B5A3-F393-E0A9-E50E24DCCA9E")
_UART_TX = (
    bluetooth.UUID("6E400003-B5A3-F393-E0A9-E50E24DCCA9E"),
    bluetooth.FLAG_NOTIFY,
)
_UART_RX = (
    bluetooth.UUID("6E400002-B5A3-F393-E0A9-E50E24DCCA9E"),
    bluetooth.FLAG_WRITE,
)
_UART_SERVICE = (_UART_UUID, (_UART_TX, _UART_RX),)

class BLEUART:
    def __init__(self, ble, name="ESP32"):
        self._ble = ble
        self._ble.active(True)
        self._ble.irq(self._irq)
        ((self._tx_handle, self._rx_handle),) = self._ble.gatts_register_services((_UART_SERVICE,))
        self._connections = set()
        self._payload = advertising_payload(name=name, services=[_UART_UUID])
        self._advertise()

    def _irq(self, event, data):
        if event == _IRQ_CENTRAL_CONNECT:
            conn_handle, _, _ = data
            self._connections.add(conn_handle)
            print("BLE Connected")
        elif event == _IRQ_CENTRAL_DISCONNECT:
            conn_handle, _, _ = data
            if conn_handle in self._connections:
                self._connections.remove(conn_handle)
            self._advertise()
            print("BLE Disconnected")
        elif event == _IRQ_GATTS_WRITE:
            conn_handle, value_handle = data
            if conn_handle in self._connections and value_handle == self._rx_handle:
                value = self._ble.gatts_read(self._rx_handle)
                exec(value.decode())

    def write(self, data):
        for conn_handle in self._connections:
            self._ble.gatts_notify(conn_handle, self._tx_handle, data)

    def _advertise(self, interval_us=500000):
        self._ble.gap_advertise(interval_us, adv_data=self._payload)

def advertising_payload(limited_disc=False, br_edr=False, name=None, services=None):
    payload = bytearray()
    def _append(adv_type, value):
        nonlocal payload
        payload += bytes((len(value) + 1, adv_type)) + value
    _append(0x01, bytes((0x06 if limited_disc else 0x02,)))
    if name:
        _append(0x09, name.encode())
    if services:
        for uuid in services:
            b = bytes(uuid)
            _append(0x03 if len(b) == 2 else 0x07, b)
    return payload

ble = bluetooth.BLE()
uart = BLEUART(ble, name="ESP32-iPhone")
print("Bluetooth ready!")
```

### Test the App

1. **Open app** on iPhone
2. Click **"📱 Bluetooth"**
3. Select **"ESP32-iPhone"**
4. Build a simple blink program
5. Click **"Run Now"**
6. **It works wirelessly!** 🎉

---

## App Store Submission (Optional)

### 1. Prepare Assets

**App Icon** (Required):
- 1024×1024 px PNG (no transparency)
- Use https://appicon.co to generate all sizes

**Screenshots** (Required):
- iPhone 6.7" display (1290×2796 px)
- Take screenshots of your app running

**Privacy Policy** (Required):
- Create simple privacy policy
- Host on GitHub Pages or your website

### 2. Create App Store Connect Entry

1. Go to https://appstoreconnect.apple.com
2. Click **"My Apps"** → **"+"** → **"New App"**
3. Fill in details:
   - **Name:** ResearchAce Visual Programmer
   - **Primary Language:** English
   - **Bundle ID:** com.researchase.visualprogrammer
   - **SKU:** com.researchase.visualprogrammer
4. Upload screenshots and description

### 3. Archive and Upload

In Xcode:
1. Select **"Any iOS Device"** from device menu
2. **Product** → **Archive**
3. Click **"Distribute App"**
4. Choose **"App Store Connect"**
5. Follow wizard to upload

### 4. Submit for Review

1. Add build to App Store Connect
2. Fill in metadata (description, keywords, etc.)
3. Click **"Submit for Review"**
4. Wait 1-7 days for approval

**App Description Example:**
```
ResearchAce Visual Programmer - Code your ESP32 wirelessly!

Build programs for ESP32 microcontroller using drag-and-drop blocks. No coding experience needed!

Features:
• Visual block-based programming (like Scratch)
• Wireless code upload via Bluetooth
• MicroPython and Arduino support
• Real-time serial monitor
• 3D electronics layout viewer
• AI-powered coding assistant
• Works with any ESP32 board

Perfect for:
- Students learning IoT
- Makers and hobbyists
- STEM educators
- Robotics projects

No computer needed - code directly from your iPhone or iPad!
```

---

## Updating the App

When you make changes to the website:

```bash
# 1. Make your changes to the code
# 2. Build the web app
npm run build

# 3. Sync to iOS
npx cap sync ios

# 4. Open in Xcode
npx cap open ios

# 5. Run on device or submit update
```

---

## Troubleshooting

### "Unable to install - Developer Mode required"
- iOS 16+: Settings → Privacy & Security → Developer Mode → ON
- Restart iPhone

### "Untrusted Developer"
- Settings → General → VPN & Device Management
- Tap your email → Trust

### CocoaPods Error
```bash
cd ios/App
pod repo update
pod install
```

### Build Fails
- Clean build: Xcode → Product → Clean Build Folder
- Delete DerivedData: Xcode → Preferences → Locations → click arrow → delete folder

### Bluetooth Not Working
- Check Info.plist has Bluetooth permission string
- Make sure ESP32 firmware is running
- Enable Bluetooth in iPhone Settings

---

## App Capabilities

Your iOS app now has:

✅ **Full Bluetooth LE support** (native CoreBluetooth)
✅ **Offline capable** (all code runs locally)
✅ **iPhone & iPad compatible**
✅ **Portrait & landscape support**
✅ **Touch-optimized UI**
✅ **Works without internet**
✅ **Same features as web version**

---

## Cost Summary

- **Development:** Free (your Mac + free Apple ID)
- **Testing on your devices:** Free
- **App Store publication:** $99/year
- **Total to get started:** $0 (just test on your iPhone!)

---

## Next Steps

1. ✅ Run `pod install` in `ios/App`
2. ✅ Open Xcode: `npx cap open ios`
3. ✅ Connect your iPhone
4. ✅ Click Run ▶
5. ✅ Test Bluetooth connection
6. ✅ (Optional) Submit to App Store

**You now have a native iOS app! 🚀📱**

Questions? Check Capacitor docs: https://capacitorjs.com/docs/ios
