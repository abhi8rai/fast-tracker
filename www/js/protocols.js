/**
 * Preset fasting protocols and educational fasting stage milestones.
 * Exposed on window.StillProtocols for classic script / Capacitor WebView compatibility.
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

  // Detailed educational milestones (informational only, not medical advice).
  var STAGES = [
    {
      id: 'fed',
      startHours: 0,
      label: 'Digesting',
      detail: 'Blood sugar rises as your last meal is broken down and absorbed.',
      whatsHappening: [
        'Carbohydrates, fats, and proteins from your last meal enter digestion and replenish blood glucose.',
        'Insulin rises to shuttle nutrients into muscle, liver, and fat cells for immediate energy and storage.',
        'The liver tops up glycogen stores that will fuel you later during the fast.'
      ],
      howYouMayFeel: 'Full, calm, or mildly sleepy after a heavier meal.',
      tips: 'Drink a glass of water and avoid snacking once your eating window closes so insulin can settle smoothly.'
    },
    {
      id: 'drop',
      startHours: 4,
      label: 'Settling',
      detail: 'Insulin drops back toward baseline as active digestion finishes.',
      whatsHappening: [
        'Most nutrients from your meal have been absorbed and blood glucose begins to stabilize.',
        'Insulin levels fall steadily, signaling your body to transition from storing energy to releasing it.',
        'Your body begins tapping lightly into liver glycogen between hours 4 and 12.'
      ],
      howYouMayFeel: 'Comfortable and steady; light habit-based cravings may pop up around usual snack times.',
      tips: 'Herbal tea, black coffee, or plain water works well here if you want something warm without breaking the fast.'
    },
    {
      id: 'fat',
      startHours: 12,
      label: 'Fat burning',
      detail: 'Glycogen reserves dip and fat oxidation steadily increases.',
      whatsHappening: [
        'Liver glycogen runs low, prompting hormone changes (lower insulin, higher glucagon) that mobilize stored body fat.',
        'Fatty acids are released into the bloodstream and burned directly by muscles and organs.',
        'Appetite hormones often start smoothing out once your body adapts to this rhythm.'
      ],
      howYouMayFeel: 'Mild waves of hunger (which typically pass in 15–30 minutes) paired with clearer focus for many people.',
      tips: 'Light walking and a pinch of electrolytes in water can help keep energy even and reduce headaches.'
    },
    {
      id: 'ketosis',
      startHours: 16,
      label: 'Light ketosis',
      detail: 'Your body steadily shifts toward producing ketones for steady fuel.',
      whatsHappening: [
        'With glycogen largely depleted, the liver converts fatty acids into ketone bodies (such as beta-hydroxybutyrate).',
        'Your brain begins using ketones alongside glucose, supporting steady mental energy.',
        'Lower insulin helps keep fat mobilization active throughout the later hours of your fast.'
      ],
      howYouMayFeel: 'Many people notice reduced hunger, calmer mood, and steadier alertness — though beginners may feel slight fatigue.',
      tips: 'Keep up hydration and sodium/potassium/magnesium if you feel sluggish. When breaking a 16–20h fast, start with protein and whole foods.'
    },
    {
      id: 'autophagy',
      startHours: 24,
      label: 'Deep renewal',
      detail: 'Extended cellular cleanup pathways (autophagy) become more active.',
      whatsHappening: [
        'Cells increasingly recycle damaged proteins and worn-out components to maintain efficiency.',
        'Ketone production rises further and growth hormone may increase to help preserve lean muscle.',
        'Inflammatory signaling tends to decline as digestion remains completely at rest.'
      ],
      howYouMayFeel: 'Quiet hunger, possible dry mouth, or cooler hands and feet; mental clarity is common once adapted.',
      tips: 'Prioritize electrolytes and restful sleep, avoid intense all-out workouts if lightheaded, and break the fast gently with a smaller, balanced meal.'
    },
    {
      id: 'extended',
      startHours: 36,
      label: 'Extended fast',
      detail: 'Sustained ketosis and deep metabolic rest — listen closely to your body.',
      whatsHappening: [
        'Energy comes predominantly from stored body fat and ketones while glycogen remains depleted.',
        'Cellular maintenance and repair pathways continue operating at an elevated level.',
        'Mineral and fluid balance matter much more beyond a full day without food.'
      ],
      howYouMayFeel: 'Deeper stillness or variable energy; dizziness, nausea, or weakness are signs to stop.',
      tips: 'Stay well-hydrated with electrolytes and ease back into eating slowly (broth, eggs, yogurt, or cooked veggies before heavy meals). Consult a clinician before extended fasts if you have health conditions or take medications.'
    }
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
