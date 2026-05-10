import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { Toaster } from "sonner";
import appCss from "../styles.css?url";
import { AuthProvider } from "@/lib/auth";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold bg-gradient-neon bg-clip-text text-transparent">404</h1>
        <h2 className="mt-4 text-xl font-semibold">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">This room is empty. Try the lobby.</p>
        <Link to="/" className="mt-6 inline-flex px-5 py-2 rounded-md bg-gradient-neon text-background font-bold">Back to lobby</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center glass p-8 rounded-2xl">
        <h1 className="text-xl font-semibold">Something glitched</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
        <div className="mt-6 flex justify-center gap-2">
          <button onClick={() => { router.invalidate(); reset(); }} className="px-4 py-2 rounded-md bg-primary text-primary-foreground font-medium">Try again</button>
          <a href="/" className="px-4 py-2 rounded-md border border-input">Go home</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Lucky Nova — Social Casino, Virtual Coins, Real Fun" },
      { name: "description", content: "Play slots, blackjack, roulette, video poker and coin flip with virtual coins. No real money. Daily rewards, leaderboards, achievements." },
      { property: "og:title", content: "Lucky Nova — Social Casino, Virtual Coins, Real Fun" },
      { property: "og:description", content: "Play slots, blackjack, roulette, video poker and coin flip with virtual coins. No real money. Daily rewards, leaderboards, achievements." },
      { name: "twitter:title", content: "Lucky Nova — Social Casino, Virtual Coins, Real Fun" },
      { name: "twitter:description", content: "Play slots, blackjack, roulette, video poker and coin flip with virtual coins. No real money. Daily rewards, leaderboards, achievements." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/546de84d-d9fe-4173-934e-cbaca9e36f9a/id-preview-0d2ac372--83e67ad3-9497-446f-80e1-e59d26648db3.lovable.app-1778439328722.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/546de84d-d9fe-4173-934e-cbaca9e36f9a/id-preview-0d2ac372--83e67ad3-9497-446f-80e1-e59d26648db3.lovable.app-1778439328722.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Orbitron:wght@500;700;900&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Outlet />
        <Toaster theme="dark" position="top-center" richColors />
      </AuthProvider>
    </QueryClientProvider>
  );
}
