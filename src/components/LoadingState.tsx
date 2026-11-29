import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Fetching live air quality data…' }: { message?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="space-y-5"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="flex items-center gap-2 px-1 text-xs font-medium text-slate-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
        {message}
      </div>

      <div className="card p-5 sm:p-7">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="mx-auto flex w-full max-w-[300px] flex-col items-center">
            <div className="skeleton aspect-square w-full rounded-full" />
          </div>
          <div className="space-y-3">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-7 w-2/3" />
            <div className="skeleton h-3 w-1/2" />
            <div className="skeleton mt-4 h-16 w-full rounded-2xl" />
            <div className="skeleton h-2 w-full" />
            <div className="skeleton h-3 w-3/4" />
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="space-y-3">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-12 w-full rounded-2xl" />
          <div className="skeleton h-12 w-full rounded-2xl" />
          <div className="skeleton h-12 w-4/5 rounded-2xl" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, index) => (
          <div key={index} className="card p-4">
            <div className="skeleton h-9 w-9 rounded-xl" />
            <div className="skeleton mt-3 h-2 w-12" />
            <div className="skeleton mt-2 h-5 w-16" />
            <div className="skeleton mt-2 h-2 w-full" />
          </div>
        ))}
      </div>

      <div className="card p-5 sm:p-6">
        <div className="skeleton h-4 w-40" />
        <div className="skeleton mt-4 h-[220px] w-full rounded-2xl" />
      </div>
    </motion.div>
  );
}
