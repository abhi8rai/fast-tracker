/**
 * Platform abstraction for Web/PWA, Capacitor (Android/iOS), and Apache Cordova.
 * Keeps native plugin APIs cleanly isolated and prevents Service Worker issues in WebViews.
 */
(function (global) {
  'use strict';

  var deferredInstallPrompt = null;
  var installChangeCallbacks = [];
  var capNotifPermCache = 'default';

  function getCapPlugin(name) {
    if (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins[name]) {
      return global.Capacitor.Plugins[name];
    }
    return null;
  }

  function isCapacitor() {
    return Boolean(
      global.Capacitor &&
      typeof global.Capacitor.isNativePlatform === 'function' &&
      global.Capacitor.isNativePlatform()
    );
  }

  function isCordova() {
    return !isCapacitor() && (Boolean(global.cordova) || global.location.protocol === 'file:');
  }

  function isNative() {
    return isCapacitor() || isCordova();
  }

  function isStandalonePWA() {
    return Boolean(
      (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
      global.navigator.standalone === true
    );
  }

  function getRuntimeLabel() {
    if (isCapacitor()) {
      var capPlatform = typeof global.Capacitor.getPlatform === 'function'
        ? global.Capacitor.getPlatform()
        : 'native';
      return 'Capacitor (' + capPlatform + ')';
    }
    if (global.cordova && global.cordova.platformId) {
      return 'Cordova (' + global.cordova.platformId + ')';
    }
    if (global.location.protocol === 'file:') {
      return 'Local WebView';
    }
    if (isStandalonePWA()) {
      return 'Installed PWA';
    }
    return 'Web Browser';
  }

  function onReady(callback) {
    var called = false;
    function run() {
      if (called) return;
      called = true;
      callback();
    }

    if (isCapacitor()) {
      var localNotif = getCapPlugin('LocalNotifications');
      if (localNotif && typeof localNotif.checkPermissions === 'function') {
        localNotif.checkPermissions()
          .then(function (res) {
            if (res && res.display) capNotifPermCache = res.display;
          })
          .catch(function () {});
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', run, { once: true });
      } else {
        run();
      }
    } else if (global.cordova) {
      document.addEventListener('deviceready', run, false);
      setTimeout(run, 1500);
    } else if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
      run();
    }
  }

  function registerServiceWorker(onStatusChange) {
    if (isNative()) {
      if (onStatusChange) {
        onStatusChange(isCapacitor() ? 'Bundled offline (Capacitor)' : 'Bundled offline (Cordova/local)');
      }
      return;
    }
    if (!('serviceWorker' in navigator)) {
      if (onStatusChange) onStatusChange('Unavailable in this browser');
      return;
    }
    if (global.location.protocol !== 'https:' && global.location.hostname !== 'localhost' && global.location.hostname !== '127.0.0.1') {
      if (onStatusChange) onStatusChange('Requires HTTPS or localhost');
      return;
    }

    navigator.serviceWorker.register('./sw.js', { scope: './' })
      .then(function (reg) {
        if (onStatusChange) {
          onStatusChange(reg.active ? 'Ready offline' : 'Caching for offline use');
        }
        reg.addEventListener('updatefound', function () {
          var installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', function () {
            if (installing.state === 'installed' && onStatusChange) {
              onStatusChange('Ready offline');
            }
          });
        });
      })
      .catch(function () {
        if (onStatusChange) onStatusChange('Offline cache failed');
      });
  }

  function setupInstallPrompt(callback) {
    if (callback) installChangeCallbacks.push(callback);
    global.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferredInstallPrompt = event;
      notifyInstallChange();
    });
    global.addEventListener('appinstalled', function () {
      deferredInstallPrompt = null;
      notifyInstallChange();
    });
  }

  function notifyInstallChange() {
    var canInstall = Boolean(deferredInstallPrompt);
    for (var i = 0; i < installChangeCallbacks.length; i++) {
      installChangeCallbacks[i](canInstall);
    }
  }

  function canPromptInstall() {
    return Boolean(deferredInstallPrompt) && !isNative();
  }

  function promptInstall() {
    if (!deferredInstallPrompt) return Promise.resolve(false);
    var promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    notifyInstallChange();
    return promptEvent.prompt().then(function () {
      return promptEvent.userChoice;
    }).then(function (choice) {
      return choice && choice.outcome === 'accepted';
    }).catch(function () {
      return false;
    });
  }

  function bindBackButton(handler) {
    if (isCapacitor()) {
      var CapApp = getCapPlugin('App');
      if (CapApp && typeof CapApp.addListener === 'function') {
        CapApp.addListener('backButton', function () {
          if (handler && handler() === true) return;
          if (typeof CapApp.exitApp === 'function') CapApp.exitApp();
        });
      }
      return;
    }
    if (!global.cordova) return;
    document.addEventListener('backbutton', function (event) {
      if (handler && handler() === true) {
        event.preventDefault();
      } else if (navigator.app && typeof navigator.app.exitApp === 'function') {
        navigator.app.exitApp();
      }
    }, false);
  }

  function bindAppResume(handler) {
    if (typeof handler !== 'function') return;
    if (isCapacitor()) {
      var CapApp = getCapPlugin('App');
      if (CapApp && typeof CapApp.addListener === 'function') {
        CapApp.addListener('appStateChange', function (state) {
          if (state && state.isActive) handler();
        });
      }
    }
    document.addEventListener('resume', handler, false);
  }

  function bindNotificationTap(handler) {
    if (typeof handler !== 'function') return;
    if (isCapacitor()) {
      var localNotif = getCapPlugin('LocalNotifications');
      if (localNotif && typeof localNotif.addListener === 'function') {
        localNotif.addListener('localNotificationActionPerformed', function (event) {
          var extra = event && event.notification && event.notification.extra;
          if (extra && extra.view) handler(extra.view);
        });
      }
    }
  }

  function setStatusBarTheme(isDark) {
    var bgHex = isDark ? '#111413' : '#F6F5F1';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', bgHex);

    if (isCapacitor()) {
      var CapStatusBar = getCapPlugin('StatusBar');
      if (CapStatusBar) {
        try {
          if (typeof CapStatusBar.setBackgroundColor === 'function') {
            CapStatusBar.setBackgroundColor({ color: bgHex });
          }
          if (typeof CapStatusBar.setStyle === 'function') {
            // Capacitor Style.DARK = light text/icons on dark bg; Style.LIGHT = dark icons on light bg
            CapStatusBar.setStyle({ style: isDark ? 'DARK' : 'LIGHT' });
          }
        } catch (err) {
          // Ignore plugin differences
        }
      }
      return;
    }

    if (global.StatusBar) {
      try {
        global.StatusBar.backgroundColorByHexString(bgHex);
        if (isDark && typeof global.StatusBar.styleLightContent === 'function') {
          global.StatusBar.styleLightContent();
        } else if (!isDark && typeof global.StatusBar.styleDefault === 'function') {
          global.StatusBar.styleDefault();
        }
      } catch (err) {
        // Ignore plugin differences
      }
    }
  }

  function haptic(ms) {
    if (isCapacitor()) {
      var CapHaptics = getCapPlugin('Haptics');
      if (CapHaptics && typeof CapHaptics.impact === 'function') {
        try {
          CapHaptics.impact({ style: (ms || 12) >= 20 ? 'MEDIUM' : 'LIGHT' });
          return;
        } catch (err) {
          // Fallback to vibrate
        }
      }
    }
    try {
      if (navigator.vibrate) navigator.vibrate(ms || 12);
    } catch (err) {
      // Ignore
    }
  }

  /**
   * Downloads a text file (CSV / JSON) on Web, with native Capacitor Filesystem + Share
   * sheet (and Cordova File fallback).
   */
  function exportTextFile(filename, content, mimeType) {
    var type = mimeType || 'text/csv;charset=utf-8;';

    // Capacitor native file write + Android share sheet
    if (isCapacitor()) {
      var Filesystem = getCapPlugin('Filesystem');
      var Share = getCapPlugin('Share');
      if (Filesystem && typeof Filesystem.writeFile === 'function') {
        return Filesystem.writeFile({
          path: filename,
          data: content,
          directory: 'CACHE',
          encoding: 'utf8'
        }).then(function (writeRes) {
          var uri = writeRes && writeRes.uri;
          if (Share && typeof Share.share === 'function' && uri) {
            return Share.share({
              title: filename,
              url: uri,
              dialogTitle: 'Export ' + filename
            }).then(function () {
              return { method: 'capacitor-share', path: uri };
            }).catch(function () {
              return { method: 'capacitor-file', path: uri };
            });
          }
          return { method: 'capacitor-file', path: uri || filename };
        });
      }
    }

    // Cordova file save path
    if (global.cordova && global.resolveLocalFileSystemURL && global.cordova.file) {
      return new Promise(function (resolve, reject) {
        var dir = global.cordova.file.externalDataDirectory || global.cordova.file.dataDirectory;
        global.resolveLocalFileSystemURL(dir, function (dirEntry) {
          dirEntry.getFile(filename, { create: true, exclusive: false }, function (fileEntry) {
            fileEntry.createWriter(function (writer) {
              writer.onwriteend = function () {
                if (global.plugins && global.plugins.socialsharing) {
                  global.plugins.socialsharing.shareWithOptions({
                    files: [fileEntry.nativeURL],
                    subject: filename
                  }, function () {
                    resolve({ method: 'cordova-share', path: fileEntry.nativeURL });
                  }, function () {
                    resolve({ method: 'cordova-file', path: fileEntry.nativeURL });
                  });
                } else {
                  resolve({ method: 'cordova-file', path: fileEntry.nativeURL });
                }
              };
              writer.onerror = function (err) { reject(err); };
              var blob = new Blob([content], { type: type });
              writer.write(blob);
            }, reject);
          }, reject);
        }, reject);
      });
    }

    // Standard Web / PWA download
    try {
      var blob = new Blob([content], { type: type });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(function () {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }, 250);
      return Promise.resolve({ method: 'download', path: filename });
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function hasCordovaLocalNotifications() {
    return Boolean(
      global.cordova &&
      global.cordova.plugins &&
      global.cordova.plugins.notification &&
      global.cordova.plugins.notification.local
    );
  }

  function hasCapacitorLocalNotifications() {
    return isCapacitor() && Boolean(getCapPlugin('LocalNotifications'));
  }

  function getNotificationPermission() {
    if (hasCapacitorLocalNotifications()) return 'capacitor';
    if (hasCordovaLocalNotifications()) return 'cordova';
    if (!('Notification' in global)) return 'unsupported';
    return Notification.permission;
  }

  function requestNotificationPermission() {
    if (hasCapacitorLocalNotifications()) {
      var localNotif = getCapPlugin('LocalNotifications');
      return localNotif.requestPermissions()
        .then(function (res) {
          var status = res && res.display ? res.display : 'denied';
          capNotifPermCache = status;
          return status === 'granted' ? 'granted' : 'denied';
        })
        .catch(function () {
          return 'denied';
        });
    }
    if (hasCordovaLocalNotifications()) {
      return new Promise(function (resolve) {
        try {
          global.cordova.plugins.notification.local.requestPermission(function (granted) {
            resolve(granted ? 'granted' : 'denied');
          });
        } catch (err) {
          resolve('granted');
        }
      });
    }
    if (!('Notification' in global)) return Promise.resolve('unsupported');
    if (Notification.permission === 'granted') return Promise.resolve('granted');
    try {
      var res = Notification.requestPermission();
      if (res && typeof res.then === 'function') return res;
      return new Promise(function (resolve) {
        Notification.requestPermission(resolve);
      });
    } catch (err) {
      return Promise.resolve('denied');
    }
  }

  function showNotification(title, body, tag, targetView) {
    if (hasCapacitorLocalNotifications()) {
      var localNotif = getCapPlugin('LocalNotifications');
      try {
        return localNotif.schedule({
          notifications: [{
            id: Math.floor(Math.random() * 100000) + 1000,
            title: title,
            body: body,
            extra: { view: targetView || 'timer' },
            schedule: { at: new Date(Date.now() + 250) }
          }]
        }).then(function () { return true; }).catch(function () { return false; });
      } catch (err) {
        return Promise.resolve(false);
      }
    }

    if (hasCordovaLocalNotifications()) {
      try {
        global.cordova.plugins.notification.local.schedule({
          id: Math.floor(Math.random() * 100000) + 1000,
          title: title,
          text: body,
          data: { view: targetView || 'timer' },
          foreground: true
        });
        return Promise.resolve(true);
      } catch (err) {
        return Promise.resolve(false);
      }
    }

    if (!('Notification' in global) || Notification.permission !== 'granted') {
      return Promise.resolve(false);
    }

    var options = {
      body: body,
      icon: './icons/icon-192.png',
      badge: './icons/icon-192.png',
      tag: tag || 'still-notification',
      data: { view: targetView || 'timer' },
      renotify: false
    };

    if ('serviceWorker' in navigator) {
      return navigator.serviceWorker.ready
        .then(function (reg) {
          if (reg && typeof reg.showNotification === 'function') {
            return reg.showNotification(title, options).then(function () { return true; });
          }
          new Notification(title, options);
          return true;
        })
        .catch(function () {
          try {
            new Notification(title, options);
            return true;
          } catch (err) {
            return false;
          }
        });
    }

    try {
      new Notification(title, options);
      return Promise.resolve(true);
    } catch (err) {
      return Promise.resolve(false);
    }
  }

  /**
   * Schedules OS-level local alarms in Capacitor Android/iOS or Cordova Android.
   * No-op on standard Web/PWA.
   */
  function syncNativeScheduledNotifications(items) {
    if (hasCapacitorLocalNotifications()) {
      var localNotif = getCapPlugin('LocalNotifications');
      localNotif.getPending()
        .then(function (pending) {
          var existing = pending && Array.isArray(pending.notifications) ? pending.notifications : [];
          if (existing.length > 0) {
            return localNotif.cancel({ notifications: existing.map(function (n) { return { id: n.id }; }) });
          }
        })
        .catch(function () {})
        .then(function () {
          if (!Array.isArray(items) || items.length === 0) return;
          var futureItems = items
            .filter(function (it) { return it && typeof it.atMs === 'number' && it.atMs > Date.now() + 2000; })
            .map(function (it, idx) {
              return {
                id: it.id || (idx + 1),
                title: it.title,
                body: it.body,
                extra: { view: it.view || 'timer' },
                schedule: { at: new Date(it.atMs), allowWhileIdle: true }
              };
            });
          if (futureItems.length > 0) {
            return localNotif.schedule({ notifications: futureItems });
          }
        })
        .catch(function () {});
      return;
    }

    if (!hasCordovaLocalNotifications()) return;
    try {
      var local = global.cordova.plugins.notification.local;
      local.cancelAll(function () {
        if (!Array.isArray(items) || items.length === 0) return;
        var futureItems = items
          .filter(function (it) { return it && typeof it.atMs === 'number' && it.atMs > Date.now() + 2000; })
          .map(function (it, idx) {
            return {
              id: it.id || (idx + 1),
              title: it.title,
              text: it.body,
              trigger: { at: new Date(it.atMs) },
              foreground: true
            };
          });
        if (futureItems.length > 0) local.schedule(futureItems);
      });
    } catch (err) {
      // Ignore plugin differences
    }
  }

  // Health Connect / Apple HealthKit adapter stubs (wire Capacitor health plugin when added)
  function isHealthAvailable() {
    return false;
  }

  function requestHealthPermission() {
    return Promise.resolve(false);
  }

  function readStepsForRange() {
    return Promise.resolve([]);
  }

  global.StillPlatform = {
    isCapacitor: isCapacitor,
    isCordova: isCordova,
    isNative: isNative,
    isStandalonePWA: isStandalonePWA,
    getRuntimeLabel: getRuntimeLabel,
    onReady: onReady,
    registerServiceWorker: registerServiceWorker,
    setupInstallPrompt: setupInstallPrompt,
    canPromptInstall: canPromptInstall,
    promptInstall: promptInstall,
    bindBackButton: bindBackButton,
    bindAppResume: bindAppResume,
    bindNotificationTap: bindNotificationTap,
    setStatusBarTheme: setStatusBarTheme,
    haptic: haptic,
    exportTextFile: exportTextFile,
    getNotificationPermission: getNotificationPermission,
    requestNotificationPermission: requestNotificationPermission,
    showNotification: showNotification,
    syncNativeScheduledNotifications: syncNativeScheduledNotifications,
    isHealthAvailable: isHealthAvailable,
    requestHealthPermission: requestHealthPermission,
    readStepsForRange: readStepsForRange
  };
})(window);
