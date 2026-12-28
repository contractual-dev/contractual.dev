/* Astro client-side enhancements for the Changesets documentation UI.
 * The VitePress-compatible markup and CSS are distributed under MIT.
 */

import type MiniSearch from 'minisearch';
import type { SearchResult } from 'minisearch';

type SearchEntry = { id: string; title: string; titles: string[]; text: string };
type SearchHit = SearchEntry & { id: string; match: Record<string, string[]> };

function isSearchHit(result: SearchResult): result is SearchResult & SearchHit {
  return typeof result.id === 'string' && typeof result.title === 'string' &&
    Array.isArray(result.titles) && result.titles.every((title: unknown) => typeof title === 'string');
}

type OutlineHeading = {
  element: HTMLElement;
  title: string;
  link: string;
  level: number;
  children: OutlineHeading[];
};

const root = document.documentElement;
const themeKey = 'vitepress-theme-appearance';
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const nav = document.querySelector<HTMLElement>('.VPNav');
const navbar = nav?.querySelector<HTMLElement>('.VPNavBar');
const navBody = navbar?.querySelector<HTMLElement>('.content-body');
const hamburger = nav?.querySelector<HTMLButtonElement>('.VPNavBarHamburger');
const sidebar = document.querySelector<HTMLElement>('.VPSidebar');
const sidebarButton = document.querySelector<HTMLButtonElement>('.VPLocalNav button.menu');
const backdrop = document.querySelector<HTMLElement>('.VPBackdrop');
const scrollLocks = new Set<string>();
let originalOverflow = '';

function readStorage(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeStorage(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* storage disabled */ }
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K, classes = '', scopes: string[] = [], text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  for (const scope of scopes) node.setAttribute(`data-v-${scope}`, '');
  if (text !== undefined) node.textContent = text;
  return node;
}

function setLock(name: string, locked: boolean) {
  if (locked && !scrollLocks.size) originalOverflow = document.body.style.overflow;
  if (locked) scrollLocks.add(name);
  else if (!scrollLocks.delete(name)) return;
  document.body.style.overflow = scrollLocks.size ? 'hidden' : originalOverflow;
}

function applyTheme() {
  const preference = readStorage(themeKey);
  const dark = !preference || preference === 'auto' ? systemTheme.matches : preference === 'dark';
  root.classList.toggle('dark', dark);
  for (const button of document.querySelectorAll<HTMLButtonElement>('.VPSwitchAppearance')) {
    button.setAttribute('aria-checked', String(dark));
    button.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
  }
}

applyTheme();
systemTheme.addEventListener('change', applyTheme);
window.addEventListener('storage', (event) => {
  if (event.key === themeKey) applyTheme();
});
document.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || !event.target.closest('.VPSwitchAppearance')) return;
  const dark = !root.classList.contains('dark');
  writeStorage(themeKey, dark ? 'dark' : 'light');
  root.classList.toggle('dark', dark);
  for (const button of document.querySelectorAll<HTMLButtonElement>('.VPSwitchAppearance')) {
    button.setAttribute('aria-checked', String(dark));
    button.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
  }
});

const cleanups = new WeakMap<HTMLElement, () => void>();
function setupFlyout(flyout: HTMLElement) {
  if (cleanups.has(flyout)) return;
  const button = flyout.querySelector<HTMLButtonElement>(':scope > button');
  const menu = flyout.querySelector<HTMLElement>(':scope > .menu');
  if (!button || !menu) return;
  let openedByHover = false;
  const open = () => button.getAttribute('aria-expanded') === 'true';
  const close = () => {
    button.setAttribute('aria-expanded', 'false');
    openedByHover = false;
  };
  const show = () => {
    for (const other of document.querySelectorAll<HTMLElement>('.VPFlyout')) {
      if (other !== flyout) other.querySelector(':scope > button')?.setAttribute('aria-expanded', 'false');
    }
    button.setAttribute('aria-expanded', 'true');
  };
  const pointerEnter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !open()) {
      show(); openedByHover = true;
    }
  };
  const pointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const target = event.relatedTarget;
    if (target instanceof Node && (button.contains(target) || menu.contains(target))) return;
    close();
  };
  const outside = (event: PointerEvent) => {
    if (event.target instanceof Node && !flyout.contains(event.target)) close();
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && open()) {
      const focusedInside = flyout.contains(document.activeElement);
      close();
      if (focusedInside) button.focus();
    }
  };
  button.addEventListener('pointerenter', pointerEnter);
  button.addEventListener('pointerleave', pointerLeave);
  menu.addEventListener('pointerleave', pointerLeave);
  button.addEventListener('click', () => {
    if (open() && openedByHover) { openedByHover = false; return; }
    if (open()) close(); else show();
  });
  flyout.addEventListener('focusout', (event) => {
    if (!(event.relatedTarget instanceof Node) || !flyout.contains(event.relatedTarget)) close();
  });
  document.addEventListener('pointerdown', outside);
  document.addEventListener('keydown', keydown);
  cleanups.set(flyout, () => {
    document.removeEventListener('pointerdown', outside);
    document.removeEventListener('keydown', keydown);
  });
}

for (const flyout of document.querySelectorAll<HTMLElement>('.VPFlyout')) setupFlyout(flyout);

function buildSwitchRow(classes: string, scope: string, id: string) {
  const row = element('div', `VPNavAppearance ${classes}`, ['64774011', scope]);
  const label = element('p', 'text', ['64774011'], 'Appearance');
  label.id = id;
  const button = document.querySelector<HTMLButtonElement>('.VPNavBarAppearance .VPSwitchAppearance')?.cloneNode(true) as HTMLButtonElement | undefined;
  if (button) {
    button.setAttribute('aria-labelledby', id);
    row.append(label, button);
  }
  return row;
}

