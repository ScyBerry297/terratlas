/**
 * The interactive map (d3 + TopoJSON): countries, lenses, zooming, state/province borders,
 * region pins and photo markers.
 */
import { $, esc, safeStorage } from '../core/utils.js';
import { store } from '../core/store.js';
import { state } from '../core/state.js';
import { CONTINENTS, ZOOM_BOXES } from '../core/config.js';
import { guide, meta, nameOf, continentOf, flagSrc } from '../core/lookup.js';
import { assetUrl } from '../core/loader.js';
import { LENSES } from './lenses.js';
import { photosForCountry, registerGallery, openLightbox } from '../features/photos.js';
import { go } from '../router.js';

/** Which bundled admin-1 file holds each country's state/province borders. */
let admin1Index = null;
const admin1Bundles = {};
const admin1Cache = {};

let svg, proj, path, root, gCountries, gAdmin1, gDots, gPhotos, gPins, zoom, tip;
let features = [];
let k = 1;
const HEADER = 46; // space reserved for the lens buttons

const W = () => svg.node().clientWidth || 800;
const H = () => svg.node().clientHeight || 500;
const project = (ll) => proj([ll[1], ll[0]]);
const markTransform = (d) => {
  const p = project(d.center);
  return p ? `translate(${p[0]},${p[1]}) scale(${1 / k})` : null;
};

function scaleMarks() {
  gDots.selectAll('g.dg').attr('transform', markTransform);
  gPhotos.selectAll('g.phm').attr('transform', markTransform);
  gPins.selectAll('g.pin').attr('transform', markTransform);
}

function fit() {
  // Fit to the inhabited latitudes so the map fills the frame.
  proj.fitExtent(
    [
      [6, HEADER],
      [W() - 6, H() - 6],
    ],
    {
      type: 'MultiPoint',
      coordinates: [
        [-179.9, 0],
        [179.9, 0],
        [-179.9, 83],
        [179.9, 83],
        [-179.9, -57],
        [179.9, -57],
        [0, 83],
        [0, -57],
      ],
    },
  );
  root.select('.ocean').attr('d', path({ type: 'Sphere' }));
  root.select('.grat').attr('d', path(d3.geoGraticule10()));
  gCountries.selectAll('path').attr('d', path);
  gAdmin1.selectAll('path').attr('d', path);
  scaleMarks();
}

/** Recolour countries for the current lens and highlight the selection. */
export function paint() {
  const lens = LENSES[state.lens];
  const inCountry = state.level === 'country' || state.level === 'region';
  gCountries
    .selectAll('path')
    .attr('fill', (d) => lens.color(d.id))
    .classed('sel', (d) => state.country && d.id === state.country)
    .classed(
      'dim',
      (d) =>
        (state.level === 'continent' && continentOf(d.id) !== state.continent) || (inCountry && d.id !== state.country),
    );
  gDots
    .selectAll('circle')
    .attr('fill', (d) => lens.color(d.code))
    .attr('stroke', (d) => (d.code === state.country ? '#ffc414' : '#24282c'))
    .attr('stroke-width', (d) => (d.code === state.country ? 3 : 1.2));
  const legend = $('#legend');
  legend.classList.toggle('mini', inCountry);
  legend.innerHTML = `<b>${esc(lens.label)}</b>${lens
    .legend()
    .map(([label, c]) => `<span><i style="background:${c}"></i>${esc(label)}</span>`)
    .join('')}`;
  document.querySelectorAll('#lens button').forEach((b) => b.classList.toggle('on', b.dataset.l === state.lens));
}

function boxBounds([w, s, e, n]) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const x = w + ((e - w) * i) / 10;
    const y = s + ((n - s) * i) / 10;
    pts.push([x, s], [x, n], [w, y], [e, y]);
  }
  const pp = pts.map((p) => proj(p)).filter(Boolean);
  return [
    [d3.min(pp, (p) => p[0]), d3.min(pp, (p) => p[1])],
    [d3.max(pp, (p) => p[0]), d3.max(pp, (p) => p[1])],
  ];
}

