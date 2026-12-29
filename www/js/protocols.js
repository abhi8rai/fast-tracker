/**
 * Preset fasting protocols and educational fasting stage milestones.
 * Exposed on window.StillProtocols for classic script / Cordova WebView compatibility.
 */
(function (global) {
  'use strict';

  var PRESETS = [
    { id: '12:12', label: '12:12', name: 'Circadian', fastHours: 12, eatHours: 12, description: 'Gentle overnight rhythm' },
    { id: '14:10', label: '14:10', name: 'Beginner', fastHours: 14, eatHours: 10, description: 'Easy daily baseline' },
    { id: '16:8', label: '16:8', name: 'Leangains', fastHours: 16, eatHours: 8, description: 'Most popular daily fast' },
    { id: '18:6', label: '18:6', name: 'Moderate', fastHours: 18, eatHours: 6, description: 'Deeper daily window' },
    { id: '20:4', label: '20:4', name: 'Warrior', fastHours: 20, eatHours: 4, description: 'Compact evening window' },
    { id: 'omad', label: 'OMAD', name: 'One Meal a Day', fastHours: 23, eatHours: 1, description: '23h fast, 1h meal window' },
    { id: '36h', label: '36h', name: 'Monk Fast', fastHours: 36, eatHours: 12, description: 'Full-day alternate fast' }
  ];

  // Subtle educational milestones (informational only, not medical advice).
  var STAGES = [
    { id: 'fed', startHours: 0, label: 'Digesting', detail: 'Blood sugar rises as your last meal is processed.' },
    { id: 'drop', startHours: 4, label: 'Settling', detail: 'Insulin begins to drop toward baseline.' },
    { id: 'fat', startHours: 12, label: 'Fat burning', detail: 'Glycogen reserves dip and fat oxidation increases.' },
    { id: 'ketosis', startHours: 16, label: 'Light ketosis', detail: 'Body steadily shifts toward ketones for fuel.' },
    { id: 'autophagy', startHours: 24, label: 'Deep renewal', detail: 'Extended cellular cleanup pathways ramp up.' },
    { id: 'extended', startHours: 36, label: 'Extended fast', detail: 'Sustained ketosis — listen closely to your body.' }
  ];

  function getProtocol(id, customFastHours) {
    if (id === 'custom') {
      var hours = Number(customFastHours);
      if (!isFinite(hours) || hours < 1) hours = 16;
      if (hours > 168) hours = 168;
      hours = Math.round(hours * 2) / 2;
      var eat = hours < 24 ? Math.max(0, Math.round((24 - hours) * 2) / 2) : 0;
      return {
        id: 'custom',
        label: formatHoursCompact(hours) + (eat > 0 ? ':' + formatHoursCompact(eat) : 'h'),
        name: 'Custom',
        fastHours: hours,
        eatHours: eat,
        description: 'Custom target duration'
      };
    }
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].id === id) return PRESETS[i];
    }
    return PRESETS[2]; // default 16:8
  }

  function formatHoursCompact(h) {
    return Number.isInteger(h) ? String(h) : String(Math.round(h * 10) / 10);
  }

  function getStageForElapsed(elapsedMs) {
    var hours = Math.max(0, elapsedMs / 3600000);
    var current = STAGES[0];
    var next = null;
    for (var i = 0; i < STAGES.length; i++) {
      if (hours >= STAGES[i].startHours) {
        current = STAGES[i];
        next = i + 1 < STAGES.length ? STAGES[i + 1] : null;
      }
    }
    return { current: current, next: next, hours: hours };
  }

  global.StillProtocols = {
    PRESETS: PRESETS,
    STAGES: STAGES,
    getProtocol: getProtocol,
    getStageForElapsed: getStageForElapsed,
    formatHoursCompact: formatHoursCompact
  };
})(window);
