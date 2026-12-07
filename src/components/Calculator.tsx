import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  Minus,
  Trash2, 
  Check, 
  AlertCircle, 
  Sparkles, 
  Star, 
  Zap, 
  ArrowRight,
  Layers,
  SlidersHorizontal,
  Info,
  CheckCircle2,
  CreditCard,
  Lock,
  AlertTriangle,
  Lightbulb,
  Tag,
  ChevronRight,
  Settings
} from 'lucide-react';
import { 
  EngineInput, 
  calculateEngine, 
  formatCurrency, 
  formatAbbreviatedMoney,
  PersonResult,
  EligiblePackage,
  getStandardPackageIdForPerson
} from '../domain/rules/engine';
import { termRules, packageRules, benefitRules, ageRules } from '../domain/rules/config';
import { CurrencyInput } from './CurrencyInput';
import { PaymentModal } from './PaymentModal';
import { InvalidConditionModal } from './InvalidConditionModal';

interface CalculatorProps {
  inputs: EngineInput;
  onChange: (newInputs: EngineInput) => void;
  hasCalculated: boolean;
  setHasCalculated: (val: boolean) => void;
}

export function Calculator({ inputs, onChange, hasCalculated, setHasCalculated }: CalculatorProps) {
  const result = calculateEngine(inputs);
  const { validationErrors, term, insurance } = result;

  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('Đã cập nhật dữ liệu');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isInvalidModalOpen, setIsInvalidModalOpen] = useState(false);
  const [invalidTriggerPersonId, setInvalidTriggerPersonId] = useState<string | null>(null);
  const familySectionRef = useRef<HTMLDivElement>(null);
  const packagesSectionRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const [isSummaryInView, setIsSummaryInView] = useState(false);
  const [viewingBenefitPkg, setViewingBenefitPkg] = useState<Record<string, string>>({});
  const [benefitsCollapsed, setBenefitsCollapsed] = useState<Record<string, boolean>>({});

  // Observe packages section vs summary section to manage floating sticky total bar
  useEffect(() => {
    if (!hasCalculated) return;

    const checkVisibility = () => {
      const summaryEl = summaryRef.current;
      const packagesEl = packagesSectionRef.current;
      
      if (!summaryEl) {
        setIsSummaryInView(false);
        return;
      }

      const summaryRect = summaryEl.getBoundingClientRect();
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;

      // Check if user is actively in or viewing the packages section
      let isLookingAtPackages = false;
      if (packagesEl) {
        const pkgRect = packagesEl.getBoundingClientRect();
        // Packages section is in viewport if its bottom is above bottom of screen and top is above bottom
        isLookingAtPackages = pkgRect.bottom > 80 && pkgRect.top < windowHeight - 60;
      }

      // If user is actively viewing packages, ALWAYS keep the floating total bar visible!
      if (isLookingAtPackages && summaryRect.top > windowHeight * 0.35) {
        setIsSummaryInView(false);
        return;
      }

      // Hide the floating bar ONLY when user has scrolled down into the summary table:
      // - Summary section occupies the main screen (top <= 45% of viewport and bottom >= 120px)
      // - Or when scrolled to the bottom of the page and packages are no longer in focus
      const isSummaryInFocus = summaryRect.top <= windowHeight * 0.45 && summaryRect.bottom >= 120;
      const isAtPageBottom = !isLookingAtPackages && (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50);

      setIsSummaryInView(isSummaryInFocus || isAtPageBottom);
    };

    // Initial checks to align with DOM layout
    checkVisibility();
    const timer1 = setTimeout(checkVisibility, 80);
    const timer2 = setTimeout(checkVisibility, 350);

    window.addEventListener('scroll', checkVisibility, { passive: true });
    window.addEventListener('resize', checkVisibility, { passive: true });

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      window.removeEventListener('scroll', checkVisibility);
      window.removeEventListener('resize', checkVisibility);
    };
  }, [hasCalculated, inputs.additionalMembers?.length, inputs.primarySelectedPackageId]);

  const scrollToSummary = () => {
    summaryRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getActiveBenefitsForPackage = (packageId: string) => {
    const safeIdx = parseInt(packageId.replace('PACKAGE_', '')) || 1;
    const key = `p${safeIdx}` as keyof typeof benefitRules[0];
    return benefitRules
      .filter(b => b[key] && b[key] !== '—')
      .map(b => ({
        name: b.name,
        value: b[key] as string
      }));
  };

  const togglePersonBenefits = (personId: string, packageId?: string) => {
    if (packageId && packageId !== viewingBenefitPkg[personId]) {
      setViewingBenefitPkg(prev => ({ ...prev, [personId]: packageId }));
      setBenefitsCollapsed(prev => ({ ...prev, [personId]: false }));
      return;
    }

    setBenefitsCollapsed(prev => ({
      ...prev,
      [personId]: !prev[personId]
    }));
  };

  // Auto-trigger toast on meaningful input changes
  useEffect(() => {
    const primaryError = validationErrors.termMonths || validationErrors.depositAmount || validationErrors.customerAge;
    if (hasCalculated && !primaryError) {
      setToastMessage('Đã tự động chọn gói chuẩn tối ưu theo số tiền gửi');
      setShowToast(true);
      const timer = setTimeout(() => setShowToast(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [inputs.termMonths, inputs.depositAmount, inputs.customerAge]);

  const handleDepositChange = (amount: number) => {
    const termObj = termRules.find(t => t.months === inputs.termMonths && t.active);
    const newSponsorBudget = termObj && amount > 0
      ? Math.round(amount * (termObj.sponsorRate / 100) * (termObj.sponsorCalculationMonths / 12))
      : 0;

    const stdPkgId = getStandardPackageIdForPerson(inputs.customerAge, newSponsorBudget) || 'PACKAGE_2';
    
    const updatedMembers = inputs.additionalMembers?.map(m => ({
      ...m,
      selectedPackageId: getStandardPackageIdForPerson(m.age, newSponsorBudget) || 'PACKAGE_2'
    }));

    onChange({
      ...inputs,
      depositAmount: amount,
      primarySelectedPackageId: stdPkgId,
      additionalMembers: updatedMembers
    });

    if (amount > 0) {
      setHasCalculated(true);
    }

    setViewingBenefitPkg(prev => ({
      ...prev,
      primary: stdPkgId,
      ...(updatedMembers?.reduce((acc, m) => ({ ...acc, [m.id]: m.selectedPackageId }), {}) || {})
    }));
  };

  const handleTermChange = (months: number) => {
    const termObj = termRules.find(t => t.months === months && t.active);
    const newSponsorBudget = termObj && inputs.depositAmount > 0
      ? Math.round(inputs.depositAmount * (termObj.sponsorRate / 100) * (termObj.sponsorCalculationMonths / 12))
      : 0;

    const stdPkgId = getStandardPackageIdForPerson(inputs.customerAge, newSponsorBudget) || 'PACKAGE_2';
    
    const updatedMembers = inputs.additionalMembers?.map(m => ({
      ...m,
      selectedPackageId: getStandardPackageIdForPerson(m.age, newSponsorBudget) || 'PACKAGE_2'
    }));

    onChange({
      ...inputs,
      termMonths: months,
      primarySelectedPackageId: stdPkgId,
      additionalMembers: updatedMembers
    });

    setViewingBenefitPkg(prev => ({
      ...prev,
      primary: stdPkgId,
      ...(updatedMembers?.reduce((acc, m) => ({ ...acc, [m.id]: m.selectedPackageId }), {}) || {})
    }));
  };

  const handleAgeChange = (age: number) => {
    const termObj = termRules.find(t => t.months === inputs.termMonths && t.active);
    const currentBudget = termObj && inputs.depositAmount > 0
      ? Math.round(inputs.depositAmount * (termObj.sponsorRate / 100) * (termObj.sponsorCalculationMonths / 12))
      : 0;
    const stdPkgId = getStandardPackageIdForPerson(age, currentBudget) || 'PACKAGE_2';
    onChange({
      ...inputs,
      customerAge: age,
      primarySelectedPackageId: stdPkgId
    });
    setViewingBenefitPkg(prev => ({ ...prev, primary: stdPkgId }));
  };

  const handleInitialSubmit = () => {
    const primaryError = validationErrors.termMonths || validationErrors.depositAmount || validationErrors.customerAge;
    if (!primaryError) {
      const termObj = termRules.find(t => t.months === inputs.termMonths && t.active);
      const currentBudget = termObj && inputs.depositAmount > 0
        ? Math.round(inputs.depositAmount * (termObj.sponsorRate / 100) * (termObj.sponsorCalculationMonths / 12))
        : 0;

      const stdPkgId = getStandardPackageIdForPerson(inputs.customerAge, currentBudget) || 'PACKAGE_2';
      const updatedMembers = inputs.additionalMembers?.map(m => ({
        ...m,
        selectedPackageId: getStandardPackageIdForPerson(m.age, currentBudget) || 'PACKAGE_2'
      }));

      onChange({
        ...inputs,
        primarySelectedPackageId: stdPkgId,
        additionalMembers: updatedMembers
      });
      setViewingBenefitPkg(prev => ({
        ...prev,
        primary: stdPkgId,
        ...(updatedMembers?.reduce((acc, m) => ({ ...acc, [m.id]: m.selectedPackageId }), {}) || {})
      }));
      setHasCalculated(true);
      setToastMessage('Đã tự động chọn Gói chuẩn tối ưu cho khách hàng');
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2200);
    }
  };

  const isBanThanChosenByOther = (personId: string) => {
    const primaryRel = inputs.primaryRelationship || 'Bản thân';
    if (personId === 'primary') {
      return inputs.additionalMembers?.some(m => m.relationship === 'Bản thân') ?? false;
    } else {
      if (primaryRel === 'Bản thân') return true;
      return inputs.additionalMembers?.some(m => m.id !== personId && m.relationship === 'Bản thân') ?? false;
    }
  };

  const handleFamilyToggle = (checked: boolean) => {
    if (checked) {
      const defaultAge = 30;
      const stdMemberPkg = getStandardPackageIdForPerson(defaultAge, sponsorBudget) || 'PACKAGE_2';
      const existingMembers = inputs.additionalMembers && inputs.additionalMembers.length > 0
        ? inputs.additionalMembers
        : [{ id: '1', relationship: 'Vợ/Chồng', age: defaultAge, selectedPackageId: stdMemberPkg }];
      onChange({
        ...inputs,
        familyRegistration: true,
        primarySelectedPackageId: inputs.primarySelectedPackageId || 'PACKAGE_2',
        additionalMembers: existingMembers
      });
    } else {
      onChange({
        ...inputs,
        familyRegistration: false,
        additionalMembers: undefined,
        primarySelectedPackageId: inputs.primarySelectedPackageId || 'PACKAGE_2'
      });
    }
  };

  const handleAddMember = () => {
    const current = inputs.additionalMembers || [];
    if (current.length >= 9) return; // Maximum 10 people total
    const newId = (current.length + 1).toString();
    const primaryRel = inputs.primaryRelationship || 'Bản thân';
    const defaultRel = primaryRel === 'Bản thân'
      ? (current.length === 0 ? 'Vợ/Chồng' : 'Con cái')
      : 'Bản thân';
    const defaultAge = 30;
    const stdMemberPkg = getStandardPackageIdForPerson(defaultAge, sponsorBudget) || 'PACKAGE_2';
    const updated = [
      ...current, 
      { id: newId, relationship: defaultRel, age: defaultAge, selectedPackageId: stdMemberPkg }
    ];
    onChange({
      ...inputs,
      familyRegistration: true,
      additionalMembers: updated
    });
    setViewingBenefitPkg(prev => ({ ...prev, [newId]: stdMemberPkg }));
  };

  const handleRemoveMember = (id: string) => {
    const current = inputs.additionalMembers || [];
    const updated = current.filter(m => m.id !== id);
    if (updated.length === 0) {
      onChange({
        ...inputs,
        familyRegistration: false,
        additionalMembers: undefined
      });
    } else {
      onChange({
        ...inputs,
        additionalMembers: updated
      });
    }
  };

  const handleUpdateMember = (id: string, field: 'relationship' | 'age', value: string | number) => {
    const current = inputs.additionalMembers || [];
    const updated = current.map(m => {
      if (m.id === id) {
        if (field === 'age') {
          const newAge = Number(value);
          const stdPkg = getStandardPackageIdForPerson(newAge, sponsorBudget) || m.selectedPackageId;
          return { ...m, age: newAge, selectedPackageId: stdPkg };
        }
        return { ...m, relationship: String(value) };
      }
      return m;
    });
    onChange({
      ...inputs,
      additionalMembers: updated
    });
  };

  // Select package for a specific person (Primary or any Family Member)
  const handleSelectPersonPackage = (personId: string, packageId: string) => {
    let nextInputs: EngineInput;
    if (personId === 'primary') {
      nextInputs = {
        ...inputs,
        primarySelectedPackageId: packageId
      };
      onChange(nextInputs);
      const pkgName = packageRules.find(p => p.id === packageId)?.name || packageId;
      setToastMessage(`Người được bảo hiểm đã chọn ${pkgName}`);
    } else {
      const current = inputs.additionalMembers || [];
      const updated = current.map(m => m.id === personId ? { ...m, selectedPackageId: packageId } : m);
      nextInputs = {
        ...inputs,
        additionalMembers: updated
      };
      onChange(nextInputs);
      const pkgName = packageRules.find(p => p.id === packageId)?.name || packageId;
      setToastMessage(`Đã cập nhật ${pkgName} cho người thân`);
    }

    // Immediately set viewing benefit to the selected package & expand it
    setViewingBenefitPkg(prev => ({ ...prev, [personId]: packageId }));
    setBenefitsCollapsed(prev => ({ ...prev, [personId]: false }));

    // Check if the newly selected package causes the plan to NOT meet conditions
    const previewResult = calculateEngine(nextInputs);
    if (previewResult.insurance?.financialSummary.status === 'UNDER_TARGET') {
      setInvalidTriggerPersonId(personId);
      setIsInvalidModalOpen(true);
    }

    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);

    // Guaranteed: show sticky floating total bar immediately on package selection
    setIsSummaryInView(false);
  };

  // Sync all members to the same package in 1 click
  const handleSyncAllMembers = (packageId: string) => {
    const updatedMembers = (inputs.additionalMembers || []).map(m => ({
      ...m,
      selectedPackageId: packageId
    }));
    const nextInputs: EngineInput = {
      ...inputs,
      primarySelectedPackageId: packageId,
      additionalMembers: updatedMembers.length > 0 ? updatedMembers : undefined
    };
    onChange(nextInputs);
    
    // Also update viewing benefits for all members
    setViewingBenefitPkg(prev => {
      const next = { ...prev, primary: packageId };
      updatedMembers.forEach(m => {
        next[m.id] = packageId;
      });
      return next;
    });
    setBenefitsCollapsed({});

    const pkgName = packageRules.find(p => p.id === packageId)?.name || packageId;
    setToastMessage(`Đã áp dụng ${pkgName} cho tất cả thành viên`);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);

    const previewResult = calculateEngine(nextInputs);
    if (previewResult.insurance?.financialSummary.status === 'UNDER_TARGET') {
      setInvalidTriggerPersonId('primary');
      setIsInvalidModalOpen(true);
    }
  };

  // Quick Preset Combos
  const handleApplyCombo = (primaryPkg: string, memberPkg: string) => {
    const updatedMembers = (inputs.additionalMembers || []).map(m => ({
      ...m,
      selectedPackageId: memberPkg
    }));
    const nextInputs: EngineInput = {
      ...inputs,
      primarySelectedPackageId: primaryPkg,
      additionalMembers: updatedMembers.length > 0 ? updatedMembers : undefined
    };
    onChange(nextInputs);
    setToastMessage(`Đã áp dụng phương án kết hợp tối ưu`);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);

    const previewResult = calculateEngine(nextInputs);
    if (previewResult.insurance?.financialSummary.status === 'UNDER_TARGET') {
      setInvalidTriggerPersonId('primary');
      setIsInvalidModalOpen(true);
    }
  };

  // Upgrade package from InvalidConditionModal
  const handleUpgradePackage = (newPackageId: string) => {
    const targetId = invalidTriggerPersonId || 'primary';
    let nextInputs: EngineInput;

    if (targetId === 'primary') {
      nextInputs = {
        ...inputs,
        primarySelectedPackageId: newPackageId
      };
    } else {
      const updatedMembers = (inputs.additionalMembers || []).map(m => 
        m.id === targetId ? { ...m, selectedPackageId: newPackageId } : m
      );
      nextInputs = {
        ...inputs,
        additionalMembers: updatedMembers
      };
    }

    onChange(nextInputs);
    
    // update viewing state for the specific person
    setViewingBenefitPkg(prev => ({ ...prev, [targetId]: newPackageId }));
    setBenefitsCollapsed(prev => ({ ...prev, [targetId]: false }));

    const pkgName = packageRules.find(p => p.id === newPackageId)?.name || newPackageId;
    setToastMessage(`Đã nâng lên ${pkgName}`);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  // Add family member from InvalidConditionModal
  const handleAddFamilyFromModal = () => {
    const current = inputs.additionalMembers || [];
    const newId = `member_${Date.now()}`;
    const newMember = {
      id: newId,
      relationship: 'Vợ/Chồng',
      age: Math.max(18, (inputs.customerAge || 30) - 2),
      selectedPackageId: 'PACKAGE_2'
    };
    const updated = [...current, newMember];
    onChange({
      ...inputs,
      familyRegistration: true,
      additionalMembers: updated
    });
    setToastMessage('Đã thêm người thân vào sổ bảo hiểm');
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);

    setTimeout(() => {
      familySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
  };

  const sponsorBudget = insurance?.initialSponsorBudget || 0;
  const hardRuleTarget = Math.round(sponsorBudget * 1.5);
  const currentHeadcount = 1 + (inputs.familyRegistration && inputs.additionalMembers ? inputs.additionalMembers.length : 0);

  // Financial summary of selected packages
  const finSummary = insurance?.financialSummary;
  const totalPremium = finSummary?.totalPremium || 0;
  const sponsorUsed = finSummary?.sponsorUsed || 0;
  const remainingSponsor = finSummary?.remainingSponsor || 0;
  const customerPayment = finSummary?.customerPayment || 0;
  const customerRatio = finSummary?.customerContributionRatio || 0;
  const isValid = finSummary?.status === 'VALID';
  const gapToValid = finSummary?.gapToValid || 0;

  // Persons list
  const allPersons: PersonResult[] = [];
  if (insurance?.primary) allPersons.push(insurance.primary);
  if (insurance?.family) allPersons.push(...insurance.family);

  const [activeTab, setActiveTab] = useState<'calculator' | 'process'>('calculator');

  return (
    <div className="space-y-6 pb-24 sm:pb-28 max-w-7xl mx-auto">
      {/* Top Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-gray-200 dark:border-emerald-800/60 pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('calculator')}
          className={`px-5 py-2.5 rounded-t-xl font-bold text-sm transition-all ${
            activeTab === 'calculator'
              ? 'bg-[#146C43] dark:bg-emerald-600 text-white shadow-sm'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#15211A]'
          }`}
        >
          Phương án
        </button>
        {(inputs.termMonths && inputs.termMonths >= 1) && (
          <button
            type="button"
            onClick={() => setActiveTab('process')}
            className={`px-5 py-2.5 rounded-t-xl font-bold text-sm transition-all ${
              activeTab === 'process'
                ? 'bg-[#146C43] dark:bg-emerald-600 text-white shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#15211A]'
            }`}
          >
            Quy trình
          </button>
        )}
      </div>

      {activeTab === 'process' && (
        <div className="bg-white dark:bg-[#15211A] rounded-2xl border border-gray-200 dark:border-emerald-900/50 p-10 flex flex-col items-center justify-center text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center mb-4 border border-emerald-100 dark:border-emerald-800/60">
            <Settings className="w-8 h-8 text-[#146C43] dark:text-emerald-400 animate-spin-slow" />
          </div>
          <h3 className="text-xl font-black text-gray-900 dark:text-gray-100 mb-2">Đang được phát triển</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm max-w-sm">
            {inputs.termMonths && inputs.termMonths >= 6 
              ? 'Quy trình cho kỳ hạn trên 6 tháng đang trong quá trình xây dựng, bạn hãy quay lại sau nhé!'
              : 'Quy trình cho kỳ hạn từ 1-5 tháng đang trong quá trình xây dựng, bạn hãy quay lại sau nhé!'
            }
          </p>
        </div>
      )}

      {activeTab === 'calculator' && (
        <>
          {/* Dynamic Toast */}
      <AnimatePresence>
        {showToast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, x: '-50%' }} 
            animate={{ opacity: 1, y: 0, x: '-50%' }} 
            exit={{ opacity: 0, y: -10, x: '-50%' }}
            className="fixed top-20 left-1/2 z-50 bg-[#146C43] text-white px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold shadow-xl border border-white/20 backdrop-blur-md pointer-events-none flex items-center gap-2"
          >
            <Check className="w-4 h-4 text-[#EF7D1A]" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SECTION 1: COMPACT INPUT CONFIGURATION */}
      <div className="bg-white dark:bg-[#15211A] p-5 sm:p-6 rounded-2xl border border-gray-200/80 dark:border-emerald-900/50 shadow-sm space-y-5 transition-colors duration-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 dark:border-emerald-950/80 pb-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-[#146C43] dark:text-emerald-400 tracking-tight">
              Bảng minh họa phí - quyền lợi
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-300">
              Nhập thông số tiền gửi để xác định ngân sách ưu đãi làm gốc cho toàn bộ hồ sơ.
            </p>
          </div>
        </div>

        {/* 3-Column Primary Input Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {/* Kỳ hạn */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
              Kỳ hạn gửi <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select 
                value={inputs.termMonths}
                onChange={(e) => handleTermChange(Number(e.target.value))}
                className={`w-full px-3.5 py-2.5 rounded-xl border ${validationErrors.termMonths ? 'border-red-500' : 'border-gray-200 dark:border-emerald-800/70'} focus:border-[#146C43] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#146C43]/20 outline-none transition-all appearance-none bg-white dark:bg-[#121E17] text-gray-900 dark:text-gray-100 font-semibold text-sm cursor-pointer`}
              >
                <option value={0} disabled>Chọn kỳ hạn</option>
                {termRules.filter(t => t.active).map(t => (
                  <option key={t.months} value={t.months}>{t.months} tháng ({t.maxInterestRate}%/năm)</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-emerald-400 pointer-events-none" />
            </div>
            {validationErrors.termMonths ? (
              <p className="text-[11px] text-red-500">{validationErrors.termMonths}</p>
            ) : term ? (
              <p className="text-[11px] text-gray-500 dark:text-gray-300">
                Tối thiểu: <span className="font-semibold text-gray-700 dark:text-gray-200">{formatAbbreviatedMoney(term.minDeposit)}</span>
              </p>
            ) : null}
          </div>

          {/* Số tiền gửi */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
              Số tiền gửi (VND) <span className="text-red-500">*</span>
            </label>
            <CurrencyInput 
              value={inputs.depositAmount} 
              onChange={handleDepositChange} 
              error={validationErrors.depositAmount}
            />
            {validationErrors.depositAmount && (
              <p className="text-[11px] text-red-500">{validationErrors.depositAmount}</p>
            )}
          </div>

          {/* Tuổi người được bảo hiểm (chọn theo rank độ tuổi) */}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
              Khung tuổi người được bảo hiểm <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <select 
                value={ageRules.find(a => inputs.customerAge >= a.min && inputs.customerAge <= a.max)?.id || ''}
                onChange={(e) => {
                  const band = ageRules.find(a => a.id === e.target.value);
                  if (band) handleAgeChange(band.defaultAge);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl border ${validationErrors.customerAge ? 'border-red-500' : 'border-gray-200 dark:border-emerald-800/70'} focus:border-[#146C43] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#146C43]/20 outline-none transition-all appearance-none bg-white dark:bg-[#121E17] text-gray-900 dark:text-gray-100 font-semibold text-sm cursor-pointer`}
              >
                <option value="" disabled>Chọn khung độ tuổi</option>
                {ageRules.map(band => (
                  <option key={band.id} value={band.id}>{band.label}</option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-emerald-400 pointer-events-none" />
            </div>
            {validationErrors.customerAge && (
              <p className="text-[11px] text-red-500">{validationErrors.customerAge}</p>
            )}
          </div>
        </div>

        {/* Compact Family Toggle & Member Count */}
        <div ref={familySectionRef} className="pt-3 border-t border-gray-100 dark:border-emerald-950/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input 
              type="checkbox" 
              checked={!!inputs.familyRegistration}
              onChange={(e) => handleFamilyToggle(e.target.checked)}
              className="w-4 h-4 rounded text-[#146C43] focus:ring-[#146C43] border-gray-300 dark:border-emerald-800/70 cursor-pointer"
            />
            <span className="text-sm font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#146C43] dark:text-emerald-400" />
              Đăng ký thêm người thân (Cho phép chọn gói riêng biệt từng người)
            </span>
          </label>

          {inputs.familyRegistration && (
            <div className="w-fit self-start sm:self-center inline-flex items-center gap-1 bg-[#E7F0EB] dark:bg-emerald-950/80 p-1 rounded-lg border border-[#146C43]/20 dark:border-emerald-800/60">
              <button
                onClick={() => handleRemoveMember(inputs.additionalMembers?.[inputs.additionalMembers.length - 1]?.id || '')}
                disabled={(inputs.additionalMembers?.length || 0) <= 0}
                className="inline-flex justify-center items-center w-7 h-7 bg-white dark:bg-[#1E2E25] text-[#146C43] dark:text-emerald-400 hover:bg-[#146C43] dark:hover:bg-[#146C43] hover:text-white rounded-md transition-all disabled:opacity-50 shadow-sm cursor-pointer"
                title="Giảm người thân"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-xs font-bold text-[#146C43] dark:text-emerald-300 px-3 whitespace-nowrap">
                Thêm: {inputs.additionalMembers?.length || 0}
              </span>
              <button
                onClick={handleAddMember}
                disabled={(inputs.additionalMembers?.length || 0) >= 9}
                className="inline-flex justify-center items-center w-7 h-7 bg-white dark:bg-[#1E2E25] text-[#146C43] dark:text-emerald-400 hover:bg-[#146C43] dark:hover:bg-[#146C43] hover:text-white rounded-md transition-all disabled:opacity-50 shadow-sm cursor-pointer"
                title="Thêm người thân"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Action Button if not calculated yet */}
        {!hasCalculated && (
          <div className="pt-2">
            <button 
              onClick={handleInitialSubmit}
              disabled={!!validationErrors.termMonths || !!validationErrors.depositAmount || !!validationErrors.customerAge}
              className="w-full sm:w-auto px-8 py-3 bg-[#146C43] hover:bg-[#0E4E31] text-white text-sm font-bold rounded-xl transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[#EF7D1A]" />
              XEM PHƯƠNG ÁN & PHÂN BỔ TÀI TRỢ
            </button>
          </div>
        )}
      </div>

      {/* SECTION 2: OCB SPONSOR POOL & HARDRULE REGULATION OVERVIEW */}
      {hasCalculated && (
        <div className="bg-white dark:bg-[#15211A] rounded-2xl border border-gray-200/90 dark:border-emerald-900/50 shadow-sm p-4 sm:p-5 transition-colors duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E7F0EB] dark:bg-emerald-950/80 text-[#146C43] dark:text-emerald-400 flex items-center justify-center font-bold">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="text-lg sm:text-xl font-black text-gray-900 dark:text-gray-100 flex items-center gap-2 flex-wrap">
                  <span>Giá trị ưu đãi: {formatCurrency(sponsorBudget)}đ</span>
                  <div className="flex items-center gap-1.5 bg-orange-50 dark:bg-orange-950/40 text-orange-900 dark:text-orange-200 px-3 py-1 rounded-xl border border-orange-200 dark:border-orange-800/60 ml-0 sm:ml-2 text-base sm:text-lg">
                    <span>Giá trị hoàn lại:</span>
                    <span className="text-[#EF7D1A] dark:text-orange-400 font-black">{formatCurrency(Math.round(sponsorBudget * 0.5))}đ</span>
                  </div>
                </div>
                <div className="text-xs text-[#146C43] dark:text-emerald-400 font-medium pt-1">
                  Hoàn lại sau 1 năm nếu không phát sinh bồi thường bảo hiểm và đáp ứng điều kiện, hoàn theo hình thức e-voucher Got It
                </div>
              </div>
            </div>

            {/* Status Pill */}
            <div className="flex items-center gap-2">
              {isValid ? (
                <div className="flex items-center gap-1.5 bg-[#E7F0EB] dark:bg-emerald-950/80 text-[#146C43] dark:text-emerald-300 px-3.5 py-1.5 rounded-full border border-[#146C43]/25 dark:border-emerald-800/50 font-bold text-xs sm:text-sm">
                  <CheckCircle2 className="w-4 h-4 text-[#146C43] dark:text-emerald-300" />
                  <span>Hồ sơ hợp lệ</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsInvalidModalOpen(true)}
                  className="flex items-center gap-1.5 bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-950/60 text-orange-900 dark:text-orange-200 px-3.5 py-1.5 rounded-full border border-orange-300 dark:border-orange-800/60 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <AlertCircle className="w-4 h-4 text-[#EF7D1A]" />
                  <span>Hồ sơ chưa hợp lệ</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: INDEPENDENT MEMBER PACKAGE ALLOCATION (MỖI NGƯỜI CHỌN MỖI GÓI) */}
      {hasCalculated && (
        <div ref={packagesSectionRef} id="packages-section" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-lg sm:text-xl font-black text-gray-900 dark:text-gray-100 tracking-tight flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#146C43] dark:text-emerald-400" />
                Lựa chọn gói bảo hiểm cho từng thành viên ({currentHeadcount} người)
              </h3>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300">
                Mỗi người có thể chọn một gói hoàn toàn khác nhau. Ngân sách ưu đãi được phân bổ lần lượt từ Người được bảo hiểm sang các người thân.
              </p>
            </div>
          </div>

          {/* Members List Cards */}
          <div className="space-y-4">
            {allPersons.map((person, index) => {
              const isPrimary = person.id === 'primary';
              const selectedPkgId = isPrimary ? inputs.primarySelectedPackageId : person.selectedPackageId;
              const selectedOpt = person.eligiblePackages.find(p => p.packageId === selectedPkgId);
              const isBenefitsOpen = !benefitsCollapsed[person.id];

              return (
                <div 
                  key={person.id}
                  className="bg-white dark:bg-[#15211A] rounded-2xl border border-gray-200/90 dark:border-emerald-900/50 shadow-sm p-4 sm:p-5 space-y-4 transition-all hover:border-gray-300 dark:hover:border-emerald-700/60"
                >
                  {/* Member Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 dark:border-emerald-950/80 pb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm text-white shrink-0 ${
                        isPrimary ? 'bg-[#146C43]' : 'bg-[#EF7D1A]'
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-base font-black text-gray-900 dark:text-gray-100">
                            Người được bảo hiểm {index + 1}
                          </h4>
                          <span className="text-xs bg-gray-100 dark:bg-[#1E2E25] text-gray-700 dark:text-emerald-200 px-2 py-0.5 rounded font-bold border border-transparent dark:border-emerald-900/50">
                            {person.ageBand || `${person.age} tuổi`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Member Totals when package is selected */}
                    {selectedOpt && (
                      <div className="flex items-center gap-4 text-xs font-semibold self-start sm:self-auto bg-gray-50 dark:bg-[#18261F] px-3 py-1.5 rounded-xl border border-gray-200 dark:border-emerald-800/60">
                        <div>
                          <span className="text-gray-400 dark:text-gray-300 block text-[10px] font-medium">Phí chuẩn</span>
                          <span className="font-bold text-gray-900 dark:text-gray-100">{formatCurrency(selectedOpt.standardPremium)}đ</span>
                        </div>
                        <div>
                          <span className="text-gray-400 dark:text-orange-400 block text-[10px] font-medium">Ưu đãi</span>
                          <span className="font-bold text-[#EF7D1A] dark:text-orange-400">{formatCurrency(selectedOpt.ocbSponsor)}đ</span>
                        </div>
                        <div>
                          <span className="text-gray-400 dark:text-emerald-300 block text-[10px] font-medium">KH thanh toán</span>
                          <span className="font-black text-[#146C43] dark:text-emerald-400">{formatCurrency(selectedOpt.remainingCustomerPayment)}đ</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Inline Relationship/Age Editors */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50/60 dark:bg-[#18261F] p-2.5 rounded-xl border border-gray-100 dark:border-emerald-800/40">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-bold text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {isPrimary ? 'Quan hệ của người được bảo hiểm:' : 'Mối quan hệ:'}
                      </label>
                      <select
                        value={isPrimary ? (inputs.primaryRelationship || 'Bản thân') : (person.relationship || 'Vợ/Chồng')}
                        onChange={(e) => {
                          if (isPrimary) {
                            onChange({ ...inputs, primaryRelationship: e.target.value });
                          } else {
                            handleUpdateMember(person.id, 'relationship', e.target.value);
                          }
                        }}
                        className="w-full bg-white dark:bg-[#121E17] border border-gray-200 dark:border-emerald-800/70 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-800 dark:text-gray-100 focus:border-[#146C43] dark:focus:border-emerald-500 outline-none cursor-pointer"
                      >
                        <option value="Bản thân" disabled={isBanThanChosenByOther(person.id)}>
                          Bản thân {isBanThanChosenByOther(person.id) ? '(Đã có người chọn)' : ''}
                        </option>
                        <option value="Vợ/Chồng">Vợ / Chồng</option>
                        <option value="Con cái">Con cái</option>
                        <option value="Bố/Mẹ">Bố / Mẹ</option>
                        <option value="Anh/Chị/Em">Anh / Chị / Em</option>
                        <option value="Người thân">Người thân khác</option>
                      </select>
                    </div>

                    {isPrimary ? (
                      <div className="flex items-center justify-between sm:justify-end gap-2 text-xs text-gray-500 dark:text-gray-300">
                        <span>Độ tuổi: <strong className="text-gray-800 dark:text-gray-100 font-bold">{person.ageBand || `${inputs.customerAge} tuổi`}</strong></span>
                        <span className="text-[11px] text-gray-400 dark:text-gray-400 font-medium">(Chỉnh tại Thông tin hồ sơ)</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-bold text-gray-600 dark:text-gray-300 whitespace-nowrap">Khung tuổi:</label>
                          <select
                            value={ageRules.find(a => person.age >= a.min && person.age <= a.max)?.id || 'AGE_18_45'}
                            onChange={(e) => {
                              const band = ageRules.find(a => a.id === e.target.value);
                              if (band) handleUpdateMember(person.id, 'age', band.defaultAge);
                            }}
                            className="bg-white dark:bg-[#121E17] border border-gray-200 dark:border-emerald-800/70 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-gray-800 dark:text-gray-100 focus:border-[#146C43] dark:focus:border-emerald-500 outline-none cursor-pointer"
                          >
                            {ageRules.map(band => (
                              <option key={band.id} value={band.id}>{band.shortLabel || band.label}</option>
                            ))}
                          </select>
                        </div>

                        <button
                          onClick={() => handleRemoveMember(person.id)}
                          className="text-gray-400 dark:text-gray-400 hover:text-red-500 dark:hover:text-red-400 p-1.5 rounded-md hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                          title="Xóa người thân này"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Package Selection & Inline Benefits for this person */}
                  <div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 mb-2.5">
                      <span className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
                        Chọn gói bảo hiểm cho Người được bảo hiểm {index + 1} ({isPrimary ? (inputs.primaryRelationship || 'Bản thân') : (person.relationship || 'người này')}):
                      </span>
                      <span className="text-[11px] text-gray-500 dark:text-gray-300 font-medium flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#146C43] dark:bg-emerald-400"></span>
                        Tự động chọn Gói chuẩn tối ưu &bull; Khách hàng có thể bấm chọn gói khác theo nhu cầu
                      </span>
                    </div>

                    {/* MOBILE VIEW: Shopping Cart List Layout (Matching reference image) */}
                    <div className="space-y-2.5 sm:hidden">
                      {person.eligiblePackages.map((pkg) => {
                        const isChosen = selectedPkgId === pkg.packageId;
                        const isEligible = pkg.eligible;
                        const isStandard = !!pkg.isStandard;
                        const currentViewPkgId = viewingBenefitPkg[person.id] || selectedPkgId || 'PACKAGE_1';
                        const isBenefitsOpen = !benefitsCollapsed[person.id];
                        const isThisPkgViewingBenefit = currentViewPkgId === pkg.packageId && isBenefitsOpen;
                        const pkgBenefits = getActiveBenefitsForPackage(pkg.packageId);

                        return (
                          <div
                            key={pkg.packageId}
                            onClick={() => handleSelectPersonPackage(person.id, pkg.packageId)}
                            className={`p-3 rounded-2xl border transition-all cursor-pointer relative ${
                              isChosen
                                ? isEligible
                                  ? 'border-[#EF7D1A] bg-orange-50/25 dark:bg-orange-950/30 ring-2 ring-[#EF7D1A]/30 shadow-xs'
                                  : 'border-orange-300 dark:border-orange-700 bg-orange-50/20 dark:bg-orange-950/25 ring-2 ring-orange-200/50 opacity-80'
                                : isEligible
                                  ? isStandard
                                    ? 'border-emerald-300/90 dark:border-emerald-600/80 bg-emerald-50/25 dark:bg-emerald-950/30 hover:border-[#146C43]/50'
                                    : 'border-gray-200 dark:border-emerald-800/60 bg-white dark:bg-[#18261F] hover:border-gray-300 dark:hover:border-emerald-700/80'
                                  : 'border-gray-200 dark:border-gray-800 bg-gray-100/60 dark:bg-[#121A15] opacity-70 hover:opacity-85'
                            }`}
                          >
                            {/* Top Cart Item Row */}
                            <div className="flex items-start gap-2.5">
                              {/* 1. Square Checkbox */}
                              <div className="pt-1">
                                <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                                  isChosen
                                    ? 'bg-[#EF7D1A] text-white border border-[#EF7D1A]'
                                    : 'border-2 border-gray-300 dark:border-emerald-700 bg-white dark:bg-[#121E17]'
                                }`}>
                                  {isChosen && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                </div>
                              </div>

                              {/* 2. Details & Price Row */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-1">
                                  <h4 className={`font-bold text-sm truncate flex items-center flex-wrap gap-1.5 ${
                                    !isEligible ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'
                                  }`}>
                                    <span>{pkg.packageName}</span>
                                    {isStandard && (
                                      <span className="text-[10px] font-black text-[#146C43] dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-950/90 border border-emerald-300/80 dark:border-emerald-700/80 px-1.5 py-0.5 rounded shrink-0">
                                        (gói chuẩn)
                                      </span>
                                    )}
                                  </h4>
                                  {isChosen && (
                                    <span className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                      isEligible ? 'text-[#EF7D1A] dark:text-orange-300 bg-orange-100 dark:bg-orange-950/80 border border-transparent dark:border-orange-800/60' : 'text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-950/80'
                                    }`}>
                                      Đang chọn
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between gap-1 mt-0.5">
                                  <p className={`text-xs font-medium ${!isEligible ? 'text-gray-500 dark:text-gray-400' : 'text-gray-600 dark:text-gray-300'}`}>
                                    STBH: {pkg.coverageText}
                                  </p>
                                  {!isEligible && (
                                    <span className="text-[10px] font-bold text-gray-600 dark:text-gray-300 bg-gray-200/80 dark:bg-[#202E26] border border-transparent dark:border-gray-700 px-1.5 py-0.5 rounded shrink-0">
                                      Không khả dụng
                                    </span>
                                  )}
                                </div>

                                {/* Strikethrough standard price and bold customer payment */}
                                <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                                  <span className="text-xs text-gray-400 dark:text-gray-400 line-through">
                                    đ{formatCurrency(pkg.standardPremium)}
                                  </span>
                                  <span className={`text-sm font-black ${!isEligible ? 'text-gray-500 dark:text-gray-400' : 'text-[#EF7D1A] dark:text-orange-400'}`}>
                                    đ{formatCurrency(pkg.remainingCustomerPayment)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* 4. Voucher / Ưu đãi Strip */}
                            <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-emerald-950/80 flex items-center justify-between text-xs">
                              {isEligible ? (
                                <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-200 font-semibold bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200/60 dark:border-emerald-800/70 px-2 py-1 rounded-lg text-[11px]">
                                  <Tag className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  <span>Ưu đãi trực tiếp: -{formatCurrency(pkg.ocbSponsor)}đ</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300 bg-gray-100/90 dark:bg-[#202E26] border border-gray-200 dark:border-emerald-900/50 px-2 py-1 rounded-lg text-[10.5px]">
                                  <AlertCircle className="w-3 h-3 text-orange-400 shrink-0" />
                                  <span>Cần đóng &gt; {formatCurrency(Math.round(sponsorBudget * 0.5))}đ (&gt;50% tài trợ)</span>
                                </div>
                              )}

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  togglePersonBenefits(person.id, pkg.packageId);
                                }}
                                className="text-[11px] font-bold text-[#146C43] dark:text-emerald-400 hover:underline flex items-center gap-0.5 px-1.5 py-1 rounded-md hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                              >
                                <span>Quyền lợi</span>
                                {isThisPkgViewingBenefit ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                            </div>

                            {/* 5. Inline Accordion Benefits directly under this package item */}
                            <AnimatePresence>
                              {isThisPkgViewingBenefit && (
                                <motion.div
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden mt-2 pt-2 border-t border-dashed border-gray-200 dark:border-emerald-900/60"
                                >
                                  <div className="bg-emerald-50/50 dark:bg-[#122018] rounded-xl p-2.5 border border-emerald-100 dark:border-emerald-800/60 text-xs space-y-1.5">
                                    <span className="font-bold text-gray-800 dark:text-gray-100 text-[11px] block">
                                      Quyền lợi bảo hiểm {pkg.packageName} (STBH: {pkg.coverageText}):
                                    </span>
                                    <div className="space-y-1 text-[11px] text-gray-700 dark:text-gray-200">
                                      {pkgBenefits.map((b, bIdx) => (
                                        <div key={bIdx} className="flex items-start gap-1.5">
                                          <CheckCircle2 className="w-3.5 h-3.5 text-[#146C43] dark:text-emerald-400 shrink-0 mt-0.5" />
                                          <span>
                                            <strong className="text-gray-900 dark:text-gray-100 font-semibold">{b.name}:</strong> {b.value}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>

                    {/* DESKTOP / TABLET VIEW: Grid of 6 packages */}
                    <div className="hidden sm:block">
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 items-start">
                        {person.eligiblePackages.map((pkg) => {
                          const isChosen = selectedPkgId === pkg.packageId;
                          const isEligible = pkg.eligible;
                          const isStandard = !!pkg.isStandard;
                          const currentViewPkgId = viewingBenefitPkg[person.id] || selectedPkgId || 'PACKAGE_1';
                          const isBenefitsOpen = !benefitsCollapsed[person.id];
                          const isThisPkgViewingBenefit = currentViewPkgId === pkg.packageId && isBenefitsOpen;
                          const pkgBenefits = getActiveBenefitsForPackage(pkg.packageId);

                          return (
                            <div
                              key={pkg.packageId}
                              onClick={() => handleSelectPersonPackage(person.id, pkg.packageId)}
                              className={`p-3 rounded-xl border text-left transition-all relative cursor-pointer ${
                                isChosen
                                  ? isEligible
                                    ? 'border-[#146C43] dark:border-emerald-400 bg-[#146C43]/5 dark:bg-emerald-950/50 ring-2 ring-[#146C43]/20 dark:ring-emerald-400/30 shadow-xs'
                                    : 'border-orange-300 dark:border-orange-700 bg-orange-50/20 dark:bg-orange-950/30 ring-2 ring-orange-200/50 opacity-75'
                                  : isEligible
                                    ? isStandard
                                      ? 'border-emerald-300/90 dark:border-emerald-600/80 bg-emerald-50/25 dark:bg-emerald-950/40 hover:border-[#146C43]/50 hover:bg-emerald-50/40'
                                      : 'border-gray-200 dark:border-emerald-800/60 bg-white dark:bg-[#18261F] hover:border-gray-300 dark:hover:border-emerald-700/80 hover:bg-gray-50/50'
                                    : 'border-gray-200 dark:border-gray-800 bg-gray-100/60 dark:bg-[#121A15] opacity-65 hover:opacity-80 hover:bg-gray-100/80'
                              }`}
                            >
                              {/* Checkmark Indicator */}
                              {isChosen && (
                                <div className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#146C43] dark:bg-emerald-500 text-white flex items-center justify-center shadow-xs">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                                </div>
                              )}

                              <div>
                                <div className={`text-xs font-black tracking-tight pr-4 flex items-center flex-wrap gap-1 ${
                                  !isEligible ? 'text-gray-500 dark:text-gray-400' : 'text-gray-900 dark:text-gray-100'
                                }`}>
                                  <span>{pkg.packageName}</span>
                                  {isStandard && (
                                    <span className="text-[10px] font-black text-[#146C43] dark:text-emerald-300 bg-emerald-100/90 dark:bg-emerald-950/90 border border-emerald-300/80 dark:border-emerald-700/80 px-1.5 py-0.5 rounded whitespace-nowrap">
                                      (gói chuẩn)
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center justify-between gap-1 mt-0.5">
                                  <div className={`text-[10px] font-medium leading-tight ${
                                    !isEligible ? 'text-gray-500 dark:text-gray-400' : 'text-gray-600 dark:text-gray-300'
                                  }`}>
                                    STBH: {pkg.coverageText}
                                  </div>
                                  {!isEligible && (
                                    <span className="text-[9px] font-bold text-gray-600 dark:text-gray-300 bg-gray-200/80 dark:bg-[#202E26] border border-transparent dark:border-gray-700 px-1.5 py-0.5 rounded whitespace-nowrap">
                                      Chưa đạt
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div className="mt-2 pt-2 border-t border-gray-100 dark:border-emerald-950/80 text-[11px] space-y-0.5">
                                <div className="text-gray-400 dark:text-gray-400 line-through text-[10px]">
                                  {formatCurrency(pkg.standardPremium)}đ
                                </div>
                                <div className={`text-[10px] font-semibold ${
                                  !isEligible ? 'text-gray-500 dark:text-gray-400' : 'text-emerald-700 dark:text-emerald-300'
                                }`}>
                                  Ưu đãi: -{formatCurrency(pkg.ocbSponsor)}đ
                                </div>
                                <div className={`text-xs pt-0.5 ${
                                  !isEligible ? 'text-gray-500 dark:text-gray-400 font-bold' : 'text-gray-900 dark:text-gray-100 font-black'
                                }`}>
                                  KH: {formatCurrency(pkg.remainingCustomerPayment)}đ
                                </div>
                              </div>

                              {/* Toggle link directly inside this card */}
                              <div className="mt-2 pt-1.5 border-t border-gray-100 dark:border-emerald-950/80 flex items-center justify-between">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    togglePersonBenefits(person.id, pkg.packageId);
                                  }}
                                  className="text-[10px] text-[#146C43] dark:text-emerald-400 hover:underline flex items-center gap-0.5 font-bold cursor-pointer"
                                >
                                  <span>Quyền lợi</span>
                                  {isThisPkgViewingBenefit ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                </button>
                                {isChosen && (
                                  <span className="text-[9px] font-black text-[#146C43] dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/90 border border-transparent dark:border-emerald-800/60 px-1.5 py-0.5 rounded">
                                    Đang chọn
                                  </span>
                                )}
                              </div>

                              {/* Benefits Accordion directly under this package card */}
                              <AnimatePresence>
                                {isThisPkgViewingBenefit && (
                                  <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden mt-2 pt-2 border-t border-dashed border-gray-200 dark:border-emerald-900/60"
                                  >
                                    <div className="bg-emerald-50/70 dark:bg-[#122018] rounded-lg p-2 border border-emerald-100 dark:border-emerald-800/60 text-left space-y-1">
                                      <div className="text-[10px] font-bold text-gray-800 dark:text-gray-100 flex items-center gap-1">
                                        <CheckCircle2 className="w-3 h-3 text-[#146C43] dark:text-emerald-400 shrink-0" />
                                        <span>Chi tiết quyền lợi:</span>
                                      </div>
                                      <div className="space-y-1 max-h-52 overflow-y-auto pr-0.5 text-[10px] text-gray-700 dark:text-gray-200">
                                        {pkgBenefits.map((b, bIdx) => (
                                          <div key={bIdx} className="bg-white/85 dark:bg-[#1A2A21] p-1 rounded border border-emerald-100/50 dark:border-emerald-800/60 leading-tight">
                                            <span className="font-semibold text-gray-900 dark:text-gray-100 block text-[9.5px]">{b.name}</span>
                                            <span className="text-[#146C43] dark:text-emerald-300 font-bold text-[9.5px]">{b.value}</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 4: CONSOLIDATED FINANCIAL ALLOCATION STATEMENT */}
      {hasCalculated && allPersons.length > 0 && (
        <div 
          ref={summaryRef}
          id="summary-section"
          className={`rounded-2xl border-2 p-5 sm:p-6 shadow-sm space-y-5 transition-all duration-300 ${
          isValid 
            ? 'bg-white dark:bg-[#15211A] border-[#146C43] dark:border-emerald-600' 
            : 'bg-gradient-to-b from-orange-50/50 via-white to-amber-50/30 dark:from-orange-950/30 dark:via-[#15211A] dark:to-amber-950/20 border-[#EF7D1A] ring-4 ring-[#EF7D1A]/10 shadow-lg shadow-orange-500/10'
        }`}>
          <div className="border-b border-gray-100 dark:border-emerald-950/80 pb-3 flex items-center justify-between">
            {isValid ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#146C43] dark:text-emerald-300 uppercase tracking-wider bg-[#E7F0EB] dark:bg-emerald-950/80 px-3.5 py-1.5 rounded-full">
                <Check className="w-3.5 h-3.5" /> Bảng phân bổ chi phí toàn diện của hồ sơ
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-white uppercase tracking-wider bg-[#EF7D1A] px-3.5 py-1.5 rounded-full shadow-xs">
                <AlertTriangle className="w-3.5 h-3.5 text-white" /> Bảng phân bổ chi phí toàn diện (Chưa đạt điều kiện)
              </span>
            )}
          </div>

          {/* Attention Banner when NOT valid */}
          {!isValid && (
            <div className="bg-orange-50 dark:bg-orange-950/40 border-2 border-[#EF7D1A]/30 dark:border-orange-800/50 rounded-2xl p-4 sm:p-4.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-xs">
              <div className="flex items-start sm:items-center gap-3 text-left">
                <div className="w-8 h-8 rounded-xl bg-[#EF7D1A] text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                  <AlertTriangle className="w-4 h-4 stroke-[2.5]" />
                </div>
                <div className="space-y-0.5">
                  <div className="font-black text-[#EF7D1A] dark:text-orange-400 text-sm">
                    Chưa đạt điều kiện phê duyệt
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* MOBILE VIEW (< md): Card-based breakdown with spacious layout so text never collides */}
          <div className="space-y-3 md:hidden">
            {allPersons.map((p, idx) => {
              const isPrimary = p.id === 'primary';
              const pkgId = isPrimary ? inputs.primarySelectedPackageId : p.selectedPackageId;
              const pkgOpt = p.eligiblePackages.find(op => op.packageId === pkgId);

              return (
                <div key={p.id} className="bg-white dark:bg-[#18261F] rounded-xl border border-gray-200 dark:border-emerald-800/60 p-3.5 shadow-2xs space-y-2.5">
                  {/* Header */}
                  <div className="flex items-center justify-between gap-2 border-b border-gray-100 dark:border-emerald-950/80 pb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-full bg-gray-900 dark:bg-emerald-600 text-white text-[11px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-black text-gray-900 dark:text-gray-100 truncate">
                        Người được bảo hiểm ({isPrimary ? (inputs.primaryRelationship || 'Bản thân') : (p.relationship || 'Người thân')})
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-gray-600 dark:text-emerald-200 bg-gray-100 dark:bg-[#1E2E25] px-2 py-0.5 rounded-full shrink-0 border border-transparent dark:border-emerald-900/50">
                      {p.ageBand || `${p.age} tuổi`}
                    </span>
                  </div>

                  {/* Package & Coverage */}
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-bold text-[#146C43] dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-200/60 dark:border-emerald-800/60 px-2.5 py-0.5 rounded">
                      {pkgOpt?.packageName || 'Chưa chọn'}{pkgOpt?.isStandard ? ' (gói chuẩn)' : ''}
                    </span>
                    <span className="text-gray-500 dark:text-gray-300 font-medium text-[11px]">
                      STBH: <strong className="text-gray-800 dark:text-gray-100 font-bold">{pkgOpt?.coverageText || '—'}</strong>
                    </span>
                  </div>

                  {/* 3 Metrics breakdown */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1 bg-gray-50/80 dark:bg-[#142018] p-2.5 rounded-lg border border-gray-100 dark:border-emerald-800/50 text-center">
                    <div>
                      <div className="text-[10px] text-gray-500 dark:text-gray-300 font-medium">Phí chuẩn</div>
                      <div className="text-xs font-bold text-gray-800 dark:text-gray-100 mt-0.5">
                        {formatCurrency(pkgOpt?.standardPremium || 0)}đ
                      </div>
                    </div>
                    <div className="border-x border-gray-200 dark:border-emerald-800/50 px-1">
                      <div className="text-[10px] text-gray-500 dark:text-orange-300 font-medium">Ưu đãi OCB</div>
                      <div className="text-xs font-bold text-[#EF7D1A] dark:text-orange-400 mt-0.5">
                        -{formatCurrency(pkgOpt?.ocbSponsor || 0)}đ
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-gray-500 dark:text-emerald-300 font-medium">KH thanh toán</div>
                      <div className="text-xs font-black text-[#146C43] dark:text-emerald-400 mt-0.5">
                        {formatCurrency(pkgOpt?.remainingCustomerPayment || 0)}đ
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Mobile Grand Total Card */}
            <div className={`rounded-xl border-2 p-4 shadow-sm space-y-2.5 ${
              isValid 
                ? 'bg-emerald-50/50 dark:bg-[#0E2819] border-[#146C43] dark:border-emerald-500' 
                : 'bg-orange-50/50 dark:bg-[#281A10] border-[#EF7D1A] dark:border-orange-500'
            }`}>
              <div className="flex items-center justify-between border-b border-gray-200/70 dark:border-emerald-800/50 pb-2">
                <span className="text-xs font-black uppercase text-gray-900 dark:text-gray-100">
                  TỔNG CỘNG HỒ SƠ ({currentHeadcount} NGƯỜI)
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isValid ? 'bg-emerald-200/80 dark:bg-emerald-900/90 text-emerald-900 dark:text-emerald-200' : 'bg-orange-200/80 dark:bg-orange-900/90 text-orange-900 dark:text-orange-200'
                }`}>
                  {isValid ? 'Thỏa điều kiện' : 'Chưa đạt'}
                </span>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-gray-600 dark:text-gray-300">
                  <span>Tổng phí chuẩn:</span>
                  <span className="font-bold text-gray-900 dark:text-gray-100">{formatCurrency(totalPremium)}đ</span>
                </div>
                <div className="flex items-center justify-between text-[#EF7D1A] dark:text-orange-400">
                  <span>Tổng ưu đãi OCB:</span>
                  <span className="font-bold">-{formatCurrency(sponsorUsed)}đ</span>
                </div>
                <div className="pt-2 border-t border-gray-200/70 dark:border-emerald-800/50 flex items-center justify-between text-sm">
                  <span className="font-bold text-gray-900 dark:text-gray-100">Khách hàng thanh toán:</span>
                  <span className={`text-base font-black ${isValid ? 'text-[#146C43] dark:text-emerald-400' : 'text-[#EF7D1A] dark:text-orange-400'}`}>
                    {formatCurrency(customerPayment)}đ
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* DESKTOP & TABLET VIEW (>= md): Spacious, clear table with generous padding */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200/90 dark:border-emerald-800/60 shadow-2xs">
            <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/90 dark:bg-[#16251E] border-b border-gray-200 dark:border-emerald-800/60 text-gray-600 dark:text-gray-200 font-bold uppercase text-[11px] tracking-wider">
                  <th className="py-3 px-4">Thành viên</th>
                  <th className="py-3 px-3 whitespace-nowrap">Tuổi</th>
                  <th className="py-3 px-3 whitespace-nowrap">Gói lựa chọn</th>
                  <th className="py-3 px-3 whitespace-nowrap">STBH</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Phí chuẩn</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Ưu đãi OCB</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">KH Thanh toán</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-emerald-950/60 font-medium bg-white dark:bg-[#15211A]">
                {allPersons.map((p, idx) => {
                  const isPrimary = p.id === 'primary';
                  const pkgId = isPrimary ? inputs.primarySelectedPackageId : p.selectedPackageId;
                  const pkgOpt = p.eligiblePackages.find(op => op.packageId === pkgId);

                  return (
                    <tr key={p.id} className="hover:bg-gray-50/50 dark:hover:bg-[#1A2620]/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-gray-100">
                        {idx + 1}. Người được bảo hiểm ({isPrimary ? (inputs.primaryRelationship || 'Bản thân') : (p.relationship || 'Người thân')})
                      </td>
                      <td className="py-3.5 px-3 text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        {p.ageBand || `${p.age} tuổi`}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-md font-bold text-xs bg-emerald-50 dark:bg-emerald-950/80 text-[#146C43] dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 inline-block">
                          {pkgOpt?.packageName || 'Chưa chọn'}{pkgOpt?.isStandard ? ' (gói chuẩn)' : ''}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-gray-600 dark:text-gray-300 font-semibold whitespace-nowrap">
                        {pkgOpt?.coverageText || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-gray-700 dark:text-gray-200 whitespace-nowrap">
                        {formatCurrency(pkgOpt?.standardPremium || 0)}đ
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-[#EF7D1A] dark:text-orange-400 whitespace-nowrap">
                        -{formatCurrency(pkgOpt?.ocbSponsor || 0)}đ
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-gray-900 dark:text-gray-100 whitespace-nowrap">
                        {formatCurrency(pkgOpt?.remainingCustomerPayment || 0)}đ
                      </td>
                    </tr>
                  );
                })}

                {/* Grand Total Row */}
                <tr className={`border-t-2 font-black text-sm ${
                  isValid 
                    ? 'border-[#146C43]/20 bg-[#E7F0EB]/60 dark:bg-[#0D2B1A] text-emerald-950 dark:text-emerald-100' 
                    : 'border-[#EF7D1A]/30 bg-orange-100/70 dark:bg-[#2B1B10] text-orange-950 dark:text-orange-100'
                }`}>
                  <td colSpan={4} className={`py-4 px-4 uppercase text-xs tracking-wider ${isValid ? 'text-[#146C43] dark:text-emerald-300' : 'text-[#EF7D1A] dark:text-orange-400'}`}>
                    TỔNG CỘNG HỒ SƠ ({currentHeadcount} NGƯỜI)
                  </td>
                  <td className="py-4 px-4 text-right text-gray-900 dark:text-gray-100 whitespace-nowrap font-bold">
                    {formatCurrency(totalPremium)}đ
                  </td>
                  <td className="py-4 px-4 text-right text-[#EF7D1A] dark:text-orange-400 whitespace-nowrap font-bold">
                    -{formatCurrency(sponsorUsed)}đ
                  </td>
                  <td className={`py-4 px-4 text-right text-base whitespace-nowrap font-black ${isValid ? 'text-[#146C43] dark:text-emerald-400' : 'text-[#EF7D1A] dark:text-orange-400'}`}>
                    {formatCurrency(customerPayment)}đ
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* TIẾN ĐỘ TỔNG PHÍ HỒ SƠ ĐỐI VỚI QUY CHẾ OCB */}
          {(() => {
            const progressRatio = hardRuleTarget > 0 ? (totalPremium / hardRuleTarget) * 100 : 100;
            const progressPercent = Math.min(100, Math.round(progressRatio));

            return (
              <div className="bg-gray-50/70 dark:bg-[#18261F] p-3.5 rounded-xl border border-gray-100 dark:border-emerald-800/50 space-y-2.5">
                {/* Hàng thông tin trên */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs sm:text-sm">
                  <span className="font-bold text-gray-700 dark:text-gray-200">
                    Tổng phí chuẩn:
                  </span>
                  <div className="flex items-center gap-2">
                    <span className={`font-black ${isValid ? 'text-[#146C43] dark:text-emerald-400' : 'text-[#EF7D1A] dark:text-orange-400'}`}>
                      {formatCurrency(totalPremium)}đ / Tối thiểu {formatCurrency(hardRuleTarget)}đ
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      isValid ? 'bg-[#E7F0EB] dark:bg-emerald-950/80 text-[#146C43] dark:text-emerald-300' : 'bg-orange-100 dark:bg-orange-950/80 text-[#EF7D1A] dark:text-orange-300'
                    }`}>
                      {progressPercent}%
                    </span>
                  </div>
                </div>

                {/* Thanh tiến độ */}
                <div className="w-full h-[10px] bg-gray-200 dark:bg-[#202E26] rounded-full overflow-hidden p-0 relative">
                  <motion.div
                    className={`h-full rounded-full transition-colors duration-500 ${
                      isValid ? 'bg-[#146C43] dark:bg-emerald-500' : 'bg-[#EF7D1A]'
                    }`}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(2, progressPercent)}%` }}
                    transition={{ duration: 0.5, ease: 'easeOut' }}
                  />
                </div>

                {/* Gợi ý tương tác khi chưa đạt */}
                {!isValid && (
                  <div className="flex items-start gap-2 pt-0.5 text-xs text-amber-800 dark:text-amber-200 leading-relaxed font-medium">
                    <Lightbulb className="w-4 h-4 text-[#EF7D1A] flex-shrink-0 mt-0.5" />
                    <span>
                      Hồ sơ chưa đủ điều kiện. Quý khách vui lòng <strong>nâng hạng gói bảo hiểm</strong> hoặc <strong>bổ sung người thân tham gia cùng</strong> để đạt chuẩn phê duyệt OCB (khách hàng cần đóng trên 50% giá trị OCB tài trợ - tối thiểu {formatCurrency(Math.round(sponsorBudget * 0.5))}đ).
                    </span>
                  </div>
                )}
              </div>
            );
          })()}

          {/* STATUS ACTION BUTTON */}
          <div className="pt-4 border-t border-gray-100 dark:border-emerald-950/80 flex justify-end">
            {isValid ? (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('process');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full sm:w-auto px-6 py-3 bg-[#146C43] hover:bg-[#0E4E31] text-white rounded-xl font-black text-sm shadow-md shadow-[#146C43]/20 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5 text-white" />
                <span>Xem quy trình</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsInvalidModalOpen(true)}
                className="w-full sm:w-auto px-6 py-3 bg-[#EF7D1A] hover:bg-[#D96B0F] active:scale-98 text-white rounded-xl font-black text-sm shadow-md shadow-orange-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <AlertTriangle className="w-5 h-5 text-white" />
                <span>Không thỏa điều kiện</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Invalid Condition Notification Popup Modal with backdrop blur */}
      <InvalidConditionModal
        isOpen={isInvalidModalOpen}
        onClose={() => setIsInvalidModalOpen(false)}
        gapToValid={gapToValid}
        customerRatio={customerRatio}
        totalPremium={totalPremium}
        sponsorBudget={sponsorBudget}
        currentPackageId={
          (invalidTriggerPersonId || 'primary') === 'primary' 
            ? inputs.primarySelectedPackageId 
            : inputs.additionalMembers?.find(m => m.id === invalidTriggerPersonId)?.selectedPackageId || inputs.primarySelectedPackageId
        }
        targetPersonId={invalidTriggerPersonId || 'primary'}
        onUpgradePackage={handleUpgradePackage}
        onAddFamilyMember={handleAddFamilyFromModal}
        allPersons={allPersons}
      />

      {/* Payment Confirmation Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        depositAmount={inputs.depositAmount}
        termMonths={inputs.termMonths}
        totalPremium={totalPremium}
        sponsorUsed={sponsorUsed}
        customerPayment={customerPayment}
        allPersons={allPersons}
        primaryPackageName={
          packageRules.find(p => p.id === inputs.primarySelectedPackageId)?.name || 'Gói bảo hiểm'
        }
      />

      {/* Sticky Bottom Total Bar (Floating persistent total while selecting packages, auto-hides when scrolling down to the summary table) */}
      <AnimatePresence>
        {!isSummaryInView && hasCalculated && allPersons.length > 0 && (
          <motion.div
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#111A15]/95 backdrop-blur-md border-t border-gray-200/90 dark:border-emerald-800/60 shadow-[0_-8px_30px_rgba(0,0,0,0.25)] px-4 py-2.5 sm:py-3 sm:px-6 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))]"
          >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
              {/* Left Total Info */}
              <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                  isValid ? 'bg-[#146C43] text-white' : 'bg-[#EF7D1A] text-white'
                }`}>
                  {isValid ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-300 font-bold">
                      Tạm tính ({currentHeadcount} người):
                    </span>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      isValid ? 'bg-emerald-100 dark:bg-emerald-950/90 text-emerald-800 dark:text-emerald-200 border border-transparent dark:border-emerald-800/50' : 'bg-orange-100 dark:bg-orange-950/90 text-orange-800 dark:text-orange-200 border border-transparent dark:border-orange-800/50'
                    }`}>
                      {isValid ? 'Thỏa điều kiện' : `Thiếu ${formatCurrency(gapToValid)}đ`}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-xs text-gray-400 dark:text-gray-400 line-through hidden md:inline">
                      Tổng phí: {formatCurrency(totalPremium)}đ
                    </span>
                    <span className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold hidden md:inline">
                      (Ưu đãi: -{formatCurrency(sponsorUsed)}đ)
                    </span>
                    <span className="text-xs text-gray-600 dark:text-gray-300 font-semibold md:hidden">
                      KH trả:
                    </span>
                    <motion.span
                      key={customerPayment}
                      initial={{ scale: 1.15 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.2 }}
                      className={`text-base sm:text-xl font-black ${
                        isValid ? 'text-[#146C43] dark:text-emerald-400' : 'text-[#EF7D1A] dark:text-orange-400'
                      }`}
                    >
                      {formatCurrency(customerPayment)}đ
                    </motion.span>
                  </div>
                </div>
              </div>

              {/* Right Action Button */}
              <div className="shrink-0">
                <button
                  type="button"
                  onClick={scrollToSummary}
                  className="px-4 sm:px-5 py-2 sm:py-2.5 bg-gray-900 hover:bg-black dark:bg-emerald-700 dark:hover:bg-emerald-600 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-98 cursor-pointer"
                >
                  <span className="hidden sm:inline">Xem bảng tổng kết</span>
                  <span className="sm:hidden">Tổng kết</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </>
      )}
    </div>
  );
}
