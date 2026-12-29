/**
 * StillAIScanner — Client-side image compression + AI calorie/protein analysis.
 * Supports Google Gemini Vision and OpenAI Vision (BYOK: key stored only in localStorage).
 * Exposed on window.StillAIScanner for classic script / Cordova compatibility.
 */
(function (global) {
  'use strict';

  var PROVIDERS = {
    gemini: {
      id: 'gemini',
      name: 'Google Gemini',
      defaultModel: 'gemini-2.5-flash',
      keyPlaceholder: 'AIza...',
      keyHint: 'Works directly in the browser (CORS supported) via Google AI Studio.'
    },
    openai: {
      id: 'openai',
      name: 'OpenAI',
      defaultModel: 'gpt-4o-mini',
      keyPlaceholder: 'sk-...',
      keyHint: 'Uses OpenAI Chat Completions with vision.'
    }
  };

  /**
   * Resizes and compresses a File/Blob or HTMLVideoElement to a compact JPEG base64 string.
   */
  function compressImageSource(source, maxDim, quality) {
    var limit = maxDim || 1024;
    var q = quality || 0.78;

    return new Promise(function (resolve, reject) {
      function drawToJpeg(imgEl, origW, origH) {
        try {
          if (!origW || !origH) {
            reject(new Error('Could not read image dimensions.'));
            return;
          }
          var scale = Math.min(1, limit / Math.max(origW, origH));
          var w = Math.max(1, Math.round(origW * scale));
          var h = Math.max(1, Math.round(origH * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(imgEl, 0, 0, w, h);
          var dataUrl = canvas.toDataURL('image/jpeg', q);
          var commaIdx = dataUrl.indexOf(',');
          resolve({
            dataUrl: dataUrl,
            base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
            mimeType: 'image/jpeg',
            width: w,
            height: h
          });
        } catch (err) {
          reject(err);
        }
      }

      // Live <video> frame capture
      if (source && typeof source.videoWidth === 'number') {
        drawToJpeg(source, source.videoWidth, source.videoHeight);
        return;
      }

      // File or Blob
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('Failed to read image file.')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('Unsupported or corrupted image file.')); };
        img.onload = function () {
          drawToJpeg(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
        };
        img.src = String(reader.result || '');
      };
      reader.readAsDataURL(source);
    });
  }

  function buildPrompt(userHint) {
    var hintLine = userHint && userHint.trim()
      ? 'User note about the meal: "' + userHint.trim().slice(0, 240) + '".\n'
      : '';
    return (
      'You are a careful nutrition estimator. Analyze the food or drink in this photo and estimate total calories and protein.\n' +
      hintLine +
      'Respond with ONLY a single valid JSON object (no markdown fences, no extra prose) matching this exact shape:\n' +
      '{\n' +
      '  "food_name": "Short descriptive meal name (max 60 chars)",\n' +
      '  "calories_kcal": 450,\n' +
      '  "protein_g": 28,\n' +
      '  "confidence": "medium",\n' +
      '  "items": [\n' +
      '    { "name": "Item name with rough portion", "calories": 250, "protein": 20 }\n' +
      '  ],\n' +
      '  "note": "Brief assumptions (oil, portion size, dressing)."\n' +
      '}\n' +
      'Rules:\n' +
      '- Use "high", "medium", or "low" for confidence.\n' +
      '- Round calories_kcal to an integer and protein_g to at most 1 decimal.\n' +
      '- If no food/drink is visible, set food_name to "No food detected", calories_kcal to 0, protein_g to 0, items to [], confidence to "low", and explain in note.'
    );
  }

  /**
   * Parses and validates JSON returned by an LLM (handles accidental ```json fences).
   */
  function parseAnalysisJSON(rawText) {
    var cleaned = String(rawText || '').trim();
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

    var start = cleaned.indexOf('{');
    var end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      cleaned = cleaned.slice(start, end + 1);
    }

    var parsed = JSON.parse(cleaned);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Unexpected AI response format.');
    }

    var name = typeof parsed.food_name === 'string' && parsed.food_name.trim()
      ? parsed.food_name.trim().slice(0, 120)
      : 'Scanned meal';
    var calories = Number(parsed.calories_kcal);
    var protein = Number(parsed.protein_g);
    calories = isFinite(calories) && calories >= 0 ? Math.round(calories) : 0;
    protein = isFinite(protein) && protein >= 0 ? Math.round(protein * 10) / 10 : 0;

    var conf = String(parsed.confidence || 'medium').toLowerCase();
    if (conf !== 'high' && conf !== 'medium' && conf !== 'low') conf = 'medium';

    var items = Array.isArray(parsed.items)
      ? parsed.items.slice(0, 12).map(function (it) {
          var ic = Number(it && it.calories);
          var ip = Number(it && it.protein);
          return {
            name: String((it && it.name) || 'Item').trim().slice(0, 80),
            calories: isFinite(ic) && ic >= 0 ? Math.round(ic) : 0,
            protein: isFinite(ip) && ip >= 0 ? Math.round(ip * 10) / 10 : 0
          };
        })
      : [];

    return {
      food_name: name,
      calories_kcal: calories,
      protein_g: protein,
      confidence: conf,
      items: items,
      note: typeof parsed.note === 'string' ? parsed.note.trim().slice(0, 260) : ''
    };
  }

  function analyzeWithGemini(config, imagePayload, userHint) {
    var model = (config.model || PROVIDERS.gemini.defaultModel).trim();
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
      encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(config.apiKey.trim());

    var body = {
      contents: [
        {
          parts: [
            { text: buildPrompt(userHint) },
            {
              inline_data: {
                mime_type: imagePayload.mimeType || 'image/jpeg',
                data: imagePayload.base64
              }
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json'
      }
    };

    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var errMsg = (data && data.error && data.error.message) || ('Gemini API error (' + res.status + ')');
          throw new Error(errMsg);
        }
        var candidate = data && data.candidates && data.candidates[0];
        var parts = candidate && candidate.content && candidate.content.parts;
        var text = '';
        if (Array.isArray(parts)) {
          for (var i = 0; i < parts.length; i++) {
            if (typeof parts[i].text === 'string') text += parts[i].text;
          }
        }
        if (!text) throw new Error('Gemini returned an empty response.');
        return parseAnalysisJSON(text);
      });
    });
  }

  function analyzeWithOpenAI(config, imagePayload, userHint) {
    var model = (config.model || PROVIDERS.openai.defaultModel).trim();
    var body = {
      model: model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: buildPrompt(userHint) },
            {
              type: 'image_url',
              image_url: {
                url: 'data:' + (imagePayload.mimeType || 'image/jpeg') + ';base64,' + imagePayload.base64,
                detail: 'low'
              }
            }
          ]
        }
      ]
    };

    return fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + config.apiKey.trim()
      },
      body: JSON.stringify(body)
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var errMsg = (data && data.error && data.error.message) || ('OpenAI API error (' + res.status + ')');
          throw new Error(errMsg);
        }
        var choice = data && data.choices && data.choices[0];
        var text = choice && choice.message && choice.message.content;
        if (!text) throw new Error('OpenAI returned an empty response.');
        return parseAnalysisJSON(text);
      });
    });
  }

  function analyzeMealImage(config, imagePayload, userHint) {
    if (!config || !config.apiKey || !String(config.apiKey).trim()) {
      return Promise.reject(new Error('Add an AI API key first to analyze meal photos.'));
    }
    if (!imagePayload || !imagePayload.base64) {
      return Promise.reject(new Error('Capture or select a meal photo first.'));
    }
    var provider = config.provider === 'openai' ? 'openai' : 'gemini';
    if (provider === 'openai') {
      return analyzeWithOpenAI(config, imagePayload, userHint);
    }
    return analyzeWithGemini(config, imagePayload, userHint);
  }

  function supportsLiveCamera() {
    return Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
  }

  global.StillAIScanner = {
    PROVIDERS: PROVIDERS,
    compressImageSource: compressImageSource,
    parseAnalysisJSON: parseAnalysisJSON,
    analyzeMealImage: analyzeMealImage,
    supportsLiveCamera: supportsLiveCamera
  };
})(window);
