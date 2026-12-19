"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/Button/Button";
import { Icon } from "@/components/atoms/Icon/Icon";
import { NotificationToggle } from "@/components/molecules/NotificationToggle/NotificationToggle";
import { ThemePicker } from "@/components/molecules/ThemePicker/ThemePicker";
import { signOutAction } from "@/lib/domain/actions/auth.actions";

/** Theme, notifications and sign out. Sidebar footer on desktop, your own profile on phones. */
export function AccountActions() {
  const [themeOpen, setThemeOpen] = useState(false);

  return (
    <>
      <Button variant="ghost" size="square-sm" aria-label="Theme" title="Theme" onClick={() => setThemeOpen(true)}>
        <Icon name="palette" size={18} />
      </Button>
      <NotificationToggle />
      <form action={signOutAction}>
        <Button type="submit" variant="ghost" size="square-sm" aria-label="Sign out" title="Sign out">
          <Icon name="logout" size={18} />
        </Button>
      </form>
      {themeOpen ? <ThemePicker onClose={() => setThemeOpen(false)} /> : null}
    </>
  );
}
