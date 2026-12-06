import type { Person } from "../data/social-preview";

const portraits: Record<Person["id"], string> = {
  ece: "1534528741775-53994a69daeb",
  mert: "1500648767791-00dcc994a43e",
  deniz: "1531123897727-8f129e1688ce",
  selin: "1534751516642-a1af1ef26a56",
  irem: "1524504388940-b1c1722653e1",
  can: "1506794778202-cbf6066831db",
};

export const MemberAvatar = ({ person }: { person: Person }) => (
  <span
    className={`friend-avatar friend-avatar--${person.tone} member-avatar`}
    aria-hidden="true"
  >
    {person.initials}
    {(person.photo || portraits[person.id]) && <img
      src={person.photo ?? `https://images.unsplash.com/photo-${portraits[person.id]}?auto=format&fit=crop&crop=faces&w=112&h=112&q=80`}
      alt=""
      width="44"
      height="44"
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
    />}
  </span>
);
