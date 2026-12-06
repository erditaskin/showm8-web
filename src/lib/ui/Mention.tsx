import { useRef, useState } from "react";
import { useMembers } from "../api/social";
import { useExtras } from "../i18n/extras";
import { AppLink } from "./AppLink";
import { MemberAvatar } from "./MemberAvatar";

export const MentionText = ({ body }: { body: string }) => {
  const { members: people } = useMembers();
  return (
  <>
    {body.split(/(@[\w.]+[\w]|@[\w])/gu).map((part, index) => {
      const person = people.find(
        (item) => item.handle.toLowerCase() === part.toLowerCase(),
      );
      return person ? (
        <AppLink
          key={index}
          className="mention-link"
          href={`/members/${person.id}`}
        >
          {part}
        </AppLink>
      ) : (
        part
      );
    })}
  </>
  );
};

export const MentionInput = ({
  value,
  onChange,
  label,
  id,
  placeholder,
  rows = 2,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  id?: string;
  placeholder?: string;
  rows?: number;
}) => {
  const copy = useExtras();
  const { members: people } = useMembers();
  const field = useRef<HTMLTextAreaElement>(null);
  const [caret, setCaret] = useState(0);
  const [closed, setClosed] = useState(false);
  const match = closed
    ? null
    : /(?:^|\s)(@([\w.]*))$/u.exec(value.slice(0, caret));
  const suggestions = match
    ? people
        .filter((item) =>
          item.handle.toLowerCase().startsWith("@" + match[2].toLowerCase()),
        )
        .slice(0, 5)
    : [];
  const choose = (handle: string) => {
    if (!match) return;
    const start = caret - match[1].length;
    onChange(value.slice(0, start) + handle + " " + value.slice(caret));
    setClosed(true);
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(
        start + handle.length + 1,
        start + handle.length + 1,
      );
    });
  };
  return (
    <div className="mention-field">
      <textarea
        ref={field}
        id={id}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        maxLength={500}
        rows={rows}
        onChange={(event) => {
          onChange(event.currentTarget.value);
          setCaret(event.currentTarget.selectionStart);
          setClosed(false);
        }}
        onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
        onBlur={(event) => {
          if (!event.currentTarget.parentElement?.contains(event.relatedTarget))
            setClosed(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setClosed(true);
          if (event.key === "Enter" && suggestions.length && !event.shiftKey) {
            event.preventDefault();
            choose(suggestions[0].handle);
          }
        }}
      />
      {suggestions.length > 0 && (
        <div
          className="surface mention-results"
          role="group"
          aria-label={copy.mention}
        >
          {suggestions.map((person) => (
            <button
              type="button"
              key={person.id}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(person.handle)}
            >
              <MemberAvatar person={person} />
              {person.handle}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
