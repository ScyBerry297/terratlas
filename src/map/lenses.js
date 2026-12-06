/**
 * Map lenses: each recolours every country by one property and supplies a legend.
 * Add a lens by adding an entry; it appears as a button automatically.
 */
import { CONTINENTS, SCRIPT_FAMILIES, COVERAGE } from '../core/config.js';
import { continentOf, drivesLeft, scriptOf, centreLineKind, coverageOf } from '../core/lookup.js';

const UNKNOWN = '#5d646b';

export const LENSES = {
  continents: {
    label: 'Continents',
    color: (c) => CONTINENTS[continentOf(c)]?.color || UNKNOWN,
    legend: () => Object.values(CONTINENTS).map((v) => [v.name, v.color]),
  },
  driving: {
    label: 'Driving side',
    color: (c) => (drivesLeft(c) ? '#ffc414' : '#e6e4dc'),
    legend: () => [
      ['Drives on the left', '#ffc414'],
      ['Drives on the right', '#e6e4dc'],
    ],
  },
  script: {
    label: 'Script',
    color: (c) => SCRIPT_FAMILIES[scriptOf(c)][1],
    legend: () => Object.values(SCRIPT_FAMILIES).filter(([name]) => name !== 'Other'),
  },
  lines: {
    label: 'Centre lines',
    color: (c) => ({ y: '#ffc414', w: '#f4f4ef', m: '#f08c3a' })[centreLineKind(c)] || '#4f565c',
    legend: () => [
      ['Yellow centre lines', '#ffc414'],
      ['White centre lines', '#f4f4ef'],
      ['Both are common', '#f08c3a'],
      ['Not covered here', '#4f565c'],
    ],
  },
  coverage: {
    label: 'Street View',
    color: (c) => COVERAGE[coverageOf(c)].color,
    legend: () => [
      ['Official car coverage', COVERAGE.official.color],
      ['Limited / trekker / partial', COVERAGE.limited.color],
      ['None or not covered here', COVERAGE.none.color],
    ],
  },
};
