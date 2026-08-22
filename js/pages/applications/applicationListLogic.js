export const APPLICATION_LIST_INITIAL_FILTERS = { sort: 'upcomingDepartDate' };

export function countryFlag(countryCode) {
  const code = String(countryCode || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65));
}

export function destinationLabel({ country, city, resort } = {}) {
  const places = [city, resort].filter(Boolean).join(', ');
  if (country && places) return `${country} (${places})`;
  return country || places || '—';
}

export function touristCountLabel(count) {
  if (!Number.isInteger(count) || count < 0) return '';
  const mod100 = count % 100;
  const mod10 = count % 10;
  let word = 'туристов';
  if (mod100 < 11 || mod100 > 14) {
    if (mod10 === 1) word = 'турист';
    else if (mod10 >= 2 && mod10 <= 4) word = 'туриста';
  }
  return `${count} ${word}`;
}
