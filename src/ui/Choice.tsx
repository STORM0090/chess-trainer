import type { ComponentChildren } from 'preact';

interface ChoiceProps<Name extends string> {
  label: string;
  names: readonly Name[];
  texts: Record<Name, string>;
  chosen: Name | undefined;
  choose: (name: Name) => void;
  /** The class of the group: how the buttons stand. */
  kind: string;
  /** What stands before the text of a button. */
  picture?: (name: Name) => ComponentChildren;
}

/** One of several buttons is chosen. */
export function Choice<Name extends string>({ label, names, texts, chosen, choose, kind, picture }: ChoiceProps<Name>) {
  return (
    <div class={kind} role="radiogroup" aria-label={label}>
      {names.map((name) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={name === chosen}
          class={`button${name === chosen ? ' button-chosen' : ''}`}
          onClick={() => choose(name)}
        >
          {picture?.(name)}
          {texts[name]}
        </button>
      ))}
    </div>
  );
}
