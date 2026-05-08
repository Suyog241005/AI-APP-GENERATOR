import { redirect } from "next/navigation";

type AppConfig = {
  id: string;
  config: {
    ui?: {
      pages?: Array<{ route: string }>;
    };
  };
};

async function fetchAppConfig(appId: string): Promise<AppConfig | null> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/config?id=${appId}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as AppConfig;
  } catch {
    return null;
  }
}

export default async function AppRootPage({
  params,
}: {
  params: Promise<{ appId: string }>;
}) {
  const { appId } = await params;
  const appConfig = await fetchAppConfig(appId);

  if (!appConfig) {
    redirect("/");
  }

  const pages = appConfig.config.ui?.pages ?? [];
  const firstPage = pages[0];

  if (!firstPage) {
    redirect("/");
  }

  // Redirect to the first page (e.g. /appId/products)
  // Ensure the route starts with /
  const route = firstPage.route.startsWith("/")
    ? firstPage.route
    : `/${firstPage.route}`;

  redirect(`/${appId}${route}`);
}
