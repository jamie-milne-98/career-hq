import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { createBrowserRouter, createMemoryRouter, Outlet, RouterProvider, useNavigate, type RouteObject } from 'react-router';
import { QuickLogSheet } from './components/QuickLogSheet';
import { TabBar } from './components/TabBar';
import { SignedOutError, type Api } from './lib/api';
import { ApiContext } from './lib/context';
import { useFlush } from './lib/useSubmit';
import { Log } from './routes/Log';
import { Pipeline } from './routes/Pipeline';
import { SignedOut } from './routes/SignedOut';
import { Today } from './routes/Today';

const FLUSH_EVERY_MS = 60_000;

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

function moveInList(step: 1 | -1) {
  const items = [...document.querySelectorAll<HTMLElement>('[data-list-item]')];
  if (items.length === 0) return;
  const i = items.indexOf(document.activeElement as HTMLElement);
  const next = items[Math.min(items.length - 1, Math.max(0, i === -1 ? 0 : i + step))]!;
  next.focus();
}

function Layout() {
  const [quickLog, setQuickLog] = useState(false);
  const navigate = useNavigate();
  const flush = useFlush();

  useEffect(() => {
    void flush();
    const onOnline = () => void flush();
    const timer = setInterval(() => document.visibilityState === 'visible' && void flush(), FLUSH_EVERY_MS);
    window.addEventListener('online', onOnline);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', onOnline);
    };
  }, [flush]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === 'n') {
        e.preventDefault();
        setQuickLog(true);
      } else if (e.key === '/') {
        e.preventDefault();
        navigate('/log');
        setTimeout(() => document.getElementById('search')?.focus(), 0);
      } else if (e.key === 'j') moveInList(1);
      else if (e.key === 'k') moveInList(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  return (
    <div className="min-h-screen md:flex">
      <TabBar onQuickLog={() => setQuickLog(true)} />
      <main className="mx-auto w-full max-w-4xl p-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))] md:pb-8">
        <Outlet />
      </main>
      <QuickLogSheet open={quickLog} onClose={() => setQuickLog(false)} />
    </div>
  );
}

const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Today /> },
      { path: 'pipeline', element: <Pipeline /> },
      { path: 'log', element: <Log /> },
    ],
  },
  { path: '/signed-out', element: <SignedOut /> },
];

export function AppRoot({ api, memory }: { api: Api; memory?: string[] }) {
  const { router, queryClient } = useMemo(() => {
    const router = memory ? createMemoryRouter(routes, { initialEntries: memory }) : createBrowserRouter(routes);
    const queryClient = new QueryClient({
      queryCache: new QueryCache({
        onError: (e) => {
          if (e instanceof SignedOutError) void router.navigate('/signed-out');
        },
      }),
      defaultOptions: {
        queries: { retry: (n, e) => !(e instanceof SignedOutError) && n < 2, staleTime: 30_000 },
      },
    });
    return { router, queryClient };
    // The router and cache live for the app's lifetime.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <ApiContext.Provider value={api}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </ApiContext.Provider>
  );
}
