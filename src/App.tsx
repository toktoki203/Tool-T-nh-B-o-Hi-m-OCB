/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Calculator } from './components/Calculator';
import { SalesScript } from './components/SalesScript';
import { EngineInput, getStandardPackageIdForPerson } from './domain/rules/engine';
import { motion, AnimatePresence } from 'motion/react';
import { Sun, Moon } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'calculator' | 'script'>('calculator');
  
  // Dark mode state with localStorage persistence & system preference fallback
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('ocb_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('ocb_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('ocb_theme', 'light');
    }
  }, [isDarkMode]);
  
  // Default sponsor budget for 3B, 6M is 1,500,000 VND
  const defaultSponsorBudget = 1500000;
  const initialPrimaryPkg = getStandardPackageIdForPerson(32, defaultSponsorBudget) || 'PACKAGE_2';
  const initialMemberPkg = getStandardPackageIdForPerson(30, defaultSponsorBudget) || 'PACKAGE_2';

  // Lifted state to persist across tabs
  const [inputs, setInputs] = useState<EngineInput>({
    termMonths: 6,
    depositAmount: 3000000000,
    customerAge: 32,
    primaryRelationship: 'Bản thân',
    primarySelectedPackageId: initialPrimaryPkg,
    familyRegistration: true,
    additionalMembers: [
      { id: '1', relationship: 'Vợ/Chồng', age: 30, selectedPackageId: initialMemberPkg }
    ]
  });
  const [hasCalculated, setHasCalculated] = useState(true);

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark' : ''} bg-[#FBFAF7] dark:bg-[#0D1410] text-[#1B241F] dark:text-gray-100 font-sans selection:bg-[#146C43]/20 flex flex-col transition-colors duration-200`}>
      {/* Header */}
      <header className="bg-[#146C43] dark:bg-[#0E3522] border-b border-[#0E4E31] dark:border-emerald-950 shadow-sm transition-colors duration-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between h-auto sm:h-20 py-3.5 sm:py-0 gap-3 sm:gap-4">
            {/* Brand Logo & Mobile Dark Mode Row */}
            <div className="flex items-center justify-between w-full sm:w-auto">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#EF7D1A] rounded-xl flex items-center justify-center font-black text-white text-xl shadow-inner">
                  O
                </div>
                <div>
                  <h1 className="font-bold text-lg text-white leading-tight">Tích lũy sinh lời</h1>
                  <p className="text-xs text-[#CFE8DB] font-medium mt-0.5">An tâm nhân đôi &bull; OCB</p>
                </div>
              </div>

              {/* Mobile Dark Mode Toggle (Icon only) */}
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="sm:hidden w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white border border-white/20 transition-all flex items-center justify-center cursor-pointer shadow-xs"
                title={isDarkMode ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
                aria-label="Chuyển chế độ giao diện"
              >
                {isDarkMode ? (
                  <Sun className="w-5 h-5 text-amber-300 transition-transform duration-200" />
                ) : (
                  <Moon className="w-5 h-5 text-emerald-100 transition-transform duration-200" />
                )}
              </button>
            </div>
            
            {/* Desktop Navigation & Dark Mode Toggle Row */}
            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
              <nav className="grid grid-cols-2 bg-white dark:bg-[#132219] p-1 rounded-xl w-full sm:w-80 relative shadow-sm border border-gray-200 dark:border-emerald-900/40">
                <button 
                  onClick={() => setActiveTab('calculator')}
                  className={`relative px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors z-10 text-center cursor-pointer ${
                    activeTab === 'calculator' ? 'text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                  }`}
                >
                  Công cụ biểu phí
                </button>
                <button 
                  onClick={() => setActiveTab('script')}
                  className={`relative px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-colors z-10 text-center cursor-pointer ${
                    activeTab === 'script' ? 'text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                  }`}
                >
                  Kịch bản bán hàng
                </button>
                
                {/* Animated indicator */}
                <div 
                  className="absolute top-1 bottom-1 w-[calc(50%-4px)] bg-[#146C43] dark:bg-[#187548] rounded-lg shadow-sm transition-transform duration-200 ease-out"
                  style={{ 
                    left: '4px',
                    transform: activeTab === 'calculator' ? 'translateX(0)' : 'translateX(100%)' 
                  }}
                />
              </nav>

              {/* Desktop Dark Mode Toggle (Icon only, optimized position next to tabs) */}
              <button
                type="button"
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="hidden sm:flex w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 text-white border border-white/20 dark:border-emerald-800/40 transition-all items-center justify-center cursor-pointer shadow-xs shrink-0"
                title={isDarkMode ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối (hỗ trợ tư vấn thiếu sáng)'}
                aria-label="Chuyển chế độ giao diện"
              >
                {isDarkMode ? (
                  <Sun className="w-5 h-5 text-amber-300 transition-transform duration-200 hover:rotate-45" />
                ) : (
                  <Moon className="w-5 h-5 text-emerald-100 hover:text-white transition-transform duration-200 hover:-rotate-12" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <AnimatePresence mode="wait">
          {activeTab === 'calculator' ? (
            <motion.div 
              key="calc"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Calculator 
                inputs={inputs} 
                onChange={setInputs} 
                hasCalculated={hasCalculated} 
                setHasCalculated={setHasCalculated} 
              />
            </motion.div>
          ) : (
            <motion.div 
              key="script"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
            >
              <SalesScript 
                inputs={inputs} 
                hasCalculated={hasCalculated} 
                onNavigateBack={() => setActiveTab('calculator')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
