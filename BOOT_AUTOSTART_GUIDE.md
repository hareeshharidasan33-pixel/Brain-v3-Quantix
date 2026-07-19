# 🌌 BOOT_AUTOSTART_GUIDE.md — EmpireOS Auto‑Start Guide (Customized)

## 📝 അവലോകനം
ഈ സിംഗിൾ, റെഡി‑ടു‑പേസ്റ്റ് ഗൈഡ് എമ്പയർഒഎസ് (EmpireOS) സിസ്റ്റം ബൂട്ട് കഴിഞ്ഞ ഉടൻ തന്നെ എല്ലാ പ്രധാന പ്ലാറ്റ്‌ഫോമുകളിലും (Android, Windows, macOS, Linux) സ്വയം റൺ ചെയ്യാൻ ബാക്ക്ഗ്രൗണ്ട് പ്രോഗ്രാമുകൾ (Daemons) സജ്ജമാക്കാൻ സഹായിക്കുന്നു. നിങ്ങളുടെ സിസ്റ്റം വിവരങ്ങൾ ചേർത്ത കസ്റ്റമൈസ്ഡ് ടെംപ്ലേറ്റുകൾ താഴെ നൽകിയിരിക്കുന്നു.

### 🛰️ കസ്റ്റമൈസ് ചെയ്ത കോൺഫിഗറേഷൻ വിവരങ്ങൾ:
- **Android Package**: `com.empireos.core`
- **Android Service Entry**: `com.empireos.core.MyForegroundService`
- **Windows Executable Path**: `C:\Program Files\Empireos\empireos.exe`
- **macOS Binary Path**: `/usr/local/bin/empireos`
- **Linux Binary Path**: `/usr/local/bin/empireos`
- **Linux Service User**: `empireos`

---

## 🤖 1. Android (Kotlin) — Production‑Grade Template

Android സിസ്റ്റം സ്റ്റാർട്ട് ചെയ്യുമ്പോൾ `BOOT_COMPLETED` ബ്രോഡ്കാസ്റ്റ് സ്വീകരിച്ച് സ്റ്റിക്കി `Foreground Service` പ്രവർത്തിപ്പിക്കാൻ താഴെ പറയുന്ന ഫയലുകൾ ഉപയോഗിക്കുക.

### A. AndroidManifest.xml
```xml
<manifest xmlns:android="http://schemas.android.com/apk/apk/res/android"
    package="com.empireos.core">

    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>
    <uses-permission android:name="android.permission.WAKE_LOCK"/>

    <application
        android:allowBackup="true"
        android:label="EmpireOS Core Autostart"
        android:theme="@android:style/Theme.NoDisplay">

        <receiver
            android:name=".BootReceiver"
            android:exported="true"
            android:enabled="true"
            android:permission="android.permission.RECEIVE_BOOT_COMPLETED">
            <intent-filter android:priority="999">
                <action android:name="android.intent.action.BOOT_COMPLETED"/>
                <action android:name="android.intent.action.LOCKED_BOOT_COMPLETED"/>
                <action android:name="android.intent.action.QUICKBOOT_POWERON"/>
            </intent-filter>
        </receiver>

        <service
            android:name=".MyForegroundService"
            android:exported="false"
            android:foregroundServiceType="none"/>
    </application>
</manifest>
```

### B. BootReceiver.kt
```kotlin
package com.empireos.core

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.util.Log

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_LOCKED_BOOT_COMPLETED) {
            try {
                val svc = Intent(context, MyForegroundService::class.java)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(svc)
                } else {
                    context.startService(svc)
                }
            } catch (e: Exception) {
                Log.e("BootReceiver", "Failed to start service on boot", e)
            }
        }
    }
}
```

### C. MyForegroundService.kt
```kotlin
package com.empireos.core

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import android.util.Log
import kotlinx.coroutines.*

class MyForegroundService : Service() {
    private val CHANNEL_ID = "empireos_core_channel"
    private val scope = CoroutineScope(Dispatchers.Default + SupervisorJob())

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val notification: Notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("EmpireOS Core")
            .setContentText("Service running")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setOngoing(true)
            .build()

        startForeground(1, notification)

        scope.launch {
            try {
                // TODO: നിങ്ങളുടെ പ്രധാന ബാക്ക്ഗ്രൗണ്ട് പ്രോസസ്സ് ഇവിടെ റൺ ചെയ്യാം.
                Log.i("MyForegroundService", "EmpireOS Core initialized successfully.")
            } catch (t: Throwable) {
                Log.e("MyForegroundService", "Error in background work", t)
            }
        }

        return START_STICKY
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val nm = getSystemService(NotificationManager::class.java)
            val channel = NotificationChannel(CHANNEL_ID, "EmpireOS Core", NotificationManager.IMPORTANCE_LOW)
            nm.createNotificationChannel(channel)
        }
    }
}
```