let mobileScreen: HTMLElement | null = null;
function closeScreen(restoreFocus = false) {
  mobileScreen?.remove(); mobileScreen = null;
  hamburger?.classList.remove('active');
  hamburger?.setAttribute('aria-expanded', 'false');
  navbar?.classList.remove('screen-open');
  setLock('navigation', false);
  if (restoreFocus) hamburger?.focus();
}

function openScreen() {
  if (!nav || !hamburger) return;
  closeSidebar(); closeMobileOutline();
  const screen = element('div', 'VPNavScreen', ['f4659e22', 'd6f29836']);
  screen.id = 'VPNavScreen';
  const container = element('div', 'container', ['f4659e22']);
  const menu = element('nav', 'VPNavMenu VPNavScreenMenu menu', ['b3a280ab', 'f4659e22']);
  menu.setAttribute('aria-label', 'Main Navigation');
  const list = element('ul', 'list', ['b3a280ab']);
  const originalItems = navbar?.querySelectorAll<HTMLElement>('.VPNavBarMenu > ul > li') ?? [];
  for (const [index, original] of Array.from(originalItems).entries()) {
    const item = element('li', '', ['b3a280ab']);
    const dropdown = original.querySelector('.VPFlyout');
    if (!dropdown) {
      const link = original.querySelector('a')?.cloneNode(true) as HTMLAnchorElement | undefined;
      if (link) {
        link.classList.replace('VPNavBarMenuLink', 'VPNavScreenMenuLink');
        item.append(link);
      }
    } else {
      const group = element('div', 'VPNavMenuGroup VPNavScreenMenuGroup', ['7ff2ed88', 'b3a280ab']);
      if (dropdown.classList.contains('active')) group.classList.add('active');
      const button = element('button', 'button', ['7ff2ed88']);
      button.type = 'button'; button.setAttribute('aria-expanded', 'false');
      const items = element('ul', 'items', ['7ff2ed88']);
      items.id = `mobile-menu-${index}`;
      button.setAttribute('aria-controls', items.id); items.style.display = 'none';
      const title = dropdown.querySelector('button .text span[dir="auto"]')?.textContent ?? '';
      const titleText = element('span', 'button-text', ['7ff2ed88'], title);
      titleText.dir = 'auto';
      const icon = element('span', 'vpi-plus button-icon', ['7ff2ed88']);
      icon.setAttribute('aria-hidden', 'true');
      button.append(titleText, icon);
      for (const source of dropdown.querySelectorAll<HTMLElement>('.VPMenuLink')) {
        const child = source.cloneNode(true) as HTMLElement;
        child.setAttribute('data-v-7ff2ed88', '');
        child.removeAttribute('data-v-21c4c638');
        child.querySelector('a')?.classList.add('VPNavScreenMenuGroupLink');
        items.append(child);
      }
      button.addEventListener('click', () => {
        const opened = !group.classList.contains('open');
        group.classList.toggle('open', opened);
        button.setAttribute('aria-expanded', String(opened));
        items.style.display = opened ? '' : 'none';
      });
      group.append(button, items); item.append(group);
    }
    list.append(item);
  }
  menu.append(list); container.append(menu);
  container.append(buildSwitchRow('VPNavScreenAppearance appearance', 'f4659e22', 'mobile-appearance-label'));
  const socials = navbar?.querySelector('.VPNavBarSocialLinks')?.cloneNode(true) as HTMLElement | undefined;
  if (socials) {
    socials.classList.replace('VPNavBarSocialLinks', 'VPNavScreenSocialLinks');
    socials.classList.remove('collapsed');
    socials.removeAttribute('data-v-1e961254');
    socials.setAttribute('data-v-f4659e22', ''); container.append(socials);
  }
  screen.append(container); nav.append(screen); mobileScreen = screen;
  hamburger.classList.add('active'); hamburger.setAttribute('aria-expanded', 'true');
  hamburger.setAttribute('aria-controls', 'VPNavScreen'); navbar?.classList.add('screen-open');
  setLock('navigation', true); applyTheme();
  screen.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) closeScreen();
  });
}

hamburger?.addEventListener('click', () => mobileScreen ? closeScreen(true) : openScreen());

function closeSidebar(restoreFocus = false) {
  sidebar?.classList.remove('open');
  sidebarButton?.setAttribute('aria-expanded', 'false');
  if (backdrop) backdrop.hidden = true;
  setLock('sidebar', false);
  if (restoreFocus) sidebarButton?.focus();
}
function openSidebar() {
  if (!sidebar) return;
  closeScreen(); closeMobileOutline();
  sidebar.classList.add('open');
  sidebarButton?.setAttribute('aria-expanded', 'true');
  if (backdrop) { backdrop.classList.add('backdrop'); backdrop.hidden = false; }
  setLock('sidebar', true);
  sidebar.querySelector<HTMLElement>('nav')?.focus({ preventScroll: true });
}
sidebarButton?.addEventListener('click', () => sidebar?.classList.contains('open') ? closeSidebar(true) : openSidebar());
backdrop?.addEventListener('click', () => closeSidebar(true));
sidebar?.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('a')) closeSidebar();
});
if (sidebar && sidebarButton && document.body.classList.contains('docs-theme')) {
  sidebarButton.setAttribute('aria-label', 'Documentation menu');
  const menuLabel = sidebarButton.querySelector('.menu-text');
  if (menuLabel) menuLabel.textContent = 'Contents';

  const heading = element('div', 'docs-sidebar-heading');
  const close = element('button', 'docs-sidebar-close', [], 'Close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close documentation menu');
  close.addEventListener('click', () => closeSidebar(true));
  heading.append(element('span', '', [], 'Documentation'), close);
  sidebar.querySelector('nav')?.before(heading);
}
// The theme hides the drawer on desktop. Keep its active item visible when a
// new document is opened from farther down the navigation tree.
const currentSidebarLink = sidebar?.querySelector<HTMLElement>('[aria-current="page"]');
if (sidebar && currentSidebarLink && matchMedia('(min-width: 60rem)').matches) {
  const rect = currentSidebarLink.getBoundingClientRect();
  if (rect.bottom > innerHeight) sidebar.scrollTop += rect.top - innerHeight / 2;
}

