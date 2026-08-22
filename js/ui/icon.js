const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  overview: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  bell: ['M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9', 'M10 21h4'],
  tourist: ['M20 21a8 8 0 0 0-16 0', 'M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10'],
  application: ['M9 5h6', 'M9 9h6', 'M9 13h4', 'M7 3h10a2 2 0 0 1 2 2v16H5V5a2 2 0 0 1 2-2'],
  wallet: ['M3 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z', 'M3 8h16', 'M16 14h2'],
  analytics: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  partners: ['M8 12l3 3a2 2 0 0 0 3 0l2-2', 'M3 8l5-3 4 2 4-2 5 3', 'M3 8v8l5 4', 'M21 8v8l-5 4'],
  plane: ['M22 2 9 15', 'M22 2l-7 20-4-9-9-4 20-7Z'],
  card: ['M3 6h18v12H3z', 'M3 10h18', 'M7 15h2'],
  channel: ['M3 11v2', 'M7 8v8', 'M7 9l11-5v16L7 15', 'M18 10a3 3 0 0 1 0 4'],
  users: ['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M22 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
};

export function createIcon(name) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', 'shell-nav-icon');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  for (const pathData of ICON_PATHS[name] || []) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', pathData);
    svg.appendChild(path);
  }

  return svg;
}