function zoomToBounds(bb, duration) {
  const w = W();
  const h = H() - HEADER;
  const dx = bb[1][0] - bb[0][0];
  const dy = bb[1][1] - bb[0][1];
  const x = (bb[0][0] + bb[1][0]) / 2;
  const y = (bb[0][1] + bb[1][1]) / 2;
  const scale = Math.max(1, Math.min(80, 0.86 / Math.max(dx / w, dy / h)));
  const t = d3.zoomIdentity
    .translate(w / 2, HEADER + h / 2)
    .scale(scale)
    .translate(-x, -y);
  (duration ? svg.transition().duration(duration) : svg).call(zoom.transform, t);
}

/** Zoom to whatever the current state shows. */
export function zoomToView(duration = 0) {
  if (state.level === 'world') {
    (duration ? svg.transition().duration(duration) : svg).call(zoom.transform, d3.zoomIdentity);
    return;
  }
  if (state.level === 'continent') {
    zoomToBounds(boxBounds(CONTINENTS[state.continent].box), duration);
    return;
  }
  const code = state.country;
  if (state.level === 'region' && state.region >= 0) {
    const r = guide(code).regions[state.region];
    const z = r.span || 2.2; // half-width of the view in degrees
    zoomToBounds(
      boxBounds([r.center[1] - z, r.center[0] - z * 0.75, r.center[1] + z, r.center[0] + z * 0.75]),
      duration,
    );
    return;
  }
  if (ZOOM_BOXES[code]) {
    zoomToBounds(boxBounds(ZOOM_BOXES[code]), duration);
    return;
  }
  const fs = features.filter((f) => f.id === code);
  if (fs.length) {
    const bs = fs.map((f) => path.bounds(f));
    const bb = [
      [d3.min(bs, (b) => b[0][0]), d3.min(bs, (b) => b[0][1])],
      [d3.max(bs, (b) => b[1][0]), d3.max(bs, (b) => b[1][1])],
    ];
    if (bb[1][0] - bb[0][0] > 3) {
      zoomToBounds(bb, duration);
      return;
    }
  }
  const ll = guide(code)?.center || meta(code)?.ll;
  if (ll) zoomToBounds(boxBounds([ll[1] - 1.6, ll[0] - 1.2, ll[1] + 1.6, ll[0] + 1.2]), duration);
}

/** Internal state/province borders for a country (bundled per continent). */
async function loadAdmin1(code) {
  if (admin1Cache[code] !== undefined) return admin1Cache[code];
  try {
    if (!admin1Index) admin1Index = await fetch(assetUrl('data/geo/admin1-index.json')).then((r) => r.json());
    const bundle = admin1Index[code];
    if (!bundle) return (admin1Cache[code] = null);
    admin1Bundles[bundle] ||= fetch(assetUrl(`data/geo/admin1-${bundle}.json`)).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
    const topo = (await admin1Bundles[bundle])[code];
    const key = Object.keys(topo.objects)[0];
    admin1Cache[code] = topojson.mesh(topo, topo.objects[key], (a, b) => a !== b);
  } catch {
    admin1Cache[code] = null;
  }
  return admin1Cache[code];
}

function showTip(event, code, text) {
  const box = svg.node().getBoundingClientRect();
  tip.innerHTML = text
    ? esc(text)
    : `<img src="${flagSrc(code)}" alt="">${esc(nameOf(code))}${guide(code) ? '' : ' <span style="opacity:.55;font-weight:500">· basic</span>'}`;
  tip.style.display = 'block';
  let x = event.clientX - box.left + 14;
  const y = event.clientY - box.top + 14;
  if (x > box.width - 180) x -= 200;
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}
const hideTip = () => {
  tip.style.display = 'none';
};

