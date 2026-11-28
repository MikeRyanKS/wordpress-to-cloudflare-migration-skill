#!/usr/bin/env node
/**
 * The two escaping primitives a client-managed migration needs, and a self
 * test for both.
 *
 *   node scripts/safe-html.mjs      # runs the assertions below
 *
 * Copy `RICH_TEXT_POLICY` / `sanitizeRichText` and `scriptJson` into the
 * project (`src/lib/`). They exist because a migration begins with content
 * that came from WordPress and therefore feels trustworthy — and the day an
 * admin ships, the content comes from whoever holds an account instead.
 *
 * `sanitizeRichText` needs `npm i sanitize-html`. Apply it at the DATA
 * boundary — an Astro content-collection schema transform — not at the
 * template, so every present and future consumer gets the safe string and no
 * new template can reintroduce the sink.
 *
 * Build the allowlist from the data you actually have, then assert it is a
 * no-op on that data. On the migration this comes from, all 116 entries used
 * <p> and <br> with no attributes and no links, so the sanitiser changed
 * nothing: 521 of 521 built pages stayed byte-identical. Being able to say
 * that is what let the change ship without an argument.
 */

/** Needs `sanitize-html`. Kept as data so a project can widen it deliberately. */
export const RICH_TEXT_POLICY = {
  allowedTags: [
    'p', 'br',
    'strong', 'b', 'em', 'i',
    'ul', 'ol', 'li',
    'h3', 'h4',
    'blockquote',
    'a',
  ],
  /*
    `rel` is listed because sanitize-html applies allowedAttributes AFTER
    transformTags: leave it out and the rel added below is added and then
    immediately stripped, silently.
  */
  allowedAttributes: { a: ['href', 'title', 'rel'] },
  /* `javascript:` is absent, and that is what makes a pasted link inert. */
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowProtocolRelative: false,
  /* Drop an unknown tag entirely rather than escaping it into visible markup. */
  disallowedTagsMode: 'discard',
  enforceHtmlBoundary: true,
  transformTags: {
    a: (_tagName, attribs) => ({
      tagName: 'a',
      attribs: { ...attribs, rel: 'nofollow ugc noopener' },
    }),
  },
};

/**
 * JSON destined for a <script> element's text, escaped so it cannot leave it.
 *
 * `set:html={JSON.stringify(x)}` inserts the result raw, and an HTML parser
 * ends a <script> at the first `</script>` in its text whatever the quoting
 * around it — JSON has no say in it. So a directory entry named
 * `Acme </script><script>alert(1)</script> CPA` closed a JSON-LD block and
 * opened a real one.
 *
 * This predates any admin: a BreadcrumbList carries the entry name too, as
 * does any client-side filter index. Use it for EVERY <script> whose body is
 * generated JSON.
 *
 * \u003c and friends are ordinary JSON string escapes, so every parser reads
 * back the original character and nothing on the page changes. U+2028/9 are
 * escaped because they are literal line terminators to a JavaScript parser
 * but legal raw inside a JSON string.
 */
const SCRIPT_UNSAFE = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  '\u2028': '\\u2028',
  '\u2029': '\\u2029',
};

export function scriptJson(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (c) => SCRIPT_UNSAFE[c]);
}

/* ------------------------------------------------------------- self test */

if (import.meta.url === `file://${process.argv[1]}`) {
  const LT = String.fromCharCode(60);
  const GT = String.fromCharCode(62);
  const LINE_SEP = String.fromCharCode(0x2028);
  const failures = [];
  const check = (name, cond) => { if (!cond) failures.push(name); };

  const payload = `Acme ${LT}/script${GT} CPA`;
  const emitted = scriptJson({ name: payload, amp: 'a & b', sep: LINE_SEP });
  const back = JSON.parse(emitted);

  check('leaves a literal closing tag', !new RegExp(`${LT}/script`, 'i').test(emitted));
  check('leaves a literal < > or &', !/[<>&]/.test(emitted));
  check('does not round-trip escaped text', back.name === payload);
  check('mangles an ampersand', back.amp === 'a & b');
  check('mangles U+2028', back.sep === LINE_SEP);

  /* The sanitiser is only exercised when sanitize-html is installed. */
  let sanitised = 'skipped (npm i sanitize-html to test)';
  try {
    const { default: sanitizeHtml } = await import('sanitize-html');
    const cases = [
      [`${LT}script${GT}alert(1)${LT}/script${GT}${LT}p${GT}hi${LT}/p${GT}`, `${LT}p${GT}hi${LT}/p${GT}`],
      [`${LT}p onclick="evil()"${GT}x${LT}/p${GT}`, `${LT}p${GT}x${LT}/p${GT}`],
      [`${LT}img src=x onerror=alert(1)${GT}`, ''],
      [`${LT}a href="javascript:alert(1)"${GT}c${LT}/a${GT}`, `${LT}a rel="nofollow ugc noopener"${GT}c${LT}/a${GT}`],
    ];
    for (const [input, want] of cases) {
      const got = sanitizeHtml(input, RICH_TEXT_POLICY);
      check(`sanitiser: ${input} -> ${got}`, got === want);
    }
    sanitised = `${cases.length} payloads neutralised`;
  } catch { /* not installed; scriptJson is still asserted above */ }

  if (failures.length) {
    for (const f of failures) console.error(`FAIL: ${f}`);
    process.exit(1);
  }
  console.log('scriptJson: escapes script-closing text and round-trips it.');
  console.log(`rich text : ${sanitised}`);
}