> **💡 Android Tips:**  
> - ഉപയോക്താവിനോട് Battery Optimization ഓഫ് ചെയ്യാൻ ആവശ്യപ്പെടുക.  
> - ചൈനീസ് OEM ഡിവൈസുകളിൽ (Xiaomi, Huawei) 'Autostart' മാനുവലായി എനേബിൾ ചെയ്യണം.  
> - എമുലേറ്റർ ടെസ്റ്റിംഗ് കമാൻഡ്: `adb shell am broadcast -a android.intent.action.BOOT_COMPLETED -n com.empireos.core/.BootReceiver`

---

## 🪟 2. Windows — Task Scheduler (SYSTEM AtStartup)

ലോഗിൻ ചെയ്യുന്നതിന് മുന്നേയും പ്രോഗ്രാം പശ്ചാത്തലത്തിൽ പവർഫുൾ ആയി റൺ ചെയ്യാൻ **Task Scheduler** വഴി LOCAL SYSTEM അക്കൗണ്ടിൽ ടാസ്ക് സെറ്റ് ചെയ്യാം.

### A. PowerShell Deployment Script (`Deploy-Task.ps1`)
```powershell
$exe = "C:\Program Files\Empireos\empireos.exe"
$action = New-ScheduledTaskAction -Execute $exe -Argument "--daemon"
$trigger = New-ScheduledTaskTrigger -AtStartup
$principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -RunLevel Highest
Register-ScheduledTask -TaskName "EmpireOS_AutoStart" -Action $action -Trigger $trigger -Principal $principal -Description "EmpireOS auto-start at boot"
Write-Host "✅ EmpireOS Autostart successfully registered under SYSTEM account!" -ForegroundColor Green
```

### B. Task Scheduler XML Template (`EmpireOSTask.xml`)
```xml
<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Author>EmpireOS</Author>
    <Description>Auto-start EmpireOS at system boot</Description>
  </RegistrationInfo>
  <Triggers>
    <BootTrigger>
      <Enabled>true</Enabled>
    </BootTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <UserId>SYSTEM</UserId>
      <RunLevel>HighestAvailable</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <AllowHardTerminate>true</AllowHardTerminate>
    <StartWhenAvailable>true</StartWhenAvailable>
    <RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>C:\Program Files\Empireos\empireos.exe</Command>
      <Arguments>--daemon</Arguments>
    </Exec>
  </Actions>
</Task>
```

---

## 🍏 3. macOS — LaunchAgent (User Level)

macOS സിസ്റ്റത്തിൽ ലോഗിൻ ചെയ്യുമ്പോൾ റൺ ചെയ്യാൻ LaunchAgent ഉപയോഗിക്കുക.

### A. Plist ഫയൽ (`~/Library/LaunchAgents/com.empireos.core.plist`)
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
  <dict>
    <key>Label</key>
      <string>com.empireos.core</string>
    <key>ProgramArguments</key>
      <array>
        <string>/usr/local/bin/empireos</string>
        <string>--daemon</string>
      </array>
    <key>RunAtLoad</key>
      <true/>
    <key>KeepAlive</key>
      <true/>
    <key>StandardOutPath</key>
      <string>/tmp/empireos.out</string>
    <key>StandardErrorPath</key>
      <string>/tmp/empireos.err</string>
  </dict>
</plist>
```

### B. ലോഡിംഗ് കമാൻഡുകൾ
```bash
# ഫയൽ പെർമിഷൻ സെറ്റ് ചെയ്യുക
chmod 644 ~/Library/LaunchAgents/com.empireos.core.plist

# സർവീസ് ലോഡ് ചെയ്യുക
launchctl load ~/Library/LaunchAgents/com.empireos.core.plist
```

---

## 🐧 4. Linux — systemd service (Recommended)

ലിനക്സ് എൻവയോൺമെന്റിൽ സർവീസ് സ്റ്റാർട്ടപ്പിൽ തനിയെ ഓടാൻ `systemd` സർവീസ് ഫയൽ നിർമ്മിക്കുക.

### A. systemd Unit File (`/etc/systemd/system/empireos.service`)
```ini
[Unit]
Description=EmpireOS auto-start service
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=empireos
ExecStart=/usr/local/bin/empireos --daemon
Restart=on-failure
RestartSec=5
Environment=PATH=/usr/bin:/usr/local/bin
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

### B. സജീവമാക്കൽ കമാൻഡുകൾ
```bash
# സിസ്റ്റം യൂസർ നിർമ്മിക്കുക (ആവശ്യമെങ്കിൽ)
sudo useradd --system --no-create-home --shell /usr/sbin/nologin empireos

# ലിങ്ക് പെർമിഷൻ എക്സിക്യൂട്ടബിൾ ആകുക
sudo chmod +x /usr/local/bin/empireos

# സർവീസ് കോൺഫിഗറേഷൻ റീലോഡ് ചെയ്യുക
sudo systemctl daemon-reload

# സർവീസ് എനേബിൾ & സ്റ്റാർട്ട് ചെയ്യുക
sudo systemctl enable empireos.service
sudo systemctl start empireos.service

# ലൈവ് ലോഗ് പരിശോധിക്കാൻ
sudo journalctl -u empireos.service -f
```

---

