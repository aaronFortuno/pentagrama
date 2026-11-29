export const printMarginLimits = Object.freeze({ min: 8, max: 32, step: 1 });
export const defaultPrintMargin = 15;
export const printMarginDefaults = Object.freeze({
  marginTop: defaultPrintMargin, marginRight: defaultPrintMargin,
  marginBottom: defaultPrintMargin, marginLeft: defaultPrintMargin,
});
export const printMarginKeys = Object.freeze(Object.keys(printMarginDefaults));
export const printFonts = Object.freeze({ serif: 'Georgia, serif', sans: 'Arial, Helvetica, sans-serif', verdana: 'Verdana, sans-serif' });
export const printFontOptions = '<option value="serif">Georgia</option><option value="sans">Arial</option><option value="verdana">Verdana</option>';

const textFields = {
  font: ['Tipografia', 'sheetFont'],
  size: ['Cos de lletra', 'sheetSize', 'pt'],
  leading: ['Interlineat', 'sheetLeading', '×'],
  spacing: ['Espaiat', 'sheetSpacing', 'mm'],
};
const marginFields = {
  marginTop: ['Superior', 'sheetMarginTop', 'mm'],
  marginRight: ['Dret', 'sheetMarginRight', 'mm'],
  marginBottom: ['Inferior', 'sheetMarginBottom', 'mm'],
  marginLeft: ['Esquerre', 'sheetMarginLeft', 'mm'],
};

export function printFields(group, controls = {}, { translations = false } = {}) {
  const fields = group === 'margins' ? marginFields : textFields;
  return Object.entries(fields).map(([key, [label, translation, unit]]) => {
    if (key === 'font') return printFontField(controls[key], { translations });
    const { name = key, id } = controls[key] ?? {};
    const { min, max, step } = group === 'margins' ? printMarginLimits : controls[key] ?? {};
    const caption = `<span${translations ? ` data-t="${translation}"` : ''}>${label}</span>`;
    return `<label class="of-print-field of-print-range">
      <span class="of-print-label">${caption}<output data-value="${name}"></output></span>
      <input type="range" name="${name}"${id ? ` id="${id}"` : ''} min="${min}" max="${max}" step="${step}" data-unit="${unit}"${group === 'margins' ? ` data-of-print-margin value="${printMarginDefaults[key]}"` : ''}>
    </label>`;
  }).join('\n');
}

export function printFontField({ name = 'font', id, options = printFontOptions } = {}, { translations = false } = {}) {
  return `<label class="of-print-field of-print-font"><span${translations ? ' data-t="sheetFont"' : ''}>Tipografia</span><select name="${name}"${id ? ` id="${id}"` : ''}>${options}</select></label>`;
}

export function printMarginReset({ translations = false } = {}) {
  return `<button type="button" class="of-print-margin-reset" data-of-print-margin-reset${translations ? ' data-t="resetMargins"' : ''}>Restableix els marges</button>`;
}

export function uniformPrintMarginField({ name = 'margin', label = 'Marges' } = {}) {
  return `<label class="of-print-field of-print-range"><span class="of-print-label"><span>${label}</span><output data-value="${name}"></output></span>
    <input type="range" name="${name}" min="${printMarginLimits.min}" max="${printMarginLimits.max}" step="${printMarginLimits.step}" data-unit="mm" data-of-print-margin value="${defaultPrintMargin}"></label>`;
}

export function clampPrintMargin(value) {
  return Math.min(printMarginLimits.max, Math.max(printMarginLimits.min, Math.round(value)));
}

// Show an older margin exactly when the project's existing format accepts it.
// The normal range is restored as soon as that margin is edited or reset.
export function setPrintMargin(input, value, numbers) {
  input.min = Math.min(printMarginLimits.min, value);
  input.max = Math.max(printMarginLimits.max, value);
  input.step = Number.isInteger(value) ? printMarginLimits.step : 'any';
  input.value = value;
  syncPrintRange(input, numbers);
}

export function syncPrintRange(input, numbers) {
  const text = `${numbers.format(input.valueAsNumber)} ${input.dataset.unit}`;
  const output = input.closest('label')?.querySelector('output');
  if (output) output.value = text;
  input.setAttribute('aria-valuetext', text);
}