// Priority+ navigation overflow at tablet sizes. The original CSS already
// contains all styling for the More options flyout.
function setupNavOverflow() {
  if (!navBody) return;
  const menu = navBody.querySelector<HTMLElement>('.VPNavBarMenu');
  const appearance = navBody.querySelector<HTMLElement>('.VPNavBarAppearance');
  const socials = navBody.querySelector<HTMLElement>('.VPNavBarSocialLinks');
  if (!menu || !appearance || !socials) return;
  const menuItems = Array.from(menu.querySelectorAll<HTMLElement>(':scope > ul > li'));
  let extra: HTMLElement | null = null;
  let state = '';
  function renderExtra(visible: number, showAppearance: boolean, showSocials: boolean) {
    const signature = `${visible}-${showAppearance}-${showSocials}`;
    if (state === signature) return;
    state = signature;
    if (extra) { cleanups.get(extra)?.(); extra.remove(); extra = null; }
    menuItems.forEach((item, index) => item.classList.toggle('collapsed', index >= visible));
    appearance!.classList.toggle('collapsed', !showAppearance);
    socials!.classList.toggle('collapsed', !showSocials);
    if (visible === menuItems.length && showAppearance && showSocials) return;
    extra = element('div', 'VPFlyout VPNavBarExtra extra', ['d7a3c25e', 'e2797b95', '1e961254']);
    const button = element('button', 'button', ['d7a3c25e']);
    button.type = 'button'; button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', 'vp-extra-menu'); button.setAttribute('aria-label', 'More options');
    button.append(element('span', 'vpi-ellipsis icon', ['d7a3c25e']));
    const panel = element('div', 'menu', ['d7a3c25e']); panel.id = 'vp-extra-menu';
    const inner = element('div', 'VPMenu', ['21c4c638', 'd7a3c25e']);
    if (visible < menuItems.length) {
      const list = element('ul', 'items', ['21c4c638']);
      for (const item of menuItems.slice(visible)) {
        const dropdown = item.querySelector('.VPFlyout');
        if (dropdown) {
          const group = element('li', 'VPMenuGroup', ['21c4c638', '0cc35ea5']);
          group.append(element('p', 'title', ['0cc35ea5'], dropdown.querySelector('button .text span[dir="auto"]')?.textContent ?? ''));
          for (const link of dropdown.querySelectorAll<HTMLElement>('.VPMenuLink')) group.append(link.cloneNode(true));
          list.append(group);
        } else {
          const entry = element('li', 'VPMenuLink', ['21c4c638', '6d7d4e1a']);
          const link = item.querySelector('a')?.cloneNode(true) as HTMLElement | undefined;
          if (link) { link.classList.remove('VPNavMenuLink', 'VPNavBarMenuLink'); link.setAttribute('data-v-6d7d4e1a', ''); entry.append(link); }
          list.append(entry);
        }
      }
      inner.append(list);
    }
    if (!showAppearance) {
      const group = element('div', 'group', ['e2797b95']);
      group.append(buildSwitchRow('menu-appearance', 'e2797b95', 'extra-appearance-label')); inner.append(group);
    }
    if (!showSocials) {
      const group = element('div', 'group', ['e2797b95']);
      const row = element('div', 'item social-links', ['e2797b95']);
      const links = socials!.cloneNode(true) as HTMLElement;
      links.className = 'VPSocialLinks social-links-list';
      links.removeAttribute('data-v-1e961254'); links.setAttribute('data-v-e2797b95', '');
      row.append(links); group.append(row); inner.append(group);
    }
    panel.append(inner); extra.append(button, panel);
    navBody!.insertBefore(extra, hamburger ?? null); setupFlyout(extra); applyTheme();
  }
  let scheduled = false;
  function resize() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (innerWidth < 768) { renderExtra(menuItems.length, true, true); return; }
      const width = (node: HTMLElement) => Math.max(node.offsetWidth, node.scrollWidth);
      const fixedWidth = Array.from(navBody!.children).reduce((sum, child) =>
        child === menu || child === extra || child === appearance || child === socials ? sum : sum + (child as HTMLElement).offsetWidth, 0);
      const available = navBody!.clientWidth - fixedWidth - 24;
      const itemWidths = menuItems.map(width);
      const total = itemWidths.reduce((sum, value) => sum + value, 0);
      const appearanceWidth = width(appearance!); const socialsWidth = width(socials!);
      if (total + appearanceWidth + socialsWidth <= available) { renderExtra(menuItems.length, true, true); return; }
      const budget = available - (extra?.offsetWidth || 44);
      if (total > budget) {
        let used = 0; let visible = 0;
        for (const itemWidth of itemWidths) { if (used + itemWidth > budget) break; used += itemWidth; visible++; }
        renderExtra(visible, false, false);
      } else {
        const showAppearance = total + appearanceWidth <= budget;
        renderExtra(menuItems.length, showAppearance, showAppearance && total + appearanceWidth + socialsWidth <= budget);
      }
    });
  }
  resize(); window.addEventListener('resize', resize); document.fonts?.ready.then(resize);
}
setupNavOverflow();

