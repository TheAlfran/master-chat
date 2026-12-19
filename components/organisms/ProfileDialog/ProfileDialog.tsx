"use client";

import { Avatar } from "@/components/atoms/Avatar/Avatar";
import { Icon } from "@/components/atoms/Icon/Icon";
import { TimeText } from "@/components/atoms/TimeText/TimeText";
import { AccountActions } from "@/components/molecules/AccountActions/AccountActions";
import { Modal } from "@/components/molecules/Modal/Modal";
import { Notice } from "@/components/molecules/Notice/Notice";
import { useProfile } from "./profileDialog.hooks";

type ProfileDialogProps = {
  userId: string;
  onClose: () => void;
  /** Open a shared group's chat (the dialog closes). */
  onOpenGroup: (groupId: string) => void;
};

/**
 * A person's profile: gradient cover, big avatar, stats and groups in common. A modal on
 * larger screens, a full page with a back arrow on phones.
 */
export function ProfileDialog({ userId, onClose, onOpenGroup }: ProfileDialogProps) {
  const { profile, error } = useProfile(userId);

  return (
    <Modal title={profile ? `${profile.name}'s profile` : "Profile"} onClose={onClose} bare fullScreenMobile>
      <div className="flex max-h-[85vh] flex-col max-sm:h-full max-sm:max-h-none">
        <div className="btn-primary-gradient relative h-36 shrink-0 overflow-hidden">
          <div aria-hidden="true" className="absolute -right-10 -top-16 size-48 rounded-full bg-white/15 blur-2xl" />
          <div aria-hidden="true" className="absolute -bottom-20 -left-8 size-44 rounded-full bg-secondary/40 blur-2xl" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="absolute left-3 top-3 inline-flex size-9 items-center justify-center rounded-full bg-black/20 text-white backdrop-blur-md transition hover:bg-black/30 focus-visible:outline-2 focus-visible:outline-white sm:left-auto sm:right-3"
          >
            <span className="sm:hidden">
              <Icon name="back" size={18} />
            </span>
            <span className="hidden sm:block">
              <Icon name="close" size={16} />
            </span>
          </button>
        </div>

        {error ? (
          <div className="p-6">
            <Notice>{error}</Notice>
          </div>
        ) : !profile ? (
          <div className="relative -mt-12 flex animate-pulse flex-col items-center gap-3 px-6 pb-8" aria-label="Loading profile">
            <div className="size-24 rounded-full bg-surface-container-highest ring-4 ring-surface-container-lowest" />
            <div className="h-6 w-40 rounded-lg bg-surface-container-high" />
            <div className="h-4 w-28 rounded-lg bg-surface-container-high" />
            <div className="mt-4 grid w-full grid-cols-2 gap-3">
              <div className="h-20 rounded-2xl bg-surface-container-high" />
              <div className="h-20 rounded-2xl bg-surface-container-high" />
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="relative -mt-12 flex flex-col items-center px-6 text-center">
              <Avatar name={profile.name} size="xl" className="shadow-bloom ring-4 ring-surface-container-lowest" />
              <h3 className="mt-3 flex items-center gap-2 font-display text-2xl font-semibold tracking-tight text-on-surface">
                {profile.name}
                {profile.isSelf ? (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">You</span>
                ) : null}
              </h3>
              {profile.email ? <p className="mt-0.5 text-sm text-on-surface-muted">{profile.email}</p> : null}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-6">
              <dl className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-surface-container-low px-4 py-3">
                  <dt className="text-xs text-on-surface-muted">{profile.isSelf ? "Groups" : "Groups in common"}</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-on-surface">
                    {profile.sharedGroups.length}
                  </dd>
                </div>
                <div className="rounded-2xl bg-surface-container-low px-4 py-3">
                  <dt className="text-xs text-on-surface-muted">Member since</dt>
                  <dd className="mt-1 font-display text-base font-semibold text-on-surface">
                    <TimeText iso={profile.joinedAt} format="month" />
                  </dd>
                </div>
              </dl>

              <h4 className="pb-2 pt-6 font-display text-xs font-semibold text-on-surface-muted">
                {profile.isSelf ? "Your groups" : "Groups in common"}
              </h4>
              {profile.sharedGroups.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-hairline px-4 py-6 text-center text-sm text-on-surface-muted">
                  {profile.isSelf ? "You haven't joined any groups yet." : "No groups in common yet."}
                </p>
              ) : (
                <ul className="space-y-2">
                  {profile.sharedGroups.map((group) => (
                    <li key={group.id}>
                      <button
                        type="button"
                        onClick={() => onOpenGroup(group.id)}
                        className="group/row flex w-full items-center gap-3 rounded-2xl border border-hairline px-3 py-2.5 text-left transition hover:border-primary/30 hover:bg-surface-container-low"
                      >
                        <Avatar name={group.name} size="sm" shape="squircle" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-on-surface">{group.name}</span>
                        <span className="text-xs font-medium text-primary opacity-0 transition group-hover/row:opacity-100 max-sm:opacity-100">
                          Open chat
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {/* Phones have no sidebar footer, so your settings live here. */}
              {profile.isSelf ? (
                <div className="lg:hidden">
                  <h4 className="pb-2 pt-6 font-display text-xs font-semibold text-on-surface-muted">Settings</h4>
                  <div className="flex items-center justify-around rounded-2xl border border-hairline px-3 py-2">
                    <AccountActions />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
