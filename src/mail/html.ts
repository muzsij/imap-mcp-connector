import sanitizeHtml from 'sanitize-html';

/**
 * CSS values may not load anything: no url(), image(), image-set(), expression() and no
 * backslash escapes that could spell one of them.
 */
const SAFE_CSS_VALUE = /^(?![\s\S]*(?:url|image|image-set|expression)\s*\()(?![\s\S]*\\)[\s\S]*$/i;

const RASTER_DATA_URI = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i;

/** Properties that only style text and boxes; none of them take a URL. */
const STYLE_PROPERTIES = [
  'color',
  'background-color',
  'font-family',
  'font-size',
  'font-style',
  'font-weight',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-decoration',
  'text-transform',
  'vertical-align',
  'white-space',
  'width',
  'max-width',
  'min-width',
  'height',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'border',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-color',
  'border-style',
  'border-width',
  'border-radius',
  'border-collapse',
  'border-spacing',
  'display',
];

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    'img',
    'font',
    'center',
    'del',
    'ins',
    'u',
    's',
    'sub',
    'sup',
  ],
  allowedAttributes: {
    '*': ['style', 'align', 'valign', 'width', 'height', 'dir', 'lang', 'title'],
    a: ['href', 'name'],
    img: ['src', 'alt'],
    font: ['color', 'face', 'size'],
    table: ['border', 'cellpadding', 'cellspacing', 'bgcolor'],
    td: ['colspan', 'rowspan', 'bgcolor', 'nowrap'],
    th: ['colspan', 'rowspan', 'bgcolor', 'nowrap', 'scope'],
    tr: ['bgcolor'],
    ol: ['start', 'type'],
    li: ['value'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  // Images are embedded only: a remote src would make the reader's mail client fetch a URL
  // the model chose, which can carry data out of the mailbox or track when the mail is opened.
  allowedSchemesByTag: { img: ['data'] },
  allowProtocolRelative: false,
  allowedStyles: { '*': Object.fromEntries(STYLE_PROPERTIES.map((p) => [p, [SAFE_CSS_VALUE]])) },
  disallowedTagsMode: 'discard',
  transformTags: {
    // SVG can reference external resources, so only raster images may be embedded.
    img: (tagName, attribs) => {
      const { src, ...rest } = attribs;
      return { tagName, attribs: src !== undefined && RASTER_DATA_URI.test(src) ? { ...rest, src } : rest };
    },
  },
};

/** Reduces model-written HTML to formatting markup that loads nothing remote and runs nothing. */
export function sanitizeEmailHtml(html: string): string {
  return sanitizeHtml(html, OPTIONS);
}
