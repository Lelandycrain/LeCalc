import dictionary from './en.json';
import { getLanguage } from './language';

const en = dictionary as Record<string, string>;
const CJK = /[\u3400-\u9fff]/;

// User-authored content and math renderers must never be translated. The
// Chinese text inside these containers is data, not interface copy.
const SKIP_SUBTREE = [
  'script', 'style', 'code', 'pre', '.katex', '[contenteditable="true"]',
  '.ai-result', '.history-custom__title', '.history-custom__question',
  '.history-custom__approach', '.history-custom__result',
  '.notes-page-item__text strong'
].join(', ');
const NO_CHILDREN = 'textarea, input, math-field';
const TRANSLATABLE_ATTRIBUTES = ['title', 'aria-label', 'placeholder', 'alt'];
const PHRASES = Object.entries(en)
  .filter(([source]) => CJK.test(source) && source.length >= 3)
  .sort((a, b) => b[0].length - a[0].length);

function normalized(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Translate one complete text value. Unknown strings deliberately stay in Chinese. */
export function translateText(value: string): string {
  if (!CJK.test(value)) return value;
  const key = normalized(value);
  const translated = en[key];
  if (translated) {
    const leading = value.match(/^\s*/)?.[0] ?? '';
    const trailing = value.match(/\s*$/)?.[0] ?? '';
    return leading + translated + trailing;
  }
  // Dynamic messages often combine a static Chinese phrase with a number, a
  // symbol or a user expression. Reuse the translated phrases as a fallback so
  // those messages are still localized without translating the dynamic part.
  let next = value;
  let changed = false;
  for (const [source, target] of PHRASES) {
    if (next.includes(source)) {
      next = next.split(source).join(target);
      changed = true;
    }
  }
  return changed ? next : value;
}

function translateAttribute(element: Element, attribute: string): void {
  const value = element.getAttribute(attribute);
  if (!value || !CJK.test(value)) return;
  const next = translateText(normalized(value));
  if (next !== value) element.setAttribute(attribute, next);
}

function skipSubtree(element: Element): boolean {
  return !!element.closest(SKIP_SUBTREE);
}

function walk(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const parent = node.parentElement;
    if (!parent || skipSubtree(parent)) return;
    const value = node.nodeValue ?? '';
    const next = translateText(value);
    if (next !== value) node.nodeValue = next;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const element = node as Element;
  if (skipSubtree(element)) return;
  for (const attribute of TRANSLATABLE_ATTRIBUTES) translateAttribute(element, attribute);
  if (element.matches(NO_CHILDREN)) return;
  for (const child of Array.from(element.childNodes)) walk(child);
}

let observer: MutationObserver | null = null;
let scheduled = false;
const pending = new Set<Node>();

function flush(): void {
  scheduled = false;
  if (!observer) return;
  const nodes = Array.from(pending);
  pending.clear();
  observer.disconnect();
  try {
    for (const node of nodes) {
      if (node.isConnected) walk(node);
    }
  } finally {
    observe();
  }
}

function queue(node: Node): void {
  pending.add(node);
  if (scheduled) return;
  scheduled = true;
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(flush);
  else window.setTimeout(flush, 0);
}

function observe(): void {
  if (!observer || !document.body) return;
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: TRANSLATABLE_ATTRIBUTES
  });
}

/**
 * Install the English DOM localization layer. The language is read
 * synchronously from localStorage, so switching languages reloads the page and
 * all module-level static data is re-created in the selected language.
 */
export function initLanguage(): void {
  const language = getLanguage();
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
  if (language !== 'en' || observer) return;

  const title = 'LeCalc · 数学工作台';
  document.title = en[title] || document.title;
  const description = document.querySelector('meta[name="description"]');
  if (description) {
    const original = description.getAttribute('content') || '';
    const translated = en[normalized(original)];
    if (translated) description.setAttribute('content', translated);
  }

  observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const node of Array.from(mutation.addedNodes)) queue(node);
      } else if (mutation.type === 'characterData') {
        queue(mutation.target);
      } else if (mutation.type === 'attributes' && mutation.target instanceof Element) {
        for (const attribute of TRANSLATABLE_ATTRIBUTES) {
          if (mutation.attributeName === attribute) translateAttribute(mutation.target, attribute);
        }
      }
    }
  });
  observe();
  // React mounts immediately after this call; the observer translates each
  // inserted subtree as it appears.
}

/** Exposed for tests that want to drive DOM translation without installing an observer. */
export function translateDom(root: Node): void {
  walk(root);
}