function collectHeadings(): OutlineHeading[] {
  const headings: OutlineHeading[] = [];
  const stack: Array<OutlineHeading | { level: number; ignored: true }> = [];
  for (const heading of document.querySelectorAll<HTMLElement>('.VPDoc h1, .VPDoc h2, .VPDoc h3, .VPDoc h4, .VPDoc h5, .VPDoc h6')) {
    if (!heading.id || !heading.hasChildNodes()) continue;
    const level = Number(heading.tagName[1]);
    while (stack.length && stack.at(-1)!.level >= level) stack.pop();
    const parent = stack.at(-1);
    if (heading.classList.contains('ignore-header') || (parent && 'ignored' in parent)) {
      stack.push({ level, ignored: true }); continue;
    }
    if (level < 2 || level > 3) continue;
    const title = Array.from(heading.childNodes).map(node => {
      if (node instanceof Element && /\b(?:VPBadge|header-anchor|footnote-ref|ignore-header)\b/.test(node.className)) return '';
      return node.textContent ?? '';
    }).join('').trim();
    const entry: OutlineHeading = { element: heading, level, title, link: `#${heading.id}`, children: [] };
    if (parent && !('ignored' in parent)) parent.children.push(entry); else headings.push(entry);
    stack.push(entry);
  }
  return headings;
}

const outline = collectHeadings();
const flatten = (entries: OutlineHeading[]): OutlineHeading[] => entries.flatMap(entry => [entry, ...flatten(entry.children)]);
const allHeadings = flatten(outline);
const aside = document.querySelector<HTMLElement>('.VPDocAsideOutline');
const outlineRoot = aside?.querySelector<HTMLElement>('.VPDocOutlineItem.root');
const marker = aside?.querySelector<HTMLElement>('.outline-marker');
const localNav = document.querySelector<HTMLElement>('.VPLocalNav');
const outlineDropdown = localNav?.querySelector<HTMLElement>('.VPLocalNavOutlineDropdown');
const outlineTrigger = outlineDropdown?.querySelector<HTMLButtonElement>('button');
let previousActive: HTMLAnchorElement | undefined;
let mobileOutline: HTMLElement | null = null;

function appendOutline(list: HTMLElement, entries: OutlineHeading[]) {
  for (const heading of entries) {
    const item = element('li', '', ['476e084a']);
    const link = element('a', 'outline-link', ['476e084a']);
    link.href = heading.link; link.title = heading.title;
    link.append(element('bdi', '', ['476e084a'], heading.title));
    item.append(link);
    if (heading.children.length) {
      const nested = element('ul', 'VPDocOutlineItem nested', ['476e084a']);
      appendOutline(nested, heading.children); item.append(nested);
    }
    list.append(item);
  }
}
if (outlineRoot && outline.length) { outlineRoot.replaceChildren(); appendOutline(outlineRoot, outline); }
aside?.classList.toggle('has-outline', outline.length > 0);
localNav?.classList.toggle('empty', !outline.length);
localNav?.classList.toggle('fixed', !outline.length && !sidebar);
navbar?.classList.toggle('has-local-nav', !!outline.length);
function updateActiveOutline(hash?: string) {
  if (!aside || !marker || innerWidth < 1280) return;
  let active = hash;
  if (!hash) {
    const top = scrollY;
    if (top >= 1 && top + innerHeight >= document.documentElement.scrollHeight - 2) active = allHeadings.at(-1)?.link;
    else if (top >= 1) {
      for (const heading of allHeadings) {
        const margin = parseFloat(getComputedStyle(heading.element).scrollMarginTop) || 0;
        const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
        if (heading.element.getBoundingClientRect().top > Math.max(padding, margin) + 4) break;
        active = heading.link;
      }
    }
  }
  const selected = Array.from(aside.querySelectorAll<HTMLAnchorElement>('a.outline-link')).find(a => a.getAttribute('href') === active);
  if (selected === previousActive) return;
  previousActive?.classList.remove('active'); previousActive = selected;
  if (selected) {
    selected.classList.add('active');
    const offset = selected.offsetTop + ((selected.offsetParent as HTMLElement)?.offsetTop || 0) + (selected.offsetHeight - marker.offsetHeight) / 2;
    marker.style.top = `${offset}px`; marker.style.opacity = '1';
    const scrollContainer = aside.closest('.aside-container');
    if (scrollContainer) {
      const bounds = scrollContainer.getBoundingClientRect(); const selectedBounds = selected.getBoundingClientRect();
      if (selectedBounds.top < bounds.top + 80 || selectedBounds.bottom > bounds.bottom - 24) selected.scrollIntoView({ block: 'nearest' });
    }
  } else { marker.style.top = ''; marker.style.opacity = '0'; }
}
aside?.addEventListener('click', (event) => {
  if (event.target instanceof Element) {
    const link = event.target.closest<HTMLAnchorElement>('a.outline-link');
    if (link) updateActiveOutline(link.getAttribute('href') ?? '');
  }
});
function closeMobileOutline() {
  mobileOutline?.remove(); mobileOutline = null;
  outlineTrigger?.classList.remove('open');
  outlineTrigger?.setAttribute('aria-expanded', 'false');
  setLock('outline', false);
}
function openMobileOutline() {
  if (!outlineTrigger || !outlineDropdown) return;
  closeScreen(); closeSidebar();
  const items = element('div', 'items', ['8e42a8f9']); items.id = 'vp-mobile-outline';
  const header = element('div', 'header', ['8e42a8f9']);
  const top = element('a', 'top-link', ['8e42a8f9'], 'Return to top'); top.href = '#';
  const content = element('div', 'outline', ['8e42a8f9']);
  const list = element('ul', 'VPDocOutlineItem nested', ['476e084a', '8e42a8f9']);
  appendOutline(list, outline); content.append(list); header.append(top); items.append(header, content);
  outlineDropdown.append(items); mobileOutline = items;
  const navHeight = navbar?.offsetHeight ?? 64;
  outlineDropdown.style.setProperty('--vp-vh', `${innerHeight + Math.min(scrollY - navHeight, 0)}px`);
  outlineTrigger.classList.add('open'); outlineTrigger.setAttribute('aria-expanded', 'true');
  setLock('outline', true);
  items.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a')) closeMobileOutline();
  });
  top.addEventListener('click', (event) => { event.preventDefault(); window.scrollTo({top: 0, behavior: 'smooth'}); });
}
if (outlineTrigger && outline.length) {
  outlineTrigger.replaceChildren(
    element('span', 'menu-text', ['8e42a8f9'], 'On this page'),
    element('span', 'vpi-chevron-right icon', ['8e42a8f9']),
  );
  outlineTrigger.setAttribute('aria-expanded', 'false');
  outlineTrigger.setAttribute('aria-controls', 'vp-mobile-outline');
  outlineTrigger.addEventListener('click', () => mobileOutline ? closeMobileOutline() : openMobileOutline());
} else if (outlineTrigger) {
  outlineTrigger.addEventListener('click', () => window.scrollTo({top: 0, behavior: 'smooth'}));
}
document.addEventListener('pointerdown', (event) => {
  if (mobileOutline && event.target instanceof Node && !outlineDropdown?.contains(event.target)) closeMobileOutline();
});
let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false; navbar?.classList.toggle('top', scrollY <= 0);
    if (!outline.length && !sidebar && localNav) localNav.hidden = scrollY < (navbar?.offsetHeight ?? 64);
    updateActiveOutline();
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('hashchange', () => updateActiveOutline(decodeURIComponent(location.hash)));
window.addEventListener('resize', () => {
  if (innerWidth >= 768) closeScreen();
  if (innerWidth >= 960) closeSidebar();
  if (innerWidth >= 1280) closeMobileOutline();
  updateActiveOutline();
});
onScroll();

