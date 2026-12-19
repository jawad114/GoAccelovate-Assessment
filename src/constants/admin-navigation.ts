import {
  ClipboardListIcon,
  HistoryIcon,
  InboxIcon,
  LayoutDashboardIcon,
  MapPinnedIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Extra paths that also mark this item as current. */
  matches?: readonly string[];
};

export type AdminNavGroup = { label: string; items: readonly AdminNavItem[] };

export const adminNavigation: readonly AdminNavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboardIcon }],
  },
  {
    label: "Survey",
    items: [
      { href: "/admin/surveys", label: "Survey builder", icon: ClipboardListIcon },
      { href: "/admin/responses", label: "Responses", icon: InboxIcon },
    ],
  },
  {
    label: "Directory",
    items: [{ href: "/admin/resources", label: "Resources", icon: MapPinnedIcon }],
  },
  {
    label: "Team",
    items: [
      { href: "/admin/admins", label: "Admins", icon: UsersIcon },
      { href: "/admin/activity", label: "Activity log", icon: HistoryIcon },
    ],
  },
];

export const isActiveNavItem = (item: AdminNavItem, pathname: string) =>
  item.href === "/admin"
    ? pathname === "/admin"
    : [item.href, ...(item.matches ?? [])].some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
      );
