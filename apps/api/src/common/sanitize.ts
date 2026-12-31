import * as sanitize from 'sanitize-html';

const ALLOWED_TAGS = sanitize.defaults.allowedTags.concat([
  'img',
  'h1',
  'h2',
  'section',
  'header',
  'footer',
  'main',
  'figure',
  'figcaption',
  'label',
  'form',
  'input',
  'textarea',
  'select',
  'option',
  'button',
  'span',
]);

export function sanitizeHtml(raw: string): string {
  return sanitize(raw, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: {
      '*': [
        'style',
        'class',
        'id',
        'name',
        'placeholder',
        'type',
        'for',
        'value',
        'title',
        'alt',
      ],
      a: ['href', 'target', 'rel'],
      img: ['src', 'width', 'height'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel', 'data'],
    disallowedTagsMode: 'discard',
  });
}