// VitePress formats these empty SSR time elements in the browser's locale.
const dateFormatter = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'medium' });
for (const time of document.querySelectorAll<HTMLTimeElement>('.VPLastUpdated time[datetime]')) {
  const value = new Date(time.dateTime);
  if (!Number.isNaN(value.getTime())) time.textContent = dateFormatter.format(value);
}

const codeGroups = Array.from(document.querySelectorAll<HTMLElement>('.vp-code-group')).map(group => {
  const labels = Array.from(group.querySelectorAll<HTMLLabelElement>('.tabs > label'));
  const blocks = Array.from(group.querySelectorAll<HTMLElement>('.blocks > div'));
  const key = `vitepress-sync-code-groups:${labels.map(label => label.dataset.title ?? label.textContent ?? '').sort((a, b) => a.localeCompare(b)).join('-')}`;
  function select(title: string) {
    const index = labels.findIndex(label => (label.dataset.title ?? label.textContent) === title);
    if (index < 0) return;
    blocks.forEach((block, i) => block.classList.toggle('active', i === index));
    const input = labels[index].control as HTMLInputElement | null;
    if (input) input.checked = true;
  }
  const selected = readStorage(key);
  if (selected) select(selected);
  labels.forEach(label => label.control?.addEventListener('change', () => {
    const value = label.dataset.title ?? label.textContent ?? '';
    writeStorage(key, value);
    codeGroups.filter(item => item.key === key).forEach(item => item.select(value));
  }));
  return { key, select };
});

window.addEventListener('storage', (event) => {
  if (event.key && event.newValue) codeGroups.filter(group => group.key === event.key).forEach(group => group.select(event.newValue!));
});

async function copyText(text: string, button: HTMLButtonElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const input = element('textarea');
    input.value = text;
    input.readOnly = true;
    input.style.position = 'fixed';
    input.style.top = '0';
    input.style.opacity = '0';
    input.style.pointerEvents = 'none';
    document.body.append(input);
    try {
      input.focus({ preventScroll: true });
      input.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      input.remove();
      button.focus({ preventScroll: true });
    }
  }
}

