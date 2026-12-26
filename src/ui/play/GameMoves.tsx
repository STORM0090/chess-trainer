import { t } from '../../i18n';

/** Moves of the game with numbers, wrapping onto several rows. */
export function GameMoves({ history }: { history: string[] }) {
  if (history.length === 0) return <p class="movelist movelist-empty">{t.traps.startPosition}</p>;
  return (
    <ol class="movelist">
      {history.map((san, index) => (
        <li key={index} class="movelist-item">
          {index % 2 === 0 && <span class="move-number">{index / 2 + 1}.</span>}
          <span class={`move${index === history.length - 1 ? ' move-current' : ''}`}>{san}</span>
        </li>
      ))}
    </ol>
  );
}
