// One stamped metal finish. The artwork is drawn on a shared 48-unit die.
const dies = {
  foundation: 'M10 10H38V38H10Z M17 17H31V31H17Z M16 5V10 M24 5V10 M32 5V10 M16 38V43 M24 38V43 M32 38V43 M5 16H10 M5 24H10 M5 32H10 M38 16H43 M38 24H43 M38 32H43',
  security: 'M7 12L24 5L41 12V22Q41 35 24 43Q7 35 7 22Z M15 22V17H20 M28 17H33V22 M15 26V30H20 M28 30H33V26 M12 24H36',
  ulster: 'M10 15L21 8 M27 8L38 15 M40 20V29 M38 33L27 40 M21 40L10 33 M8 28V20 M11 18L21 23 M27 23L37 18 M24 27V38 M24 10V21 M11 30L21 25 M27 25L37 30 ' +
    [[24,7],[40,17],[40,31],[24,41],[8,31],[8,17],[24,24]].map(([x,y]) => 'M'+(x-3)+' '+y+'a3 3 0 1 0 6 0a3 3 0 1 0 -6 0').join(' '),
  'financial-nrf': 'M5 27H12L17 14L23 37L29 8L34 27H43 M6 35H13 M35 35H42 M7 42H41 M7 8H14 M36 8H42',
  'tom-and-ollie': 'M6 14L24 5L42 14V34L24 43L6 34Z M6 14L24 23L42 14 M24 23V43 M15 10L33 19V27 M11 29L17 32',
  'warden-aegis': 'M5 12L17 6L29 12V23L24 29L19 23V12L31 6L43 12V26L31 40L19 34 M5 12V26L17 40L29 34 M11 17V24L17 31 M37 17V24L31 31',
};

export default function PassEmblem({ id }) {
  const metal = 'die-' + id;
  return (
    <svg className="pass-die" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={metal} x1="0" y1="0" x2=".32" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".35" stopColor="#c2cbd2" />
          <stop offset=".52" stopColor="#7c8894" />
          <stop offset=".65" stopColor="#f7fbff" />
          <stop offset="1" stopColor="currentColor" />
        </linearGradient>
      </defs>
      <path d={dies[id]} stroke="#010509" strokeWidth="4.4" transform="translate(0 1)" />
      <path d={dies[id]} stroke={'url(#' + metal + ')'} strokeWidth="2.7" strokeLinejoin="round" />
    </svg>
  );
}
