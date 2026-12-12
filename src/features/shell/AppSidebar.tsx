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
  HomeRegular,
  ShieldLockRegular,
  SignOutRegular,
} from "@fluentui/react-icons";
import { usePathname, useRouter } from "next/navigation";
import type { MouseEvent } from "react";

const useStyles = makeStyles({
  drawer: {
    height: "100dvh",
    position: "sticky",
    top: 0,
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

type NavValue = "home" | "sandbox-new";

const NAV: { value: NavValue; href: string; label: string; icon: typeof HomeRegular }[] = [
  { value: "home", href: "/", label: "Início", icon: HomeRegular },
  {
    value: "sandbox-new",
    href: "/sandboxes/new",
    label: "Sandboxes",
    icon: AddRegular,
  },
];

function selectedFromPath(pathname: string): NavValue | undefined {
  if (pathname === "/sandboxes/new" || pathname.startsWith("/sandboxes/")) {
    return "sandbox-new";
  }
  if (pathname === "/") return "home";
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
      size="small"
      density="small"
      className={styles.drawer}
      selectedValue={selected}
    >
      <NavDrawerHeader>
        <AppItemStatic icon={<ShieldLockRegular />}>Ju-Jail</AppItemStatic>
      </NavDrawerHeader>
      <NavDrawerBody>
        <nav className={styles.nav} aria-label="Navegação">
          <NavSectionHeader>Console</NavSectionHeader>
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavItem
                key={item.value}
                value={item.value}
                href={item.href}
                icon={<Icon />}
                aria-current={selected === item.value ? "page" : undefined}
                onClick={(event) => goTo(event, item.href)}
              >
                {item.label}
              </NavItem>
            );
          })}
        </nav>
      </NavDrawerBody>
      <NavDrawerFooter>
        <div className={styles.footer}>
          <Button
            className={styles.logout}
            appearance="subtle"
            icon={<SignOutRegular />}
            onClick={() => window.location.assign("/cdn-cgi/access/logout")}
          >
            Sair
          </Button>
        </div>
      </NavDrawerFooter>
    </NavDrawer>
  );
}
