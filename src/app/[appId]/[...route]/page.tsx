import ComponentRenderer from "@/components/runtime/ComponentRenderer";
import Link from "next/link";
import { notFound } from "next/navigation";

type PageDef = {
  route: string;
  label?: string;
  components?: Array<{
    type: string;
    source?: string;
    target?: string;
    label?: string;
    [key: string]: unknown;
  }>;
};

type AppConfig = {
  id: string;
  name: string;
  config: {
    app?: { name?: string; theme?: string };
    ui?: { pages?: PageDef[] };
  };
};

async function fetchAppConfig(appId: string): Promise<AppConfig | null> {
  try {
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/config?id=${appId}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as AppConfig;
  } catch {
    return null;
  }
}

export default async function AppPage({
  params,
}: {
  params: Promise<{ appId: string; route: string[] }>;
}) {
  const { appId, route } = await params;

  const appConfig = await fetchAppConfig(appId);
  if (!appConfig) notFound();

  const routeStr = "/" + (route ?? []).join("/");
  const pages = appConfig.config.ui?.pages ?? [];
  const page = pages.find(
    (p) => p.route === routeStr || p.route === routeStr.slice(1),
  );
  const appName = appConfig.config.app?.name ?? appConfig.name;

  if (!page) {
    return (
      <div className="flex min-h-screen flex-col">
        <AppHeader appId={appId} appName={appName} pages={pages} currentRoute={routeStr} />
        <main className="flex flex-1 items-center justify-center">
          <div className="text-center">
            <p className="text-5xl">404</p>
            <h1 className="mt-2 text-xl font-bold">Page not found</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Route <code className="font-mono">{routeStr}</code> is not defined
              in this app&apos;s config.
            </p>
            {pages.length > 0 && (
              <Link
                href={`/${appId}${pages[0].route}`}
                className="mt-4 inline-block text-sm text-primary underline underline-offset-2"
              >
                Go to {pages[0].label ?? pages[0].route}
              </Link>
            )}
          </div>
        </main>
      </div>
    );
  }

  // In production replace "anonymous" with real session userId from Better Auth
  const userId = "anonymous";

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader appId={appId} appName={appName} pages={pages} currentRoute={routeStr} />
      <main className="flex-1 p-6">
        <div className="mx-auto max-w-5xl">
          {page.label && (
            <h1 className="mb-6 text-2xl font-bold">{page.label}</h1>
          )}
          <div className="space-y-6">
            {(page.components ?? []).map((comp, idx) => (
              <ComponentRenderer
                key={`${comp.type}-${idx}`}
                componentConfig={comp}
                appId={appId}
                userId={userId}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// ── App Header with multi-page nav ─────────────────────────────────────────────
function AppHeader({
  appId,
  appName,
  pages,
  currentRoute,
}: {
  appId: string;
  appName: string;
  pages: PageDef[];
  currentRoute: string;
}) {
  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-6">
        {/* App name */}
        <Link
          href={pages.length > 0 ? `/${appId}${pages[0].route}` : "/"}
          className="shrink-0 text-lg font-semibold hover:opacity-80 transition-opacity"
        >
          {appName}
        </Link>

        {/* Page nav — only when there are multiple pages */}
        {pages.length > 1 && (
          <nav className="flex items-center gap-1 overflow-x-auto">
            {pages.map((p) => {
              const href = `/${appId}${p.route}`;
              const isActive =
                currentRoute === p.route || currentRoute === `/${p.route}`;
              return (
                <Link
                  key={p.route}
                  href={href}
                  className={`shrink-0 rounded-md px-3 py-1.5 text-sm transition-colors ${
                    isActive
                      ? "bg-primary/10 font-medium text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {p.label ?? p.route}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right side */}
        <div className="ml-auto flex items-center gap-2 shrink-0">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            ← AppForge
          </Link>
        </div>
      </div>
    </header>
  );
}
