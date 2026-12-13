"use client";

import {
  AppItemStatic,
  Button,
  makeStyles,
  NavDrawer,
  NavDrawerBody,
  NavDrawerFooter,
  NavDrawerHeader,
  NavItem,
  NavSectionHeader,
  tokens,
} from "@fluentui/react-components";
import {
  AddRegular,
  AppsListRegular,
  HomeRegular,
  ShieldLockRegular,
  SignOutRegular,
} from "@fluentui/react-icons";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import type { NavValue } from "./types/nav.ts";

const useStyles = makeStyles({
  drawer: {
    height: "100dvh",
    position: "sticky",
    top: 0,
    width: "13.5rem",
    minWidth: "13.5rem",
    maxWidth: "13.5rem",
    borderRight: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
  },
  nav: {
    display: "contents",
  },
  footer: {
    display: "grid",
    width: "100%",
    paddingInline: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalS,
  },
  logout: {
    justifyContent: "flex-start",
  },
});

const NAV: {
  section: string;
  items: {
    value: NavValue;
    href: string;
    label: string;
    icon: typeof HomeRegular;
  }[];
}[] = [
  {
    section: "Geral",
    items: [{ value: "home", href: "/", label: "Início", icon: HomeRegular }],
  },
  {
    section: "Sandboxes",
    items: [
      {
        value: "sandbox-list",
        href: "/sandboxes",
        label: "Lista",
        icon: AppsListRegular,
      },
      {
        value: "sandbox-new",
        href: "/sandboxes/new",
        label: "Criar",
        icon: AddRegular,
      },
    ],
  },
];

function selectedFromPath(pathname: string): NavValue | undefined {
  if (pathname === "/") return "home";
  if (pathname === "/sandboxes/new") return "sandbox-new";
  if (pathname === "/sandboxes" || pathname.startsWith("/sandboxes/")) {
    return "sandbox-list";
  }
  return undefined;
}

export function AppSidebar() {
  const styles = useStyles();
  const pathname = usePathname();
  const router = useRouter();
  const selected = selectedFromPath(pathname);

  function goTo(event: MouseEvent<HTMLElement>, href: string) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey
    ) {
      return;
    }
    event.preventDefault();
    router.push(href);
  }

  return (
    <NavDrawer
      open
      type="inline"
      density="small"
      className={styles.drawer}
      {...(selected !== undefined && { selectedValue: selected })}
    >
      <NavDrawerHeader>
        <AppItemStatic icon={<ShieldLockRegular />}>Ju-Jail</AppItemStatic>
      </NavDrawerHeader>
      <NavDrawerBody>
        <nav className={styles.nav} aria-label="Navegação">
          {NAV.map((group) => (
            <div key={group.section}>
              <NavSectionHeader>{group.section}</NavSectionHeader>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavItem
                    key={item.value}
                    value={item.value}
                    href={item.href}
                    icon={<Icon />}
                    aria-current={selected === item.value ? "page" : undefined}
                    onClick={(event) => { goTo(event, item.href); }}
                  >
                    {item.label}
                  </NavItem>
                );
              })}
            </div>
          ))}
        </nav>
      </NavDrawerBody>
      <NavDrawerFooter>
        <div className={styles.footer}>
          <Button
            className={styles.logout}
            appearance="subtle"
            icon={<SignOutRegular />}
            onClick={() => { globalThis.location.assign("/cdn-cgi/access/logout"); }}
          >
            Sair
          </Button>
        </div>
      </NavDrawerFooter>
    </NavDrawer>
  );
}
