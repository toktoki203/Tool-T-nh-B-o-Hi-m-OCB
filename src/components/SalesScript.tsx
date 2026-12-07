import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Copy, CheckCircle2, ChevronDown, ArrowRight } from 'lucide-react';
import { EngineInput, calculateEngine, formatCurrency, formatAbbreviatedMoney } from '../domain/rules/engine';

interface SalesScriptProps {
  inputs: EngineInput;
  hasCalculated: boolean;
  onNavigateBack: () => void;
}

const BASE_SALES_SCRIPTS = [
  {
    id: 's1',
    title: '01. Mở đầu – Đánh vào nhu cầu',
    objective: 'Hỏi kế hoạch tiết kiệm và mục tiêu tài chính. Gợi mở nhu cầu bảo vệ sức khỏe cho bản thân/gia đình thông qua công việc, phúc lợi công ty hoặc bảo hiểm hiện tại.',
    text: `Anh/chị hiện có đang tham gia bảo hiểm sức khỏe riêng hoặc được công ty cấp chưa ạ? Khi đi khám, mình thường ưu tiên bệnh viện/phòng khám nào?`,
  },
  {
    id: 's2',
    title: '02. Tạo “WOW” mọi người',
    objective: 'Dùng ngay số liệu từ Tool.',
    text: `Với khoản gửi {deposit}, kỳ hạn {term}, anh/chị đang được áp dụng mức lãi suất tối đa {interestRate}/năm. Ngoài phần lãi, OCB còn có thêm giá trị hỗ trợ {ocbSponsor}. Nếu có thêm khoản hỗ trợ này, anh/chị thường muốn dùng để tăng lợi ích tài chính hay tăng quyền lợi bảo vệ sức khỏe?`,
  },
  {
    id: 's3',
    title: '03. Chuyển từ “Lãi suất” sang “Bảo vệ”',
    objective: 'Tool tự lọc gói hợp lệ.',
    text: `Với khoản tiền gửi hiện tại, OCB đang hỗ trợ anh/chị {ocbSponsor}. Hệ thống xác định anh/chị có thể tham gia {eligiblePackageCount} gói phù hợp. Với {packageName}, mức phí chuẩn là {standardPremium}, sau phần OCB hỗ trợ thì anh/chị còn cần đóng {remainingCustomerPayment} để có quyền lợi bảo hiểm sức khỏe tương ứng.`,
  },
  {
    id: 's4',
    title: '04. Giải thích giá trị – Không “bán” bảo hiểm',
    objective: 'Giải thích giá trị thực tế của bảo hiểm mà không tạo cảm giác ép buộc.',
    text: `Phần tiền gửi FD của anh/chị vẫn là khoản tích lũy. Gói bảo hiểm đóng vai trò là lớp bảo vệ riêng khi phát sinh vấn đề sức khỏe. Mục tiêu không phải mua thêm cho có, mà là khi chẳng may phải điều trị, phẫu thuật hoặc phát sinh chi phí y tế lớn thì mình đã có một khoản hỗ trợ.`,
  },
  {
    id: 's5',
    title: '05. Xử lý KH muốn quyền lợi cao hơn',
    objective: 'Chỉ giới thiệu các gói Tool xác định là hợp lệ.',
    text: `Hiện tại theo khoản gửi và độ tuổi của anh/chị, hệ thống đang có các gói {eligiblePackages}. Nếu anh/chị ưu tiên mức điều trị hoặc quyền lợi cao hơn, em có thể so sánh ngay các gói phù hợp này để mình chọn mức bảo vệ hợp lý nhất.`,
  },
  {
    id: 's6',
    title: '06. Tạo động lực cho năm 2',
    objective: 'Giới thiệu chính sách ưu đãi sau năm đầu.',
    text: `Ngoài quyền lợi trong năm đầu, chương trình còn có chính sách ưu đãi cho năm tiếp theo. Nếu năm đầu không phát sinh bồi thường và đáp ứng điều kiện chương trình, anh/chị sẽ nhận Voucher Got It theo giá trị khách hàng đã đóng trong năm đầu.`,
  },
  {
    id: 's7',
    title: '07. Câu chốt',
    objective: 'Tóm tắt đúng số liệu đang có trên Tool.',
    text: `Như vậy anh/chị vẫn gửi {deposit} trong {term} như kế hoạch, được hưởng mức lãi suất tối đa {interestRate}/năm. OCB hỗ trợ thêm {ocbSponsor}; với {packageName}, anh/chị còn cần đóng {remainingCustomerPayment}. Nếu mình thấy mức này phù hợp, em kiểm tra chi tiết quyền lợi để mình hoàn tất phương án nhé.`,
  }
];

