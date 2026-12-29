/**
 * Platform abstraction for Web/PWA and Apache Cordova Android.
 * Keeps Cordova APIs cleanly isolated and prevents Service Worker issues in file:// WebViews.
 */
(function (global) {
  'use strict';

  var deferredInstallPrompt = null;
  var installChangeCallbacks = [];

  function isCordova() {
    return Boolean(global.cordova) || global.location.protocol === 'file:';
  }

  function isStandalonePWA() {
    return Boolean(
      (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
      global.navigator.standalone === true
    );
  }

  function getRuntimeLabel() {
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

    if (global.cordova) {
      document.addEventListener('deviceready', run, false);
      // Safety fallback if deviceready already fired
      setTimeout(run, 1500);
    } else if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', run, { once: true });
    } else {
      run();
    }
  }

  function registerServiceWorker(onStatusChange) {
    if (isCordova()) {
      if (onStatusChange) onStatusChange('Bundled offline (Cordova/local)');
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
    return Boolean(deferredInstallPrompt) && !isCordova();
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
    if (!global.cordova) return;
    document.addEventListener('backbutton', function (event) {
      if (handler && handler() === true) {
        event.preventDefault();
      } else if (navigator.app && typeof navigator.app.exitApp === 'function') {
        navigator.app.exitApp();
      }
    }, false);
  }

  function setStatusBarTheme(isDark) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#111413' : '#F6F5F1');

    // Cordova statusbar plugin integration (if installed)
    if (global.StatusBar) {
      try {
        global.StatusBar.backgroundColorByHexString(isDark ? '#111413' : '#F6F5F1');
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
    try {
      if (navigator.vibrate) navigator.vibrate(ms || 12);
    } catch (err) {
      // Ignore
    }
  }

  /**
   * Downloads a text file (CSV / JSON) on Web, with Cordova file plugin fallback
   * when `cordova-plugin-file` is installed. Optional `cordova-plugin-x-socialsharing`
   * can be hooked in here later for native share sheet.
   */
  function exportTextFile(filename, content, mimeType) {
    var type = mimeType || 'text/csv;charset=utf-8;';

    // Cordova file save path (when cordova-plugin-file is added)
    if (global.cordova && global.resolveLocalFileSystemURL && global.cordova.file) {
      return new Promise(function (resolve, reject) {
        var dir = global.cordova.file.externalDataDirectory || global.cordova.file.dataDirectory;
        global.resolveLocalFileSystemURL(dir, function (dirEntry) {
          dirEntry.getFile(filename, { create: true, exclusive: false }, function (fileEntry) {
            fileEntry.createWriter(function (writer) {
              writer.onwriteend = function () {
                // If social sharing plugin exists, offer share sheet automatically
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

  function getNotificationPermission() {
    if (hasCordovaLocalNotifications()) return 'cordova';
    if (!('Notification' in global)) return 'unsupported';
    return Notification.permission; // 'default' | 'granted' | 'denied'
  }

  function requestNotificationPermission() {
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
   * Schedules OS-level local alarms when running in Cordova Android with
   * `cordova-plugin-local-notification`. No-op on standard Web/PWA.
   */
  function syncNativeScheduledNotifications(items) {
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

  global.StillPlatform = {
    isCordova: isCordova,
    isStandalonePWA: isStandalonePWA,
    getRuntimeLabel: getRuntimeLabel,
    onReady: onReady,
    registerServiceWorker: registerServiceWorker,
    setupInstallPrompt: setupInstallPrompt,
    canPromptInstall: canPromptInstall,
    promptInstall: promptInstall,
    bindBackButton: bindBackButton,
    setStatusBarTheme: setStatusBarTheme,
    haptic: haptic,
    exportTextFile: exportTextFile,
    getNotificationPermission: getNotificationPermission,
    requestNotificationPermission: requestNotificationPermission,
    showNotification: showNotification,
    syncNativeScheduledNotifications: syncNativeScheduledNotifications
  };
})(window);
