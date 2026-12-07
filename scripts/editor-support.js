import {
  decorateBlock,
  decorateIcons,
  decorateSections,
  loadBlock,
  loadSections,
} from './aem.js';
import { decorateButtons, decorateMain } from './scripts.js';
import { decorateRichtext } from './editor-support-rte.js';

/**
 * Finds the nearest instrumented element for a given UE event.
 * @param {CustomEvent} event Universal Editor custom event
 * @returns {Element|null} Instrumented DOM element
 */
function getEventTarget(event) {
  if (event.target instanceof Element) {
    return event.target.closest('[data-aue-resource]') || event.target;
  }
  return document.querySelector('main');
}

/**
 * Applies live DOM updates when content is modified in the Universal Editor.
 * @param {CustomEvent} event Universal Editor custom event
 * @returns {Promise<boolean>} True if changes were applied without reload
 */
async function applyChanges(event) {
  const target = getEventTarget(event);
  if (!target) return false;

  const resourceId = target.getAttribute('data-aue-resource')
    || event.detail?.request?.target?.resource;

  const response = await fetch(window.location.href, {
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (!response.ok) return false;

  const html = await response.text();
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const newMain = parsed.querySelector('main');
  const currentMain = document.querySelector('main');
  if (!newMain || !currentMain) return false;

  const blockEl = target.closest('.block');
  const sectionEl = target.closest('.section');

  if (resourceId && blockEl && blockEl.dataset.blockName) {
    const newResource = newMain.querySelector(`[data-aue-resource="${CSS.escape(resourceId)}"]`);
    const newBlock = newResource?.closest(`[data-block-name="${blockEl.dataset.blockName}"]`)
      || newResource?.closest(`.${blockEl.dataset.blockName}`);

    if (newBlock) {
      const parentSection = newBlock.closest('.section') || newBlock.parentElement;
      if (parentSection) {
        decorateIcons(parentSection);
        decorateButtons(parentSection);
      }
      decorateBlock(newBlock);
      blockEl.replaceWith(newBlock);
      await loadBlock(newBlock);
      decorateRichtext(newBlock);
      return true;
    }
  }

  if (resourceId && sectionEl) {
    const newSection = newMain.querySelector(`[data-aue-resource="${CSS.escape(resourceId)}"]`)
      ?.closest('.section')
      || newMain.querySelector(`[data-aue-resource="${CSS.escape(resourceId)}"]`);
    if (newSection) {
      decorateMain(newMain);
      const decoratedSection = newMain.querySelector(
        `[data-aue-resource="${CSS.escape(resourceId)}"]`,
      )?.closest('.section') || newMain.querySelector(
        `[data-aue-resource="${CSS.escape(resourceId)}"]`,
      );
      if (decoratedSection) {
        sectionEl.replaceWith(decoratedSection);
        await loadSections(currentMain);
        decorateRichtext(decoratedSection);
        return true;
      }
    }
  }

  decorateMain(newMain);
  decorateSections(newMain);
  currentMain.replaceChildren(...newMain.childNodes);
  await loadSections(currentMain);
  decorateRichtext(currentMain);
  return true;
}

/**
 * Handles Universal Editor DOM events for in-context editing.
 */
function attachEditorListeners() {
  const main = document.querySelector('main');
  if (!main) return;

  decorateRichtext(main);

  let updateQueue = Promise.resolve();
  const enqueueUpdate = (event) => {
    updateQueue = updateQueue.then(async () => {
      try {
        const applied = await applyChanges(event);
        if (!applied) window.location.reload();
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Universal Editor live update failed', err);
      }
    });
  };

  [
    'aue:content-add',
    'aue:content-move',
    'aue:content-remove',
    'aue:content-update',
  ].forEach((eventName) => {
    main.addEventListener(eventName, enqueueUpdate);
  });

  main.addEventListener('aue:content-patch', (event) => {
    const target = event.target instanceof Element ? event.target : main;
    if (target.closest('[data-richtext-prop]') || target.hasAttribute('data-richtext-prop')) {
      decorateRichtext(target.closest('.section') || main);
      return;
    }
    enqueueUpdate(event);
  });

  main.addEventListener('aue:ui-select', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  });
}

attachEditorListeners();
