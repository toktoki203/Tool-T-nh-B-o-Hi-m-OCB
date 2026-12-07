import React from 'react';
import { motion } from 'motion/react';
import { 
  X, 
  ArrowRight, 
  UserPlus, 
  Sparkles, 
  ShieldAlert, 
  CheckCircle2, 
  ChevronRight, 
  ShieldCheck, 
  Zap 
} from 'lucide-react';
import { formatCurrency, PersonResult } from '../domain/rules/engine';
import { packageRules } from '../domain/rules/config';

interface InvalidConditionModalProps {
  isOpen: boolean;
  onClose: () => void;
  gapToValid: number;
  customerRatio: number;
  totalPremium: number;
  sponsorBudget: number;
  currentPackageId: string;
  targetPersonId: string;
  onUpgradePackage: (newPackageId: string) => void;
  onAddFamilyMember: () => void;
  allPersons: PersonResult[];
}

export function InvalidConditionModal({
  isOpen,
  onClose,
  gapToValid,
  customerRatio,
  totalPremium,
  sponsorBudget,
  currentPackageId,
  targetPersonId,
  onUpgradePackage,
  onAddFamilyMember,
  allPersons,
}: InvalidConditionModalProps) {
  if (!isOpen) return null;

  const currentPkg = packageRules.find(p => p.id === currentPackageId);
  const currentPkgIndex = packageRules.findIndex(p => p.id === currentPackageId);
  
  // Find valid packages that satisfy the rule for the target person
  const targetPerson = allPersons.find(p => p.id === targetPersonId);
  let upgradeSuggestions: { id: string, name: string, coverageText: string }[] = [];
  
  if (targetPerson) {
    const validPkgs = targetPerson.eligiblePackages.filter(p => p.eligible && p.packageId !== currentPackageId);
    if (validPkgs.length > 0) {
      upgradeSuggestions = validPkgs.map(p => ({ id: p.packageId, name: p.packageName, coverageText: p.coverageText }));
    }
  }
  
  // Fallback to strictly higher packages if no valid options found
  if (upgradeSuggestions.length === 0) {
    upgradeSuggestions = packageRules
      .filter((_, idx) => idx > currentPkgIndex)
      .map(p => ({ id: p.id, name: p.name, coverageText: p.coverageText }));
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 20 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white dark:bg-[#15211A] rounded-3xl shadow-2xl border-2 border-[#EF7D1A]/30 dark:border-orange-800/40 overflow-hidden my-auto"
      >
        {/* Header with warm orange alert theme */}
        <div className="bg-gradient-to-r from-[#EF7D1A] to-[#E06D0F] px-6 py-4.5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 backdrop-blur-xs rounded-2xl flex items-center justify-center text-white shadow-inner">
              <ShieldAlert className="w-6 h-6 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black leading-tight">
                  Chưa đủ điều kiện chương trình OCB
                </h3>
                <span className="bg-white/25 text-white text-[11px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Cần điều chỉnh
                </span>
              </div>
              <p className="text-xs text-orange-100 mt-0.5">
                Gói bảo hiểm đang chọn chưa đạt tỷ lệ quy chế phê duyệt ưu đãi
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-white/80 hover:text-white p-2 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
            title="Đóng cửa sổ"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-7 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* 2 Clear Action Pathways */}
          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#EF7D1A]" />
              Chọn 1 trong 2 giải pháp sau để đạt điều kiện OCB duyệt:
            </h4>

            {/* SOLUTION 1: UPGRADE TO HIGHER PACKAGE */}
            <div className="bg-white dark:bg-[#1B2921] rounded-2xl border-2 border-[#146C43]/20 dark:border-emerald-800/40 hover:border-[#146C43]/50 transition-all p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#146C43] text-white flex items-center justify-center font-black text-xs">
                    1
                  </span>
                  <h5 className="font-black text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                    Giải pháp 1: Chọn gói bảo hiểm cao hơn
                  </h5>
                </div>
                <span className="text-[11px] bg-[#E7F0EB] dark:bg-emerald-950/80 text-[#146C43] dark:text-emerald-300 font-bold px-2.5 py-0.5 rounded-full">
                  Nhanh nhất &bull; Quyền lợi cao hơn
                </span>
              </div>

              <p className="text-xs text-gray-600 dark:text-gray-300">
                Nâng gói bảo hiểm giúp mở rộng số tiền bảo hiểm toàn diện (nội trú, phẫu thuật, nha khoa) và lập tức bù đắp khoản thiếu hụt {formatCurrency(gapToValid)}đ.
              </p>

              {/* Suggestions grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {upgradeSuggestions.map((pkg, idx) => (
                  <button
                    key={pkg.id}
                    onClick={() => {
                      onUpgradePackage(pkg.id);
                      onClose();
                    }}
                    className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer group ${
                      idx === 0
                        ? 'border-[#146C43] dark:border-emerald-400 bg-[#E7F0EB]/40 dark:bg-emerald-950/60 hover:bg-[#E7F0EB] dark:hover:bg-emerald-950/80'
                        : 'border-gray-200 dark:border-emerald-900/60 hover:border-gray-300 dark:hover:border-emerald-700/60 hover:bg-gray-50 dark:hover:bg-[#15211A]'
                    }`}
                  >
                    <div>
                      <div className="font-black text-xs text-gray-900 dark:text-gray-100 flex items-center gap-1.5">
                        <span>{pkg.name}</span>
                        {idx === 0 && (
                          <span className="text-[10px] bg-[#146C43] text-white px-1.5 py-0.5 rounded font-bold">
                            Đề xuất
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-300 font-medium">
                        STBH: <strong className="text-[#146C43] dark:text-emerald-400">{pkg.coverageText}</strong>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-[#146C43] dark:text-emerald-400 group-hover:translate-x-0.5 transition-transform">
                      <span>Nâng gói này</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* SOLUTION 2: ADD FAMILY MEMBERS */}
            <div className="bg-white dark:bg-[#1B2921] rounded-2xl border-2 border-[#EF7D1A]/30 dark:border-orange-800/40 hover:border-[#EF7D1A]/60 transition-all p-4 sm:p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#EF7D1A] text-white flex items-center justify-center font-black text-xs">
                    2
                  </span>
                  <h5 className="font-black text-gray-900 dark:text-gray-100 text-sm sm:text-base">
                    Đăng ký thêm người thân
                  </h5>
                </div>
                <span className="text-[11px] bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 font-bold px-2.5 py-0.5 rounded-full">
                  Bảo vệ cả gia đình
                </span>
              </div>

              <button
                onClick={() => {
                  onAddFamilyMember();
                  onClose();
                }}
                className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-[#EF7D1A] to-[#E06D0F] hover:opacity-95 text-white rounded-xl text-xs font-black shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
              >
                <UserPlus className="w-4 h-4" />
                <span>Đăng ký thêm người thân ngay</span>
                <ArrowRight className="w-4 h-4 text-orange-200" />
              </button>
            </div>
          </div>

          {/* Footer note & Dismiss */}
          <div className="pt-2 border-t border-gray-100 dark:border-emerald-950/80 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-300">
              <ShieldCheck className="w-4 h-4 text-[#146C43] dark:text-emerald-400" />
              <span>Chính sách phê duyệt tự động & công khai của Ngân hàng OCB</span>
            </div>

            <button
              onClick={onClose}
              className="px-5 py-2 rounded-xl border border-gray-300 dark:border-emerald-800/70 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1E2E25] font-bold text-xs transition-colors cursor-pointer w-full sm:w-auto"
            >
              Tôi đã hiểu, tự xem lại
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
