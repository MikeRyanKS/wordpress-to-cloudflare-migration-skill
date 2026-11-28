#!/usr/bin/env node
/**
 * The style signature used to compare this build against the live WordPress
 * site. Paste the IIFE below into a browser console on each site and diff the
 * two outputs.
 *
 *   node scripts/style-signature.mjs   # prints the snippet
 *
 * It exists because comparing by eye kept missing things. Three rounds of
 * looking at screenshots found less than one run of this did: it walks every
 * visible text node and reports the size, weight and colour of the element
 * that ACTUALLY owns the text, grouped and counted.
 *
 * That last part is the point. On an Elementor site the outer tag is
 * frequently not what you see — the entry title is an <h1> at 56px wrapping a
 * <span> at 28px, and measuring the h1 gives a number that appears nowhere on
 * screen.
 */
console.log(`(() => {
  const norm = (s) => s.replace(/\\s+/g, ' ').trim();
  const rows = [];
  const walk = (el) => {
    for (const n of el.childNodes) {
      if (n.nodeType === 3) {
        const t = norm(n.textContent);
        if (t.length > 2 && t.length < 90) {
          const p = n.parentElement; if (!p) continue;
          const r = p.getBoundingClientRect(); if (!r.width || !r.height) continue;
          const s = getComputedStyle(p);
          rows.push({ t, k: s.fontSize + '|' + s.fontWeight + '|' + s.color });
        }
      } else if (n.nodeType === 1) {
        const s = getComputedStyle(n);
        if (s.display === 'none' || s.visibility === 'hidden') continue;
        if (/^(SCRIPT|STYLE|NOSCRIPT|svg)$/i.test(n.tagName)) continue;
        walk(n);
      }
    }
  };
  walk(document.body);
  const g = {};
  for (const r of rows) (g[r.k] ||= []).push(r.t);
  return Object.entries(g)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([k, v]) => String(v.length).padStart(3) + '  ' + k + '  :: ' + v[0].slice(0, 40))
    .join('\\n');
})()`);