export function SalesScript({ inputs, hasCalculated, onNavigateBack }: SalesScriptProps) {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>('s1');

  const result = calculateEngine(inputs);
  const isContextAvailable = hasCalculated && !!result.insurance;
  
  const eligiblePackageCount = result.insurance?.primary.eligiblePackages.length || 0;

  // Adapt step 5 based on eligible packages
  const activeScripts = BASE_SALES_SCRIPTS.map(s => {
    if (s.id === 's5' && eligiblePackageCount <= 1) {
      return {
        ...s,
        title: '05. Giải thích quyền lợi gói phù hợp',
        objective: 'Giải thích quyền lợi của gói được đề xuất duy nhất.',
        text: `Với {packageName}, anh/chị sẽ được bảo vệ hạn mức lên đến {coverageAmount}. Đây là lựa chọn tối ưu nhất hệ thống đề xuất dựa trên mức tiền gửi và độ tuổi của mình.`
      };
    }
    return s;
  });

  const replaceTokens = (text: string) => {
    if (!isContextAvailable) return text;
    const fin = result.financials!;
    const finSum = result.insurance?.financialSummary;
    const packages = result.insurance?.primary.eligiblePackages || [];
    const pkg = packages.find(p => p.packageId === inputs.primarySelectedPackageId) || packages[0];
    const totalHeadcount = 1 + (inputs.familyRegistration && inputs.additionalMembers ? inputs.additionalMembers.length : 0);
    const totalRemainingPayment = finSum ? finSum.customerPayment : (pkg?.remainingCustomerPayment || 0);
    const totalSponsorUsed = finSum ? finSum.sponsorUsed : (fin.ocbSponsor || 0);
    
    return text
      .replace(/{deposit}/g, formatCurrency(inputs.depositAmount) + 'đ')
      .replace(/{term}/g, inputs.termMonths + ' tháng')
      .replace(/{interestRate}/g, fin.maximumInterestRate + '%')
      .replace(/{ocbSponsor}/g, formatCurrency(totalSponsorUsed) + 'đ')
      .replace(/{eligiblePackageCount}/g, eligiblePackageCount.toString())
      .replace(/{eligiblePackages}/g, packages.map(p => p.packageName).join(', '))
      .replace(/{packageName}/g, totalHeadcount > 1 ? `${pkg?.packageName || 'Gói bảo hiểm'} (+ gói người thân)` : (pkg?.packageName || 'Gói An tâm tích lũy'))
      .replace(/{coverageAmount}/g, pkg?.coverageText || 'STBH')
      .replace(/{standardPremium}/g, formatCurrency(finSum?.totalPremium || pkg?.standardPremium || 0) + 'đ')
      .replace(/{remainingCustomerPayment}/g, formatCurrency(totalRemainingPayment) + 'đ');
  };

  const handleCopy = (text: string, id: string) => {
    const finalText = replaceTokens(text);
    navigator.clipboard.writeText(finalText);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredScripts = activeScripts.filter(s => {
    return !search || 
      s.title.toLowerCase().includes(search.toLowerCase()) || 
      s.text.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-24">
      {/* Context Bar */}
      {isContextAvailable && (
        <div className="bg-white dark:bg-[#15211A] border border-gray-200 dark:border-emerald-900/40 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm transition-colors duration-200">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-gray-600 dark:text-gray-300 font-medium">
            <span className="text-gray-900 dark:text-gray-100 font-bold">FD {formatAbbreviatedMoney(inputs.depositAmount)}</span>
            <span className="text-gray-400 dark:text-gray-600">·</span>
            <span>{inputs.termMonths} tháng</span>
            <span className="text-gray-400 dark:text-gray-600">·</span>
            <span className="text-[#146C43] dark:text-emerald-400 font-bold">{result.financials?.maximumInterestRate}%/năm</span>
            {result.insurance?.primary.eligiblePackages?.[0] && (
              <>
                <span className="text-gray-400 dark:text-gray-600">·</span>
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold">{result.insurance.primary.eligiblePackages[0].packageName}</span>
              </>
            )}
          </div>
          <button 
            onClick={onNavigateBack}
            className="flex items-center gap-1.5 text-sm font-bold text-[#146C43] dark:text-emerald-400 hover:text-[#0E4E31] dark:hover:text-emerald-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            Xem kết quả <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="space-y-2">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#146C43] dark:text-emerald-400 tracking-tight">Kịch bản bán hàng & Tư vấn</h2>
        <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">Tìm nhanh nội dung tư vấn chuẩn hóa, dẫn dắt tự nhiên theo số liệu thực tế của khách hàng.</p>
      </div>

      <div className="space-y-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-gray-400 dark:text-gray-400" />
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm kiếm tình huống tư vấn (VD: Wow, Lãi suất, Động lực năm 2...)"
            className="w-full pl-12 pr-4 py-3.5 bg-white dark:bg-[#15211A] rounded-2xl border border-gray-200 dark:border-emerald-900/60 focus:border-[#146C43] dark:focus:border-emerald-500 focus:ring-2 focus:ring-[#146C43]/20 outline-none transition-all shadow-xs text-gray-900 dark:text-gray-100 font-medium text-sm sm:text-base placeholder-gray-400 dark:placeholder-gray-500"
          />
        </div>
      </div>

      <div className="space-y-4">
        {filteredScripts.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-[#15211A] rounded-2xl border border-gray-100 dark:border-emerald-900/40">
            <Search className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Không tìm thấy kịch bản phù hợp</h3>
            <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">Thử tìm bằng từ khóa khác hoặc xóa bộ lọc.</p>
            <button 
              onClick={() => setSearch('')}
              className="text-[#146C43] dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
            >
              Xóa bộ lọc tìm kiếm
            </button>
          </div>
        ) : (
          filteredScripts.map((script) => (
            <div key={script.id} className="bg-white dark:bg-[#15211A] rounded-2xl border border-gray-200 dark:border-emerald-900/40 overflow-hidden shadow-xs transition-all hover:border-gray-300 dark:hover:border-emerald-800/60">
              <button 
                onClick={() => setExpandedId(expandedId === script.id ? null : script.id)}
                className="w-full px-5 sm:px-6 py-4 sm:py-5 flex items-center justify-between bg-white dark:bg-[#15211A] hover:bg-gray-50/60 dark:hover:bg-[#1A2620] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 text-base sm:text-lg">{script.title}</h3>
                </div>
                <ChevronDown className={`w-5 h-5 text-gray-400 dark:text-gray-400 transition-transform duration-200 ${expandedId === script.id ? 'rotate-180' : ''}`} />
              </button>
              
              <AnimatePresence>
                {expandedId === script.id && (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }} 
                    animate={{ height: 'auto', opacity: 1 }} 
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-gray-100 dark:border-emerald-950/80">
                      <div className="mb-3.5">
                        <p className="text-gray-600 dark:text-gray-300 text-xs sm:text-sm">
                          <strong className="font-bold text-gray-900 dark:text-gray-100">Mục tiêu:</strong> {script.objective}
                        </p>
                      </div>
                      
                      <div className="bg-[#f8faf9] dark:bg-[#121E17] border border-[#146C43]/15 dark:border-emerald-800/50 rounded-xl p-4 sm:p-5 relative group">
                        <p className="text-gray-900 dark:text-gray-100 font-medium leading-relaxed text-sm sm:text-base pr-0 md:pr-24">
                          {replaceTokens(script.text)}
                        </p>
                        
                        <button
                          onClick={() => handleCopy(script.text, script.id)}
                          className="mt-3 md:mt-0 md:absolute md:bottom-4 md:right-4 flex items-center gap-1.5 px-3.5 py-1.5 bg-white dark:bg-[#1B2921] border border-gray-200 dark:border-emerald-800/60 shadow-xs rounded-lg text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-200 hover:text-[#146C43] dark:hover:text-emerald-300 hover:border-[#146C43]/40 transition-all cursor-pointer"
                        >
                          {copiedId === script.id ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-[#00903E] dark:text-emerald-400" />
                              <span className="text-[#00903E] dark:text-emerald-400">Đã sao chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-4 h-4" />
                              <span>Sao chép</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))
        )}
      </div>
      
      {/* Toast */}
      <AnimatePresence>
        {copiedId && (
          <motion.div 
            initial={{ opacity: 0, y: 50, x: '-50%' }} 
            animate={{ opacity: 1, y: 0, x: '-50%' }} 
            exit={{ opacity: 0, y: 20, x: '-50%' }}
            className="fixed bottom-8 left-1/2 z-50 bg-gray-900 dark:bg-emerald-950 text-white px-5 py-3 rounded-xl text-sm font-medium shadow-xl border border-white/10 dark:border-emerald-700/50 flex items-center gap-2"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            Đã sao chép kịch bản vào bộ nhớ tạm
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
