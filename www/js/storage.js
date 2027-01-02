/**
 * localStorage persistence, date utilities, and RFC 4180 CSV export builders.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'still_fasting_tracker_v1';
  var SCHEMA_VERSION = 1;

  function defaultState() {
    return {
      version: SCHEMA_VERSION,
      settings: {
        protocolId: '16:8',
        customFastHours: 16,
        timerDisplay: 'remaining', // 'remaining' | 'elapsed'
        theme: 'system', // 'system' | 'light' | 'dark'
        calorieGoal: null,
        proteinGoal: null,
        waterGoalMl: 2500,
        waterUnit: 'ml', // 'ml' | 'oz'
        weightUnit: 'kg', // 'kg' | 'lb'
        weightGoalKg: null
      },
      schedule: {
        enabled: false,
        startTimeHHMM: '20:00',
        days: [0, 1, 2, 3, 4, 5, 6], // 0=Sun..6=Sat
        armedAfterMs: null,
        lastTriggeredDateKey: null
      },
      ai: {
        provider: 'gemini', // 'gemini' | 'openai'
        model: 'auto',      // 'auto' | specific model ID
        resolvedModel: '',  // cached best-available model ID
        availableModels: [],
        apiKey: ''
      },
      notifications: {
        enabled: false,
        notifyFastStart: true,
        notifyFastEnd: true,
        notifyStages: true,
        notifyMeals: true,
        mealReminderTimeHHMM: '13:00',
        notifyWater: true,
        waterIntervalHours: 2, // 1, 2, 3, 4
        beforeStartMin: 15, // 0, 15, 30, 60 (0 = only at start)
        beforeEndMin: 0,    // 0, 15, 30, 60 (0 = only at end)
        sentKeys: []        // recent notification IDs to prevent duplicates
      },
      vacation: {
        enabled: false,
        startedDateKey: null, // 'YYYY-MM-DD' when current vacation started
        days: []              // sorted unique 'YYYY-MM-DD' date keys covered by vacation
      },
      activeFast: null, // { id, startMs, targetHours, protocolId, protocolLabel }
      lastFastEndMs: null, // for showing current eating window timer
      fasts: [], // completed fasts: { id, startMs, endMs, targetHours, protocolId, protocolLabel, goalMet, notes }
      meals: [], // { id, dateKey, timeHHMM, timestampMs, name, calories, protein, notes }
      water: [], // { id, dateKey, timeHHMM, timestampMs, amountMl }
      weights: [] // { id, dateKey, timestampMs, weightKg, notes }
    };
  }

  function normalizeWeightList(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (w) {
      return w && typeof w.dateKey === 'string' && typeof w.weightKg === 'number' && isFinite(w.weightKg) && w.weightKg > 0;
    });
  }

  var LB_PER_KG = 2.20462;

  function kgToLb(kg) {
    return Math.round(Number(kg) * LB_PER_KG * 10) / 10;
  }

  function lbToKg(lb) {
    return Math.round((Number(lb) / LB_PER_KG) * 100) / 100;
  }

  function formatWeight(weightKg, unit) {
    var kg = Number(weightKg);
    if (!isFinite(kg) || kg <= 0) return '—';
    if (unit === 'lb') {
      return kgToLb(kg).toFixed(1) + ' lb';
    }
    return (Math.round(kg * 10) / 10).toFixed(1) + ' kg';
  }

  function formatWeightDelta(deltaKg, unit) {
    var d = Number(deltaKg);
    if (!isFinite(d)) return '—';
    var val = unit === 'lb' ? (d * LB_PER_KG) : d;
    var rounded = Math.round(val * 10) / 10;
    if (Math.abs(rounded) < 0.05) return '0.0 ' + (unit === 'lb' ? 'lb' : 'kg');
    return (rounded > 0 ? '+' : '−') + Math.abs(rounded).toFixed(1) + ' ' + (unit === 'lb' ? 'lb' : 'kg');
  }

  function normalizeWaterList(raw) {
    if (!Array.isArray(raw)) return [];
    return raw.filter(function (w) {
      return w && typeof w.dateKey === 'string' && typeof w.amountMl === 'number' && isFinite(w.amountMl) && w.amountMl > 0;
    });
  }

  function normalizeSettings(raw) {
    var base = defaultState().settings;
    var merged = Object.assign({}, base, raw || {});
    merged.waterUnit = merged.waterUnit === 'oz' ? 'oz' : 'ml';
    var wg = Number(merged.waterGoalMl);
    merged.waterGoalMl = isFinite(wg) && wg > 0 ? Math.round(wg) : base.waterGoalMl;
    merged.weightUnit = merged.weightUnit === 'lb' ? 'lb' : 'kg';
    var wGoal = Number(merged.weightGoalKg);
    merged.weightGoalKg = isFinite(wGoal) && wGoal > 0 ? Math.round(wGoal * 100) / 100 : null;
    return merged;
  }

  var ML_PER_OZ = 29.5735;

  function mlToOz(ml) {
    return Math.round((Number(ml) / ML_PER_OZ) * 10) / 10;
  }

  function ozToMl(oz) {
    return Math.round(Number(oz) * ML_PER_OZ);
  }

  function formatWaterAmount(amountMl, unit) {
    var ml = Math.max(0, Number(amountMl) || 0);
    if (unit === 'oz') {
      var oz = mlToOz(ml);
      return String(oz) + ' oz';
    }
    return Math.round(ml).toLocaleString() + ' ml';
  }

  function normalizeSchedule(raw) {
    var base = defaultState().schedule;
    if (!raw || typeof raw !== 'object') return base;
    var time = typeof raw.startTimeHHMM === 'string' && /^\d{2}:\d{2}$/.test(raw.startTimeHHMM)
      ? raw.startTimeHHMM
      : base.startTimeHHMM;
    var days = Array.isArray(raw.days)
      ? raw.days.filter(function (d) { return typeof d === 'number' && d >= 0 && d <= 6; })
      : base.days;
    return {
      enabled: Boolean(raw.enabled),
      startTimeHHMM: time,
      days: days,
      armedAfterMs: typeof raw.armedAfterMs === 'number' ? raw.armedAfterMs : null,
      lastTriggeredDateKey: typeof raw.lastTriggeredDateKey === 'string' ? raw.lastTriggeredDateKey : null
    };
  }

  function normalizeAI(raw) {
    var base = defaultState().ai;
    if (!raw || typeof raw !== 'object') return base;
    var provider = raw.provider === 'openai' ? 'openai' : 'gemini';
    var model = typeof raw.model === 'string' && raw.model.trim() ? raw.model.trim() : 'auto';
    var availableModels = Array.isArray(raw.availableModels)
      ? raw.availableModels.filter(function (m) { return typeof m === 'string' && m.trim(); }).slice(0, 20)
      : [];
    return {
      provider: provider,
      model: model,
      resolvedModel: typeof raw.resolvedModel === 'string' ? raw.resolvedModel.trim() : '',
      availableModels: availableModels,
      apiKey: typeof raw.apiKey === 'string' ? raw.apiKey.trim() : ''
    };
  }

  function normalizeNotifications(raw) {
    var base = defaultState().notifications;
    if (!raw || typeof raw !== 'object') return base;
    var validLead = [0, 15, 30, 60];
    var beforeStart = validLead.indexOf(Number(raw.beforeStartMin)) !== -1 ? Number(raw.beforeStartMin) : base.beforeStartMin;
    var beforeEnd = validLead.indexOf(Number(raw.beforeEndMin)) !== -1 ? Number(raw.beforeEndMin) : base.beforeEndMin;
    var mealTime = typeof raw.mealReminderTimeHHMM === 'string' && /^\d{2}:\d{2}$/.test(raw.mealReminderTimeHHMM)
      ? raw.mealReminderTimeHHMM
      : base.mealReminderTimeHHMM;
    var validWaterHours = [1, 2, 3, 4];
    var waterHours = validWaterHours.indexOf(Number(raw.waterIntervalHours)) !== -1
      ? Number(raw.waterIntervalHours)
      : base.waterIntervalHours;
    var sentKeys = Array.isArray(raw.sentKeys)
      ? raw.sentKeys.filter(function (k) { return typeof k === 'string'; }).slice(-60)
      : [];
    return {
      enabled: Boolean(raw.enabled),
      notifyFastStart: raw.notifyFastStart !== false,
      notifyFastEnd: raw.notifyFastEnd !== false,
      notifyStages: raw.notifyStages !== false,
      notifyMeals: raw.notifyMeals !== false,
      mealReminderTimeHHMM: mealTime,
      notifyWater: raw.notifyWater !== false,
      waterIntervalHours: waterHours,
      beforeStartMin: beforeStart,
      beforeEndMin: beforeEnd,
      sentKeys: sentKeys
    };
  }

  function isValidDateKey(key) {
    return typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key);
  }

  function normalizeVacation(raw) {
    var base = defaultState().vacation;
    if (!raw || typeof raw !== 'object') return base;
    var enabled = Boolean(raw.enabled);
    var startedDateKey = isValidDateKey(raw.startedDateKey) ? raw.startedDateKey : null;
    if (enabled && !startedDateKey) {
      startedDateKey = toDateKey(Date.now());
    }
    var seen = {};
    var days = [];
    if (Array.isArray(raw.days)) {
      for (var i = 0; i < raw.days.length; i++) {
        var k = raw.days[i];
        if (isValidDateKey(k) && !seen[k]) {
          seen[k] = true;
          days.push(k);
        }
      }
    }
    days.sort();
    return {
      enabled: enabled,
      startedDateKey: enabled ? startedDateKey : null,
      days: days
    };
  }

  function expandDateRange(startKey, endKey) {
    var result = [];
    if (!isValidDateKey(startKey) || !isValidDateKey(endKey) || startKey > endKey) {
      return result;
    }
    var cursor = startKey;
    var guard = 0;
    while (cursor <= endKey && guard < 3660) {
      result.push(cursor);
      cursor = shiftDateKey(cursor, 1);
      guard++;
    }
    return result;
  }

  function getVacationDayMap(vacation, todayKey) {
    var map = {};
    if (!vacation || typeof vacation !== 'object') return map;
    if (Array.isArray(vacation.days)) {
      for (var i = 0; i < vacation.days.length; i++) {
        if (isValidDateKey(vacation.days[i])) {
          map[vacation.days[i]] = true;
        }
      }
    }
    if (vacation.enabled && isValidDateKey(vacation.startedDateKey)) {
      var endKey = isValidDateKey(todayKey) ? todayKey : toDateKey(Date.now());
      var activeRange = expandDateRange(vacation.startedDateKey, endKey);
      for (var j = 0; j < activeRange.length; j++) {
        map[activeRange[j]] = true;
      }
    }
    return map;
  }

  function sanitizeForBackup(state) {
    var copy = JSON.parse(JSON.stringify(state));
    if (copy.ai) {
      copy.ai.apiKey = '';
    }
    return copy;
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return defaultState();
      var base = defaultState();
      return {
        version: SCHEMA_VERSION,
        settings: normalizeSettings(parsed.settings),
        schedule: normalizeSchedule(parsed.schedule),
        ai: normalizeAI(parsed.ai),
        notifications: normalizeNotifications(parsed.notifications),
        vacation: normalizeVacation(parsed.vacation),
        activeFast: parsed.activeFast && typeof parsed.activeFast.startMs === 'number' ? parsed.activeFast : null,
        lastFastEndMs: typeof parsed.lastFastEndMs === 'number' ? parsed.lastFastEndMs : null,
        fasts: Array.isArray(parsed.fasts) ? parsed.fasts : [],
        meals: Array.isArray(parsed.meals) ? parsed.meals : [],
        water: normalizeWaterList(parsed.water),
        weights: normalizeWeightList(parsed.weights)
      };
    } catch (err) {
      return defaultState();
    }
  }

  function saveState(state) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      return false;
    }
  }

  function clearState() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // Ignore
    }
    return defaultState();
  }

  function generateId(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  // Date helpers using local timezone (important for daily meal logging)
  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toDateKey(dateOrMs) {
    var d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDateKey(key) {
    var parts = String(key || '').split('-');
    if (parts.length !== 3) return new Date();
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12, 0, 0, 0);
  }

  function shiftDateKey(key, deltaDays) {
    var d = parseDateKey(key);
    d.setDate(d.getDate() + deltaDays);
    return toDateKey(d);
  }

  function toTimeHHMM(dateOrMs) {
    var d = dateOrMs instanceof Date ? dateOrMs : new Date(dateOrMs);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function toLocalDateTimeInput(ms) {
    var d = new Date(ms);
    return (
      d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes())
    );
  }

  function fromLocalDateTimeInput(value) {
    if (!value) return null;
    var parsed = new Date(value).getTime();
    return isFinite(parsed) ? parsed : null;
  }

  function formatDisplayDateTime(ms) {
    var d = new Date(ms);
    var todayKey = toDateKey(Date.now());
    var key = toDateKey(ms);
    var timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (key === todayKey) return 'Today, ' + timeStr;
    if (key === shiftDateKey(todayKey, -1)) return 'Yesterday, ' + timeStr;
    if (key === shiftDateKey(todayKey, 1)) return 'Tomorrow, ' + timeStr;
    return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + timeStr;
  }

  function formatDurationShort(ms) {
    var totalMinutes = Math.max(0, Math.round(ms / 60000));
    var h = Math.floor(totalMinutes / 60);
    var m = totalMinutes % 60;
    if (h === 0) return m + 'm';
    if (m === 0) return h + 'h';
    return h + 'h ' + m + 'm';
  }

  function formatClockHMS(ms) {
    var totalSeconds = Math.max(0, Math.floor(ms / 1000));
    var h = Math.floor(totalSeconds / 3600);
    var m = Math.floor((totalSeconds % 3600) / 60);
    var s = totalSeconds % 60;
    return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
  }

  // RFC 4180 CSV escaping with UTF-8 BOM for Excel compatibility
  function csvCell(value) {
    if (value === null || value === undefined) return '';
    var str = String(value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function buildCSV(headers, rows) {
    var lines = [headers.map(csvCell).join(',')];
    for (var i = 0; i < rows.length; i++) {
      lines.push(rows[i].map(csvCell).join(','));
    }
    return '\uFEFF' + lines.join('\r\n');
  }

  function buildCombinedCSV(state) {
    var headers = [
      'record_type',
      'date',
      'start_or_time',
      'end_time',
      'protocol',
      'target_hours',
      'actual_hours',
      'goal_met',
      'food_name',
      'calories_kcal',
      'protein_g',
      'water_ml',
      'weight_kg',
      'notes'
    ];
    var rows = [];

    var sortedFasts = state.fasts.slice().sort(function (a, b) {
      return a.startMs - b.startMs;
    });
    for (var i = 0; i < sortedFasts.length; i++) {
      var f = sortedFasts[i];
      var actualH = Math.max(0, (f.endMs - f.startMs) / 3600000).toFixed(2);
      rows.push([
        'fast',
        toDateKey(f.startMs),
        new Date(f.startMs).toISOString(),
        new Date(f.endMs).toISOString(),
        f.protocolLabel || f.protocolId || '',
        f.targetHours != null ? f.targetHours : '',
        actualH,
        f.goalMet ? 'yes' : 'no',
        '',
        '',
        '',
        '',
        '',
        f.notes || ''
      ]);
    }

    var sortedMeals = state.meals.slice().sort(function (a, b) {
      if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1;
      return String(a.timeHHMM || '').localeCompare(String(b.timeHHMM || ''));
    });
    for (var j = 0; j < sortedMeals.length; j++) {
      var m = sortedMeals[j];
      rows.push([
        'meal',
        m.dateKey || '',
        m.timeHHMM || '',
        '',
        '',
        '',
        '',
        '',
        m.name || '',
        m.calories != null && m.calories !== '' ? m.calories : '',
        m.protein != null && m.protein !== '' ? m.protein : '',
        '',
        '',
        m.notes || ''
      ]);
    }

    var sortedWater = (Array.isArray(state.water) ? state.water : []).slice().sort(function (a, b) {
      if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1;
      return String(a.timeHHMM || '').localeCompare(String(b.timeHHMM || ''));
    });
    for (var k = 0; k < sortedWater.length; k++) {
      var w = sortedWater[k];
      rows.push([
        'water',
        w.dateKey || '',
        w.timeHHMM || '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        Math.round(w.amountMl),
        '',
        ''
      ]);
    }

    var sortedWeights = (Array.isArray(state.weights) ? state.weights : []).slice().sort(function (a, b) {
      if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1;
      return (a.timestampMs || 0) - (b.timestampMs || 0);
    });
    for (var q = 0; q < sortedWeights.length; q++) {
      var wt = sortedWeights[q];
      rows.push([
        'weight',
        wt.dateKey || '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        Number(wt.weightKg).toFixed(2),
        wt.notes || ''
      ]);
    }

    return buildCSV(headers, rows);
  }

  function buildWeightsCSV(state) {
    var headers = ['date', 'weight_kg', 'weight_lb', 'notes'];
    var sorted = (Array.isArray(state.weights) ? state.weights : []).slice().sort(function (a, b) {
      if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1;
      return (a.timestampMs || 0) - (b.timestampMs || 0);
    });
    var rows = sorted.map(function (wt) {
      return [
        wt.dateKey || '',
        Number(wt.weightKg).toFixed(2),
        kgToLb(wt.weightKg).toFixed(1),
        wt.notes || ''
      ];
    });
    return buildCSV(headers, rows);
  }

  function buildWaterCSV(state) {
    var headers = ['date', 'time', 'amount_ml'];
    var sorted = (Array.isArray(state.water) ? state.water : []).slice().sort(function (a, b) {
      if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1;
      return String(a.timeHHMM || '').localeCompare(String(b.timeHHMM || ''));
    });
    var rows = sorted.map(function (w) {
      return [w.dateKey || '', w.timeHHMM || '', Math.round(w.amountMl)];
    });
    return buildCSV(headers, rows);
  }

  function buildMealsCSV(state) {
    var headers = ['date', 'time', 'food_name', 'calories_kcal', 'protein_g', 'notes'];
    var sorted = state.meals.slice().sort(function (a, b) {
      if (a.dateKey !== b.dateKey) return a.dateKey < b.dateKey ? -1 : 1;
      return String(a.timeHHMM || '').localeCompare(String(b.timeHHMM || ''));
    });
    var rows = sorted.map(function (m) {
      return [
        m.dateKey || '',
        m.timeHHMM || '',
        m.name || '',
        m.calories != null && m.calories !== '' ? m.calories : '',
        m.protein != null && m.protein !== '' ? m.protein : '',
        m.notes || ''
      ];
    });
    return buildCSV(headers, rows);
  }

  function buildFastsCSV(state) {
    var headers = ['date', 'protocol', 'start_time', 'end_time', 'target_hours', 'actual_hours', 'goal_met', 'notes'];
    var sorted = state.fasts.slice().sort(function (a, b) {
      return a.startMs - b.startMs;
    });
    var rows = sorted.map(function (f) {
      var actualH = Math.max(0, (f.endMs - f.startMs) / 3600000).toFixed(2);
      return [
        toDateKey(f.startMs),
        f.protocolLabel || f.protocolId || '',
        new Date(f.startMs).toISOString(),
        new Date(f.endMs).toISOString(),
        f.targetHours != null ? f.targetHours : '',
        actualH,
        f.goalMet ? 'yes' : 'no',
        f.notes || ''
      ];
    });
    return buildCSV(headers, rows);
  }

  function parseImportedJSON(text) {
    var parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid backup format.');
    }
    var base = defaultState();
    return {
      version: SCHEMA_VERSION,
      settings: normalizeSettings(parsed.settings),
      schedule: normalizeSchedule(parsed.schedule),
      ai: normalizeAI(parsed.ai),
      notifications: normalizeNotifications(parsed.notifications),
      vacation: normalizeVacation(parsed.vacation),
      activeFast: parsed.activeFast && typeof parsed.activeFast.startMs === 'number' ? parsed.activeFast : null,
      lastFastEndMs: typeof parsed.lastFastEndMs === 'number' ? parsed.lastFastEndMs : null,
      fasts: Array.isArray(parsed.fasts) ? parsed.fasts.filter(function (f) {
        return f && typeof f.startMs === 'number' && typeof f.endMs === 'number';
      }) : [],
      meals: Array.isArray(parsed.meals) ? parsed.meals.filter(function (m) {
        return m && typeof m.name === 'string' && typeof m.dateKey === 'string';
      }) : [],
      water: normalizeWaterList(parsed.water),
      weights: normalizeWeightList(parsed.weights)
    };
  }

  /**
   * Returns timestamp (ms) for a given local dateKey at HH:MM.
   */
  function dateKeyTimeToMs(dateKey, hhmm) {
    var dParts = String(dateKey || '').split('-');
    var tParts = String(hhmm || '00:00').split(':');
    if (dParts.length !== 3 || tParts.length !== 2) return null;
    var dt = new Date(
      Number(dParts[0]),
      Number(dParts[1]) - 1,
      Number(dParts[2]),
      Number(tParts[0]),
      Number(tParts[1]),
      0,
      0
    );
    var ms = dt.getTime();
    return isFinite(ms) ? ms : null;
  }

  /**
   * Finds the next scheduled start timestamp strictly in the future (or >= fromMs).
   */
  function getNextScheduledStartMs(schedule, fromMs) {
    if (!schedule || !schedule.enabled || !Array.isArray(schedule.days) || schedule.days.length === 0) {
      return null;
    }
    var baseMs = typeof fromMs === 'number' ? fromMs : Date.now();
    var todayKey = toDateKey(baseMs);
    for (var offset = 0; offset <= 7; offset++) {
      var candidateKey = shiftDateKey(todayKey, offset);
      var candidateDate = parseDateKey(candidateKey);
      if (schedule.days.indexOf(candidateDate.getDay()) === -1) continue;
      var candidateMs = dateKeyTimeToMs(candidateKey, schedule.startTimeHHMM);
      if (candidateMs && candidateMs >= baseMs) {
        return candidateMs;
      }
    }
    return null;
  }

  /**
   * Checks if a scheduled fast should auto-start at `nowMs`.
   * Returns `{ dateKey, startMs }` if due, otherwise `null`.
   */
  function getDueScheduledFast(schedule, activeFast, lastFastEndMs, nowMs) {
    if (!schedule || !schedule.enabled || activeFast) return null;
    if (!Array.isArray(schedule.days) || schedule.days.length === 0) return null;
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    var todayKey = toDateKey(now);
    if (schedule.lastTriggeredDateKey === todayKey) return null;

    var dow = parseDateKey(todayKey).getDay();
    if (schedule.days.indexOf(dow) === -1) return null;

    var scheduledMs = dateKeyTimeToMs(todayKey, schedule.startTimeHHMM);
    if (!scheduledMs || now < scheduledMs) return null;

    // Don't retroactively hijack if the schedule was armed *after* today's slot
    if (typeof schedule.armedAfterMs === 'number' && scheduledMs < schedule.armedAfterMs) {
      return null;
    }
    // Don't restart if the user ended a fast after today's scheduled time
    if (typeof lastFastEndMs === 'number' && lastFastEndMs >= scheduledMs) {
      return null;
    }
    return { dateKey: todayKey, startMs: scheduledMs };
  }

  global.StillStorage = {
    STORAGE_KEY: STORAGE_KEY,
    defaultState: defaultState,
    loadState: loadState,
    saveState: saveState,
    clearState: clearState,
    generateId: generateId,
    toDateKey: toDateKey,
    parseDateKey: parseDateKey,
    shiftDateKey: shiftDateKey,
    toTimeHHMM: toTimeHHMM,
    toLocalDateTimeInput: toLocalDateTimeInput,
    fromLocalDateTimeInput: fromLocalDateTimeInput,
    formatDisplayDateTime: formatDisplayDateTime,
    formatDurationShort: formatDurationShort,
    formatClockHMS: formatClockHMS,
    buildCombinedCSV: buildCombinedCSV,
    buildMealsCSV: buildMealsCSV,
    buildFastsCSV: buildFastsCSV,
    buildWaterCSV: buildWaterCSV,
    buildWeightsCSV: buildWeightsCSV,
    mlToOz: mlToOz,
    ozToMl: ozToMl,
    formatWaterAmount: formatWaterAmount,
    kgToLb: kgToLb,
    lbToKg: lbToKg,
    formatWeight: formatWeight,
    formatWeightDelta: formatWeightDelta,
    parseImportedJSON: parseImportedJSON,
    dateKeyTimeToMs: dateKeyTimeToMs,
    getNextScheduledStartMs: getNextScheduledStartMs,
    getDueScheduledFast: getDueScheduledFast,
    normalizeVacation: normalizeVacation,
    expandDateRange: expandDateRange,
    getVacationDayMap: getVacationDayMap,
    sanitizeForBackup: sanitizeForBackup
  };
})(window);
