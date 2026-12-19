import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { type Contact, presenceLabel } from "@/lib/entities/chat.type";

type ActiveContactsProps = {
  contacts: Contact[];
  onOpenProfile: (userId: string) => void;
};

/** Horizontally scrolling people you share a group with: green dot when online, "5m" / "2h" / "3d" since last seen. */
export function ActiveContacts({ contacts, onOpenProfile }: ActiveContactsProps) {
  if (contacts.length === 0) return null;

  return (
    <ul
      aria-label="People"
      className="-mx-3 flex gap-1 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {contacts.map((contact) => {
        const label = presenceLabel(contact.secondsAgo);
        const firstName = contact.name.split(" ")[0];
        const online = label === "online";
        const status = online ? "online" : label ? `active ${label} ago` : "offline";
        return (
          <li key={contact.id} className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenProfile(contact.id)}
              aria-label={`${contact.name}, ${status}`}
              title={`${contact.name} · ${status}`}
              className="flex w-16 flex-col items-center gap-1 rounded-xl py-1.5 transition-colors hover:bg-surface-container-high"
            >
              <span className="relative">
                <Avatar name={contact.name} size="lg" />
                {online ? (
                  <span className="absolute bottom-0.5 right-0.5 size-3.5 rounded-full bg-emerald-500 ring-[3px] ring-surface" />
                ) : label ? (
                  <span className="absolute -bottom-0.5 -right-1 rounded-full bg-surface-container-highest px-1.5 py-px text-[10px] font-semibold tabular-nums text-on-surface-muted ring-2 ring-surface">
                    {label}
                  </span>
                ) : null}
              </span>
              <span className="w-full truncate text-center text-[11px] text-on-surface-muted">{firstName}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