## 🛡️ ഡീബഗ് & മികച്ച പ്രാക്ടീസുകൾ (Security & Stability)
1. **Absolute Paths**: എല്ലാ ഫയലുകൾക്കും അബ്സൊല്യൂട്ട് പാത്തുകൾ മാത്രം ഉപയോഗിക്കുക.
2. **Least Privilege**: സുരക്ഷ ഉറപ്പാക്കാൻ `root` അക്കൗണ്ട് ഒഴിവാക്കി കുറഞ്ഞ സിസ്റ്റം പ്രിവിലേജ് ഉള്ള യൂസർ അക്കൗണ്ടുകൾ മാത്രം ഉപയോഗിക്കുക.
3. **Graceful Retries**: നെറ്റ്‌വർക്ക് ലഭ്യമാകുന്നതിലെ താമസം ഒഴിവാക്കാൻ ആപ്ലിക്കേഷന്റെ കോഡിനുള്ളിൽ തന്നെ റീട്രൈ റൂട്ടിൻ ചേർക്കുക.

---

## 🚀 5. Advanced Production Hardening (കൂടുതൽ സുരക്ഷയും സ്റ്റെബിലിറ്റിയും)

എമ്പയർഒഎസ് കൂടുതൽ കാര്യക്ഷമമായി പ്രവർത്തിക്കാൻ താഴെ പറയുന്ന അഡ്വാൻസ്‌ഡ് പ്രൊഡക്ഷൻ കോൺഫിഗറേഷനുകൾ കൂടി ഉപയോഗിക്കുക.

### A. Hardened systemd Service with Watchdog & Security Isolation
നിങ്ങളുടെ ലിനക്സ് സർവീസ് കൂടുതൽ സുരക്ഷിതമാക്കാനും ക്രാഷായാൽ സ്വയം വീണ്ടെടുക്കാനും `/etc/systemd/system/empireos.service` ഫയലിൽ താഴെ പറയുന്ന വരികൾ ചേർക്കുക.

```ini
[Unit]
Description=EmpireOS Hardened Autostart Service
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=empireos
ExecStart=/usr/local/bin/empireos --daemon
Restart=on-failure
RestartSec=5

# 🕵️ Watchdog Integration (30 സെക്കൻഡ് പ്രതികരണമില്ലെങ്കിൽ റീസ്റ്റാർട്ട് ചെയ്യും)
WatchdogSec=30
NotifyAccess=all

# 🔒 Security Sandboxing & Hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadOnlyPaths=/usr/local/bin/empireos
ReadWritePaths=/var/lib/empireos

[Install]
WantedBy=multi-user.target
```

### B. Automatic Log Rotation (`/etc/logrotate.d/empireos`)
ലോഗ് ഫയലുകൾ സിസ്റ്റം മെമ്മറി കവർന്നുപോകാതിരിക്കാൻ ദിവസേന ലോഗ് കംപ്രസ് ചെയ്ത് നീക്കം ചെയ്യുന്നതിനുള്ള കോൺഫിഗറേഷൻ.

```conf
/var/log/empireos/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 0640 empireos empireos
    sharedscripts
    postrotate
        systemctl kill -s HUP empireos.service
    endscript
}
```

### C. NSSM (Non-Sucking Service Manager) Windows Setup
Windows-ൽ തടസ്സമില്ലാതെ റൺ ചെയ്യാൻ PowerShell വഴി NSSM സർവീസ് സെറ്റപ്പ് സ്ക്രിപ്റ്റ്.

```powershell
# Download and extract NSSM, then run to register EmpireOS as an actual Windows Service
$NssmPath = "C:\tools\nssm.exe"
& $NssmPath install EmpireOS_Service "C:\Program Files\Empireos\empireos.exe" "--daemon"
& $NssmPath set EmpireOS_Service AppDirectory "C:\Program Files\Empireos"
& $NssmPath set EmpireOS_Service AppStdout "C:\Program Files\Empireos\logs\stdout.log"
& $NssmPath set EmpireOS_Service AppStderr "C:\Program Files\Empireos\logs\stderr.log"
& $NssmPath set EmpireOS_Service Start SERVICE_AUTO_START

# Start the service
Start-Service EmpireOS_Service
```

### D. Android Battery Optimization Bypass Snippet
ആപ്പ് സ്റ്റാർട്ടപ്പിൽ ബാറ്ററി ഒപ്റ്റിമൈസേഷൻ പൂർണ്ണമായും ഒഴിവാക്കി ബാക്ക്ഗ്രൗണ്ട് റൺ സ്ഥിരപ്പെടുത്താനുള്ള കോഡ്.

```kotlin
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.PowerManager
import android.provider.Settings

fun requestBatteryOptimizationBypass(context: Context) {
    val pm = context.getSystemService(Context.POWER_SERVICE) as PowerManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        if (!pm.isIgnoringBatteryOptimizations(context.packageName)) {
            val intent = Intent().apply {
                action = Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS
                data = Uri.parse("package:${context.packageName}")
            }
            context.startActivity(intent)
        }
    }
}
```
