import { motionOptions } from './motion.js?v=2.8.4';
import { clampPrintMargin, printFields, printMarginDefaults, printMarginReset, setPrintMargin, uniformPrintMarginField } from './ortografi-base/print-controls.js?v=2.8.4';

export const MARGIN_AXES = Object.freeze({ horizontal: ['marginLeft', 'marginRight'], vertical: ['marginTop', 'marginBottom'] });
export const asymmetricMargins = settings => Object.values(MARGIN_AXES).some(([first, second]) => settings[first] !== settings[second]);
// The editor presents two sides as a bound sheet. Keep legacy unmirrored P7
// references readable by the engine, but use inside/outside margins in the UI.
export const bookMargins = settings => settings.duplex.enabled
  ? { ...settings, duplex: { ...settings.duplex, mirrorMargins: true } } : settings;
export function marginPatch(field, value) {
  return Object.fromEntries((MARGIN_AXES[field] || [field]).map(key => [key, value]));
}

export function bindMarginsControl({ read, change, t }) {
  const $ = id => document.getElementById(id), toggle = $('margin-mode'), container = $('margin-fields');
  const a4Pairs = document.createElement('div'), a4Sides = document.createElement('div');
  a4Pairs.id = 'a4-margin-pairs'; a4Sides.id = 'a4-margin-sides';
  a4Pairs.className = a4Sides.className = 'of-print-controls';
  a4Pairs.innerHTML = Object.keys(MARGIN_AXES).map(name => uniformPrintMarginField({ name })).join('');
  a4Sides.innerHTML = printFields('margins');
  const a4Reset = document.createElement('div');
  a4Reset.innerHTML = printMarginReset();
  const reset = a4Reset.firstElementChild;
  container.append(a4Pairs, a4Sides);
  toggle.after(reset);
  toggle.setAttribute('aria-controls', 'margin-pairs margin-sides a4-margin-pairs a4-margin-sides');
  const sliders = [...container.querySelectorAll('[data-of-print-margin]')];
  let individual = asymmetricMargins(read()), previousAsymmetric = individual, transition;
  const fields = ['horizontal', 'vertical', 'Top', 'Right', 'Bottom', 'Left'];
  function refresh() {
    const settings = read(), asymmetric = asymmetricMargins(settings);
    const mirrored = settings.duplex.enabled;
    const a4 = settings.paper === 'A4';
    if (asymmetric && !previousAsymmetric) individual = true;
    previousAsymmetric = asymmetric;
    $('margin-pairs').hidden = a4 || individual; $('margin-sides').hidden = a4 || !individual;
    a4Pairs.hidden = !a4 || individual; a4Sides.hidden = !a4 || !individual;
    reset.hidden = !a4;
    reset.textContent = t('resetMargins');
    if (a4) {
      const labels = {
        horizontal: 'marginHorizontal', vertical: 'marginVertical', marginTop: 'marginTop', marginBottom: 'marginBottom',
        marginLeft: mirrored ? 'marginInside' : 'marginLeft', marginRight: mirrored ? 'marginOutside' : 'marginRight',
      };
      const numbers = new Intl.NumberFormat(document.documentElement.lang, { maximumFractionDigits: 3 });
      for (const input of sliders) {
        const keys = MARGIN_AXES[input.name] ?? [input.name];
        const label = input.closest('label');
        label.querySelector('.of-print-label span').textContent = t(labels[input.name]);
        setPrintMargin(input, settings[keys[0]], numbers);
        if (keys.length === 2 && settings[keys[0]] !== settings[keys[1]]) {
          const mixed = t('mixedMargins');
          label.querySelector('output').value = mixed;
          input.setAttribute('aria-valuetext', mixed);
        }
      }
    }
    for (const [side, key] of [['left', mirrored ? 'marginInside' : 'marginLeft'], ['right', mirrored ? 'marginOutside' : 'marginRight']]) {
      const label = document.querySelector(`label[for="margin-${side}"]`); label.dataset.i18n = key; label.textContent = t(key);
    }
    toggle.setAttribute('aria-expanded', String(individual));
    toggle.textContent = t(individual ? 'pairMargins' : 'adjustMargins');
    for (const field of fields) {
      const input = $(`margin-${field.toLowerCase()}`), keys = MARGIN_AXES[field] || [`margin${field}`];
      const mixed = keys.length === 2 && settings[keys[0]] !== settings[keys[1]];
      const value = mixed ? '' : String(settings[keys[0]]);
      input.dataset.stepBase = String(settings[keys[0]]);
      input.placeholder = mixed ? '—' : '';
      if (mixed) input.setAttribute('aria-valuetext', t('mixedMargins'));
      else input.removeAttribute('aria-valuetext');
      input.dataset.tooltip = mixed ? t('mixedMargins') : '';
      if (document.activeElement !== input) input.value = value;
    }
  }
  toggle.addEventListener('click', () => {
    transition?.cancel(); const from = container.getBoundingClientRect().height;
    individual = !individual; refresh(); const to = container.getBoundingClientRect().height;
    transition = container.animate([{ height: `${from}px`, opacity: .5 }, { height: `${to}px`, opacity: 1 }], motionOptions());
  });
  for (const slider of sliders) slider.addEventListener('input', () => {
    change(marginPatch(slider.name, clampPrintMargin(slider.valueAsNumber)));
  });
  reset.addEventListener('click', () => change(printMarginDefaults));
  for (const field of fields) {
    const input = $(`margin-${field.toLowerCase()}`), key = MARGIN_AXES[field] ? field : `margin${field}`;
    input.addEventListener('input', () => {
      if (input.value !== '' && input.validity.valid) change(marginPatch(key, Number(input.value)));
    });
    input.addEventListener('change', () => {
      if (input.value !== '') change(marginPatch(key, Number(input.value)));
      const keys = MARGIN_AXES[field] || [key], settings = read();
      input.value = keys.length === 2 && settings[keys[0]] !== settings[keys[1]] ? '' : String(settings[keys[0]]);
    });
    input.addEventListener('blur', refresh);
  }
  refresh(); return { refresh };
}
