import { NavLink } from 'react-router';

const TABS = [
  { to: '/', label: 'Today' },
  { to: '/pipeline', label: 'Pipeline' },
  { to: '/log', label: 'Log' },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 flex-1 items-center justify-center rounded-xl px-3 font-medium md:flex-none md:justify-start ${
    isActive ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900' : 'text-gray-600 dark:text-gray-300'
  }`;

export function TabBar({ onQuickLog }: { onQuickLog: () => void }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t border-gray-200 bg-white/95 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-gray-800 dark:bg-gray-950/95 md:static md:h-screen md:w-56 md:flex-col md:border-r md:border-t-0 md:p-4"
    >
      <p className="hidden px-3 pb-4 text-lg font-semibold md:block">Career HQ</p>
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === '/'} className={linkClass}>
          {t.label}
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onQuickLog}
        className="flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-blue-600 px-3 font-medium text-white md:mt-4 md:flex-none"
      >
        Quick log
      </button>
    </nav>
  );
}
