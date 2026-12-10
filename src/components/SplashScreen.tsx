import React from 'react';
import { motion } from 'motion/react';

export const LOGO_URL = '/assets/aistudio/ae5333b9-b2ea-4933-bc2d-04b7d41ca25a_dab6db6a.png';

export const SplashScreen: React.FC = () => {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center"
      >
        <img
          src={LOGO_URL}
          alt="APEX FIT Logo"
          referrerPolicy="no-referrer"
          className="w-28 h-28 rounded-[26px] object-contain"
        />
        <p className="mt-5 text-xs tracking-[0.25em] text-[#A1A1AA] font-medium">
          APEX FIT
        </p>
      </motion.div>
    </div>
  );
};
