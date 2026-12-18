"use client";

import { useState } from "react";
import type { MuteOption } from "@/lib/entities/chat.type";

/** The mute length picked in the dialog. */
export function useMuteChoice(initial: MuteOption = "1h") {
  const [choice, setChoice] = useState<MuteOption>(initial);
  return { choice, setChoice };
}
