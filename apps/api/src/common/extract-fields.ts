import { Parser } from 'htmlparser2';
import { FormFieldInputShape } from '../admin/types';

const SKIP_INPUT_TYPES = new Set([
  'submit',
  'button',
  'reset',
  'image',
  'hidden',
  'file',
  'password',
  'checkbox',
  'radio',
  'range',
  'color',
]);

function mapType(tag: string, inputType: string): string {
  if (tag === 'textarea') return 'textarea';
  const t = inputType.toLowerCase();
  if (t === 'email') return 'email';
  if (t === 'tel' || t === 'phone') return 'tel';
  return 'text';
}

interface RawField {
  key: string;
  type: string;
  required: boolean;
  placeholder: string;
  ariaLabel: string;
  wrappingLabel: string;
}

export function extractFormFields(html: string): FormFieldInputShape[] {
  const raw: RawField[] = [];
  const seen = new Set<string>();
  const labelFor = new Map<string, string>();
  let label: { for: string; text: string } | null = null;

  const parser = new Parser({
    onopentag(name, attrs) {
      if (name === 'label') {
        label = { for: (attrs.for ?? '').trim(), text: '' };
        return;
      }
      if (name !== 'input' && name !== 'textarea') return;
      const inputType = (attrs.type ?? '').trim();
      if (name === 'input' && SKIP_INPUT_TYPES.has(inputType.toLowerCase())) {
        return;
      }
      const key = (attrs.name ?? attrs.id ?? '').trim();
      if (!key || seen.has(key)) return;
      seen.add(key);
      raw.push({
        key,
        type: mapType(name, inputType),
        required: attrs.required !== undefined,
        placeholder: (attrs.placeholder ?? '').trim(),
        ariaLabel: (attrs['aria-label'] ?? '').trim(),
        wrappingLabel: label ? label.text.trim() : '',
      });
    },
    ontext(text) {
      if (label) label.text += text;
    },
    onclosetag(name) {
      if (name === 'label' && label) {
        if (label.for) labelFor.set(label.for, label.text.trim());
        label = null;
      }
    },
  });
  parser.write(html);
  parser.end();

  return raw.map((f) => ({
    key: f.key,
    type: f.type,
    required: f.required,
    label:
      labelFor.get(f.key) ||
      f.wrappingLabel ||
      f.placeholder ||
      f.ariaLabel ||
      f.key,
  }));
}