// Native Markdown fences use a static toolbar and preserve their exact text.
for (const snippet of document.querySelectorAll<HTMLElement>('.relay-code-snippet')) {
  const pre = snippet.querySelector<HTMLPreElement>('pre');
  const code = pre?.querySelector<HTMLElement>('code');
  const copy = snippet.querySelector<HTMLButtonElement>('.relay-code-copy');
  const label = copy?.querySelector<HTMLElement>('.relay-code-copy-label');
  const wrap = snippet.querySelector<HTMLButtonElement>('.relay-code-wrap');
  const status = snippet.querySelector<HTMLElement>('.relay-code-status');
  if (!pre || !code || !copy || !label || !wrap || !status) continue;

  let wrapped = false;
  let autoWrap = matchMedia('(max-width: 640px)').matches;
  let copying = false;
  let feedbackTimer = 0;

  const setWrapped = (value: boolean) => {
    wrapped = value;
    snippet.dataset.wrapped = String(wrapped);
    wrap.setAttribute('aria-pressed', String(wrapped));
    if (wrapped) pre.scrollLeft = 0;
  };
  const updateWrapControl = () => {
    const overflowing = pre.scrollWidth > pre.clientWidth + 1;
    if (autoWrap && overflowing && !wrapped) setWrapped(true);
    wrap.hidden = !wrapped && !overflowing;
  };
  wrap.addEventListener('click', () => {
    autoWrap = false;
    setWrapped(!wrapped);
    updateWrapControl();
  });
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(updateWrapControl);
    observer.observe(pre);
    observer.observe(code);
  } else {
    window.addEventListener('resize', updateWrapControl);
  }
  document.fonts?.ready.then(updateWrapControl);
  updateWrapControl();

  copy.hidden = false;
  copy.addEventListener('click', async () => {
    if (copying) return;
    copying = true;
    clearTimeout(feedbackTimer);
    status.textContent = '';
    copy.setAttribute('aria-busy', 'true');
    const copied = await copyText(code.textContent ?? '', copy);
    copying = false;
    copy.removeAttribute('aria-busy');
    copy.dataset.state = copied ? 'copied' : 'failed';
    label.textContent = copied ? 'Copied' : 'Copy failed';
    status.textContent = copied ? 'Code copied to clipboard.' : 'Could not copy code. Select the code and copy it manually.';
    feedbackTimer = window.setTimeout(() => {
      delete copy.dataset.state;
      label.textContent = 'Copy';
      status.textContent = '';
    }, copied ? 2000 : 4000);
  });
}

const copyTimers = new WeakMap<HTMLButtonElement, number>();
for (const button of document.querySelectorAll<HTMLButtonElement>('.vp-doc button.copy')) {
  button.addEventListener('click', async () => {
    const source = button.parentElement?.querySelector('pre code')?.cloneNode(true) as HTMLElement | undefined;
    if (!source) return;
    source.querySelectorAll('[style*="user-select:none"], .diff.remove, .line.remove').forEach(node => node.remove());
    const text = (source.textContent ?? '').trimEnd();
    const copied = await copyText(text, button);
    button.classList.toggle('copied', copied);
    button.classList.toggle('copy-failed', !copied);
    clearTimeout(copyTimers.get(button));
    copyTimers.set(button, window.setTimeout(() => button.classList.remove('copied', 'copy-failed'), 2000));
  });
}

// Local search. The index consists entirely of the website's static routes and
// heading text. No service or network search API is needed.
let localSearch: MiniSearch<SearchEntry> | undefined;
let searchModal: HTMLElement | null = null;
let searchTrigger: HTMLElement | null = null;
let searchPromise: Promise<MiniSearch<SearchEntry>> | undefined;
let detailed = readStorage('vitepress:local-search-detailed-list') === 'true';
const searchScope = ['652f7338'];
const wordBoundary = /[\n\r\p{Z}\p{P}]+/u;
const cjkSegments = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]+|[^\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]+/gu;
const beginsCjk = /^[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]/u;
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : undefined;

// Tokenization and search options used by the MIT-licensed reference build.
// The index is the serialized index from that exact revision, so its ranking,
// document identifiers and breadcrumbs remain identical to the original.
function tokenizeSearchText(text: string): string[] {
  const words = text.split(wordBoundary);
  if (!segmenter) return words;
  return words.flatMap(word => word.match(cjkSegments)?.flatMap(part =>
    beginsCjk.test(part) ? Array.from(segmenter.segment(part), entry => entry.segment) : part,
  ) ?? word);
}

async function loadSearch() {
  const [{ default: Search }, { docsOutline }] = await Promise.all([
    import('minisearch'), import('../data/docs-outline'),
  ]);
  const search = new Search<SearchEntry>({
    fields: ['title', 'titles', 'text'],
    storeFields: ['title', 'titles'],
    tokenize: tokenizeSearchText,
    searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 4, text: 2, titles: 1 } },
  });
  search.addAll(docsOutline.flatMap((group) => group.pages.map((page) => ({
    id: page.path,
    title: page.title,
    titles: [group.title],
    text: `${page.question} ${page.sections.join(' ')}`,
  }))));
  return search;
}

const excerptPages = new Map<string, Promise<Map<string, string>>>();
async function fetchExcerpt(id: string) {
  const [page, anchor] = id.split('#');
  let request = excerptPages.get(page);
  if (!request) {
    request = fetch(page).then(async (response) => {
      if (!response.ok) return new Map<string, string>();
      const parsed = new DOMParser().parseFromString(await response.text(), 'text/html');
      const sections = new Map<string, string>();
      for (const heading of parsed.querySelectorAll('.vp-doc h1[id], .vp-doc h2[id], .vp-doc h3[id], .vp-doc h4[id], .vp-doc h5[id], .vp-doc h6[id]')) {
        let html = '';
        for (let sibling = heading.nextElementSibling; sibling && !/^H[1-6]$/.test(sibling.tagName); sibling = sibling.nextElementSibling) html += sibling.outerHTML;
        sections.set(heading.id, html);
      }
      return sections;
    }).catch(() => new Map<string, string>());
    if (excerptPages.size >= 16) excerptPages.delete(excerptPages.keys().next().value!);
    excerptPages.set(page, request);
  }
  return (await request).get(decodeURIComponent(anchor ?? '')) ?? '';
}
function highlightExcerpt(node: HTMLElement, terms: string[]) {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const text of nodes) {
    if (text.parentElement?.closest('script,style,mark')) continue;
    const span = document.createElement('span'); highlighted(span, text.textContent ?? '', terms);
    if (span.querySelector('mark')) text.replaceWith(...span.childNodes);
  }
}

