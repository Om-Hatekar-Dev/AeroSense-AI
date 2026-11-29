import { motion } from 'framer-motion';
import { CloudOff, Loader2, RefreshCw, Search } from 'lucide-react';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
  locationName?: string;
}

export function ErrorState({ message, onRetry, isRetrying, locationName }: ErrorStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="card flex flex-col items-center px-6 py-12 text-center sm:py-16"
      role="alert"
    >
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-rose-500/20 blur-2xl" />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500/15 to-orange-500/15 text-rose-500 ring-1 ring-inset ring-rose-500/20">
          <CloudOff className="h-7 w-7" />
        </div>
      </div>

      <h2 className="mt-5 text-lg font-bold">We couldn&apos;t load environmental data</h2>
      <p className="mt-2 max-w-md text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
        {message}
      </p>
      {locationName && (
        <p className="mt-1 text-[11px] font-medium text-slate-400">
          Location: {locationName}
        </p>
      )}

      <div className="mt-6 flex flex-col items-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-2.5 text-[13px] font-semibold text-white shadow-lg shadow-emerald-500/25 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
        >
          {isRetrying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          {isRetrying ? 'Retrying…' : 'Try again'}
        </button>
      </div>

      <p className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
        <Search className="h-3.5 w-3.5" />
        You can also search for another city using the bar above.
      </p>
    </motion.div>
  );
}
