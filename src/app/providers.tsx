"use client";

import {
  createDOMRenderer,
  FluentProvider,
  RendererProvider,
  renderToStyleElements,
  SSRProvider,
  webLightTheme,
} from "@fluentui/react-components";
import { useServerInsertedHTML } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

export function Providers({
  children,
}: {
  readonly children: ReactNode;
}) {
  const [renderer] = useState(() => createDOMRenderer());
  const didRenderReference = useRef(false);

  useServerInsertedHTML(() => {
    if (didRenderReference.current) return null;
    didRenderReference.current = true;
    return <>{renderToStyleElements(renderer)}</>;
  });

  return (
    <RendererProvider renderer={renderer}>
      <SSRProvider>
        <FluentProvider theme={webLightTheme}>{children}</FluentProvider>
      </SSRProvider>
    </RendererProvider>
  );
}
