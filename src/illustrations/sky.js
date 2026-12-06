/**
 * Where the midday sun sits at a given latitude, as a drawing and a sentence.
 */
import { svg } from './palette.js';

const TROPIC = 23.44;

export function skySVG(lat) {
  const alt = 90 - Math.abs(lat);
  const inTropics = Math.abs(lat) < TROPIC;
  const cx = 110,
    cy = 112,
    R = 84;
  const sun = (a, side, opacity) => {
    const ang = (a * Math.PI) / 180;
    const x = cx + (side === 'S' ? 1 : -1) * R * Math.cos(ang);
    const y = cy - R * Math.sin(ang);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="#ffc414" opacity="${opacity}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="#ffc414" opacity="${opacity * 0.25}"/>`;
  };
  let s = `<rect width="220" height="150" fill="url(#skyg)"/><path d="M0 112h220v38H0z" fill="#6c7b52"/><path d="M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}" fill="none" stroke="#ffffff55" stroke-dasharray="3 4"/>`;
  s += `<text x="14" y="132" font-family="Barlow,sans-serif" font-weight="700" font-size="15" fill="#fff">N</text><text x="198" y="132" font-family="Barlow,sans-serif" font-weight="700" font-size="15" fill="#fff">S</text><text x="${cx}" y="18" text-anchor="middle" font-family="Barlow,sans-serif" font-size="11" fill="#fff" opacity=".8">overhead</text>`;
  s += inTropics
    ? sun(Math.max(alt, 66.6), 'S', 0.55) + sun(Math.max(alt, 66.6), 'N', 0.55)
    : sun(alt, lat >= 0 ? 'S' : 'N', 1);
  const defs = `<defs><linearGradient id="skyg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f6db3"/><stop offset="1" stop-color="#9cc6ea"/></linearGradient></defs>`;
  return svg('0 0 220 150', defs + s, 'midday sun position');
}

export function skyText(lat) {
  const a = Math.abs(lat);
  if (a < TROPIC) {
    return `Inside the tropics (${lat.toFixed(0)}°): the midday sun is very high and can sit in the north **or** the south depending on the season, so sun direction is weak evidence here. Short, stubby shadows at noon are typical.`;
  }
  const dir = lat > 0 ? 'south' : 'north';
  return `At about ${a.toFixed(0)}° ${lat > 0 ? 'N' : 'S'} the midday sun is always in the **${dir}**, reaching roughly ${(90 - a).toFixed(0)}° high at the equinoxes. Shadows at noon point ${lat > 0 ? 'north' : 'south'}. If the compass shows the sun ${dir === 'south' ? 'north' : 'south'} of you, you are in the other hemisphere.`;
}
