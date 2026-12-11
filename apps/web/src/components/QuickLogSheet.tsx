import { useEffect } from 'react';
import { QuickLogForm } from './QuickLogForm';

export function QuickLogSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/40 md:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick log"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-t-2xl bg-gray-50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:bg-gray-950 md:rounded-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Quick log</h2>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 rounded-xl px-3">
            Close
          </button>
        </div>
        <QuickLogForm autoFocus onDone={onClose} />
      </div>
    </div>
  );
}