function highlighted(node: HTMLElement, text: string, terms: string[]) {
  const safe = terms.filter(Boolean).map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!safe.length) { node.textContent = text; return; }
  const pattern = new RegExp(`(${safe.join('|')})`, 'gi');
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    node.append(document.createTextNode(text.slice(last, match.index)));
    const mark = element('mark', '', [], match[0]); mark.setAttribute('data-markjs', 'true'); node.append(mark);
    last = (match.index ?? 0) + match[0].length;
  }
  node.append(document.createTextNode(text.slice(last)));
}
function closeSearch(restoreFocus = true) {
  searchModal?.remove(); searchModal = null; setLock('search', false);
  if (restoreFocus) searchTrigger?.focus(); searchTrigger = null;
}
function openSearch() {
  if (!document.querySelector('.VPNavBarSearchButton')) return;
  if (searchModal) return;
  closeScreen(); closeSidebar(); closeMobileOutline();
  searchTrigger = document.activeElement as HTMLElement | null;
  const modal = element('div', 'VPLocalSearchBox', searchScope);
  modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-labelledby', 'localsearch-label');
  const overlay = element('div', 'backdrop', searchScope);
  overlay.addEventListener('click', () => closeSearch());
  const shell = element('div', 'shell', searchScope);
  const form = element('form', 'search-bar', searchScope);
  const label = element('label', '', searchScope); label.title = 'Search'; label.id = 'localsearch-label'; label.htmlFor = 'localsearch-input';
  const searchIcon = element('span', 'vpi-search search-icon local-search-icon', searchScope); searchIcon.setAttribute('aria-hidden', 'true'); label.append(searchIcon);
  const before = element('div', 'search-actions before', searchScope);
  const back = element('button', 'back-button', searchScope); back.type = 'button'; back.title = 'Close search'; back.append(element('span', 'vpi-arrow-left local-search-icon', searchScope)); before.append(back);
  back.addEventListener('click', () => closeSearch());
  const input = element('input', 'search-input', searchScope); input.type = 'search'; input.id = 'localsearch-input'; input.placeholder = 'Search'; input.maxLength = 64;
  input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('autocapitalize', 'off'); input.setAttribute('autocorrect', 'off'); input.setAttribute('enterkeyhint', 'go'); input.setAttribute('aria-autocomplete', 'both'); input.setAttribute('aria-labelledby', label.id);
  const actions = element('div', 'search-actions', searchScope);
  const loading = element('span', 'search-loading', searchScope); loading.setAttribute('aria-live', 'polite');
  const detail = element('button', `toggle-layout-button${detailed ? ' detailed-list' : ''}`, searchScope); detail.type = 'button'; detail.title = 'Display detailed list'; detail.append(element('span', 'vpi-layout-list local-search-icon', searchScope));
  const clear = element('button', 'clear-button', searchScope); clear.type = 'reset'; clear.title = 'Reset search'; clear.disabled = true; clear.append(element('span', 'vpi-delete local-search-icon', searchScope));
  actions.append(loading, detail, clear); form.append(label, before, input, actions);
  const results = element('ul', 'results', searchScope); results.setAttribute('aria-busy', 'false');
  const shortcuts = element('div', 'search-keyboard-shortcuts', searchScope);
  for (const [keys, description] of [[['arrow-up', 'arrow-down'], ' to navigate'], [['corner-down-left'], ' to select'], [['escape'], ' to close']] as [string[], string][]) {
    const span = element('span', '', searchScope);
    for (const key of keys) {
      const kbd = element('kbd', '', searchScope); kbd.setAttribute('aria-label', ({'arrow-up': 'up arrow', 'arrow-down': 'down arrow', 'corner-down-left': 'enter', escape:'escape'})[key] ?? key);
      if (key === 'escape') kbd.textContent = 'esc'; else kbd.append(element('span', `vpi-${key} navigate-icon`, searchScope)); span.append(kbd);
    }
    span.append(document.createTextNode(description)); shortcuts.append(span);
  }
  shell.append(form, results, shortcuts); modal.append(overlay, shell); document.body.append(modal); searchModal = modal;
  setLock('search', true);
  try { input.value = sessionStorage.getItem('vitepress:local-search-filter') ?? ''; } catch { /* storage disabled */ }
  input.focus(); input.select();
  let selected = -1; let links: HTMLAnchorElement[] = []; let renderRevision = 0;
  function choose(index: number, scroll = false) {
    if (!links.length) return;
    selected = (index + links.length) % links.length;
    links.forEach((link, i) => { link.classList.toggle('selected', i === selected); link.parentElement?.setAttribute('aria-selected', String(i === selected)); });
    input.setAttribute('aria-activedescendant', `localsearch-item-${selected}`);
    if (scroll) links[selected].scrollIntoView({ block: 'nearest' });
  }
  function render() {
    if (searchModal !== modal) return;
    const query = input.value.trim(); clear.disabled = !query;
    try { sessionStorage.setItem('vitepress:local-search-filter', input.value); } catch { /* storage disabled */ }
    const revision = ++renderRevision;
    results.replaceChildren(); links = []; selected = -1;
    input.removeAttribute('aria-activedescendant');
    results.removeAttribute('id'); results.removeAttribute('role'); results.removeAttribute('aria-labelledby'); input.removeAttribute('aria-controls');
    if (!localSearch || !query) return;
    const found = localSearch.search(query).filter(isSearchHit).slice(0, 16);
    const terms = [...new Set(found.flatMap(hit => Object.keys(hit.match)))].sort((a, b) => b.length - a.length);
    if (!found.length) {
      const empty = element('li', 'no-results', searchScope);
      empty.append('No results for "', element('strong', '', [], query), '"'); results.append(empty); return;
    }
    results.id = 'localsearch-list'; results.setAttribute('role', 'listbox'); results.setAttribute('aria-labelledby', label.id); input.setAttribute('aria-controls', results.id);
    found.forEach((entry, i) => {
      const li = element('li', '', searchScope); li.id = `localsearch-item-${i}`; li.setAttribute('role', 'option');
      const a = element('a', 'result', searchScope); a.href = entry.id;
      a.dataset.index = String(i); a.setAttribute('aria-label', [...entry.titles, entry.title].join(' > '));
      const inner = element('div', '', searchScope); const titles = element('div', 'titles', searchScope); titles.append(element('span', 'title-icon', searchScope, '#'));
      for (const breadcrumb of entry.titles) {
        const title = element('span', 'title', searchScope); const titleText = element('span', 'text', searchScope); titleText.dir = 'auto'; highlighted(titleText, breadcrumb, terms);
        title.append(titleText, element('span', 'vpi-chevron-right local-search-icon', searchScope)); titles.append(title);
      }
      const primary = element('span', 'title main', searchScope); const main = element('span', 'text', searchScope); main.dir = 'auto'; highlighted(main, entry.title, terms); primary.append(main); titles.append(primary); inner.append(titles);
      if (detailed) {
        const wrapper = element('div', 'excerpt-wrapper', searchScope); const excerpt = element('div', 'excerpt', searchScope); excerpt.inert = true;
        const text = element('div', 'vp-doc');
        excerpt.append(text); wrapper.append(excerpt, element('div', 'excerpt-gradient-bottom', searchScope), element('div', 'excerpt-gradient-top', searchScope)); inner.append(wrapper);
        void fetchExcerpt(entry.id).then(html => {
          if (renderRevision !== revision || searchModal !== modal) return;
          if (!html) { excerpt.remove(); return; }
          text.innerHTML = html; text.querySelectorAll('script').forEach(script => script.remove());
          highlightExcerpt(text, terms);
          const firstMatch = excerpt.querySelector<HTMLElement>('mark');
          if (firstMatch) excerpt.scrollTop += firstMatch.getBoundingClientRect().top - excerpt.getBoundingClientRect().top - excerpt.clientHeight / 2;
        });
      }
      a.append(inner); li.append(a); results.append(li); links.push(a);
      a.addEventListener('mouseenter', () => choose(i)); a.addEventListener('focusin', () => choose(i));
      a.addEventListener('click', () => closeSearch(false));
    });
    choose(0);
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); links[selected]?.click(); });
  form.addEventListener('reset', (event) => { event.preventDefault(); input.value = ''; render(); input.focus(); });
  form.addEventListener('click', (event) => { if (event.target === form) input.focus(); });
  input.addEventListener('input', render);
  detail.addEventListener('click', () => {
    if (links.length) {
      detailed = !detailed; writeStorage('vitepress:local-search-detailed-list', String(detailed));
      detail.classList.toggle('detailed-list', detailed); render();
    }
    input.focus(); input.select();
  });
  modal.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); choose(selected + (event.key === 'ArrowDown' ? 1 : -1), true); }
    else if (event.key === 'Enter' && event.target === input && links[selected]) { event.preventDefault(); links[selected].click(); }
    else if (event.key === 'Tab') {
      const focusables = Array.from(modal.querySelectorAll<HTMLElement>('button:not([disabled]), input, a[href]')).filter(node => node.getClientRects().length > 0);
      if (event.shiftKey && document.activeElement === focusables[0]) { event.preventDefault(); focusables.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === focusables.at(-1)) { event.preventDefault(); focusables[0]?.focus(); }
    }
  });
  if (!localSearch) {
    loading.classList.add('active'); results.setAttribute('aria-busy', 'true');
    searchPromise ??= loadSearch();
    searchPromise.then(data => { localSearch = data; loading.classList.remove('active'); results.setAttribute('aria-busy', 'false'); render(); })
      .catch(() => { loading.classList.remove('active'); const message = element('li', 'no-results', searchScope, 'Search is unavailable.'); results.replaceChildren(message); searchPromise = undefined; });
  } else render();
}
for (const button of document.querySelectorAll('.VPNavBarSearchButton')) button.addEventListener('click', openSearch);
document.addEventListener('keydown', (event) => {
  const editable = event.target instanceof HTMLElement && (event.target.matches('input, textarea, select') || event.target.isContentEditable);
  if (document.querySelector('.VPNavBarSearchButton') && ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !editable && !event.metaKey && !event.ctrlKey))) {
    event.preventDefault(); openSearch(); return;
  }
  if (event.key === 'Escape') {
    if (searchModal) { event.preventDefault(); closeSearch(); }
    else if (mobileScreen) closeScreen(true);
    else if (sidebar?.classList.contains('open')) closeSidebar(true);
    else if (mobileOutline) { closeMobileOutline(); outlineTrigger?.focus(); }
  }
});
