import {
  LayoutDashboard,
  Library,
  GraduationCap,
  Brain,
  PlayCircle,
  BookMarked,
  Users,
  MessageCircle,
} from "lucide-react";
import type { TranslationKey } from "@/lib/i18n";

export const NAV = [
  { to: "/dashboard", labelKey: "common.dashboard", icon: LayoutDashboard },
  { to: "/library", labelKey: "common.papers", icon: Library },
  { to: "/gce-library", labelKey: "common.gce", icon: GraduationCap },
  { to: "/learning-path", labelKey: "common.learningPath", icon: Brain },
  { to: "/courses", labelKey: "common.courses", icon: PlayCircle },
  { to: "/cheatsheets", labelKey: "common.cheatsheets", icon: BookMarked },
  { to: "/chat", labelKey: "common.chat", icon: MessageCircle },
  { to: "/leaderboard", labelKey: "common.leaderboard", icon: Users },
] as const satisfies ReadonlyArray<{
  to: string;
  labelKey: TranslationKey;
  icon: typeof LayoutDashboard;
}>;

// The bottom bar has four shortcuts. Adding a sidebar item must not displace one.
export const MOBILE_NAV = NAV.filter(({ to }) =>
  ["/dashboard", "/library", "/learning-path", "/courses"].includes(to),
);
