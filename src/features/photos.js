/**
 * Street photos: indexing by country and region, galleries, the lightbox and credits.
 * Photos come from content/photos.json; files live in assets/photos/.
 */
import { esc, sample, distanceKm } from '../core/utils.js';
import { store } from '../core/store.js';
import { guide, meta, nameOf } from '../core/lookup.js';
import { assetUrl } from '../core/loader.js';
import { go } from '../router.js';

/** Photos further than this from every region pin are not attached to a region. */
const REGION_RADIUS_KM = 700;

const byCountry = {};
const byRegion = {};
/** Galleries register their photo list here so the lightbox can page through it. */
const galleries = [];

export const photoSrc = (p) => assetUrl(`assets/photos/${p.file}`);

/** Licence names used in content/photos.json and where they are explained. Add new licences here. */
export const LICENSES = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
  'Public domain': 'https://creativecommons.org/publicdomain/mark/1.0/',
};

/** Short platform name from the source field: "Mapillary via OpenStreetView-5M" -> "Mapillary". */
const platformOf = (p) => (p.source || '').split(' via ')[0] || 'source';

/** Link to the original photo: an explicit url, or the Mapillary page for a sourceId. */
export const originalUrl = (p) =>
  p.url ||
  (p.sourceId && /mapillary/i.test(p.source || '')
    ? `https://www.mapillary.com/app/?pKey=${encodeURIComponent(p.sourceId)}`
    : '');

const licenseLink = (p) => {
  const href = LICENSES[p.license];
  return href ? `<a href="${href}" target="_blank" rel="noopener">${esc(p.license)}</a>` : esc(p.license || '');
};

/** Build the indexes. Call once after loading. */
export function indexPhotos() {
  for (const p of store.photos) (byCountry[p.country] ||= []).push(p);
  for (const [code, list] of Object.entries(byCountry)) {
    const regions = guide(code)?.regions;
    if (!regions) continue;
    for (const p of list) {
      let best = -1;
      let bestKm = Infinity;
      regions.forEach((r, i) => {
        const d = distanceKm(r.center, p.ll);
        if (d < bestKm) {
          bestKm = d;
          best = i;
        }
      });
      if (best >= 0 && bestKm < REGION_RADIUS_KM) (byRegion[`${code}:${best}`] ||= []).push(p);
    }
  }
}

export const photosForCountry = (code) => byCountry[code] || [];
export const photosForRegion = (code, i) => byRegion[`${code}:${i}`] || [];
export const countriesWithPhotos = () => Object.keys(byCountry).filter((c) => meta(c));

/** One random photo from each of n random countries that pass the filter. */
export const pickPhotosAcrossCountries = (filter, n) =>
  sample(countriesWithPhotos().filter(filter), n).map((c) => sample(byCountry[c], 1)[0]);

/** Register a list of photos and return its id (used by the map's photo markers). */
export const registerGallery = (list) => galleries.push(list) - 1;

/** Grid of clickable photo cards. */
export function photoGalleryHTML(list, { showCountry = false } = {}) {
  if (!list?.length) return '';
  const id = registerGallery(list);
  return `<div class="phs">${list.map((p, i) => `<figure class="ph"><button class="phb" data-ph="${id}:${i}" aria-label="Enlarge photo: ${esc(p.caption)}"><img src="${photoSrc(p)}" alt="${esc(p.caption)}" loading="lazy"></button><figcaption>${showCountry ? `<b>${esc(nameOf(p.country))}</b> · ` : ''}${esc(p.caption)}<span class="cr">© ${esc(p.author)} · ${esc(platformOf(p))} · ${esc(p.license)}</span></figcaption></figure>`).join('')}</div>`;
}

/** Collapsible credits for all photos and data sources. */
export function creditsHTML() {
  // One paragraph per source + licence, so photos from new sources are credited automatically.
  const groups = {};
  for (const p of store.photos) (groups[`${p.source}|${p.license}`] ||= []).push(p);
  const photoNotes = Object.values(groups)
    .map((list) => {
      const authors = [...new Set(list.map((p) => p.author))].sort((a, b) => a.localeCompare(b));
      return `<p class="note">Street photos (${list.length}): ${esc(list[0].source)}, licensed ${licenseLink(list[0])}. Each photo names its author; open one for a link to the original. Contributors: ${esc(authors.join(', '))}.</p>`;
    })
    .join('');
  return `<details class="sec"><summary style="cursor:pointer;font-weight:700;font-size:18px;min-height:40px">Credits</summary>${photoNotes}<p class="note">Map boundaries: Natural Earth (public domain) via world-atlas. Country facts: world-countries (ODbL). Flags: flag-icons (MIT). Drawings of bollards, lines, signs, plates and poles are simplified illustrations.</p></details>`;
}

/* ---------- lightbox ---------- */
let box = null;
let current = [];
let index = 0;

function drawLightbox() {
  const p = current[index];
  if (!p) return;
  const streetView = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.ll[0]},${p.ll[1]}`;
  const original = originalUrl(p);
  const by = original
    ? `<a href="${original}" target="_blank" rel="noopener">${esc(p.author)} on ${esc(platformOf(p))}</a>`
    : `${esc(p.author)} (${esc(platformOf(p))})`;
  const via = p.source?.includes(' via ') ? ` · via ${esc(p.source.split(' via ')[1])}` : '';
  const nav =
    current.length > 1
      ? '<button class="btn alt" data-lb="-1">← Previous</button><button class="btn alt" data-lb="1">Next →</button>'
      : '';
  box.innerHTML = `<div class="lbin"><button class="lbx" aria-label="Close">×</button><img src="${photoSrc(p)}" alt="${esc(p.caption)}"><div class="lbcap"><div><b>${esc(nameOf(p.country))}</b> — ${esc(p.caption)}</div><div class="cr">Photo © ${by} · ${licenseLink(p)}${via}</div><div class="lbbtns">${nav}<a class="btn alt" href="${streetView}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;text-decoration:none">Street View here</a><button class="btn" data-lbgo="${p.country}">Open ${esc(nameOf(p.country))}</button></div></div></div>`;
}

export function openLightbox(galleryId, i) {
  current = galleries[galleryId] || [];
  index = i;
  drawLightbox();
  box.hidden = false;
  document.body.style.overflow = 'hidden';
  box.querySelector('.lbx')?.focus();
}

function closeLightbox() {
  box.hidden = true;
  document.body.style.overflow = '';
}

const step = (d) => {
  index = (index + d + current.length) % current.length;
  drawLightbox();
};

export function initLightbox() {
  box = document.createElement('div');
  box.className = 'lb';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Photo viewer');
  document.body.appendChild(box);
  box.addEventListener('click', (e) => {
    if (e.target === box || e.target.closest('.lbx')) return closeLightbox();
    const nav = e.target.closest('[data-lb]');
    if (nav) return step(+nav.dataset.lb);
    const open = e.target.closest('[data-lbgo]');
    if (open) {
      closeLightbox();
      go(open.dataset.lbgo);
    }
  });
  document.addEventListener(
    'keydown',
    (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.stopPropagation();
        step(e.key === 'ArrowRight' ? 1 : -1);
      }
    },
    true,
  );
}
