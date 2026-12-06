/**
 * Navigation and UI state. Mutated by the router and read by views and the map.
 * level: 'world' | 'continent' | 'country' | 'region'
 */
export const state = {
  level: 'world',
  continent: null,
  country: null,
  region: -1,
  tab: 'start',
  lens: 'continents',
  previousCountry: null,
};
