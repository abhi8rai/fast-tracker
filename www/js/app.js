/**
 * Still — Clean, ad-free intermittent fasting & meal tracker.
 * Classic script architecture for seamless Web/PWA and Capacitor WebView support.
 */
(function (global) {
  'use strict';

  var Protocols = global.StillProtocols;
  var Storage = global.StillStorage;
  var Platform = global.StillPlatform;
  var AIScanner = global.StillAIScanner;

  var RING_RADIUS = 118;
  var RING_CX = 140;
  var RING_CY = 140;
  var RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  var state = Storage.loadState();
  var activeView = 'timer';
  var activeHistoryTab = 'fasting';
  var weightRange = '30d';
  var selectedMealDate = Storage.toDateKey(Date.now());
  var timerInterval = null;
  var lastTimerLayoutKey = '';
  var lastProtocolOptionsKey = '';
  var toastTimer = null;
  var toastActionHandler = null;
  var confirmCallback = null;
  var scanState = {
    image: null,
    result: null,
    multiplier: 1,
    stream: null
  };

  var el = {};

  function cacheElements() {
    el.body = document.body;
    el.quickExportBtn = document.getElementById('quick-export-btn');
    el.themeToggleBtn = document.getElementById('theme-toggle-btn');
    el.themeIcon = document.getElementById('theme-icon');

    // Timer
    el.protocolSelect = document.getElementById('protocol-select');
    el.editCustomBtn = document.getElementById('edit-custom-btn');
    el.vacationBanner = document.getElementById('vacation-banner');
    el.vacationBannerSub = document.getElementById('vacation-banner-sub');
    el.endVacationBtn = document.getElementById('end-vacation-btn');
    el.scheduleBannerSub = document.getElementById('schedule-banner-sub');
    el.openScheduleBtn = document.getElementById('open-schedule-btn');
    el.ringProgress = document.getElementById('ring-progress');
    el.ringDot = document.getElementById('ring-dot');
    el.ringCenterBtn = document.getElementById('ring-center-btn');
    el.timerStatusText = document.getElementById('timer-status-text');
    el.timerClock = document.getElementById('timer-clock');
    el.timerSublabel = document.getElementById('timer-sublabel');
    el.timerStage = document.getElementById('timer-stage');
    el.timerStageBtn = document.getElementById('timer-stage-btn');
    el.stagesBackBtn = document.getElementById('stages-back-btn');
    el.stagesSubtitle = document.getElementById('stages-subtitle');
    el.stagesSummary = document.getElementById('stages-summary');
    el.stagesTimeline = document.getElementById('stages-timeline');
    el.metaLeftLabel = document.getElementById('meta-left-label');
    el.metaLeftValue = document.getElementById('meta-left-value');
    el.metaRightLabel = document.getElementById('meta-right-label');
    el.metaRightValue = document.getElementById('meta-right-value');
    el.primaryTimerBtn = document.getElementById('primary-timer-btn');
    el.secondaryTimerActions = document.getElementById('secondary-timer-actions');
    el.stageNote = document.getElementById('stage-note');
    el.stageNoteText = document.getElementById('stage-note-text');
    el.quickStreak = document.getElementById('quick-streak');
    el.quickStreakLabel = document.getElementById('quick-streak-label');
    el.quickFasts = document.getElementById('quick-fasts');
    el.quickMealsToday = document.getElementById('quick-meals-today');
    el.timerWaterValue = document.getElementById('timer-water-value');
    el.timerWaterFill = document.getElementById('timer-water-fill');
    el.timerWaterAddSm = document.getElementById('timer-water-add-sm');
    el.timerWaterAddLg = document.getElementById('timer-water-add-lg');
    el.timerWaterUndo = document.getElementById('timer-water-undo');

    // Meals
    el.mealPrevDay = document.getElementById('meal-prev-day');
    el.mealNextDay = document.getElementById('meal-next-day');
    el.mealTodayBtn = document.getElementById('meal-today-btn');
    el.mealSumCount = document.getElementById('meal-sum-count');
    el.mealSumCal = document.getElementById('meal-sum-cal');
    el.mealCalLabel = document.getElementById('meal-cal-label');
    el.mealCalBar = document.getElementById('meal-cal-bar');
    el.mealCalFill = document.getElementById('meal-cal-fill');
    el.mealSumPro = document.getElementById('meal-sum-pro');
    el.mealProLabel = document.getElementById('meal-pro-label');
    el.mealProBar = document.getElementById('meal-pro-bar');
    el.mealProFill = document.getElementById('meal-pro-fill');
    el.addMealBtn = document.getElementById('add-meal-btn');
    el.scanMealBtn = document.getElementById('scan-meal-btn');
    el.mealList = document.getElementById('meal-list');
    el.mealsWaterValue = document.getElementById('meals-water-value');
    el.mealsWaterFill = document.getElementById('meals-water-fill');
    el.mealsWaterAddSm = document.getElementById('meals-water-add-sm');
    el.mealsWaterAddLg = document.getElementById('meals-water-add-lg');
    el.mealsWaterCustom = document.getElementById('meals-water-custom');
    el.mealsWaterUndo = document.getElementById('meals-water-undo');
    el.mealsWaterEntries = document.getElementById('meals-water-entries');
    el.histWaterAvg = document.getElementById('hist-water-avg');
    el.historySubtitle = document.getElementById('history-subtitle');
    el.historySubtabs = document.getElementById('history-subtabs');
    el.historyPanelFasting = document.getElementById('history-panel-fasting');
    el.historyPanelWeight = document.getElementById('history-panel-weight');
    el.weightStatCurrent = document.getElementById('weight-stat-current');
    el.weightStatChange = document.getElementById('weight-stat-change');
    el.weightStatGoal = document.getElementById('weight-stat-goal');
    el.weightStatGoalLabel = document.getElementById('weight-stat-goal-label');
    el.addWeightBtn = document.getElementById('add-weight-btn');
    el.weightRangeTabs = document.getElementById('weight-range-tabs');
    el.weightChartWrap = document.getElementById('weight-chart-wrap');
    el.weightList = document.getElementById('weight-list');

    // History
    el.historyExportBtn = document.getElementById('history-export-btn');
    el.addPastFastBtn = document.getElementById('add-past-fast-btn');
    el.histTotal = document.getElementById('hist-total');
    el.histAvg = document.getElementById('hist-avg');
    el.histLongest = document.getElementById('hist-longest');
    el.chartTotalHours = document.getElementById('chart-total-hours');
    el.weekChart = document.getElementById('week-chart');
    el.historyList = document.getElementById('history-list');

    // Settings
    el.settingVacationEnabled = document.getElementById('setting-vacation-enabled');
    el.settingVacationDesc = document.getElementById('setting-vacation-desc');
    el.settingScheduleDesc = document.getElementById('setting-schedule-desc');
    el.settingScheduleBtn = document.getElementById('setting-schedule-btn');
    el.settingCustomHours = document.getElementById('setting-custom-hours');
    el.settingTimerDisplay = document.getElementById('setting-timer-display');
    el.settingTheme = document.getElementById('setting-theme');
    el.settingCalGoal = document.getElementById('setting-cal-goal');
    el.settingProGoal = document.getElementById('setting-pro-goal');
    el.settingWaterUnit = document.getElementById('setting-water-unit');
    el.settingWaterGoalLabel = document.getElementById('setting-water-goal-label');
    el.settingWaterGoal = document.getElementById('setting-water-goal');
    el.settingWeightUnit = document.getElementById('setting-weight-unit');
    el.settingWeightGoalLabel = document.getElementById('setting-weight-goal-label');
    el.settingWeightGoal = document.getElementById('setting-weight-goal');
    el.settingAiProvider = document.getElementById('setting-ai-provider');
    el.settingAiHint = document.getElementById('setting-ai-hint');
    el.settingAiKey = document.getElementById('setting-ai-key');
    el.toggleAiKeyBtn = document.getElementById('toggle-ai-key-btn');
    el.settingAiModel = document.getElementById('setting-ai-model');
    el.settingAiModelStatus = document.getElementById('setting-ai-model-status');
    el.refreshAiModelsBtn = document.getElementById('refresh-ai-models-btn');
    el.settingNotifEnabled = document.getElementById('setting-notif-enabled');
    el.settingNotifStatus = document.getElementById('setting-notif-status');
    el.settingNotifFastStart = document.getElementById('setting-notif-fast-start');
    el.settingNotifFastEnd = document.getElementById('setting-notif-fast-end');
    el.settingNotifStages = document.getElementById('setting-notif-stages');
    el.settingNotifMeals = document.getElementById('setting-notif-meals');
    el.settingNotifMealTime = document.getElementById('setting-notif-meal-time');
    el.settingNotifWater = document.getElementById('setting-notif-water');
    el.settingNotifWaterInterval = document.getElementById('setting-notif-water-interval');
    el.settingNotifBeforeStart = document.getElementById('setting-notif-before-start');
    el.settingNotifBeforeEnd = document.getElementById('setting-notif-before-end');
    el.testNotifBtn = document.getElementById('test-notif-btn');
    el.exportAllCsvBtn = document.getElementById('export-all-csv-btn');
    el.exportMealsCsvBtn = document.getElementById('export-meals-csv-btn');
    el.exportFastsCsvBtn = document.getElementById('export-fasts-csv-btn');
    el.exportWaterCsvBtn = document.getElementById('export-water-csv-btn');
    el.exportWeightCsvBtn = document.getElementById('export-weight-csv-btn');
    el.weightModal = document.getElementById('weight-modal');
    el.weightModalTitle = document.getElementById('weight-modal-title');
    el.weightForm = document.getElementById('weight-form');
    el.weightId = document.getElementById('weight-id');
    el.weightValueLabel = document.getElementById('weight-value-label');
    el.weightValueInput = document.getElementById('weight-value-input');
    el.weightDateInput = document.getElementById('weight-date-input');
    el.weightNotesInput = document.getElementById('weight-notes-input');
    el.waterModal = document.getElementById('water-modal');
    el.waterForm = document.getElementById('water-form');
    el.waterAmountLabel = document.getElementById('water-amount-label');
    el.waterAmountInput = document.getElementById('water-amount-input');
    el.exportJsonBtn = document.getElementById('export-json-btn');
    el.importJsonBtn = document.getElementById('import-json-btn');
    el.importJsonInput = document.getElementById('import-json-input');
    el.clearDataBtn = document.getElementById('clear-data-btn');
    el.infoRuntime = document.getElementById('info-runtime');
    el.infoOffline = document.getElementById('info-offline');
    el.installPwaRow = document.getElementById('install-pwa-row');
    el.installPwaBtn = document.getElementById('install-pwa-btn');

    // Scan meal modal
    el.scanMealModal = document.getElementById('scan-meal-modal');
    el.scanCameraInput = document.getElementById('scan-camera-input');
    el.scanGalleryInput = document.getElementById('scan-gallery-input');
    el.scanStepCapture = document.getElementById('scan-step-capture');
    el.scanStepPreview = document.getElementById('scan-step-preview');
    el.scanStepResult = document.getElementById('scan-step-result');
    el.liveCamWrap = document.getElementById('live-cam-wrap');
    el.liveCamVideo = document.getElementById('live-cam-video');
    el.liveCamCancelBtn = document.getElementById('live-cam-cancel-btn');
    el.liveCamShutterBtn = document.getElementById('live-cam-shutter-btn');
    el.scanPickerBox = document.getElementById('scan-picker-box');
    el.scanTakePhotoBtn = document.getElementById('scan-take-photo-btn');
    el.scanChoosePhotoBtn = document.getElementById('scan-choose-photo-btn');
    el.scanLiveCamBtn = document.getElementById('scan-live-cam-btn');
    el.scanKeyWarning = document.getElementById('scan-key-warning');
    el.scanInlineKey = document.getElementById('scan-inline-key');
    el.scanSaveKeyBtn = document.getElementById('scan-save-key-btn');
    el.scanOpenAiSettingsBtn = document.getElementById('scan-open-ai-settings-btn');
    el.scanPreviewImg = document.getElementById('scan-preview-img');
    el.scanRetakeBtn = document.getElementById('scan-retake-btn');
    el.scanHintInput = document.getElementById('scan-hint-input');
    el.scanError = document.getElementById('scan-error');
    el.scanLoading = document.getElementById('scan-loading');
    el.scanAnalyzeActions = document.getElementById('scan-analyze-actions');
    el.scanAnalyzeBtn = document.getElementById('scan-analyze-btn');
    el.scanResultName = document.getElementById('scan-result-name');
    el.scanConfidenceBadge = document.getElementById('scan-confidence-badge');
    el.scanReanalyzeBtn = document.getElementById('scan-reanalyze-btn');
    el.scanTotalCal = document.getElementById('scan-total-cal');
    el.scanTotalPro = document.getElementById('scan-total-pro');
    el.scanPortionRow = document.getElementById('scan-portion-row');
    el.scanItemsList = document.getElementById('scan-items-list');
    el.scanResultNote = document.getElementById('scan-result-note');
    el.scanEditBeforeSaveBtn = document.getElementById('scan-edit-before-save-btn');
    el.scanSaveMealBtn = document.getElementById('scan-save-meal-btn');

    // Modals
    el.mealModal = document.getElementById('meal-modal');
    el.mealModalTitle = document.getElementById('meal-modal-title');
    el.mealForm = document.getElementById('meal-form');
    el.mealId = document.getElementById('meal-id');
    el.mealName = document.getElementById('meal-name');
    el.mealCalories = document.getElementById('meal-calories');
    el.mealProtein = document.getElementById('meal-protein');
    el.mealDate = document.getElementById('meal-date');
    el.mealTime = document.getElementById('meal-time');
    el.mealNotes = document.getElementById('meal-notes');

    el.startFastModal = document.getElementById('start-fast-modal');
    el.startFastForm = document.getElementById('start-fast-form');
    el.startFastProtocol = document.getElementById('start-fast-protocol');
    el.startFastInput = document.getElementById('start-fast-input');
    el.startOffsetRow = document.getElementById('start-offset-row');
    el.startFastPreview = document.getElementById('start-fast-preview');

    el.scheduleModal = document.getElementById('schedule-modal');
    el.scheduleForm = document.getElementById('schedule-form');
    el.scheduleEnabled = document.getElementById('schedule-enabled');
    el.scheduleTimeInput = document.getElementById('schedule-time-input');
    el.scheduleDays = document.getElementById('schedule-days');
    el.schedulePreview = document.getElementById('schedule-preview');

    el.pastFastModal = document.getElementById('past-fast-modal');
    el.pastFastModalTitle = document.getElementById('past-fast-modal-title');
    el.pastFastForm = document.getElementById('past-fast-form');
    el.pastFastId = document.getElementById('past-fast-id');
    el.pastFastProtocol = document.getElementById('past-fast-protocol');
    el.pastFastStart = document.getElementById('past-fast-start');
    el.pastFastEnd = document.getElementById('past-fast-end');
    el.pastFastPreview = document.getElementById('past-fast-preview');
    el.pastFastNotes = document.getElementById('past-fast-notes');

    el.fastTimeModal = document.getElementById('fast-time-modal');
    el.fastTimeForm = document.getElementById('fast-time-form');
    el.fastStartInput = document.getElementById('fast-start-input');

    el.endFastModal = document.getElementById('end-fast-modal');
    el.endFastForm = document.getElementById('end-fast-form');
    el.endFastSummary = document.getElementById('end-fast-summary');
    el.fastEndInput = document.getElementById('fast-end-input');
    el.fastEndNotes = document.getElementById('fast-end-notes');
    el.discardFastBtn = document.getElementById('discard-fast-btn');

    el.customProtocolModal = document.getElementById('custom-protocol-modal');
    el.customProtocolForm = document.getElementById('custom-protocol-form');
    el.customHoursInput = document.getElementById('custom-hours-input');
    el.customHoursPreview = document.getElementById('custom-hours-preview');

    el.confirmModal = document.getElementById('confirm-modal');
    el.confirmModalTitle = document.getElementById('confirm-modal-title');
    el.confirmModalMessage = document.getElementById('confirm-modal-message');
    el.confirmModalOk = document.getElementById('confirm-modal-ok');

    // Toast
    el.toast = document.getElementById('toast');
    el.toastMessage = document.getElementById('toast-message');
    el.toastAction = document.getElementById('toast-action');
  }

  function persist() {
    Storage.saveState(state);
  }

  // ---------- Theme ----------
  function getResolvedTheme() {
    var pref = state.settings.theme || 'system';
    if (pref === 'dark' || pref === 'light') return pref;
    if (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function applyTheme() {
    var resolved = getResolvedTheme();
    document.documentElement.setAttribute('data-theme', resolved);
    Platform.setStatusBarTheme(resolved === 'dark');

    if (resolved === 'dark') {
      el.themeIcon.innerHTML =
        '<circle cx="12" cy="12" r="5"></circle>' +
        '<line x1="12" y1="1" x2="12" y2="3"></line>' +
        '<line x1="12" y1="21" x2="12" y2="23"></line>' +
        '<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>' +
        '<line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>' +
        '<line x1="1" y1="12" x2="3" y2="12"></line>' +
        '<line x1="21" y1="12" x2="23" y2="12"></line>' +
        '<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>' +
        '<line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>';
    } else {
      el.themeIcon.innerHTML = '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>';
    }
    renderSegmentedActive(el.settingTheme, state.settings.theme || 'system');
  }

  function renderSegmentedActive(container, value) {
    if (!container) return;
    var btns = container.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('active', btns[i].getAttribute('data-value') === value);
    }
  }

  // ---------- Toast ----------
  function showToast(message, actionLabel, onAction) {
    clearTimeout(toastTimer);
    el.toastMessage.textContent = message;
    if (actionLabel && onAction) {
      el.toastAction.textContent = actionLabel;
      el.toastAction.hidden = false;
      toastActionHandler = onAction;
    } else {
      el.toastAction.hidden = true;
      toastActionHandler = null;
    }
    el.toast.classList.add('show');
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, actionLabel ? 4200 : 2400);
  }

  // ---------- Modals ----------
  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
  }

  function closeModal(modal) {
    if (!modal) return;
    if (modal === el.scanMealModal) stopLiveCamera();
    modal.classList.remove('open');
  }

  function closeAnyOpenModal() {
    var openModals = document.querySelectorAll('.modal-backdrop.open');
    if (openModals.length === 0) return false;
    closeModal(openModals[openModals.length - 1]);
    return true;
  }

  function askConfirm(title, message, okLabel, onOk) {
    el.confirmModalTitle.textContent = title;
    el.confirmModalMessage.textContent = message;
    el.confirmModalOk.textContent = okLabel || 'Confirm';
    confirmCallback = onOk;
    openModal(el.confirmModal);
  }

  // ---------- Navigation ----------
  function switchView(viewName) {
    activeView = viewName;
    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].classList.toggle('active', views[i].id === 'view-' + viewName);
    }
    var navItems = document.querySelectorAll('.nav-item');
    var navTarget = viewName === 'stages' ? 'timer' : viewName;
    for (var j = 0; j < navItems.length; j++) {
      navItems[j].classList.toggle('active', navItems[j].getAttribute('data-view') === navTarget);
    }
    if (viewName === 'timer') renderTimer();
    if (viewName === 'stages') renderStages();
    if (viewName === 'meals') renderMeals();
    if (viewName === 'history') renderHistory();
    if (viewName === 'settings') renderSettings();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // ---------- Protocol Selector ----------
  function populateProtocolSelect(selectEl, selectedId) {
    if (!selectEl) return;
    selectEl.innerHTML = '';
    Protocols.PRESETS.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label + ' — ' + p.name + ' (' + p.fastHours + 'h fast)';
      selectEl.appendChild(opt);
    });
    var customP = Protocols.getProtocol('custom', state.settings.customFastHours);
    var customOpt = document.createElement('option');
    customOpt.value = 'custom';
    customOpt.textContent = 'Custom (' + Protocols.formatHoursCompact(customP.fastHours) + 'h fast)';
    selectEl.appendChild(customOpt);
    selectEl.value = selectedId || state.settings.protocolId || '16:8';
  }

  function renderProtocols() {
    var currentId = state.activeFast ? state.activeFast.protocolId : state.settings.protocolId;
    var customHours = Protocols.getProtocol('custom', state.settings.customFastHours).fastHours;
    var optionsKey = 'custom:' + customHours;
    if (el.protocolSelect.options.length === 0 || lastProtocolOptionsKey !== optionsKey) {
      populateProtocolSelect(el.protocolSelect, currentId);
      lastProtocolOptionsKey = optionsKey;
    } else if (el.protocolSelect.value !== currentId) {
      el.protocolSelect.value = currentId;
    }
    if (el.editCustomBtn) {
      el.editCustomBtn.hidden = currentId !== 'custom';
    }
    renderScheduleStatus();
  }

  function formatScheduleDaysSummary(days) {
    if (!Array.isArray(days) || days.length === 0) return 'No days selected';
    if (days.length === 7) return 'Daily';
    var sorted = days.slice().sort().join(',');
    if (sorted === '1,2,3,4,5') return 'Weekdays';
    if (sorted === '0,6') return 'Weekends';
    var names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days.slice().sort().map(function (d) { return names[d]; }).join(', ');
  }

  function isVacationActive() {
    return Boolean(state.vacation && state.vacation.enabled);
  }

  function getVacationSummaryText() {
    var vac = state.vacation || Storage.defaultState().vacation;
    if (vac.enabled) {
      var sinceLabel = vac.startedDateKey ? formatShortDate(vac.startedDateKey) : 'today';
      var activeDays = Storage.expandDateRange(vac.startedDateKey || Storage.toDateKey(Date.now()), Storage.toDateKey(Date.now())).length;
      var dayWord = activeDays === 1 ? '1 day' : activeDays + ' days';
      return 'On since ' + sinceLabel + ' (' + dayWord + ') · Streak protected';
    }
    var savedCount = Array.isArray(vac.days) ? vac.days.length : 0;
    if (savedCount > 0) {
      return 'Off · ' + savedCount + ' vacation ' + (savedCount === 1 ? 'day' : 'days') + ' saved';
    }
    return 'Off — pause fasting & protect your streak';
  }

  function renderVacationStatus() {
    var active = isVacationActive();
    if (el.vacationBanner) el.vacationBanner.hidden = !active;
    if (el.vacationBannerSub && active) {
      var sinceLabel = state.vacation.startedDateKey ? formatShortDate(state.vacation.startedDateKey) : 'today';
      el.vacationBannerSub.textContent =
        'Streak paused since ' + sinceLabel +
        (state.schedule && state.schedule.enabled ? ' · Auto-start paused' : '');
    }
    if (el.settingVacationEnabled) el.settingVacationEnabled.checked = active;
    if (el.settingVacationDesc) el.settingVacationDesc.textContent = getVacationSummaryText();
    if (el.quickStreakLabel) el.quickStreakLabel.textContent = active ? 'Streak paused' : 'Day streak';
  }

  function setVacationMode(enabled) {
    if (!state.vacation) state.vacation = Storage.defaultState().vacation;
    var todayKey = Storage.toDateKey(Date.now());
    if (enabled) {
      if (!state.vacation.enabled) {
        state.vacation.enabled = true;
        state.vacation.startedDateKey = todayKey;
      }
      persist();
      lastTimerLayoutKey = '';
      syncNativeAlarms();
      renderVacationStatus();
      renderScheduleStatus();
      renderTimer();
      renderHistory();
      showToast(
        state.activeFast
          ? 'Vacation mode on — streak protected (active fast still running)'
          : 'Vacation mode on — streak protected'
      );
    } else {
      if (state.vacation.enabled) {
        var startKey = state.vacation.startedDateKey;
        if (startKey && startKey < todayKey) {
          var yesterdayKey = Storage.shiftDateKey(todayKey, -1);
          var range = Storage.expandDateRange(startKey, yesterdayKey);
          var seen = {};
          var merged = [];
          var existing = Array.isArray(state.vacation.days) ? state.vacation.days : [];
          existing.concat(range).forEach(function (k) {
            if (k && !seen[k]) {
              seen[k] = true;
              merged.push(k);
            }
          });
          merged.sort();
          state.vacation.days = merged;
        }
        state.vacation.enabled = false;
        state.vacation.startedDateKey = null;
        if (state.schedule && state.schedule.enabled) {
          state.schedule.armedAfterMs = Date.now();
          state.schedule.lastTriggeredDateKey = null;
        }
      }
      persist();
      lastTimerLayoutKey = '';
      syncNativeAlarms();
      renderVacationStatus();
      renderScheduleStatus();
      renderTimer();
      renderHistory();
      showToast('Vacation mode off — welcome back!');
    }
  }

  function getScheduleSummaryText() {
    var sched = state.schedule;
    if (!sched || !sched.enabled) return 'Off — tap to schedule daily start';
    if (isVacationActive()) return 'Paused during vacation mode';
    var daysText = formatScheduleDaysSummary(sched.days);
    var timeText = formatTimeDisplay(sched.startTimeHHMM);
    var nextMs = Storage.getNextScheduledStartMs(sched, Date.now());
    if (state.activeFast) {
      return daysText + ' at ' + timeText + ' (fast active)';
    }
    if (nextMs) {
      return daysText + ' at ' + timeText + ' · Next: ' + Storage.formatDisplayDateTime(nextMs);
    }
    return daysText + ' at ' + timeText;
  }

  function renderScheduleStatus() {
    var summary = getScheduleSummaryText();
    if (el.scheduleBannerSub) el.scheduleBannerSub.textContent = summary;
    if (el.openScheduleBtn) {
      el.openScheduleBtn.textContent = state.schedule && state.schedule.enabled ? 'Edit' : 'Schedule';
    }
    if (el.settingScheduleDesc) {
      el.settingScheduleDesc.textContent = state.schedule && state.schedule.enabled ? summary : 'Off';
    }
  }

  function checkScheduledAutoStart() {
    if (isVacationActive()) return false;
    var due = Storage.getDueScheduledFast(
      state.schedule,
      state.activeFast,
      state.lastFastEndMs,
      Date.now()
    );
    if (!due) return false;

    var proto = Protocols.getProtocol(state.settings.protocolId, state.settings.customFastHours);
    state.activeFast = {
      id: Storage.generateId('fast'),
      startMs: due.startMs,
      targetHours: proto.fastHours,
      protocolId: proto.id,
      protocolLabel: proto.label
    };
    state.schedule.lastTriggeredDateKey = due.dateKey;
    persist();
    lastTimerLayoutKey = '';
    syncNativeAlarms();
    renderProtocols();
    renderTimer();
    renderSettings();
    var startMsg = 'Scheduled ' + proto.label + ' fast started (' + formatTimeDisplay(state.schedule.startTimeHHMM) + ')';
    showToast(startMsg);
    if (state.notifications && state.notifications.enabled && state.notifications.notifyFastStart !== false) {
      var startNotifKey = 'start:' + due.dateKey + ':' + state.schedule.startTimeHHMM;
      if (!hasSentNotification(startNotifKey)) {
        markNotificationSent(startNotifKey);
        Platform.showNotification('Fast started', startMsg, startNotifKey, 'timer');
      }
    }
    return true;
  }

  function selectProtocol(protocolId) {
    var proto = Protocols.getProtocol(protocolId, state.settings.customFastHours);
    state.settings.protocolId = proto.id;
    if (state.activeFast) {
      state.activeFast.protocolId = proto.id;
      state.activeFast.protocolLabel = proto.label;
      state.activeFast.targetHours = proto.fastHours;
      syncNativeAlarms();
      showToast('Target updated to ' + proto.label + ' (' + Protocols.formatHoursCompact(proto.fastHours) + 'h)');
    }
    persist();
    renderProtocols();
    renderTimer();
  }

  function openCustomProtocolModal() {
    el.customHoursInput.value = state.settings.customFastHours || 16;
    updateCustomHoursPreview();
    openModal(el.customProtocolModal);
    setTimeout(function () { el.customHoursInput.focus(); }, 100);
  }

  function updateCustomHoursPreview() {
    var h = Number(el.customHoursInput.value);
    if (!isFinite(h) || h < 1 || h > 168) {
      el.customHoursPreview.textContent = 'Enter a value between 1 and 168 hours.';
      return;
    }
    if (h < 24) {
      var eat = Math.round((24 - h) * 2) / 2;
      el.customHoursPreview.textContent = Protocols.formatHoursCompact(h) + 'h fast · ' + Protocols.formatHoursCompact(eat) + 'h eating window';
    } else {
      el.customHoursPreview.textContent = Protocols.formatHoursCompact(h) + 'h extended fast';
    }
  }

  // ---------- Ring Rendering ----------
  function setRingProgress(fraction) {
    var clamped = Math.max(0, Math.min(1, fraction));
    var offset = RING_CIRCUMFERENCE * (1 - clamped);
    el.ringProgress.style.strokeDasharray = String(RING_CIRCUMFERENCE);
    el.ringProgress.style.strokeDashoffset = String(offset);

    // SVG circle is rotated -90deg in CSS, so angle 0 is visually at 12 o'clock
    var angleRad = clamped * 2 * Math.PI;
    var x = RING_CX + RING_RADIUS * Math.cos(angleRad);
    var y = RING_CY + RING_RADIUS * Math.sin(angleRad);
    el.ringDot.setAttribute('cx', x.toFixed(2));
    el.ringDot.setAttribute('cy', y.toFixed(2));
    el.ringDot.style.opacity = clamped > 0.002 ? '1' : '0';
  }

  // ---------- Streak & Stats ----------
  function computeStreak() {
    if (!state.fasts.length) return 0;
    var goalDays = {};
    var earliestGoalDay = null;
    for (var i = 0; i < state.fasts.length; i++) {
      var f = state.fasts[i];
      if (f.goalMet) {
        var startKey = Storage.toDateKey(f.startMs);
        goalDays[startKey] = true;
        if (!earliestGoalDay || startKey < earliestGoalDay) {
          earliestGoalDay = startKey;
        }
      }
    }
    if (!earliestGoalDay) return 0;
    var today = Storage.toDateKey(Date.now());
    var vacDays = Storage.getVacationDayMap(state.vacation, today);
    var cursor = (goalDays[today] || vacDays[today]) ? today : Storage.shiftDateKey(today, -1);
    var streak = 0;
    var guard = 0;
    while (cursor >= earliestGoalDay && (goalDays[cursor] || vacDays[cursor]) && guard < 3660) {
      if (goalDays[cursor]) {
        streak++;
      }
      cursor = Storage.shiftDateKey(cursor, -1);
      guard++;
    }
    return streak;
  }

  function renderQuickStats() {
    var todayKey = Storage.toDateKey(Date.now());
    var mealsToday = 0;
    for (var i = 0; i < state.meals.length; i++) {
      if (state.meals[i].dateKey === todayKey) mealsToday++;
    }
    el.quickStreak.textContent = String(computeStreak());
    el.quickFasts.textContent = String(state.fasts.length);
    el.quickMealsToday.textContent = String(mealsToday);
    renderVacationStatus();
  }

  // ---------- Timer View ----------
  function renderTimer() {
    var now = Date.now();
    var proto = Protocols.getProtocol(state.settings.protocolId, state.settings.customFastHours);

    el.body.classList.remove('mode-ready', 'mode-fasting', 'mode-eating');

    if (state.activeFast) {
      el.body.classList.add('mode-fasting');
      var targetMs = state.activeFast.targetHours * 3600000;
      var elapsedMs = Math.max(0, now - state.activeFast.startMs);
      var remainingMs = targetMs - elapsedMs;
      var endMs = state.activeFast.startMs + targetMs;
      var elapsedPct = Math.min(999, Math.round((elapsedMs / targetMs) * 100));
      var remainingPct = Math.max(0, 100 - elapsedPct);
      var stageInfo = Protocols.getStageForElapsed(elapsedMs);

      setRingProgress(elapsedMs / targetMs);

      el.timerStatusText.textContent = remainingMs <= 0 ? 'Goal met' : 'Fasting';
      if (state.settings.timerDisplay === 'elapsed') {
        el.timerClock.textContent = Storage.formatClockHMS(elapsedMs);
        el.timerSublabel.textContent = 'Elapsed · ' + elapsedPct + '% of ' + Protocols.formatHoursCompact(state.activeFast.targetHours) + 'h';
      } else if (remainingMs >= 0) {
        el.timerClock.textContent = Storage.formatClockHMS(remainingMs);
        el.timerSublabel.textContent = 'Remaining · ' + remainingPct + '%';
      } else {
        el.timerClock.textContent = '+' + Storage.formatClockHMS(Math.abs(remainingMs));
        el.timerSublabel.textContent = 'Past ' + Protocols.formatHoursCompact(state.activeFast.targetHours) + 'h goal';
      }

      el.timerStageBtn.hidden = false;
      el.timerStage.textContent = stageInfo.current.label;

      // Meta row: rebuild only when start/end/mode changes so buttons stay stable while ticking
      var fastingLayoutKey = 'fast:' + state.activeFast.startMs + ':' + endMs + ':' + (remainingMs <= 0 ? 'done' : 'run');
      if (lastTimerLayoutKey !== fastingLayoutKey) {
        lastTimerLayoutKey = fastingLayoutKey;
        el.metaLeftLabel.textContent = 'Started';
        el.metaLeftValue.innerHTML =
          '<button type="button" class="meta-edit-btn" id="edit-start-inline-btn" title="Edit start time">' +
          '<span>' + escapeHtml(Storage.formatDisplayDateTime(state.activeFast.startMs)) + '</span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>' +
          '</svg></button>';
        var inlineBtn = document.getElementById('edit-start-inline-btn');
        if (inlineBtn) inlineBtn.addEventListener('click', openAdjustStartModal);

        el.metaRightLabel.textContent = remainingMs <= 0 ? 'Goal passed' : 'Goal';
        el.metaRightValue.textContent = Storage.formatDisplayDateTime(endMs);

        el.primaryTimerBtn.textContent = 'End Fast';

        el.secondaryTimerActions.innerHTML = '';
        var adjustBtn = document.createElement('button');
        adjustBtn.type = 'button';
        adjustBtn.className = 'btn btn-secondary btn-sm';
        adjustBtn.textContent = 'Adjust start';
        adjustBtn.addEventListener('click', openAdjustStartModal);
        el.secondaryTimerActions.appendChild(adjustBtn);
      }

      var stageNextText = stageInfo.next
        ? ' Next: ' + stageInfo.next.label + ' at ' + stageInfo.next.startHours + 'h.'
        : '';
      el.stageNote.hidden = false;
      el.stageNoteText.innerHTML =
        '<strong>' + escapeHtml(stageInfo.current.label) + '</strong> — ' +
        escapeHtml(stageInfo.current.detail + stageNextText);

    } else if (state.lastFastEndMs) {
      var hasSchedule = Boolean(!isVacationActive() && state.schedule && state.schedule.enabled && state.schedule.days && state.schedule.days.length > 0);
      var scheduledStartMs = hasSchedule
        ? Storage.getNextScheduledStartMs(state.schedule, state.lastFastEndMs + 1000)
        : null;

      if (scheduledStartMs) {
        // Strictly anchor next fast start to the scheduled time; shorten eating window accordingly.
        el.body.classList.add('mode-eating');
        var eatWindowMs = Math.max(0, scheduledStartMs - state.lastFastEndMs);
        var fullWindowMs = proto.eatHours > 0 ? proto.eatHours * 3600000 : eatWindowMs;
        var eatElapsedMs = Math.max(0, now - state.lastFastEndMs);
        var eatRemainingMs = scheduledStartMs - now;
        var shortened = proto.eatHours > 0 && eatWindowMs < fullWindowMs - 60000;

        setRingProgress(eatWindowMs > 0 ? eatElapsedMs / eatWindowMs : 1);

        el.timerStatusText.textContent = eatRemainingMs > 0 ? 'Eating window' : 'Fast due';
        if (state.settings.timerDisplay === 'elapsed') {
          el.timerClock.textContent = Storage.formatClockHMS(eatElapsedMs);
          el.timerSublabel.textContent = 'Since last fast · ' + Storage.formatDurationShort(eatWindowMs) + ' window';
        } else if (eatRemainingMs >= 0) {
          el.timerClock.textContent = Storage.formatClockHMS(eatRemainingMs);
          el.timerSublabel.textContent = shortened
            ? 'Shortened to ' + Storage.formatDurationShort(eatWindowMs) + ' (scheduled start)'
            : 'Until scheduled ' + proto.label + ' fast';
        } else {
          el.timerClock.textContent = '+' + Storage.formatClockHMS(Math.abs(eatRemainingMs));
          el.timerSublabel.textContent = 'Scheduled fast time passed';
        }
        el.timerStageBtn.hidden = true;

        var eatSchedLayoutKey = 'eat-sched:' + state.lastFastEndMs + ':' + scheduledStartMs + ':' + (eatRemainingMs > 0 ? 'open' : 'due');
        if (lastTimerLayoutKey !== eatSchedLayoutKey) {
          lastTimerLayoutKey = eatSchedLayoutKey;
          el.metaLeftLabel.textContent = 'Last fast ended';
          el.metaLeftValue.textContent = Storage.formatDisplayDateTime(state.lastFastEndMs);
          el.metaRightLabel.textContent = 'Scheduled start';
          el.metaRightValue.textContent = Storage.formatDisplayDateTime(scheduledStartMs);

          el.primaryTimerBtn.textContent = 'Start Fast';

          el.secondaryTimerActions.innerHTML = '';
          var logMealSchedBtn = document.createElement('button');
          logMealSchedBtn.type = 'button';
          logMealSchedBtn.className = 'btn btn-secondary btn-sm';
          logMealSchedBtn.textContent = 'Log a meal';
          logMealSchedBtn.addEventListener('click', function () {
            selectedMealDate = Storage.toDateKey(Date.now());
            openMealModal(null);
          });
          el.secondaryTimerActions.appendChild(logMealSchedBtn);
        }
        el.stageNote.hidden = true;
      } else if (proto.eatHours > 0) {
        // Fallback when no auto-start schedule is enabled
        el.body.classList.add('mode-eating');
        var stdEatWindowMs = proto.eatHours * 3600000;
        var stdEatElapsedMs = Math.max(0, now - state.lastFastEndMs);
        var stdEatRemainingMs = stdEatWindowMs - stdEatElapsedMs;
        var stdEatEndMs = state.lastFastEndMs + stdEatWindowMs;

        setRingProgress(stdEatElapsedMs / stdEatWindowMs);

        el.timerStatusText.textContent = stdEatRemainingMs > 0 ? 'Eating window' : 'Window ended';
        if (state.settings.timerDisplay === 'elapsed') {
          el.timerClock.textContent = Storage.formatClockHMS(stdEatElapsedMs);
          el.timerSublabel.textContent = 'Since last fast · ' + proto.label;
        } else if (stdEatRemainingMs >= 0) {
          el.timerClock.textContent = Storage.formatClockHMS(stdEatRemainingMs);
          el.timerSublabel.textContent = 'Left to eat · ' + proto.label;
        } else {
          el.timerClock.textContent = '+' + Storage.formatClockHMS(Math.abs(stdEatRemainingMs));
          el.timerSublabel.textContent = 'Ready to start ' + proto.label;
        }
        el.timerStageBtn.hidden = true;

        var eatingLayoutKey = 'eat:' + state.lastFastEndMs + ':' + stdEatEndMs + ':' + (stdEatRemainingMs > 0 ? 'open' : 'closed');
        if (lastTimerLayoutKey !== eatingLayoutKey) {
          lastTimerLayoutKey = eatingLayoutKey;
          el.metaLeftLabel.textContent = 'Last fast ended';
          el.metaLeftValue.textContent = Storage.formatDisplayDateTime(state.lastFastEndMs);
          el.metaRightLabel.textContent = stdEatRemainingMs > 0 ? 'Typical window end' : 'Window closed';
          el.metaRightValue.textContent = Storage.formatDisplayDateTime(stdEatEndMs);

          el.primaryTimerBtn.textContent = 'Start Fast';

          el.secondaryTimerActions.innerHTML = '';
          var logMealQuickBtn = document.createElement('button');
          logMealQuickBtn.type = 'button';
          logMealQuickBtn.className = 'btn btn-secondary btn-sm';
          logMealQuickBtn.textContent = 'Log a meal';
          logMealQuickBtn.addEventListener('click', function () {
            selectedMealDate = Storage.toDateKey(Date.now());
            openMealModal(null);
          });
          el.secondaryTimerActions.appendChild(logMealQuickBtn);
        }
        el.stageNote.hidden = true;
      } else {
        renderReadyState(proto);
      }
    } else {
      renderReadyState(proto);
    }

    renderQuickStats();
    renderWater();
  }

  function renderReadyState(proto) {
    el.body.classList.add('mode-ready');
    setRingProgress(0);
    el.timerStatusText.textContent = 'Ready';
    el.timerClock.textContent = Storage.formatClockHMS(proto.fastHours * 3600000);
    el.timerSublabel.textContent = proto.label + ' · ' + proto.name;
    el.timerStageBtn.hidden = false;
    el.timerStage.textContent = 'View fasting stages';

    var readyLayoutKey = 'ready:' + proto.id + ':' + proto.fastHours + ':' + proto.eatHours;
    if (lastTimerLayoutKey !== readyLayoutKey) {
      lastTimerLayoutKey = readyLayoutKey;
      el.metaLeftLabel.textContent = 'Fasting goal';
      el.metaLeftValue.textContent = Protocols.formatHoursCompact(proto.fastHours) + ' hours';
      el.metaRightLabel.textContent = 'Eating window';
      el.metaRightValue.textContent = proto.eatHours > 0 ? Protocols.formatHoursCompact(proto.eatHours) + ' hours' : '—';

      el.primaryTimerBtn.textContent = 'Start Fast';

      el.secondaryTimerActions.innerHTML = '';
      var mealBtn = document.createElement('button');
      mealBtn.type = 'button';
      mealBtn.className = 'btn btn-secondary btn-sm';
      mealBtn.textContent = 'Log a meal';
      mealBtn.addEventListener('click', function () {
        selectedMealDate = Storage.toDateKey(Date.now());
        openMealModal(null);
      });
      el.secondaryTimerActions.appendChild(mealBtn);
    }

    el.stageNote.hidden = true;
  }

  // ---------- Water Tracker ----------
  function getWaterEntriesForDate(dateKey) {
    var list = Array.isArray(state.water) ? state.water : [];
    return list
      .filter(function (w) { return w.dateKey === dateKey; })
      .sort(function (a, b) { return (a.timestampMs || 0) - (b.timestampMs || 0); });
  }

  function getWaterTotalMl(dateKey) {
    var entries = getWaterEntriesForDate(dateKey);
    var sum = 0;
    for (var i = 0; i < entries.length; i++) {
      sum += Number(entries[i].amountMl) || 0;
    }
    return sum;
  }

  function getWaterQuickAmountsMl() {
    if (state.settings.waterUnit === 'oz') {
      return { sm: Storage.ozToMl(8), lg: Storage.ozToMl(16), smLabel: '+8 oz', lgLabel: '+16 oz' };
    }
    return { sm: 250, lg: 500, smLabel: '+250 ml', lgLabel: '+500 ml' };
  }

  function addWater(amountMl, dateKey) {
    var ml = Math.round(Number(amountMl));
    if (!isFinite(ml) || ml <= 0) return;
    if (!Array.isArray(state.water)) state.water = [];
    var targetDate = dateKey || Storage.toDateKey(Date.now());
    var entry = {
      id: Storage.generateId('water'),
      dateKey: targetDate,
      timeHHMM: Storage.toTimeHHMM(Date.now()),
      timestampMs: Date.now(),
      amountMl: ml
    };
    state.water.push(entry);
    persist();
    syncNativeAlarms();
    Platform.haptic(10);
    renderWater();
    showToast('Added ' + Storage.formatWaterAmount(ml, state.settings.waterUnit), 'Undo', function () {
      deleteWaterEntry(entry.id, true);
    });
  }

  function undoLastWater(dateKey) {
    var entries = getWaterEntriesForDate(dateKey);
    if (entries.length === 0) return;
    deleteWaterEntry(entries[entries.length - 1].id, false);
  }

  function deleteWaterEntry(entryId, silent) {
    if (!Array.isArray(state.water)) return;
    var idx = -1;
    for (var i = 0; i < state.water.length; i++) {
      if (state.water[i].id === entryId) { idx = i; break; }
    }
    if (idx === -1) return;
    var removed = state.water.splice(idx, 1)[0];
    persist();
    syncNativeAlarms();
    renderWater();
    if (!silent) {
      showToast('Removed ' + Storage.formatWaterAmount(removed.amountMl, state.settings.waterUnit), 'Undo', function () {
        state.water.push(removed);
        persist();
        syncNativeAlarms();
        renderWater();
      });
    }
  }

  function openWaterModal() {
    var isOz = state.settings.waterUnit === 'oz';
    el.waterAmountLabel.textContent = isOz ? 'Amount (oz)' : 'Amount (ml)';
    el.waterAmountInput.placeholder = isOz ? 'e.g., 12' : 'e.g., 350';
    el.waterAmountInput.value = '';
    el.waterAmountInput.max = isOz ? '200' : '5000';
    el.waterAmountInput.step = isOz ? '0.5' : '1';
    openModal(el.waterModal);
    setTimeout(function () { el.waterAmountInput.focus(); }, 120);
  }

  function renderWater() {
    var unit = state.settings.waterUnit === 'oz' ? 'oz' : 'ml';
    var goalMl = Math.max(1, Number(state.settings.waterGoalMl) || 2500);
    var quick = getWaterQuickAmountsMl();

    // 1. Timer card (always today)
    var todayKey = Storage.toDateKey(Date.now());
    var todayEntries = getWaterEntriesForDate(todayKey);
    var todayMl = getWaterTotalMl(todayKey);
    var todayPct = Math.min(100, (todayMl / goalMl) * 100);
    el.timerWaterValue.textContent = Storage.formatWaterAmount(todayMl, unit) + ' / ' + Storage.formatWaterAmount(goalMl, unit);
    el.timerWaterFill.style.width = todayPct.toFixed(1) + '%';
    el.timerWaterAddSm.textContent = quick.smLabel;
    el.timerWaterAddLg.textContent = quick.lgLabel;
    el.timerWaterUndo.disabled = todayEntries.length === 0;

    // 2. Meals card (follows selectedMealDate)
    var mealEntries = getWaterEntriesForDate(selectedMealDate);
    var mealMl = getWaterTotalMl(selectedMealDate);
    var mealPct = Math.min(100, (mealMl / goalMl) * 100);
    el.mealsWaterValue.textContent = Storage.formatWaterAmount(mealMl, unit) + ' / ' + Storage.formatWaterAmount(goalMl, unit);
    el.mealsWaterFill.style.width = mealPct.toFixed(1) + '%';
    el.mealsWaterAddSm.textContent = quick.smLabel;
    el.mealsWaterAddLg.textContent = quick.lgLabel;
    el.mealsWaterUndo.disabled = mealEntries.length === 0;

    el.mealsWaterEntries.innerHTML = '';
    if (mealEntries.length > 0) {
      el.mealsWaterEntries.hidden = false;
      mealEntries.forEach(function (entry) {
        var pill = document.createElement('span');
        pill.className = 'water-entry-pill';
        pill.innerHTML =
          '<span>' + escapeHtml(formatTimeDisplay(entry.timeHHMM)) + ' · ' + escapeHtml(Storage.formatWaterAmount(entry.amountMl, unit)) + '</span>' +
          '<button type="button" class="water-entry-del" aria-label="Remove entry">×</button>';
        pill.querySelector('.water-entry-del').addEventListener('click', function () {
          deleteWaterEntry(entry.id, false);
        });
        el.mealsWaterEntries.appendChild(pill);
      });
    } else {
      el.mealsWaterEntries.hidden = true;
    }

    // 3. History 7-day average
    var total7Ml = 0;
    for (var d = -6; d <= 0; d++) {
      total7Ml += getWaterTotalMl(Storage.shiftDateKey(todayKey, d));
    }
    var avgMl = total7Ml / 7;
    el.histWaterAvg.textContent = Storage.formatWaterAmount(avgMl, unit) + '/day';
  }

  // ---------- Fasting Stages View ----------
  function renderStages() {
    var now = Date.now();
    var stages = Protocols.STAGES;
    var activeFast = state.activeFast;
    var proto = activeFast
      ? Protocols.getProtocol(activeFast.protocolId, state.settings.customFastHours)
      : Protocols.getProtocol(state.settings.protocolId, state.settings.customFastHours);
    var targetHours = activeFast ? activeFast.targetHours : proto.fastHours;
    var elapsedMs = activeFast ? Math.max(0, now - activeFast.startMs) : null;
    var elapsedHours = elapsedMs !== null ? elapsedMs / 3600000 : -1;

    if (activeFast) {
      var stageInfo = Protocols.getStageForElapsed(elapsedMs);
      var nextLine = stageInfo.next
        ? ' · Next: ' + stageInfo.next.label + ' in ' + Storage.formatDurationShort((stageInfo.next.startHours - stageInfo.hours) * 3600000)
        : ' · Final stage reached';
      el.stagesSubtitle.textContent = activeFast.protocolLabel + ' fast in progress';
      el.stagesSummary.innerHTML =
        '<div class="stages-summary-top">' +
        '<span class="stages-summary-title">Current: ' + escapeHtml(stageInfo.current.label) + '</span>' +
        '<span class="stage-badge active">' + escapeHtml(Storage.formatDurationShort(elapsedMs)) + ' elapsed</span>' +
        '</div>' +
        '<div class="stages-summary-sub">Started ' + escapeHtml(Storage.formatDisplayDateTime(activeFast.startMs)) + escapeHtml(nextLine) + '</div>';
    } else {
      el.stagesSubtitle.textContent = 'How your body shifts through a fast';
      el.stagesSummary.innerHTML =
        '<div class="stages-summary-top">' +
        '<span class="stages-summary-title">Not currently fasting</span>' +
        '<span class="stage-badge goal">' + escapeHtml(proto.label) + ' goal (' + escapeHtml(Protocols.formatHoursCompact(targetHours)) + 'h)</span>' +
        '</div>' +
        '<div class="stages-summary-sub">Start a fast on the Timer screen to track your live progress through each stage.</div>';
    }

    el.stagesTimeline.innerHTML = '';
    for (var i = 0; i < stages.length; i++) {
      var s = stages[i];
      var nextStage = i + 1 < stages.length ? stages[i + 1] : null;
      var rangeLabel = nextStage
        ? s.startHours + '–' + nextStage.startHours + 'h'
        : s.startHours + 'h+';

      var status = 'upcoming';
      if (activeFast) {
        if (nextStage && elapsedHours >= nextStage.startHours) {
          status = 'completed';
        } else if (elapsedHours >= s.startHours) {
          status = 'current';
        }
      }

      var isGoalStage = nextStage
        ? (targetHours >= s.startHours && targetHours < nextStage.startHours)
        : targetHours >= s.startHours;

      var badgesHtml = '';
      if (status === 'completed') {
        badgesHtml += '<span class="stage-badge">Completed</span>';
      } else if (status === 'current') {
        badgesHtml += '<span class="stage-badge active">Active now</span>';
      } else if (activeFast) {
        var remainingToStartMs = Math.max(0, (s.startHours - elapsedHours) * 3600000);
        badgesHtml += '<span class="stage-badge">In ' + escapeHtml(Storage.formatDurationShort(remainingToStartMs)) + '</span>';
      }
      if (isGoalStage) {
        badgesHtml += '<span class="stage-badge goal">Your ' + escapeHtml(activeFast ? activeFast.protocolLabel : proto.label) + ' goal</span>';
      }

      var progressHtml = '';
      if (status === 'current' && nextStage) {
        var spanHours = nextStage.startHours - s.startHours;
        var pct = Math.max(0, Math.min(100, ((elapsedHours - s.startHours) / spanHours) * 100));
        var untilNextMs = Math.max(0, (nextStage.startHours - elapsedHours) * 3600000);
        progressHtml =
          '<div class="stage-progress-wrap">' +
          '<div class="stage-progress-bar"><div class="stage-progress-fill" style="width:' + pct.toFixed(1) + '%;"></div></div>' +
          '<div class="stage-progress-meta">' +
          '<span>' + Math.round(pct) + '% complete</span>' +
          '<span>' + escapeHtml(Storage.formatDurationShort(untilNextMs)) + ' until ' + escapeHtml(nextStage.label) + '</span>' +
          '</div></div>';
      }

      var markerHtml = status === 'completed'
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>'
        : '';

      var detailsHtml = '';
      if ((Array.isArray(s.whatsHappening) && s.whatsHappening.length) || s.howYouMayFeel || s.tips) {
        detailsHtml += '<div class="stage-details">';
        if (Array.isArray(s.whatsHappening) && s.whatsHappening.length) {
          detailsHtml +=
            '<div><div class="stage-detail-block-title">What\'s happening</div>' +
            '<ul class="stage-detail-list">' +
            s.whatsHappening.map(function (pt) { return '<li>' + escapeHtml(pt) + '</li>'; }).join('') +
            '</ul></div>';
        }
        if (s.howYouMayFeel) {
          detailsHtml +=
            '<div><div class="stage-detail-block-title">How you may feel</div>' +
            '<p class="stage-detail-text">' + escapeHtml(s.howYouMayFeel) + '</p></div>';
        }
        if (s.tips) {
          detailsHtml +=
            '<div><div class="stage-detail-block-title">Helpful tip</div>' +
            '<p class="stage-detail-text">' + escapeHtml(s.tips) + '</p></div>';
        }
        detailsHtml += '</div>';
      }

      var item = document.createElement('div');
      item.className = 'stage-item ' + status;
      item.innerHTML =
        '<div class="stage-rail"><div class="stage-marker">' + markerHtml + '</div></div>' +
        '<div class="stage-card">' +
        '<div class="stage-card-top">' +
        '<span class="stage-card-title">' + escapeHtml(s.label) + '</span>' +
        '<span class="stage-hours-label">' + escapeHtml(rangeLabel) + '</span>' +
        '</div>' +
        (badgesHtml ? '<div class="stage-badges">' + badgesHtml + '</div>' : '') +
        '<p class="stage-card-desc">' + escapeHtml(s.detail) + '</p>' +
        progressHtml +
        detailsHtml +
        '</div>';

      el.stagesTimeline.appendChild(item);
    }
  }

  function openStartFastModal() {
    populateProtocolSelect(el.startFastProtocol, state.settings.protocolId);
    var now = Date.now();
    el.startFastInput.value = Storage.toLocalDateTimeInput(now);
    el.startFastInput.max = Storage.toLocalDateTimeInput(now);
    updateStartFastPreview();
    openModal(el.startFastModal);
  }

  function updateStartFastPreview() {
    var proto = Protocols.getProtocol(el.startFastProtocol.value || state.settings.protocolId, state.settings.customFastHours);
    var startMs = Storage.fromLocalDateTimeInput(el.startFastInput.value);
    if (!startMs) {
      el.startFastPreview.textContent = '';
      return;
    }
    var endMs = startMs + proto.fastHours * 3600000;
    var elapsed = Math.max(0, Date.now() - startMs);
    var prefix = elapsed > 60000 ? 'Already ' + Storage.formatDurationShort(elapsed) + ' in · ' : '';
    el.startFastPreview.textContent = prefix + 'Goal: ' + Storage.formatDisplayDateTime(endMs);
  }

  function startFast(startMs, protocolId) {
    var proto = Protocols.getProtocol(protocolId || state.settings.protocolId, state.settings.customFastHours);
    var actualStart = typeof startMs === 'number' && isFinite(startMs) ? startMs : Date.now();
    state.settings.protocolId = proto.id;
    state.activeFast = {
      id: Storage.generateId('fast'),
      startMs: actualStart,
      targetHours: proto.fastHours,
      protocolId: proto.id,
      protocolLabel: proto.label
    };
    persist();
    syncNativeAlarms();
    lastTimerLayoutKey = '';
    Platform.haptic(15);
    renderProtocols();
    renderTimer();
    var msg = Math.abs(Date.now() - actualStart) > 60000
      ? 'Started ' + proto.label + ' fast from ' + Storage.formatDisplayDateTime(actualStart)
      : 'Started ' + proto.label + ' fast';
    showToast(msg);
  }

  function getSelectedScheduleDays() {
    var days = [];
    el.scheduleDays.querySelectorAll('.day-chip.active').forEach(function (btn) {
      days.push(Number(btn.getAttribute('data-day')));
    });
    return days;
  }

  function openScheduleModal() {
    var sched = state.schedule;
    el.scheduleEnabled.checked = Boolean(sched.enabled);
    el.scheduleTimeInput.value = sched.startTimeHHMM || '20:00';
    el.scheduleDays.querySelectorAll('.day-chip').forEach(function (btn) {
      var d = Number(btn.getAttribute('data-day'));
      btn.classList.toggle('active', sched.days.indexOf(d) !== -1);
    });
    updateSchedulePreview();
    openModal(el.scheduleModal);
  }

  function updateSchedulePreview() {
    var enabled = el.scheduleEnabled.checked;
    var days = getSelectedScheduleDays();
    var timeHHMM = el.scheduleTimeInput.value || '20:00';
    if (!enabled) {
      el.schedulePreview.textContent = 'Schedule is currently disabled.';
      return;
    }
    if (days.length === 0) {
      el.schedulePreview.textContent = 'Pick at least one day to repeat.';
      return;
    }
    var nextMs = Storage.getNextScheduledStartMs({ enabled: true, startTimeHHMM: timeHHMM, days: days }, Date.now());
    el.schedulePreview.textContent = nextMs
      ? 'Next auto-start: ' + Storage.formatDisplayDateTime(nextMs)
      : '';
  }

  function openPastFastModal(existingFast) {
    if (existingFast) {
      el.pastFastModalTitle.textContent = 'Edit past fast';
      el.pastFastId.value = existingFast.id;
      populateProtocolSelect(el.pastFastProtocol, existingFast.protocolId || state.settings.protocolId);
      el.pastFastStart.value = Storage.toLocalDateTimeInput(existingFast.startMs);
      el.pastFastEnd.value = Storage.toLocalDateTimeInput(existingFast.endMs);
      el.pastFastNotes.value = existingFast.notes || '';
    } else {
      el.pastFastModalTitle.textContent = 'Log past fast';
      el.pastFastId.value = '';
      var proto = Protocols.getProtocol(state.settings.protocolId, state.settings.customFastHours);
      populateProtocolSelect(el.pastFastProtocol, proto.id);
      // Default to yesterday evening ending today at noon (or fast duration ending now if earlier)
      var endMs = Date.now() - 3600000;
      var startMs = endMs - proto.fastHours * 3600000;
      el.pastFastStart.value = Storage.toLocalDateTimeInput(startMs);
      el.pastFastEnd.value = Storage.toLocalDateTimeInput(endMs);
      el.pastFastNotes.value = '';
    }
    el.pastFastEnd.max = Storage.toLocalDateTimeInput(Date.now());
    updatePastFastPreview();
    openModal(el.pastFastModal);
  }

  function updatePastFastPreview() {
    var startMs = Storage.fromLocalDateTimeInput(el.pastFastStart.value);
    var endMs = Storage.fromLocalDateTimeInput(el.pastFastEnd.value);
    var proto = Protocols.getProtocol(el.pastFastProtocol.value || state.settings.protocolId, state.settings.customFastHours);
    if (!startMs || !endMs) {
      el.pastFastPreview.textContent = '';
      return;
    }
    if (endMs <= startMs) {
      el.pastFastPreview.textContent = 'End time must be after start time.';
      return;
    }
    var durMs = endMs - startMs;
    var goalMet = durMs >= proto.fastHours * 3600000;
    el.pastFastPreview.textContent =
      'Duration: ' + Storage.formatDurationShort(durMs) + ' · ' +
      (goalMet ? 'Goal met (' + proto.label + ')' : 'Under ' + Protocols.formatHoursCompact(proto.fastHours) + 'h target');
  }

  function openAdjustStartModal() {
    if (!state.activeFast) return;
    el.fastStartInput.value = Storage.toLocalDateTimeInput(state.activeFast.startMs);
    el.fastStartInput.max = Storage.toLocalDateTimeInput(Date.now());
    openModal(el.fastTimeModal);
  }

  function openEndFastModal() {
    if (!state.activeFast) return;
    var now = Date.now();
    var elapsedMs = Math.max(0, now - state.activeFast.startMs);
    var targetMs = state.activeFast.targetHours * 3600000;
    var met = elapsedMs >= targetMs;
    el.endFastSummary.textContent =
      'Elapsed: ' + Storage.formatDurationShort(elapsedMs) +
      ' of ' + Protocols.formatHoursCompact(state.activeFast.targetHours) + 'h (' +
      (met ? 'goal reached' : 'ending early') + ').';
    el.fastEndInput.value = Storage.toLocalDateTimeInput(now);
    el.fastEndInput.min = Storage.toLocalDateTimeInput(state.activeFast.startMs);
    el.fastEndNotes.value = '';
    openModal(el.endFastModal);
  }

  // ---------- Meals View ----------
  function formatMealDayTitle(dateKey) {
    var today = Storage.toDateKey(Date.now());
    if (dateKey === today) return 'Today';
    if (dateKey === Storage.shiftDateKey(today, -1)) return 'Yesterday';
    if (dateKey === Storage.shiftDateKey(today, 1)) return 'Tomorrow';
    return Storage.parseDateKey(dateKey).toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  }

  function getMealsForDate(dateKey) {
    return state.meals
      .filter(function (m) { return m.dateKey === dateKey; })
      .sort(function (a, b) {
        return String(a.timeHHMM || '').localeCompare(String(b.timeHHMM || ''));
      });
  }

  function renderMeals() {
    el.mealTodayBtn.textContent = formatMealDayTitle(selectedMealDate);
    var list = getMealsForDate(selectedMealDate);

    var totalCal = 0;
    var totalPro = 0;
    for (var i = 0; i < list.length; i++) {
      var c = Number(list[i].calories);
      var p = Number(list[i].protein);
      if (isFinite(c) && c > 0) totalCal += c;
      if (isFinite(p) && p > 0) totalPro += p;
    }

    el.mealSumCount.textContent = String(list.length);
    el.mealSumCal.textContent = String(Math.round(totalCal));
    el.mealSumPro.textContent = String(Math.round(totalPro * 10) / 10);

    var calGoal = Number(state.settings.calorieGoal);
    if (isFinite(calGoal) && calGoal > 0) {
      el.mealCalLabel.textContent = 'of ' + Math.round(calGoal) + ' kcal';
      el.mealCalBar.hidden = false;
      el.mealCalFill.style.width = Math.min(100, (totalCal / calGoal) * 100) + '%';
    } else {
      el.mealCalLabel.textContent = 'Calories';
      el.mealCalBar.hidden = true;
    }

    var proGoal = Number(state.settings.proteinGoal);
    if (isFinite(proGoal) && proGoal > 0) {
      el.mealProLabel.textContent = 'of ' + Math.round(proGoal) + 'g';
      el.mealProBar.hidden = false;
      el.mealProFill.style.width = Math.min(100, (totalPro / proGoal) * 100) + '%';
    } else {
      el.mealProLabel.textContent = 'Protein';
      el.mealProBar.hidden = true;
    }

    el.mealList.innerHTML = '';
    if (list.length === 0) {
      el.mealList.innerHTML =
        '<div class="empty-state">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"></path><path d="M7 2v20"></path>' +
        '<path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"></path></svg>' +
        '<p>No meals logged for ' + escapeHtml(formatMealDayTitle(selectedMealDate)) + '</p>' +
        '<small>Add a food name — calories and protein are optional.</small>' +
        '</div>';
      return;
    }

    list.forEach(function (meal) {
      var card = document.createElement('div');
      card.className = 'list-card';

      var metaHtml = '<span>' + escapeHtml(formatTimeDisplay(meal.timeHHMM)) + '</span>';
      if (meal.calories !== null && meal.calories !== '' && meal.calories !== undefined) {
        metaHtml += '<span class="macro-pill">' + escapeHtml(String(Math.round(Number(meal.calories)))) + ' kcal</span>';
      }
      if (meal.protein !== null && meal.protein !== '' && meal.protein !== undefined) {
        var proStr = Math.round(Number(meal.protein) * 10) / 10;
        metaHtml += '<span class="macro-pill">' + escapeHtml(String(proStr)) + 'g protein</span>';
      }

      var notesHtml = meal.notes ? '<div class="list-card-notes">' + escapeHtml(meal.notes) + '</div>' : '';

      card.innerHTML =
        '<div class="list-card-main">' +
        '<div class="list-card-title">' + escapeHtml(meal.name) + '</div>' +
        '<div class="list-card-meta">' + metaHtml + '</div>' +
        notesHtml +
        '</div>' +
        '<div class="list-card-actions">' +
        '<button type="button" class="icon-btn edit-meal-btn" aria-label="Edit meal" title="Edit">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg></button>' +
        '<button type="button" class="icon-btn delete-meal-btn" aria-label="Delete meal" title="Delete">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="3 6 5 6 21 6"></polyline>' +
        '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
        '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
        '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg></button>' +
        '</div>';

      card.querySelector('.edit-meal-btn').addEventListener('click', function () {
        openMealModal(meal);
      });
      card.querySelector('.delete-meal-btn').addEventListener('click', function () {
        deleteMeal(meal.id);
      });

      el.mealList.appendChild(card);
    });
  }

  function formatTimeDisplay(hhmm) {
    if (!hhmm || hhmm.indexOf(':') === -1) return hhmm || '';
    var parts = hhmm.split(':');
    var d = new Date();
    d.setHours(Number(parts[0]), Number(parts[1]), 0, 0);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  function openMealModal(meal) {
    if (meal) {
      var isEdit = Boolean(meal.id);
      el.mealModalTitle.textContent = isEdit ? 'Edit meal' : 'Confirm meal';
      el.mealId.value = isEdit ? meal.id : '';
      el.mealName.value = meal.name || '';
      el.mealCalories.value = meal.calories !== null && meal.calories !== undefined ? meal.calories : '';
      el.mealProtein.value = meal.protein !== null && meal.protein !== undefined ? meal.protein : '';
      el.mealDate.value = meal.dateKey || selectedMealDate;
      el.mealTime.value = meal.timeHHMM || Storage.toTimeHHMM(Date.now());
      el.mealNotes.value = meal.notes || '';
    } else {
      el.mealModalTitle.textContent = 'Log meal';
      el.mealId.value = '';
      el.mealName.value = '';
      el.mealCalories.value = '';
      el.mealProtein.value = '';
      el.mealDate.value = selectedMealDate;
      el.mealTime.value = Storage.toTimeHHMM(Date.now());
      el.mealNotes.value = '';
    }
    openModal(el.mealModal);
    setTimeout(function () { el.mealName.focus(); }, 120);
  }

  function deleteMeal(mealId) {
    var idx = -1;
    for (var i = 0; i < state.meals.length; i++) {
      if (state.meals[i].id === mealId) { idx = i; break; }
    }
    if (idx === -1) return;
    var removed = state.meals.splice(idx, 1)[0];
    persist();
    renderMeals();
    renderQuickStats();
    showToast('Meal deleted', 'Undo', function () {
      state.meals.push(removed);
      persist();
      renderMeals();
      renderQuickStats();
    });
  }

  // ---------- History Sub-tabs & Weight Tracker ----------
  function switchHistoryTab(tab) {
    activeHistoryTab = tab === 'weight' ? 'weight' : 'fasting';
    el.historyPanelFasting.hidden = activeHistoryTab !== 'fasting';
    el.historyPanelWeight.hidden = activeHistoryTab !== 'weight';
    el.historySubtitle.textContent = activeHistoryTab === 'weight'
      ? 'Weigh-ins & loss trend'
      : 'Completed fasts & consistency';
    el.historySubtabs.querySelectorAll('button').forEach(function (btn) {
      var isActive = btn.getAttribute('data-tab') === activeHistoryTab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
    if (activeHistoryTab === 'weight') renderWeight();
    else renderHistory();
  }

  function getSortedWeightsAsc() {
    var list = Array.isArray(state.weights) ? state.weights.slice() : [];
    return list.sort(function (a, b) {
      if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1;
      return (a.timestampMs || 0) - (b.timestampMs || 0);
    });
  }

  function openWeightModal(entry) {
    var unit = state.settings.weightUnit === 'lb' ? 'lb' : 'kg';
    el.weightValueLabel.textContent = unit === 'lb' ? 'Weight (lb)' : 'Weight (kg)';
    el.weightValueInput.placeholder = unit === 'lb' ? 'e.g., 160.5' : 'e.g., 72.5';
    el.weightValueInput.max = unit === 'lb' ? '1100' : '500';
    if (entry) {
      el.weightModalTitle.textContent = 'Edit weigh-in';
      el.weightId.value = entry.id;
      el.weightValueInput.value = unit === 'lb'
        ? Storage.kgToLb(entry.weightKg).toFixed(1)
        : (Math.round(entry.weightKg * 10) / 10).toFixed(1);
      el.weightDateInput.value = entry.dateKey || Storage.toDateKey(Date.now());
      el.weightNotesInput.value = entry.notes || '';
    } else {
      el.weightModalTitle.textContent = 'Log weight';
      el.weightId.value = '';
      el.weightValueInput.value = '';
      el.weightDateInput.value = Storage.toDateKey(Date.now());
      el.weightNotesInput.value = '';
    }
    openModal(el.weightModal);
    setTimeout(function () { el.weightValueInput.focus(); }, 120);
  }

  function deleteWeight(entryId) {
    if (!Array.isArray(state.weights)) return;
    var idx = -1;
    for (var i = 0; i < state.weights.length; i++) {
      if (state.weights[i].id === entryId) { idx = i; break; }
    }
    if (idx === -1) return;
    var removed = state.weights.splice(idx, 1)[0];
    persist();
    renderWeight();
    showToast('Weigh-in deleted', 'Undo', function () {
      state.weights.push(removed);
      persist();
      renderWeight();
    });
  }

  function formatShortDate(dateKey) {
    return Storage.parseDateKey(dateKey).toLocaleDateString([], { month: 'short', day: 'numeric' });
  }

  function renderWeightChartSVG(allAsc) {
    var unit = state.settings.weightUnit === 'lb' ? 'lb' : 'kg';
    var toDisp = function (kg) { return unit === 'lb' ? Storage.kgToLb(kg) : Math.round(kg * 10) / 10; };

    var filtered = allAsc;
    if (weightRange === '7d' || weightRange === '30d') {
      var daysBack = weightRange === '7d' ? -6 : -29;
      var cutoffKey = Storage.shiftDateKey(Storage.toDateKey(Date.now()), daysBack);
      filtered = allAsc.filter(function (w) { return w.dateKey >= cutoffKey; });
    }

    if (filtered.length < 2) {
      el.weightChartWrap.innerHTML =
        '<div class="weight-empty">' +
        '<span>' + (filtered.length === 0 ? 'No weigh-ins in this range' : 'Log at least 2 weigh-ins to see your trend line') + '</span>' +
        '<small>Tap "Log weight" above to add an entry.</small>' +
        '</div>';
      return;
    }

    var W = 320;
    var H = 170;
    var padL = 42;
    var padR = 14;
    var padT = 16;
    var padB = 26;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var vals = filtered.map(function (w) { return toDisp(w.weightKg); });
    var goalKg = Number(state.settings.weightGoalKg);
    var hasGoal = isFinite(goalKg) && goalKg > 0;
    var goalDisp = hasGoal ? toDisp(goalKg) : null;

    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    if (hasGoal) {
      minV = Math.min(minV, goalDisp);
      maxV = Math.max(maxV, goalDisp);
    }
    var span = maxV - minV;
    if (span < 1) { minV -= 0.5; maxV += 0.5; span = maxV - minV; }
    var padVal = span * 0.14;
    var yMin = minV - padVal;
    var yMax = maxV + padVal;

    var xAt = function (i) { return padL + (i / (filtered.length - 1)) * plotW; };
    var yAt = function (v) { return padT + (1 - (v - yMin) / (yMax - yMin)) * plotH; };

    var pts = filtered.map(function (w, i) {
      return { x: xAt(i), y: yAt(vals[i]), v: vals[i], key: w.dateKey };
    });

    var linePath = pts.map(function (p, i) {
      return (i === 0 ? 'M' : 'L') + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }).join(' ');
    var areaPath = linePath + ' L' + pts[pts.length - 1].x.toFixed(1) + ' ' + (padT + plotH).toFixed(1) +
      ' L' + pts[0].x.toFixed(1) + ' ' + (padT + plotH).toFixed(1) + ' Z';

    var midV = (yMin + yMax) / 2;
    var gridSvg =
      '<line class="weight-grid-line" x1="' + padL + '" y1="' + padT + '" x2="' + (W - padR) + '" y2="' + padT + '"></line>' +
      '<line class="weight-grid-line" x1="' + padL + '" y1="' + (padT + plotH / 2).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH / 2).toFixed(1) + '"></line>' +
      '<line class="weight-grid-line" x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '"></line>' +
      '<text class="weight-axis-label" x="' + (padL - 6) + '" y="' + (padT + 3) + '" text-anchor="end">' + yMax.toFixed(1) + '</text>' +
      '<text class="weight-axis-label" x="' + (padL - 6) + '" y="' + (padT + plotH / 2 + 3).toFixed(1) + '" text-anchor="end">' + midV.toFixed(1) + '</text>' +
      '<text class="weight-axis-label" x="' + (padL - 6) + '" y="' + (padT + plotH + 3) + '" text-anchor="end">' + yMin.toFixed(1) + '</text>';

    var goalSvg = '';
    if (hasGoal) {
      var gy = yAt(goalDisp).toFixed(1);
      goalSvg =
        '<line class="weight-goal-line" x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '"></line>' +
        '<text class="weight-axis-label" x="' + (W - padR) + '" y="' + (Number(gy) - 4).toFixed(1) + '" text-anchor="end">Goal ' + goalDisp.toFixed(1) + '</text>';
    }

    var dotsSvg = pts.map(function (p, i) {
      var cls = i === pts.length - 1 ? 'weight-dot weight-dot-latest' : 'weight-dot';
      return '<circle class="' + cls + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (i === pts.length - 1 ? 4.5 : 3.5) + '"><title>' +
        escapeHtml(formatShortDate(p.key) + ': ' + p.v.toFixed(1) + ' ' + unit) + '</title></circle>';
    }).join('');

    var xLabelsSvg =
      '<text class="weight-axis-label" x="' + padL + '" y="' + (H - 6) + '" text-anchor="start">' + escapeHtml(formatShortDate(filtered[0].dateKey)) + '</text>' +
      '<text class="weight-axis-label" x="' + (W - padR) + '" y="' + (H - 6) + '" text-anchor="end">' + escapeHtml(formatShortDate(filtered[filtered.length - 1].dateKey)) + '</text>';

    el.weightChartWrap.innerHTML =
      '<svg class="weight-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Weight trend chart">' +
      gridSvg +
      '<path class="weight-area" d="' + areaPath + '"></path>' +
      goalSvg +
      '<path class="weight-line" d="' + linePath + '"></path>' +
      dotsSvg +
      xLabelsSvg +
      '</svg>';
  }

  function renderWeight() {
    var unit = state.settings.weightUnit === 'lb' ? 'lb' : 'kg';
    var allAsc = getSortedWeightsAsc();
    var goalKg = Number(state.settings.weightGoalKg);
    var hasGoal = isFinite(goalKg) && goalKg > 0;

    el.weightRangeTabs.querySelectorAll('button').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-range') === weightRange);
    });

    if (allAsc.length > 0) {
      var first = allAsc[0];
      var latest = allAsc[allAsc.length - 1];
      el.weightStatCurrent.textContent = Storage.formatWeight(latest.weightKg, unit);
      el.weightStatChange.textContent = allAsc.length > 1
        ? Storage.formatWeightDelta(latest.weightKg - first.weightKg, unit)
        : '—';
      if (hasGoal) {
        var remaining = latest.weightKg - goalKg;
        if (Math.abs(remaining) < 0.05) {
          el.weightStatGoal.textContent = 'Reached!';
          el.weightStatGoalLabel.textContent = 'Goal';
        } else {
          el.weightStatGoal.textContent = Storage.formatWeight(Math.abs(remaining), unit);
          el.weightStatGoalLabel.textContent = remaining > 0 ? 'To lose' : 'Above goal';
        }
      } else {
        el.weightStatGoal.textContent = '—';
        el.weightStatGoalLabel.textContent = 'Set in Settings';
      }
    } else {
      el.weightStatCurrent.textContent = '—';
      el.weightStatChange.textContent = '—';
      el.weightStatGoal.textContent = hasGoal ? Storage.formatWeight(goalKg, unit) : '—';
      el.weightStatGoalLabel.textContent = hasGoal ? 'Target' : 'To goal';
    }

    renderWeightChartSVG(allAsc);

    // Reverse chronological list with delta vs previous entry
    el.weightList.innerHTML = '';
    if (allAsc.length === 0) {
      el.weightList.innerHTML =
        '<div class="empty-state">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>' +
        '<p>No weigh-ins logged yet</p>' +
        '<small>Log your weight to start tracking progress over time.</small>' +
        '</div>';
      return;
    }

    for (var i = allAsc.length - 1; i >= 0; i--) {
      var entry = allAsc[i];
      var prev = i > 0 ? allAsc[i - 1] : null;
      var deltaHtml = '';
      if (prev) {
        var deltaKg = entry.weightKg - prev.weightKg;
        var deltaCls = deltaKg <= 0.01 ? 'macro-pill delta-down' : 'macro-pill delta-up';
        deltaHtml = '<span class="' + deltaCls + '">' + escapeHtml(Storage.formatWeightDelta(deltaKg, unit)) + '</span>';
      }
      var notesHtml = entry.notes ? '<div class="list-card-notes">' + escapeHtml(entry.notes) + '</div>' : '';

      var card = document.createElement('div');
      card.className = 'list-card';
      card.innerHTML =
        '<div class="list-card-main">' +
        '<div class="list-card-title">' + escapeHtml(Storage.formatWeight(entry.weightKg, unit)) + '</div>' +
        '<div class="list-card-meta">' +
        deltaHtml +
        '<span>' + escapeHtml(Storage.parseDateKey(entry.dateKey).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })) + '</span>' +
        '</div>' +
        notesHtml +
        '</div>' +
        '<div class="list-card-actions">' +
        '<button type="button" class="icon-btn edit-weight-btn" aria-label="Edit weigh-in" title="Edit">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg></button>' +
        '<button type="button" class="icon-btn delete-weight-btn" aria-label="Delete weigh-in" title="Delete">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="3 6 5 6 21 6"></polyline>' +
        '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
        '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
        '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg></button>' +
        '</div>';

      (function (item) {
        card.querySelector('.edit-weight-btn').addEventListener('click', function () {
          openWeightModal(item);
        });
        card.querySelector('.delete-weight-btn').addEventListener('click', function () {
          deleteWeight(item.id);
        });
      })(entry);

      el.weightList.appendChild(card);
    }
  }

  // ---------- History View ----------
  function renderHistory() {
    renderWeight();
    var fasts = state.fasts.slice().sort(function (a, b) {
      return b.startMs - a.startMs;
    });

    el.histTotal.textContent = String(fasts.length);
    if (fasts.length > 0) {
      var totalMs = 0;
      var longestMs = 0;
      for (var i = 0; i < fasts.length; i++) {
        var dur = Math.max(0, fasts[i].endMs - fasts[i].startMs);
        totalMs += dur;
        if (dur > longestMs) longestMs = dur;
      }
      el.histAvg.textContent = Storage.formatDurationShort(totalMs / fasts.length);
      el.histLongest.textContent = Storage.formatDurationShort(longestMs);
    } else {
      el.histAvg.textContent = '0h';
      el.histLongest.textContent = '0h';
    }

    // 7-day chart (hours of completed fasts by start date + live fast on its start date)
    var todayKey = Storage.toDateKey(Date.now());
    var vacDays = Storage.getVacationDayMap(state.vacation, todayKey);
    var activeStartKey = state.activeFast ? Storage.toDateKey(state.activeFast.startMs) : null;
    var dayBuckets = [];
    var weekTotalHours = 0;
    var maxHours = 16;

    for (var d = -6; d <= 0; d++) {
      var key = Storage.shiftDateKey(todayKey, d);
      var hours = 0;
      var hasGoalMet = false;
      var hasEndedEarly = false;
      for (var j = 0; j < fasts.length; j++) {
        if (Storage.toDateKey(fasts[j].startMs) === key) {
          hours += Math.max(0, (fasts[j].endMs - fasts[j].startMs) / 3600000);
          if (fasts[j].goalMet) hasGoalMet = true;
          else hasEndedEarly = true;
        }
      }
      var isToday = key === todayKey;
      var isActiveDay = Boolean(activeStartKey && activeStartKey === key);
      if (isActiveDay) {
        hours += Math.max(0, (Date.now() - state.activeFast.startMs) / 3600000);
      }
      if (hours > maxHours) maxHours = hours;
      weekTotalHours += hours;
      var mood = 'none';
      var moodEmoji = '·';
      var moodLabel = 'No fast logged';
      if (hasGoalMet) {
        mood = 'met';
        moodEmoji = '😊';
        moodLabel = 'Goal achieved';
      } else if (hasEndedEarly) {
        mood = 'early';
        moodEmoji = '😕';
        moodLabel = 'Goal not achieved';
      } else if (isActiveDay) {
        mood = 'active';
        moodEmoji = '⏳';
        moodLabel = 'Fast in progress';
      } else if (vacDays[key]) {
        mood = 'vacation';
        moodEmoji = '🏖️';
        moodLabel = 'Vacation mode (streak protected)';
      }
      var label = Storage.parseDateKey(key).toLocaleDateString([], { weekday: 'narrow' });
      dayBuckets.push({
        key: key,
        label: label,
        hours: hours,
        isToday: isToday,
        mood: mood,
        moodEmoji: moodEmoji,
        moodLabel: moodLabel
      });
    }

    var avgHours7 = weekTotalHours / 7;
    var fmtH = function (h) {
      var r = Math.round(h * 10) / 10;
      return (Number.isInteger(r) ? String(r) : String(r)) + 'h';
    };
    el.chartTotalHours.textContent = 'Avg ' + fmtH(avgHours7) + '/day · ' + fmtH(weekTotalHours) + ' total';

    // Smooth curved SVG line chart (monotone horizontal-tangent cubic Bezier — never overshoots below 0)
    var W = 336;
    var H = 166;
    var padL = 22;
    var padR = 22;
    var padT = 38;
    var padB = 26;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var xAt = function (i) {
      return padL + (i / (dayBuckets.length - 1)) * plotW;
    };
    var yAt = function (h) {
      var ratio = maxHours > 0 ? Math.max(0, Math.min(1, h / maxHours)) : 0;
      return padT + (1 - ratio) * plotH;
    };

    var pts = dayBuckets.map(function (bucket, i) {
      return { x: xAt(i), y: yAt(bucket.hours), bucket: bucket };
    });

    var curvePath = pts.map(function (p, i) {
      if (i === 0) return 'M' + p.x.toFixed(1) + ' ' + p.y.toFixed(1);
      var prev = pts[i - 1];
      var cx = (prev.x + p.x) / 2;
      return 'C' + cx.toFixed(1) + ' ' + prev.y.toFixed(1) + ', ' +
        cx.toFixed(1) + ' ' + p.y.toFixed(1) + ', ' +
        p.x.toFixed(1) + ' ' + p.y.toFixed(1);
    }).join(' ');

    var baseY = (padT + plotH).toFixed(1);
    var areaPath = curvePath +
      ' L' + pts[pts.length - 1].x.toFixed(1) + ' ' + baseY +
      ' L' + pts[0].x.toFixed(1) + ' ' + baseY + ' Z';

    var gridSvg =
      '<line class="weight-grid-line" x1="' + padL + '" y1="' + padT + '" x2="' + (W - padR) + '" y2="' + padT + '"></line>' +
      '<line class="weight-grid-line" x1="' + padL + '" y1="' + (padT + plotH / 2).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH / 2).toFixed(1) + '"></line>' +
      '<line class="weight-grid-line" x1="' + padL + '" y1="' + baseY + '" x2="' + (W - padR) + '" y2="' + baseY + '"></line>';

    var nodesSvg = pts.map(function (p) {
      var b = p.bucket;
      var hText = b.hours >= 0.5 ? Math.round(b.hours) + 'h' : '';
      var dotCls = b.isToday ? 'weight-dot weight-dot-latest' : 'weight-dot';
      var valY = Math.max(padT - 6, p.y - 10);
      var moodFill = b.mood === 'none' ? ' class="week-mood week-mood-empty"' : ' class="week-mood"';
      return (
        '<text' + moodFill + ' x="' + p.x.toFixed(1) + '" y="16" text-anchor="middle">' +
          '<title>' + escapeHtml(b.moodLabel) + '</title>' + b.moodEmoji +
        '</text>' +
        (hText ? '<text class="weight-axis-label" x="' + p.x.toFixed(1) + '" y="' + valY.toFixed(1) + '" text-anchor="middle">' + escapeHtml(hText) + '</text>' : '') +
        '<circle class="' + dotCls + '" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (b.isToday ? 4.5 : 3.5) + '">' +
          '<title>' + escapeHtml(b.label + ': ' + fmtH(b.hours) + ' (' + b.moodLabel + ')') + '</title>' +
        '</circle>' +
        '<text class="weight-axis-label" x="' + p.x.toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + escapeHtml(b.label) + '</text>'
      );
    }).join('');

    el.weekChart.innerHTML =
      '<svg class="weight-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Last 7 days fasting hours curve chart">' +
      gridSvg +
      '<path class="weight-area" d="' + areaPath + '"></path>' +
      '<path class="weight-line" d="' + curvePath + '"></path>' +
      nodesSvg +
      '</svg>';

    // History list
    el.historyList.innerHTML = '';
    if (fasts.length === 0) {
      el.historyList.innerHTML =
        '<div class="empty-state">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>' +
        '<p>No completed fasts yet</p>' +
        '<small>Start and finish a fast to build your history.</small>' +
        '</div>';
      return;
    }

    fasts.forEach(function (f) {
      var durMs = Math.max(0, f.endMs - f.startMs);
      var card = document.createElement('div');
      card.className = 'list-card';
      var badgeClass = f.goalMet ? 'macro-pill badge-met' : 'macro-pill badge-early';
      var badgeLabel = f.goalMet ? 'Goal met' : 'Ended early';
      var notesHtml = f.notes ? '<div class="list-card-notes">' + escapeHtml(f.notes) + '</div>' : '';

      var fastType = f.protocolLabel || f.protocolId || 'Custom';
      card.innerHTML =
        '<div class="list-card-main">' +
        '<div class="list-card-title">You fasted for ' + escapeHtml(Storage.formatDurationShort(durMs)) + '</div>' +
        '<div class="list-card-subtitle">Fast type: ' + escapeHtml(fastType) + '</div>' +
        '<div class="list-card-meta">' +
        '<span class="' + badgeClass + '">' + badgeLabel + '</span>' +
        '<span>' + escapeHtml(Storage.formatDisplayDateTime(f.startMs)) + ' → ' + escapeHtml(Storage.formatDisplayDateTime(f.endMs)) + '</span>' +
        '</div>' +
        notesHtml +
        '</div>' +
        '<div class="list-card-actions">' +
        '<button type="button" class="icon-btn edit-fast-btn" aria-label="Edit fast" title="Edit">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg></button>' +
        '<button type="button" class="icon-btn delete-fast-btn" aria-label="Delete fast" title="Delete">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<polyline points="3 6 5 6 21 6"></polyline>' +
        '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
        '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
        '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path></svg></button>' +
        '</div>';

      card.querySelector('.edit-fast-btn').addEventListener('click', function () {
        openPastFastModal(f);
      });
      card.querySelector('.delete-fast-btn').addEventListener('click', function () {
        deleteFast(f.id);
      });
      el.historyList.appendChild(card);
    });
  }

  function deleteFast(fastId) {
    var idx = -1;
    for (var i = 0; i < state.fasts.length; i++) {
      if (state.fasts[i].id === fastId) { idx = i; break; }
    }
    if (idx === -1) return;
    var removed = state.fasts.splice(idx, 1)[0];
    persist();
    renderHistory();
    renderQuickStats();
    showToast('Fast deleted', 'Undo', function () {
      state.fasts.push(removed);
      persist();
      renderHistory();
      renderQuickStats();
    });
  }

  // ---------- Notifications ----------
  function hasSentNotification(key) {
    return Boolean(state.notifications && Array.isArray(state.notifications.sentKeys) && state.notifications.sentKeys.indexOf(key) !== -1);
  }

  function markNotificationSent(key) {
    if (!state.notifications) state.notifications = Storage.defaultState().notifications;
    if (!Array.isArray(state.notifications.sentKeys)) state.notifications.sentKeys = [];
    if (state.notifications.sentKeys.indexOf(key) === -1) {
      state.notifications.sentKeys.push(key);
      if (state.notifications.sentKeys.length > 60) {
        state.notifications.sentKeys = state.notifications.sentKeys.slice(-60);
      }
      persist();
    }
  }

  function renderNotificationSettings() {
    var notif = state.notifications || Storage.defaultState().notifications;
    var perm = Platform.getNotificationPermission();
    el.settingNotifEnabled.checked = Boolean(notif.enabled);
    el.settingNotifFastStart.checked = notif.notifyFastStart !== false;
    el.settingNotifFastEnd.checked = notif.notifyFastEnd !== false;
    el.settingNotifStages.checked = notif.notifyStages !== false;
    el.settingNotifMeals.checked = notif.notifyMeals !== false;
    el.settingNotifMealTime.value = notif.mealReminderTimeHHMM || '13:00';
    el.settingNotifWater.checked = notif.notifyWater !== false;
    el.settingNotifWaterInterval.value = String(notif.waterIntervalHours || 2);
    el.settingNotifBeforeStart.value = String(notif.beforeStartMin || 0);
    el.settingNotifBeforeEnd.value = String(notif.beforeEndMin || 0);

    if (perm === 'unsupported') {
      el.settingNotifStatus.textContent = 'Notifications not supported in this browser';
    } else if (perm === 'denied') {
      el.settingNotifStatus.textContent = 'Blocked — allow notifications in browser/app settings';
    } else if (perm === 'capacitor') {
      el.settingNotifStatus.textContent = notif.enabled ? 'Native Android reminders active' : 'Off';
    } else if (notif.enabled && perm === 'granted') {
      el.settingNotifStatus.textContent = 'Active — fast start, goals, stages & meals';
    } else {
      el.settingNotifStatus.textContent = 'Off — tap to enable reminders';
    }
  }

  function buildUpcomingAlarms() {
    var alarms = [];
    var notif = state.notifications;
    if (!notif || !notif.enabled) return alarms;

    // 1. Upcoming fast end / goal achieved notifications
    if (state.activeFast && notif.notifyFastEnd !== false) {
      var endMs = state.activeFast.startMs + state.activeFast.targetHours * 3600000;
      if (notif.beforeEndMin > 0) {
        alarms.push({
          id: 101,
          key: 'end-pre:' + state.activeFast.id + ':' + notif.beforeEndMin,
          atMs: endMs - notif.beforeEndMin * 60000,
          view: 'timer',
          title: 'Fast ending soon',
          body: 'Your ' + state.activeFast.protocolLabel + ' fast finishes in ' + notif.beforeEndMin + ' minutes.'
        });
      }
      alarms.push({
        id: 102,
        key: 'end:' + state.activeFast.id,
        atMs: endMs,
        view: 'timer',
        title: 'Fast time achieved!',
        body: 'You reached your ' + state.activeFast.protocolLabel + ' goal (' + Protocols.formatHoursCompact(state.activeFast.targetHours) + 'h).'
      });
    }

    // 2. Fasting stage milestone notifications (12h, 16h, 24h, 36h)
    if (state.activeFast && notif.notifyStages !== false) {
      var milestoneHours = [12, 16, 24, 36];
      var stageList = Protocols.STAGES;
      for (var sIdx = 0; sIdx < stageList.length; sIdx++) {
        var st = stageList[sIdx];
        if (milestoneHours.indexOf(st.startHours) === -1) continue;
        alarms.push({
          id: 300 + st.startHours,
          key: 'stage:' + state.activeFast.id + ':' + st.id,
          atMs: state.activeFast.startMs + st.startHours * 3600000,
          view: 'stages',
          title: st.label + ' stage reached (' + st.startHours + 'h)',
          body: st.detail
        });
      }
    }

    // 3. Scheduled fast start & eating-window-closing notifications
    if (!state.activeFast && !isVacationActive() && notif.notifyFastStart !== false && state.schedule && state.schedule.enabled) {
      var startMs = Storage.getNextScheduledStartMs(state.schedule, Date.now() - 30 * 60000);
      if (startMs) {
        var dayKey = Storage.toDateKey(startMs);
        var proto = Protocols.getProtocol(state.settings.protocolId, state.settings.customFastHours);
        if (notif.beforeStartMin > 0) {
          alarms.push({
            id: 201,
            key: 'start-pre:' + dayKey + ':' + state.schedule.startTimeHHMM + ':' + notif.beforeStartMin,
            atMs: startMs - notif.beforeStartMin * 60000,
            view: 'meals',
            title: 'Fast starting in ' + notif.beforeStartMin + ' min',
            body: 'Wrap up your eating window and log your last meal before ' + formatTimeDisplay(state.schedule.startTimeHHMM) + '.'
          });
        }
        alarms.push({
          id: 202,
          key: 'start:' + dayKey + ':' + state.schedule.startTimeHHMM,
          atMs: startMs,
          view: 'timer',
          title: 'Time to start your fast',
          body: 'Your scheduled ' + proto.label + ' fast begins now (' + formatTimeDisplay(state.schedule.startTimeHHMM) + ').'
        });
      }
    }

    // 4. Daily meal tracking reminder (only when not fasting and no meal logged today)
    if (!state.activeFast && notif.notifyMeals !== false) {
      var todayKey = Storage.toDateKey(Date.now());
      var hasMealToday = state.meals.some(function (m) { return m.dateKey === todayKey; });
      if (!hasMealToday) {
        var reminderMs = Storage.dateKeyTimeToMs(todayKey, notif.mealReminderTimeHHMM || '13:00');
        if (reminderMs) {
          alarms.push({
            id: 401,
            key: 'meal:' + todayKey + ':' + (notif.mealReminderTimeHHMM || '13:00'),
            atMs: reminderMs,
            view: 'meals',
            title: 'Log your meal',
            body: 'No meals logged yet today — tap to add or scan your meal.'
          });
        }
      }
    }

    // 5. Hydration reminders (8 AM–9 PM local time, stops once today's goal is met)
    if (notif.notifyWater !== false) {
      var wTodayKey = Storage.toDateKey(Date.now());
      var wGoalMl = Math.max(1, Number(state.settings.waterGoalMl) || 2500);
      if (getWaterTotalMl(wTodayKey) < wGoalMl) {
        var stepH = Math.max(1, Math.min(4, Number(notif.waterIntervalHours) || 2));
        var slotIdx = 0;
        for (var hour = 8; hour <= 21; hour += stepH) {
          var hh = hour < 10 ? '0' + hour : String(hour);
          var wAtMs = Storage.dateKeyTimeToMs(wTodayKey, hh + ':00');
          if (wAtMs) {
            alarms.push({
              id: 500 + slotIdx,
              key: 'water:' + wTodayKey + ':' + hh,
              atMs: wAtMs,
              view: 'timer',
              title: 'Time to hydrate',
              body: 'Logged ' + Storage.formatWaterAmount(getWaterTotalMl(wTodayKey), state.settings.waterUnit) + ' of ' + Storage.formatWaterAmount(wGoalMl, state.settings.waterUnit) + ' today.'
            });
          }
          slotIdx++;
        }
      }
    }

    return alarms;
  }

  function syncNativeAlarms() {
    Platform.syncNativeScheduledNotifications(buildUpcomingAlarms());
  }

  function checkDueNotifications() {
    var notif = state.notifications;
    if (!notif || !notif.enabled) return;
    var now = Date.now();
    var catchUpMs = 30 * 60000; // avoid firing stale reminders from hours ago
    var alarms = buildUpcomingAlarms();

    for (var i = 0; i < alarms.length; i++) {
      var a = alarms[i];
      if (hasSentNotification(a.key)) continue;
      if (now >= a.atMs && now - a.atMs <= catchUpMs) {
        markNotificationSent(a.key);
        Platform.showNotification(a.title, a.body, a.key, a.view);
      }
    }
  }

  // ---------- Settings ----------
  function populateAIModelSelect() {
    var ai = state.ai || Storage.defaultState().ai;
    var pInfo = AIScanner.PROVIDERS[ai.provider] || AIScanner.PROVIDERS.gemini;
    var models = Array.isArray(ai.availableModels) && ai.availableModels.length > 0
      ? ai.availableModels
      : [pInfo.defaultModel];

    el.settingAiModel.innerHTML = '';
    var autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    var bestLabel = ai.resolvedModel || models[0] || pInfo.defaultModel;
    autoOpt.textContent = 'Auto (best: ' + bestLabel + ')';
    el.settingAiModel.appendChild(autoOpt);

    var seen = { auto: true };
    models.forEach(function (id) {
      if (!id || seen[id]) return;
      seen[id] = true;
      var opt = document.createElement('option');
      opt.value = id;
      opt.textContent = id;
      el.settingAiModel.appendChild(opt);
    });

    if (ai.model && ai.model !== 'auto' && !seen[ai.model]) {
      var customOpt = document.createElement('option');
      customOpt.value = ai.model;
      customOpt.textContent = ai.model;
      el.settingAiModel.appendChild(customOpt);
    }

    el.settingAiModel.value = ai.model || 'auto';
  }

  function renderAISettings() {
    var ai = state.ai || Storage.defaultState().ai;
    var pInfo = AIScanner.PROVIDERS[ai.provider] || AIScanner.PROVIDERS.gemini;
    renderSegmentedActive(el.settingAiProvider, pInfo.id);
    el.settingAiKey.value = ai.apiKey || '';
    el.settingAiKey.placeholder = pInfo.keyPlaceholder;
    populateAIModelSelect();

    var activeModelLabel = (ai.model && ai.model !== 'auto')
      ? ai.model
      : (ai.resolvedModel || pInfo.defaultModel);
    el.settingAiModelStatus.textContent = ai.apiKey
      ? ('Active: ' + activeModelLabel + (ai.model === 'auto' ? ' (auto-selected)' : ''))
      : 'Enter your API key to load available models automatically.';
    el.settingAiHint.textContent = pInfo.keyHint + ' Stored only on this device (excluded from JSON backups).';
  }

  function refreshAIModels(silent) {
    var ai = state.ai;
    if (!ai || !ai.apiKey || !ai.apiKey.trim()) {
      if (!silent) showToast('Enter your API key first');
      renderAISettings();
      return Promise.resolve();
    }
    el.refreshAiModelsBtn.disabled = true;
    el.refreshAiModelsBtn.textContent = '…';
    el.settingAiModelStatus.textContent = 'Checking available models…';

    return AIScanner.fetchAvailableModels(ai.provider, ai.apiKey)
      .then(function (info) {
        state.ai.availableModels = info.models || [];
        state.ai.resolvedModel = info.best || '';
        persist();
        renderAISettings();
        if (!silent) showToast('Best model selected: ' + info.best);
      })
      .catch(function (err) {
        renderAISettings();
        if (!silent) showToast((err && err.message) || 'Could not fetch models');
      })
      .then(function () {
        el.refreshAiModelsBtn.disabled = false;
        el.refreshAiModelsBtn.textContent = 'Refresh';
      });
  }

  function renderSettings() {
    renderVacationStatus();
    renderScheduleStatus();
    renderAISettings();
    renderNotificationSettings();
    el.settingCustomHours.value = state.settings.customFastHours || 16;
    renderSegmentedActive(el.settingTimerDisplay, state.settings.timerDisplay || 'remaining');
    renderSegmentedActive(el.settingTheme, state.settings.theme || 'system');
    el.settingCalGoal.value = state.settings.calorieGoal ? state.settings.calorieGoal : '';
    el.settingProGoal.value = state.settings.proteinGoal ? state.settings.proteinGoal : '';
    var wUnit = state.settings.waterUnit === 'oz' ? 'oz' : 'ml';
    renderSegmentedActive(el.settingWaterUnit, wUnit);
    el.settingWaterGoalLabel.textContent = wUnit === 'oz' ? 'Daily water goal (oz)' : 'Daily water goal (ml)';
    el.settingWaterGoal.value = wUnit === 'oz'
      ? Math.round(Storage.mlToOz(state.settings.waterGoalMl || 2500))
      : (state.settings.waterGoalMl || 2500);
    el.settingWaterGoal.step = wUnit === 'oz' ? '1' : '50';
    var wtUnit = state.settings.weightUnit === 'lb' ? 'lb' : 'kg';
    renderSegmentedActive(el.settingWeightUnit, wtUnit);
    el.settingWeightGoalLabel.textContent = wtUnit === 'lb' ? 'Target weight (lb)' : 'Target weight (kg)';
    el.settingWeightGoal.value = state.settings.weightGoalKg
      ? (wtUnit === 'lb' ? Storage.kgToLb(state.settings.weightGoalKg).toFixed(1) : (Math.round(state.settings.weightGoalKg * 10) / 10).toFixed(1))
      : '';
    el.infoRuntime.textContent = Platform.getRuntimeLabel();
    el.installPwaRow.hidden = !Platform.canPromptInstall();
  }

  // ---------- Export / Import ----------
  function exportCSV(kind) {
    var dateStamp = Storage.toDateKey(Date.now());
    var content = '';
    var filename = '';

    if (kind === 'meals') {
      if (state.meals.length === 0) {
        showToast('No meals to export yet');
        return;
      }
      content = Storage.buildMealsCSV(state);
      filename = 'still-meals-' + dateStamp + '.csv';
    } else if (kind === 'fasts') {
      if (state.fasts.length === 0) {
        showToast('No fasts to export yet');
        return;
      }
      content = Storage.buildFastsCSV(state);
      filename = 'still-fasts-' + dateStamp + '.csv';
    } else if (kind === 'water') {
      if (!Array.isArray(state.water) || state.water.length === 0) {
        showToast('No water logs to export yet');
        return;
      }
      content = Storage.buildWaterCSV(state);
      filename = 'still-water-' + dateStamp + '.csv';
    } else if (kind === 'weight') {
      if (!Array.isArray(state.weights) || state.weights.length === 0) {
        showToast('No weigh-ins to export yet');
        return;
      }
      content = Storage.buildWeightsCSV(state);
      filename = 'still-weight-' + dateStamp + '.csv';
    } else {
      if (state.meals.length === 0 && state.fasts.length === 0 && (!Array.isArray(state.water) || state.water.length === 0) && (!Array.isArray(state.weights) || state.weights.length === 0)) {
        showToast('Log a fast, meal, water, or weight before exporting');
        return;
      }
      content = Storage.buildCombinedCSV(state);
      filename = 'still-export-' + dateStamp + '.csv';
    }

    Platform.exportTextFile(filename, content, 'text/csv;charset=utf-8;')
      .then(function (result) {
        if (result && result.method === 'capacitor-file') {
          showToast('Saved CSV to device storage');
        } else {
          showToast('Exported ' + filename);
        }
      })
      .catch(function () {
        showToast('Export failed on this device');
      });
  }

  function exportJSON() {
    var dateStamp = Storage.toDateKey(Date.now());
    var filename = 'still-backup-' + dateStamp + '.json';
    var content = JSON.stringify(Storage.sanitizeForBackup(state), null, 2);
    Platform.exportTextFile(filename, content, 'application/json;charset=utf-8;')
      .then(function () {
        showToast('Saved ' + filename + ' (API key excluded)');
      })
      .catch(function () {
        showToast('Backup export failed');
      });
  }

  function handleJSONImport(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var imported = Storage.parseImportedJSON(String(reader.result || ''));
        state = imported;
        persist();
        applyTheme();
        renderProtocols();
        renderTimer();
        renderMeals();
        renderHistory();
        renderSettings();
        showToast('Backup restored');
      } catch (err) {
        showToast('Could not read backup file');
      }
    };
    reader.readAsText(file);
  }

  // ---------- AI Camera Meal Scanner ----------
  function stopLiveCamera() {
    if (scanState.stream) {
      try {
        scanState.stream.getTracks().forEach(function (t) { t.stop(); });
      } catch (err) {
        // Ignore
      }
      scanState.stream = null;
    }
    if (el.liveCamVideo) el.liveCamVideo.srcObject = null;
    if (el.liveCamWrap) el.liveCamWrap.hidden = true;
    if (el.scanPickerBox) el.scanPickerBox.hidden = false;
  }

  function showScanStep(step) {
    el.scanStepCapture.hidden = step !== 'capture';
    el.scanStepPreview.hidden = step !== 'preview';
    el.scanStepResult.hidden = step !== 'result';
  }

  function updateScanKeyWarning() {
    var hasKey = Boolean(state.ai && state.ai.apiKey && state.ai.apiKey.trim());
    el.scanKeyWarning.hidden = hasKey;
    el.scanInlineKey.value = '';
    if (!hasKey) {
      var pInfo = AIScanner.PROVIDERS[(state.ai && state.ai.provider) || 'gemini'];
      el.scanInlineKey.placeholder = 'Paste ' + pInfo.name + ' API key (' + pInfo.keyPlaceholder + ')';
    }
  }

  function openScanMealModal() {
    stopLiveCamera();
    scanState.image = null;
    scanState.result = null;
    scanState.multiplier = 1;
    el.scanHintInput.value = '';
    el.scanError.hidden = true;
    el.scanLoading.hidden = true;
    el.scanAnalyzeActions.hidden = false;
    el.scanLiveCamBtn.hidden = !AIScanner.supportsLiveCamera();
    updateScanKeyWarning();
    showScanStep('capture');
    openModal(el.scanMealModal);
  }

  function startLiveCamera() {
    if (!AIScanner.supportsLiveCamera()) {
      el.scanCameraInput.click();
      return;
    }
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    }).then(function (stream) {
      scanState.stream = stream;
      el.liveCamVideo.srcObject = stream;
      el.scanPickerBox.hidden = true;
      el.liveCamWrap.hidden = false;
    }).catch(function () {
      showToast('Camera unavailable — opening photo picker');
      el.scanCameraInput.click();
    });
  }

  function handleSelectedMealImage(source) {
    if (!source) return;
    AIScanner.compressImageSource(source, 1024, 0.78)
      .then(function (payload) {
        stopLiveCamera();
        scanState.image = payload;
        el.scanPreviewImg.src = payload.dataUrl;
        el.scanError.hidden = true;
        el.scanLoading.hidden = true;
        el.scanAnalyzeActions.hidden = false;
        showScanStep('preview');
      })
      .catch(function (err) {
        showToast((err && err.message) || 'Could not load image');
      });
  }

  function runAIAnalysis() {
    if (!state.ai || !state.ai.apiKey || !state.ai.apiKey.trim()) {
      showScanStep('capture');
      updateScanKeyWarning();
      showToast('Add an AI API key to analyze photos');
      return;
    }
    if (!scanState.image) return;

    el.scanError.hidden = true;
    el.scanLoading.hidden = false;
    el.scanAnalyzeActions.hidden = true;

    AIScanner.analyzeMealImage(state.ai, scanState.image, el.scanHintInput.value, function (info) {
      state.ai.availableModels = info.models || [];
      state.ai.resolvedModel = info.best || '';
      persist();
      renderAISettings();
    })
      .then(function (result) {
        if (result && result.modelUsed) {
          state.ai.resolvedModel = result.modelUsed;
          persist();
          renderAISettings();
        }
        scanState.result = result;
        scanState.multiplier = 1;
        el.scanLoading.hidden = true;
        el.scanAnalyzeActions.hidden = false;
        renderScanResult();
        showScanStep('result');
        Platform.haptic(15);
      })
      .catch(function (err) {
        el.scanLoading.hidden = true;
        el.scanAnalyzeActions.hidden = false;
        el.scanError.textContent = (err && err.message) || 'AI analysis failed. Please try again.';
        el.scanError.hidden = false;
      });
  }

  function renderScanResult() {
    var r = scanState.result;
    if (!r) return;
    var mult = scanState.multiplier || 1;
    var scaledCal = Math.round(r.calories_kcal * mult);
    var scaledPro = Math.round(r.protein_g * mult * 10) / 10;

    el.scanResultName.textContent = r.food_name;
    el.scanConfidenceBadge.textContent = r.confidence.charAt(0).toUpperCase() + r.confidence.slice(1) + ' confidence estimate';
    el.scanTotalCal.textContent = String(scaledCal);
    el.scanTotalPro.textContent = String(scaledPro);

    el.scanPortionRow.querySelectorAll('.offset-chip').forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.getAttribute('data-mult')) === mult);
    });

    el.scanItemsList.innerHTML = '';
    r.items.forEach(function (it) {
      var ic = Math.round(it.calories * mult);
      var ip = Math.round(it.protein * mult * 10) / 10;
      var row = document.createElement('div');
      row.className = 'scan-item-row';
      row.innerHTML =
        '<span class="scan-item-name">' + escapeHtml(it.name) + '</span>' +
        '<span class="scan-item-macros">' + ic + ' kcal · ' + ip + 'g</span>';
      el.scanItemsList.appendChild(row);
    });

    el.scanResultNote.textContent = r.note || 'AI estimates are approximate — edit details if needed.';
  }

  function buildScannedMealDraft() {
    var r = scanState.result;
    if (!r) return null;
    var mult = scanState.multiplier || 1;
    var noteParts = [];
    if (mult !== 1) noteParts.push('Portion ' + mult + '×');
    noteParts.push('AI estimate (' + r.confidence + ')');
    if (r.note) noteParts.push(r.note);
    return {
      name: r.food_name,
      calories: Math.round(r.calories_kcal * mult),
      protein: Math.round(r.protein_g * mult * 10) / 10,
      dateKey: selectedMealDate,
      timeHHMM: Storage.toTimeHHMM(Date.now()),
      notes: noteParts.join(' · ').slice(0, 300)
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    // Bottom navigation
    var navItems = document.querySelectorAll('.nav-item');
    for (var i = 0; i < navItems.length; i++) {
      navItems[i].addEventListener('click', function () {
        switchView(this.getAttribute('data-view'));
      });
    }

    // Top bar
    el.quickExportBtn.addEventListener('click', function () { exportCSV('all'); });
    el.themeToggleBtn.addEventListener('click', function () {
      var next = getResolvedTheme() === 'dark' ? 'light' : 'dark';
      state.settings.theme = next;
      persist();
      applyTheme();
    });

    // Protocol dropdown
    el.protocolSelect.addEventListener('change', function () {
      var val = this.value;
      if (val === 'custom') {
        selectProtocol('custom');
        openCustomProtocolModal();
      } else {
        selectProtocol(val);
      }
    });
    el.editCustomBtn.addEventListener('click', openCustomProtocolModal);

    // Vacation & schedule triggers
    if (el.endVacationBtn) {
      el.endVacationBtn.addEventListener('click', function () {
        setVacationMode(false);
      });
    }
    if (el.settingVacationEnabled) {
      el.settingVacationEnabled.addEventListener('change', function () {
        setVacationMode(this.checked);
      });
    }
    el.openScheduleBtn.addEventListener('click', openScheduleModal);
    el.settingScheduleBtn.addEventListener('click', openScheduleModal);

    // Timer stage -> Fasting stages screen
    el.timerStageBtn.addEventListener('click', function () {
      switchView('stages');
    });
    el.stageNote.addEventListener('click', function () {
      switchView('stages');
    });
    el.stagesBackBtn.addEventListener('click', function () {
      switchView('timer');
    });

    // Timer
    el.ringCenterBtn.addEventListener('click', function () {
      state.settings.timerDisplay = state.settings.timerDisplay === 'remaining' ? 'elapsed' : 'remaining';
      persist();
      renderTimer();
      renderSegmentedActive(el.settingTimerDisplay, state.settings.timerDisplay);
    });

    el.primaryTimerBtn.addEventListener('click', function () {
      if (state.activeFast) {
        openEndFastModal();
      } else {
        openStartFastModal();
      }
    });

    // Meals
    el.mealPrevDay.addEventListener('click', function () {
      selectedMealDate = Storage.shiftDateKey(selectedMealDate, -1);
      renderMeals();
      renderWater();
    });
    el.mealNextDay.addEventListener('click', function () {
      selectedMealDate = Storage.shiftDateKey(selectedMealDate, 1);
      renderMeals();
      renderWater();
    });
    el.mealTodayBtn.addEventListener('click', function () {
      selectedMealDate = Storage.toDateKey(Date.now());
      renderMeals();
      renderWater();
    });
    el.addMealBtn.addEventListener('click', function () { openMealModal(null); });

    // Water tracking controls
    el.timerWaterAddSm.addEventListener('click', function () {
      addWater(getWaterQuickAmountsMl().sm, Storage.toDateKey(Date.now()));
    });
    el.timerWaterAddLg.addEventListener('click', function () {
      addWater(getWaterQuickAmountsMl().lg, Storage.toDateKey(Date.now()));
    });
    el.timerWaterUndo.addEventListener('click', function () {
      undoLastWater(Storage.toDateKey(Date.now()));
    });
    el.mealsWaterAddSm.addEventListener('click', function () {
      addWater(getWaterQuickAmountsMl().sm, selectedMealDate);
    });
    el.mealsWaterAddLg.addEventListener('click', function () {
      addWater(getWaterQuickAmountsMl().lg, selectedMealDate);
    });
    el.mealsWaterCustom.addEventListener('click', openWaterModal);
    el.mealsWaterUndo.addEventListener('click', function () {
      undoLastWater(selectedMealDate);
    });
    el.waterForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var val = Number(el.waterAmountInput.value);
      if (!isFinite(val) || val <= 0) return;
      var ml = state.settings.waterUnit === 'oz' ? Storage.ozToMl(val) : Math.round(val);
      closeModal(el.waterModal);
      addWater(ml, selectedMealDate);
    });
    el.scanMealBtn.addEventListener('click', openScanMealModal);

    // Scan meal modal events
    el.scanTakePhotoBtn.addEventListener('click', function () {
      el.scanCameraInput.value = '';
      el.scanCameraInput.click();
    });
    el.scanChoosePhotoBtn.addEventListener('click', function () {
      el.scanGalleryInput.value = '';
      el.scanGalleryInput.click();
    });
    el.scanLiveCamBtn.addEventListener('click', startLiveCamera);
    el.liveCamCancelBtn.addEventListener('click', stopLiveCamera);
    el.liveCamShutterBtn.addEventListener('click', function () {
      handleSelectedMealImage(el.liveCamVideo);
    });
    el.scanCameraInput.addEventListener('change', function () {
      handleSelectedMealImage(this.files && this.files[0]);
    });
    el.scanGalleryInput.addEventListener('change', function () {
      handleSelectedMealImage(this.files && this.files[0]);
    });
    el.scanSaveKeyBtn.addEventListener('click', function () {
      var k = el.scanInlineKey.value.trim();
      if (!k) {
        showToast('Paste an API key first');
        return;
      }
      state.ai.apiKey = k;
      state.ai.resolvedModel = '';
      state.ai.availableModels = [];
      persist();
      renderAISettings();
      updateScanKeyWarning();
      refreshAIModels(true);
      showToast('API key saved locally');
    });
    el.scanOpenAiSettingsBtn.addEventListener('click', function () {
      closeModal(el.scanMealModal);
      switchView('settings');
      setTimeout(function () { el.settingAiKey.focus(); }, 150);
    });
    el.scanRetakeBtn.addEventListener('click', function () {
      scanState.image = null;
      showScanStep('capture');
    });
    el.scanReanalyzeBtn.addEventListener('click', function () {
      showScanStep('preview');
    });
    el.scanAnalyzeBtn.addEventListener('click', runAIAnalysis);
    el.scanPortionRow.querySelectorAll('.offset-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        scanState.multiplier = Number(this.getAttribute('data-mult')) || 1;
        renderScanResult();
      });
    });
    el.scanEditBeforeSaveBtn.addEventListener('click', function () {
      var draft = buildScannedMealDraft();
      if (!draft) return;
      closeModal(el.scanMealModal);
      openMealModal(draft);
    });
    el.scanSaveMealBtn.addEventListener('click', function () {
      var draft = buildScannedMealDraft();
      if (!draft) return;
      state.meals.push({
        id: Storage.generateId('meal'),
        dateKey: draft.dateKey,
        timeHHMM: draft.timeHHMM,
        timestampMs: Date.now(),
        name: draft.name,
        calories: draft.calories,
        protein: draft.protein,
        notes: draft.notes
      });
      persist();
      closeModal(el.scanMealModal);
      Platform.haptic(15);
      renderMeals();
      renderQuickStats();
      showToast('Scanned meal saved');
    });

    // History
    el.historyExportBtn.addEventListener('click', function () { exportCSV('all'); });
    el.addPastFastBtn.addEventListener('click', function () { openPastFastModal(null); });
    el.historySubtabs.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchHistoryTab(this.getAttribute('data-tab'));
      });
    });
    el.addWeightBtn.addEventListener('click', function () { openWeightModal(null); });
    el.weightRangeTabs.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        weightRange = this.getAttribute('data-range') || '30d';
        renderWeight();
      });
    });
    el.weightForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var val = Number(el.weightValueInput.value);
      if (!isFinite(val) || val <= 0) return;
      var unit = state.settings.weightUnit === 'lb' ? 'lb' : 'kg';
      var kg = unit === 'lb' ? Storage.lbToKg(val) : Math.round(val * 100) / 100;
      var dateKey = el.weightDateInput.value || Storage.toDateKey(Date.now());
      var notes = el.weightNotesInput.value.trim();
      var existingId = el.weightId.value;
      if (!Array.isArray(state.weights)) state.weights = [];

      if (existingId) {
        for (var i = 0; i < state.weights.length; i++) {
          if (state.weights[i].id === existingId) {
            state.weights[i].weightKg = kg;
            state.weights[i].dateKey = dateKey;
            state.weights[i].notes = notes;
            break;
          }
        }
        showToast('Weigh-in updated');
      } else {
        state.weights.push({
          id: Storage.generateId('wt'),
          dateKey: dateKey,
          timestampMs: Date.now(),
          weightKg: kg,
          notes: notes
        });
        showToast('Logged ' + Storage.formatWeight(kg, unit));
      }
      persist();
      closeModal(el.weightModal);
      Platform.haptic(10);
      renderWeight();
    });

    // Settings
    el.settingCustomHours.addEventListener('change', function () {
      var h = Number(this.value);
      if (!isFinite(h) || h < 1) h = 1;
      if (h > 168) h = 168;
      h = Math.round(h * 2) / 2;
      state.settings.customFastHours = h;
      this.value = h;
      if (state.activeFast && state.activeFast.protocolId === 'custom') {
        var proto = Protocols.getProtocol('custom', h);
        state.activeFast.targetHours = h;
        state.activeFast.protocolLabel = proto.label;
        syncNativeAlarms();
      }
      persist();
      renderProtocols();
      renderTimer();
    });

    el.settingTimerDisplay.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.settings.timerDisplay = this.getAttribute('data-value');
        persist();
        renderSegmentedActive(el.settingTimerDisplay, state.settings.timerDisplay);
        renderTimer();
      });
    });

    el.settingTheme.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.settings.theme = this.getAttribute('data-value');
        persist();
        applyTheme();
      });
    });

    el.settingCalGoal.addEventListener('change', function () {
      var val = this.value === '' ? null : Math.max(0, Math.round(Number(this.value)));
      state.settings.calorieGoal = val && val > 0 ? val : null;
      persist();
      renderMeals();
    });

    el.settingProGoal.addEventListener('change', function () {
      var val = this.value === '' ? null : Math.max(0, Math.round(Number(this.value)));
      state.settings.proteinGoal = val && val > 0 ? val : null;
      persist();
      renderMeals();
    });

    // Water settings
    el.settingWaterUnit.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.settings.waterUnit = this.getAttribute('data-value') === 'oz' ? 'oz' : 'ml';
        persist();
        renderSettings();
        renderWater();
      });
    });
    el.settingWaterGoal.addEventListener('change', function () {
      var val = Number(this.value);
      if (!isFinite(val) || val <= 0) val = state.settings.waterUnit === 'oz' ? 85 : 2500;
      state.settings.waterGoalMl = state.settings.waterUnit === 'oz' ? Storage.ozToMl(val) : Math.round(val);
      persist();
      syncNativeAlarms();
      renderSettings();
      renderWater();
    });

    // Weight settings
    el.settingWeightUnit.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.settings.weightUnit = this.getAttribute('data-value') === 'lb' ? 'lb' : 'kg';
        persist();
        renderSettings();
        renderWeight();
      });
    });
    el.settingWeightGoal.addEventListener('change', function () {
      var raw = this.value.trim();
      if (raw === '') {
        state.settings.weightGoalKg = null;
      } else {
        var val = Number(raw);
        if (!isFinite(val) || val <= 0) state.settings.weightGoalKg = null;
        else state.settings.weightGoalKg = state.settings.weightUnit === 'lb' ? Storage.lbToKg(val) : Math.round(val * 100) / 100;
      }
      persist();
      renderSettings();
      renderWeight();
    });

    // AI Scanner settings
    el.settingAiProvider.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var provider = this.getAttribute('data-value') === 'openai' ? 'openai' : 'gemini';
        state.ai.provider = provider;
        state.ai.model = 'auto';
        state.ai.resolvedModel = '';
        state.ai.availableModels = [];
        persist();
        renderAISettings();
        if (state.ai.apiKey) refreshAIModels(true);
      });
    });
    el.settingAiKey.addEventListener('change', function () {
      state.ai.apiKey = this.value.trim();
      state.ai.resolvedModel = '';
      state.ai.availableModels = [];
      persist();
      renderAISettings();
      if (state.ai.apiKey) refreshAIModels(true);
    });
    el.settingAiModel.addEventListener('change', function () {
      state.ai.model = this.value || 'auto';
      persist();
      renderAISettings();
    });
    el.refreshAiModelsBtn.addEventListener('click', function () {
      refreshAIModels(false);
    });
    el.toggleAiKeyBtn.addEventListener('click', function () {
      var isHidden = el.settingAiKey.type === 'password';
      el.settingAiKey.type = isHidden ? 'text' : 'password';
      this.textContent = isHidden ? 'Hide' : 'Show';
    });

    // Notification settings
    el.settingNotifEnabled.addEventListener('change', function () {
      var wantsOn = this.checked;
      if (!wantsOn) {
        state.notifications.enabled = false;
        persist();
        syncNativeAlarms();
        renderNotificationSettings();
        showToast('Fast reminders turned off');
        return;
      }
      Platform.requestNotificationPermission().then(function (perm) {
        if (perm === 'granted') {
          state.notifications.enabled = true;
          persist();
          syncNativeAlarms();
          renderNotificationSettings();
          showToast('Fast reminders enabled');
        } else {
          state.notifications.enabled = false;
          el.settingNotifEnabled.checked = false;
          persist();
          renderNotificationSettings();
          showToast(perm === 'unsupported'
            ? 'Notifications not supported here'
            : 'Allow notifications in browser settings');
        }
      });
    });
    el.settingNotifFastStart.addEventListener('change', function () {
      state.notifications.notifyFastStart = this.checked;
      persist();
      syncNativeAlarms();
    });
    el.settingNotifFastEnd.addEventListener('change', function () {
      state.notifications.notifyFastEnd = this.checked;
      persist();
      syncNativeAlarms();
    });
    el.settingNotifStages.addEventListener('change', function () {
      state.notifications.notifyStages = this.checked;
      persist();
      syncNativeAlarms();
    });
    el.settingNotifMeals.addEventListener('change', function () {
      state.notifications.notifyMeals = this.checked;
      persist();
      syncNativeAlarms();
    });
    el.settingNotifMealTime.addEventListener('change', function () {
      if (this.value) {
        state.notifications.mealReminderTimeHHMM = this.value;
        persist();
        syncNativeAlarms();
      }
    });
    el.settingNotifWater.addEventListener('change', function () {
      state.notifications.notifyWater = this.checked;
      persist();
      syncNativeAlarms();
    });
    el.settingNotifWaterInterval.addEventListener('change', function () {
      state.notifications.waterIntervalHours = Number(this.value) || 2;
      persist();
      syncNativeAlarms();
    });
    el.settingNotifBeforeStart.addEventListener('change', function () {
      state.notifications.beforeStartMin = Number(this.value) || 0;
      persist();
      syncNativeAlarms();
    });
    el.settingNotifBeforeEnd.addEventListener('change', function () {
      state.notifications.beforeEndMin = Number(this.value) || 0;
      persist();
      syncNativeAlarms();
    });
    el.testNotifBtn.addEventListener('click', function () {
      Platform.requestNotificationPermission().then(function (perm) {
        if (perm !== 'granted') {
          renderNotificationSettings();
          showToast(perm === 'unsupported'
            ? 'Notifications not supported in this browser'
            : 'Please allow notifications first');
          return;
        }
        Platform.showNotification(
          'Still — Test alert',
          'Alerts for fast start, goal achieved, stages, and meal tracking are ready.',
          'still-test',
          'timer'
        ).then(function (ok) {
          showToast(ok ? 'Test notification sent' : 'Could not show notification');
        });
      });
    });

    el.exportAllCsvBtn.addEventListener('click', function () { exportCSV('all'); });
    el.exportMealsCsvBtn.addEventListener('click', function () { exportCSV('meals'); });
    el.exportFastsCsvBtn.addEventListener('click', function () { exportCSV('fasts'); });
    el.exportWaterCsvBtn.addEventListener('click', function () { exportCSV('water'); });
    el.exportWeightCsvBtn.addEventListener('click', function () { exportCSV('weight'); });
    el.exportJsonBtn.addEventListener('click', exportJSON);
    el.importJsonBtn.addEventListener('click', function () { el.importJsonInput.click(); });
    el.importJsonInput.addEventListener('change', function () {
      handleJSONImport(this.files && this.files[0]);
      this.value = '';
    });

    el.clearDataBtn.addEventListener('click', function () {
      askConfirm(
        'Clear all local data?',
        'This permanently removes all logged meals, fasting history, and settings from this device.',
        'Clear all',
        function () {
          state = Storage.clearState();
          persist();
          applyTheme();
          renderProtocols();
          renderTimer();
          renderMeals();
          renderHistory();
          renderSettings();
          showToast('All data cleared');
        }
      );
    });

    el.installPwaBtn.addEventListener('click', function () {
      Platform.promptInstall().then(function (accepted) {
        if (accepted) showToast('Still installed');
      });
    });

    // Meal form submit
    el.mealForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var name = el.mealName.value.trim();
      if (!name) return;

      var calRaw = el.mealCalories.value.trim();
      var proRaw = el.mealProtein.value.trim();
      var calories = calRaw === '' ? null : Math.max(0, Math.round(Number(calRaw)));
      var protein = proRaw === '' ? null : Math.max(0, Math.round(Number(proRaw) * 10) / 10);
      var dateKey = el.mealDate.value || selectedMealDate;
      var timeHHMM = el.mealTime.value || Storage.toTimeHHMM(Date.now());
      var notes = el.mealNotes.value.trim();
      var existingId = el.mealId.value;

      if (existingId) {
        for (var i = 0; i < state.meals.length; i++) {
          if (state.meals[i].id === existingId) {
            state.meals[i].name = name;
            state.meals[i].calories = calories;
            state.meals[i].protein = protein;
            state.meals[i].dateKey = dateKey;
            state.meals[i].timeHHMM = timeHHMM;
            state.meals[i].notes = notes;
            break;
          }
        }
        showToast('Meal updated');
      } else {
        state.meals.push({
          id: Storage.generateId('meal'),
          dateKey: dateKey,
          timeHHMM: timeHHMM,
          timestampMs: Date.now(),
          name: name,
          calories: calories,
          protein: protein,
          notes: notes
        });
        showToast('Meal logged');
      }

      selectedMealDate = dateKey;
      persist();
      closeModal(el.mealModal);
      Platform.haptic(10);
      renderMeals();
      renderQuickStats();
    });

    // Start fast modal
    el.startFastProtocol.addEventListener('change', updateStartFastPreview);
    el.startFastInput.addEventListener('input', updateStartFastPreview);
    el.startOffsetRow.querySelectorAll('.offset-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var offsetMin = Number(this.getAttribute('data-offset-min')) || 0;
        var targetMs = Date.now() + offsetMin * 60000;
        el.startFastInput.value = Storage.toLocalDateTimeInput(targetMs);
        updateStartFastPreview();
      });
    });
    el.startFastForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var startMs = Storage.fromLocalDateTimeInput(el.startFastInput.value);
      if (!startMs) return;
      if (startMs > Date.now() + 60000) {
        showToast('For a future time, use Auto-start Schedule');
        return;
      }
      var chosenProto = el.startFastProtocol.value || state.settings.protocolId;
      closeModal(el.startFastModal);
      startFast(Math.min(startMs, Date.now()), chosenProto);
    });

    // Schedule modal
    el.scheduleEnabled.addEventListener('change', updateSchedulePreview);
    el.scheduleTimeInput.addEventListener('input', updateSchedulePreview);
    el.scheduleDays.querySelectorAll('.day-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        this.classList.toggle('active');
        updateSchedulePreview();
      });
    });
    el.scheduleForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var enabled = el.scheduleEnabled.checked;
      var timeHHMM = el.scheduleTimeInput.value || '20:00';
      var days = getSelectedScheduleDays();
      if (enabled && days.length === 0) {
        showToast('Select at least one day');
        return;
      }
      state.schedule = {
        enabled: enabled,
        startTimeHHMM: timeHHMM,
        days: days.length > 0 ? days : [0, 1, 2, 3, 4, 5, 6],
        armedAfterMs: Date.now(),
        lastTriggeredDateKey: null
      };
      persist();
      closeModal(el.scheduleModal);
      lastTimerLayoutKey = '';
      syncNativeAlarms();
      renderScheduleStatus();
      renderTimer();
      if (enabled) {
        var nextMs = Storage.getNextScheduledStartMs(state.schedule, Date.now());
        showToast(nextMs ? 'Scheduled for ' + Storage.formatDisplayDateTime(nextMs) : 'Schedule saved');
      } else {
        showToast('Auto-start schedule turned off');
      }
    });

    // Log / edit past fast modal
    el.pastFastProtocol.addEventListener('change', updatePastFastPreview);
    el.pastFastStart.addEventListener('input', updatePastFastPreview);
    el.pastFastEnd.addEventListener('input', updatePastFastPreview);
    el.pastFastForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var startMs = Storage.fromLocalDateTimeInput(el.pastFastStart.value);
      var endMs = Storage.fromLocalDateTimeInput(el.pastFastEnd.value);
      if (!startMs || !endMs) return;
      if (endMs <= startMs) {
        showToast('End time must be after start time');
        return;
      }
      if (endMs > Date.now() + 60000) {
        showToast('End time cannot be in the future');
        return;
      }
      var proto = Protocols.getProtocol(el.pastFastProtocol.value || state.settings.protocolId, state.settings.customFastHours);
      var durMs = endMs - startMs;
      var goalMet = durMs >= proto.fastHours * 3600000;
      var existingId = el.pastFastId.value;
      var notes = el.pastFastNotes.value.trim();

      if (existingId) {
        for (var i = 0; i < state.fasts.length; i++) {
          if (state.fasts[i].id === existingId) {
            state.fasts[i].startMs = startMs;
            state.fasts[i].endMs = endMs;
            state.fasts[i].targetHours = proto.fastHours;
            state.fasts[i].protocolId = proto.id;
            state.fasts[i].protocolLabel = proto.label;
            state.fasts[i].goalMet = goalMet;
            state.fasts[i].notes = notes;
            break;
          }
        }
        showToast('Past fast updated');
      } else {
        state.fasts.push({
          id: Storage.generateId('fast'),
          startMs: startMs,
          endMs: endMs,
          targetHours: proto.fastHours,
          protocolId: proto.id,
          protocolLabel: proto.label,
          goalMet: goalMet,
          notes: notes
        });
        showToast('Past fast added (' + Storage.formatDurationShort(durMs) + ')');
      }

      persist();
      closeModal(el.pastFastModal);
      renderHistory();
      renderQuickStats();
    });

    // Adjust start time submit
    el.fastTimeForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!state.activeFast) return;
      var ms = Storage.fromLocalDateTimeInput(el.fastStartInput.value);
      if (!ms) return;
      if (ms > Date.now()) {
        showToast('Start time cannot be in the future');
        return;
      }
      state.activeFast.startMs = ms;
      persist();
      syncNativeAlarms();
      closeModal(el.fastTimeModal);
      renderTimer();
      showToast('Start time updated');
    });

    // End fast submit
    el.endFastForm.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!state.activeFast) return;
      var endMs = Storage.fromLocalDateTimeInput(el.fastEndInput.value);
      if (!endMs || endMs < state.activeFast.startMs) {
        showToast('End time must be after start time');
        return;
      }
      var durMs = endMs - state.activeFast.startMs;
      var goalMet = durMs >= state.activeFast.targetHours * 3600000;
      state.fasts.push({
        id: state.activeFast.id,
        startMs: state.activeFast.startMs,
        endMs: endMs,
        targetHours: state.activeFast.targetHours,
        protocolId: state.activeFast.protocolId,
        protocolLabel: state.activeFast.protocolLabel,
        goalMet: goalMet,
        notes: el.fastEndNotes.value.trim()
      });
      state.lastFastEndMs = endMs;
      state.activeFast = null;
      persist();
      lastTimerLayoutKey = '';
      syncNativeAlarms();
      closeModal(el.endFastModal);
      Platform.haptic(25);
      renderProtocols();
      renderTimer();
      renderHistory();
      showToast(goalMet ? 'Goal reached! Fast saved.' : 'Fast saved (' + Storage.formatDurationShort(durMs) + ')');
    });

    el.discardFastBtn.addEventListener('click', function () {
      state.activeFast = null;
      persist();
      lastTimerLayoutKey = '';
      syncNativeAlarms();
      closeModal(el.endFastModal);
      renderProtocols();
      renderTimer();
      showToast('Fast discarded');
    });

    // Custom protocol modal
    el.customHoursInput.addEventListener('input', updateCustomHoursPreview);
    el.customProtocolForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var h = Number(el.customHoursInput.value);
      if (!isFinite(h) || h < 1 || h > 168) {
        showToast('Enter 1 to 168 hours');
        return;
      }
      state.settings.customFastHours = Math.round(h * 2) / 2;
      closeModal(el.customProtocolModal);
      selectProtocol('custom');
    });

    // Confirm modal
    el.confirmModalOk.addEventListener('click', function () {
      var cb = confirmCallback;
      confirmCallback = null;
      closeModal(el.confirmModal);
      if (cb) cb();
    });

    // Modal close buttons & backdrop click
    document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeModal(document.getElementById(this.getAttribute('data-close-modal')));
      });
    });
    document.querySelectorAll('.modal-backdrop').forEach(function (backdrop) {
      backdrop.addEventListener('click', function (event) {
        if (event.target === backdrop) closeModal(backdrop);
      });
    });

    // Keyboard escape closes modal
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeAnyOpenModal();
    });

    // Toast action
    el.toastAction.addEventListener('click', function () {
      var handler = toastActionHandler;
      toastActionHandler = null;
      el.toast.classList.remove('show');
      if (handler) handler();
    });

    // Listen to OS color scheme changes when theme is set to system
    if (global.matchMedia) {
      var mq = global.matchMedia('(prefers-color-scheme: dark)');
      var onChange = function () {
        if (state.settings.theme === 'system') applyTheme();
      };
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', onChange);
      else if (typeof mq.addListener === 'function') mq.addListener(onChange);
    }

    // Resume live timer accurately when returning from background/sleep
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        checkScheduledAutoStart();
        checkDueNotifications();
        if (activeView === 'timer') renderTimer();
        if (activeView === 'stages') renderStages();
      }
    });
    Platform.bindAppResume(function () {
      checkScheduledAutoStart();
      checkDueNotifications();
      if (activeView === 'stages') renderStages();
      else renderTimer();
    });
  }

  function startLoop() {
    clearInterval(timerInterval);
    timerInterval = setInterval(function () {
      checkScheduledAutoStart();
      checkDueNotifications();
      if (activeView === 'timer') renderTimer();
      else if (activeView === 'stages') renderStages();
    }, 1000);
  }

  function init() {
    cacheElements();
    applyTheme();
    bindEvents();
    checkScheduledAutoStart();
    checkDueNotifications();
    syncNativeAlarms();
    renderProtocols();
    renderTimer();
    renderMeals();
    renderHistory();
    renderSettings();
    startLoop();

    Platform.setupInstallPrompt(function (canInstall) {
      el.installPwaRow.hidden = !canInstall;
    });

    Platform.registerServiceWorker(function (statusText) {
      el.infoOffline.textContent = statusText;
    });

    Platform.bindBackButton(function () {
      if (closeAnyOpenModal()) return true;
      if (activeView !== 'timer') {
        switchView('timer');
        return true;
      }
      return false;
    });

    Platform.bindNotificationTap(function (view) {
      if (['timer', 'meals', 'stages', 'history', 'settings'].indexOf(view) !== -1) {
        switchView(view);
      }
    });

    // Route notification taps from Service Worker to the right view
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', function (event) {
        var msg = event && event.data;
        if (msg && msg.type === 'navigate' && msg.view) {
          if (['timer', 'meals', 'stages', 'history', 'settings'].indexOf(msg.view) !== -1) {
            switchView(msg.view);
          }
        }
      });
    }

    // Handle initial hash deep link (e.g. ./index.html#meals from notification tap)
    var hashView = String(global.location.hash || '').replace(/^#/, '');
    if (['timer', 'meals', 'stages', 'history', 'settings'].indexOf(hashView) !== -1) {
      switchView(hashView);
    }
  }

  Platform.onReady(init);
})(window);
