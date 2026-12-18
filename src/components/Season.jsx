import { seasons } from '../content/seasons';

export default function Season({ number }) {
  return (
    <span className="eyebrow season-label" data-season={number}>
      S{number} / {seasons[number]}
    </span>
  );
}
