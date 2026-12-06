/**
 * The single in-memory store. Filled once by core/loader.js, then read everywhere.
 */
export const store = {
  /** Basic facts for every country (from data/countries-meta.json). */
  meta: [],
  /** meta indexed by ISO-2 code. */
  metaByCode: {},
  /** World map TopoJSON. */
  worldTopo: null,
  /** Flag SVG markup keyed by lower-case ISO-2 code. */
  flags: {},
  /** Detailed country guides keyed by ISO-2 code (content/countries/**). */
  countries: {},
  /** Continent guides keyed by continent id (content/continents/*.json). */
  continents: {},
  /** World-level guide (content/world.json). */
  world: null,
  /** Street photos (content/photos.json). */
  photos: [],
};
