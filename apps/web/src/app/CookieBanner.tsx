'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export function CookieBanner() {
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      setVisible(true);
    }
  }, []);

  const accept = () => {
    localStorage.setItem('cookie-consent', 'accepted');
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 50, scale: 0.95 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md bg-slate-900/95 backdrop-blur text-white p-5 rounded-2xl shadow-2xl border border-slate-800 z-50 flex flex-col gap-3"
        >
          <h4 className="font-bold text-sm">Çerez Kullanımı</h4>
          <p className="text-xs text-slate-300 font-semibold leading-relaxed">
            Deneyiminizi geliştirmek ve yasal mevzuata uygun hizmet sunabilmek adına sitemizde çerezler kullanmaktayız. Detaylı bilgi için{' '}
            <Link href="/gizlilik" className="text-indigo-400 hover:underline font-bold">
              Çerez Politikamızı
            </Link>{' '}
            inceleyebilirsiniz.
          </p>
          <div className="flex gap-2 justify-end mt-1">
            <button
              onClick={accept}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl shadow transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              Kabul Et
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
