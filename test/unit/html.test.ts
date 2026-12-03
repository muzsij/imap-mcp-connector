import { describe, expect, it } from 'vitest';
import { sanitizeEmailHtml } from '../../src/mail/html.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==';

describe('sanitizeEmailHtml', () => {
  it('keeps formatting markup, links and safe inline styles', () => {
    const html =
      '<h2>Hi</h2><p style="color: #333; font-weight: bold">Text <a href="https://x.org/a">link</a> <a href="mailto:a@x.org">mail</a></p>' +
      '<ul><li>one</li></ul><table border="1" cellpadding="4"><tr><td colspan="2" style="padding: 4px">cell</td></tr></table>';
    const out = sanitizeEmailHtml(html);
    expect(out).toContain('<h2>Hi</h2>');
    expect(out).toContain('style="color:#333;font-weight:bold"');
    expect(out).toContain('<a href="https://x.org/a">link</a>');
    expect(out).toContain('<a href="mailto:a@x.org">mail</a>');
    expect(out).toContain('<td colspan="2" style="padding:4px">cell</td>');
    expect(out).toContain('<table border="1" cellpadding="4">');
  });

  it('removes scripts, style blocks, event handlers, forms and javascript: links', () => {
    const out = sanitizeEmailHtml(
      '<script>alert(1)</script><style>p{background:url(https://t.example/x)}</style>' +
        '<p onclick="alert(1)">a</p><a href="javascript:alert(1)">b</a><form action="https://x"><input name="pw"></form><iframe src="https://x"></iframe>',
    );
    expect(out).not.toMatch(/script|alert|<style|url\(|onclick|<form|<input|<iframe|javascript/i);
    expect(out).toContain('<p>a</p>');
  });

  it('drops remote and SVG images but keeps embedded raster images', () => {
    const out = sanitizeEmailHtml(
      `<img src="https://t.example/pixel.gif?d=secret" alt="remote"><img src="//t.example/p.gif" alt="relative">` +
        `<img src="data:image/svg+xml;base64,PHN2Zy8+" alt="svg"><img src="${PNG}" alt="logo">`,
    );
    expect(out).not.toContain('t.example');
    expect(out).not.toContain('svg+xml');
    expect(out).toContain(`<img alt="logo" src="${PNG}" />`);
    expect(out).toContain('<img alt="remote" />');
  });

  it('drops CSS that could load a resource', () => {
    const out = sanitizeEmailHtml(
      '<p style="background-image: url(https://t.example/x); background: url(https://t.example/y); color: red">a</p>' +
        '<p style="background-color: u\\72l(https://t.example/z)">b</p><p style="width: expression(alert(1))">c</p>',
    );
    expect(out).not.toContain('t.example');
    expect(out).not.toContain('expression');
    expect(out).toContain('<p style="color:red">a</p>');
  });

  it('drops tracking-capable attributes such as srcset and background', () => {
    const out = sanitizeEmailHtml(`<img src="${PNG}" srcset="https://t.example/a 2x"><table background="https://t.example/b"><tr><td>x</td></tr></table>`);
    expect(out).not.toContain('t.example');
  });
});
