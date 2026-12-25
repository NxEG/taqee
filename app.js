/* توقيع — واجهة أصلية مبنية على مكتبة signature_pad (MIT). */
(function () {
  'use strict';

  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return AR_DIGITS[+d]; }); }

  var canvas = document.getElementById('pad');
  var errEl = document.getElementById('err');
  var widthInput = document.getElementById('width');
  var widthOut = document.getElementById('widthOut');
  var hint = document.getElementById('hint');

  var penColor = '#111111';
  var bg = 'transparent';
  var history = [];
  var pad = null;

  function showErr(msg) {
    if (!msg) { errEl.hidden = true; errEl.textContent = ''; return; }
    errEl.textContent = msg;
    errEl.hidden = false;
  }

  function dpr() { return Math.min(window.devicePixelRatio || 1, 3); }

  function sizeCanvas() {
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width * dpr()));
    var h = Math.max(1, Math.round(rect.height * dpr()));
    if (canvas.width === w && canvas.height === h) return false;
    canvas.width = w;
    canvas.height = h;
    return true;
  }

  function initPad() {
    pad = new SignaturePad(canvas, {
      minWidth: +widthInput.value * 0.4,
      maxWidth: +widthInput.value,
      penColor: penColor,
      backgroundColor: 'rgba(0,0,0,0)'
    });
    pad.addEventListener('endStroke', function () {
      history.push(pad.toDataURL('image/png'));
      hint.hidden = true;
    });
  }

  /* تغيير المقاس: نحفظ الصورة، نعيد ضبط أبعاد الكانفس، نرسم القديم بالمقاس الجديد. */
  function onResize() {
    if (!pad) return;
    var had = !pad.isEmpty();
    var prev = had ? pad.toDataURL('image/png') : null;
    var changed = sizeCanvas();
    if (!changed) return;
    pad.clear();
    if (prev) {
      try {
        pad.fromDataURL(prev, { width: canvas.width, height: canvas.height });
      } catch (e) {
        console.error(e);
        showErr('حصلت مشكلة في إعادة رسم التوقيع بعد تغيير المقاس.');
      }
    }
  }

  function undo() {
    if (!history.length) { showErr('مفيش خطوة ترجعها.'); return; }
    showErr('');
    history.pop();
    var prev = history.length ? history[history.length - 1] : null;
    pad.clear();
    if (prev) {
      try { pad.fromDataURL(prev, { width: canvas.width, height: canvas.height }); }
      catch (e) { console.error(e); }
    }
    if (!history.length) hint.hidden = false;
  }

  function exportCanvas() {
    var out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    var ctx = out.getContext('2d');
    if (bg === 'white') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, out.width, out.height);
    }
    ctx.drawImage(canvas, 0, 0);
    return out;
  }

  function save() {
    if (pad.isEmpty()) { showErr('لسه مفيش توقيع — وقّع الأول.'); return; }
    showErr('');
    var url = exportCanvas().toDataURL('image/png');
    var a = document.createElement('a');
    a.href = url;
    a.download = 'tawqee.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function print() {
    if (pad.isEmpty()) { showErr('لسه مفيش توقيع — وقّع الأول.'); return; }
    showErr('');
    var url = exportCanvas().toDataURL('image/png');
    var w = window.open('', '_blank');
    if (!w) { showErr('المتصفح منع نافذة الطباعة.'); return; }
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>توقيع</title></head><body style="margin:0;display:flex;align-items:center;justify-content:center"><img src="' + url + '" style="max-width:100%"></body></html>');
    w.document.close();
    w.focus();
    w.print();
  }

  function clearAll() {
    pad.clear();
    history = [];
    hint.hidden = false;
    showErr('');
  }

  /* الأحداث */
  widthInput.addEventListener('input', function () {
    widthOut.textContent = ar(widthInput.value);
    if (pad) { pad.minWidth = +widthInput.value * 0.4; pad.maxWidth = +widthInput.value; }
  });

  document.getElementById('colors').addEventListener('click', function (e) {
    var b = e.target.closest('.sw');
    if (!b) return;
    Array.prototype.forEach.call(this.querySelectorAll('.sw'), function (x) { x.classList.remove('is-on'); });
    b.classList.add('is-on');
    penColor = b.getAttribute('data-color');
    if (pad) pad.penColor = penColor;
  });

  document.getElementById('bg').addEventListener('click', function (e) {
    var b = e.target.closest('.seg-btn');
    if (!b) return;
    Array.prototype.forEach.call(this.querySelectorAll('.seg-btn'), function (x) { x.classList.remove('is-on'); });
    b.classList.add('is-on');
    bg = b.getAttribute('data-bg');
    canvas.classList.toggle('on-white', bg === 'white');
  });

  document.getElementById('undo').addEventListener('click', undo);
  document.getElementById('clear').addEventListener('click', clearAll);
  document.getElementById('save').addEventListener('click', save);
  document.getElementById('print').addEventListener('click', print);

  var rt = null;
  window.addEventListener('resize', function () {
    if (rt) clearTimeout(rt);
    rt = setTimeout(onResize, 150);
  });
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 250); });

  /* الوضع الليلي */
  var themeBtn = document.getElementById('theme');
  var savedTheme = null;
  try { savedTheme = localStorage.getItem('taqee-theme'); } catch (e) { console.error(e); }
  if (savedTheme === 'dark') document.documentElement.classList.add('dark');
  themeBtn.addEventListener('click', function () {
    var dark = document.documentElement.classList.toggle('dark');
    try { localStorage.setItem('taqee-theme', dark ? 'dark' : 'light'); } catch (e) { console.error(e); }
  });

  /* تشغيل */
  sizeCanvas();
  initPad();
  widthOut.textContent = ar(widthInput.value);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (e) { console.error(e); });
    });
  }
})();
