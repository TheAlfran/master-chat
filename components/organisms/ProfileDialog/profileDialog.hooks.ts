"use client";

import { useEffect, useState } from "react";
import { getProfileAction } from "@/lib/domain/actions/users.actions";
import type { UserProfile } from "@/lib/entities/users.type";

/** Loads one profile. Give the dialog `key={userId}` so another person starts fresh. */
export function useProfile(userId: string) {
  const [state, setState] = useState<{ profile?: UserProfile; error?: string }>({});

  useEffect(() => {
    let cancelled = false;
    void getProfileAction(userId).then((result) => {
      if (!cancelled) setState(result.ok ? { profile: result.data } : { error: result.error });
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return state;
}