/** Borders, region pins and photo markers for the selected country. */
export async function drawOverlay() {
  gAdmin1.selectAll('*').remove();
  gPins.selectAll('*').remove();
  gPhotos.selectAll('*').remove();
  const code = state.country;
  if (!code || (state.level !== 'country' && state.level !== 'region')) return;
  const mesh = await loadAdmin1(code);
  if (state.country !== code) return; // the user moved on while loading
  if (mesh) gAdmin1.append('path').datum(mesh).attr('class', 'a1').attr('d', path);

  const photos = photosForCountry(code).map((p, i) => ({ i, center: p.ll, caption: p.caption }));
  const gallery = registerGallery(photosForCountry(code));
  const pm = gPhotos
    .selectAll('g.phm')
    .data(photos)
    .join('g')
    .attr('class', 'phm')
    .on('click', (e, d) => {
      e.stopPropagation();
      hideTip();
      openLightbox(gallery, d.i);
    })
    .on('mousemove', (e, d) => showTip(e, code, `Photo: ${d.caption}`))
    .on('mouseleave', hideTip);
  pm.append('rect').attr('x', -8).attr('y', -6).attr('width', 16).attr('height', 12).attr('rx', 2.5);
  pm.append('circle').attr('r', 3.2);

  const regions = (guide(code)?.regions || []).map((r, i) => ({ i, name: r.name, center: r.center }));
  const pins = gPins
    .selectAll('g.pin')
    .data(regions)
    .join('g')
    .attr('class', (d) => `pin${d.i === state.region ? ' on' : ''}`)
    .on('click', (e, d) => {
      e.stopPropagation();
      go(code, d.i);
    });
  pins.append('circle').attr('r', 7);
  pins
    .append('text')
    .attr('x', 10)
    .attr('y', 4)
    .text((d) => d.name);
  scaleMarks();
}

export function initMap() {
  svg = d3.select('#map');
  tip = $('#tip');
  proj = d3.geoNaturalEarth1();
  path = d3.geoPath(proj);
  root = svg.append('g');
  root.append('path').attr('class', 'ocean');
  root.append('path').attr('class', 'grat');
  gCountries = root.append('g');
  gAdmin1 = root.append('g');
  gDots = root.append('g');
  gPhotos = root.append('g');
  gPins = root.append('g');
  zoom = d3
    .zoom()
    .scaleExtent([1, 90])
    .on('zoom', (e) => {
      root.attr('transform', e.transform);
      k = e.transform.k;
      scaleMarks();
    });
  svg.call(zoom).on('dblclick.zoom', null);

  features = topojson.feature(store.worldTopo, store.worldTopo.objects.countries).features.filter((f) => f.id);
  gCountries
    .selectAll('path')
    .data(features)
    .join('path')
    .attr('class', 'cty')
    .on('mousemove', (e, d) => showTip(e, d.id))
    .on('mouseleave', hideTip)
    .on('click', (e, d) => {
      hideTip();
      go(d.id);
    });

  // Small places get a dot so they can be clicked at world scale.
  const dots = Object.values(store.countries)
    .filter((g) => meta(g.code) && (!meta(g.code).m || meta(g.code).a < 2700 || g.showDot))
    .map((g) => ({ code: g.code, center: g.center || meta(g.code).ll }));
  const dg = gDots.selectAll('g.dg').data(dots).join('g').attr('class', 'dg');
  dg.append('circle')
    .attr('class', 'dot')
    .attr('r', 4.6)
    .on('mousemove', (e, d) => showTip(e, d.code))
    .on('mouseleave', hideTip)
    .on('click', (e, d) => {
      e.stopPropagation();
      hideTip();
      go(d.code);
    });

  const saved = safeStorage.get('terratlas-lens');
  if (saved && LENSES[saved]) state.lens = saved;
  $('#lens').innerHTML = Object.entries(LENSES)
    .map(([id, l]) => `<button data-l="${id}">${esc(l.label)}</button>`)
    .join('');
  $('#lens').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    state.lens = b.dataset.l;
    safeStorage.set('terratlas-lens', state.lens);
    paint();
  });
  $('#zin').onclick = () => svg.transition().duration(300).call(zoom.scaleBy, 1.6);
  $('#zout').onclick = () =>
    svg
      .transition()
      .duration(300)
      .call(zoom.scaleBy, 1 / 1.6);
  $('#zreset').onclick = () => zoomToView(500);

  new ResizeObserver(() => {
    fit();
    zoomToView(0);
  }).observe(svg.node());
  fit();
  paint();
}
