/* eslint-disable no-console */
import { decorateButtons } from './scripts.js';

/**
 * Re-decorates rich text elements edited in Universal Editor.
 * Moves `data-richtext-*` attributes off wrapper nodes when needed and
 * re-applies button decoration inside rich text containers.
 * @param {Element} [container=document] Root element to scan
 */
export function decorateRichtext(container = document) {
  const scope = container || document;

  scope.querySelectorAll('[data-richtext-prop]').forEach((el) => {
    const prop = el.getAttribute('data-richtext-prop');
    if (prop && !el.getAttribute('data-aue-prop')) {
      el.setAttribute('data-aue-prop', prop);
    }
    const type = el.getAttribute('data-richtext-type') || 'richtext';
    if (!el.getAttribute('data-aue-type')) {
      el.setAttribute('data-aue-type', type);
    }
    const label = el.getAttribute('data-richtext-label');
    if (label && !el.getAttribute('data-aue-label')) {
      el.setAttribute('data-aue-label', label);
    }
    const filter = el.getAttribute('data-richtext-filter');
    if (filter && !el.getAttribute('data-aue-filter')) {
      el.setAttribute('data-aue-filter', filter);
    }
  });

  decorateButtons(scope);
}

/**
 * Attaches Universal Editor rich text mutation/patch support.
 * @param {Element} [root=document] Element to observe
 */
export default function initRichtextSupport(root = document) {
  decorateRichtext(root);
}
