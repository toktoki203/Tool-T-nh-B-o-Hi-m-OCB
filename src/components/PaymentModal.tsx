import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  CreditCard, 
  QrCode, 
  Building2, 
  CheckCircle2, 
  ShieldCheck, 
  ArrowRight, 
  Download, 
  Printer, 
  Lock,
  Copy,
  Check,
  Smartphone
} from 'lucide-react';
import { formatCurrency, PersonResult } from '../domain/rules/engine';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  depositAmount: number;
  termMonths: number;
  totalPremium: number;
  sponsorUsed: number;
  customerPayment: number;
  allPersons: PersonResult[];
  primaryPackageName: string;
}

export function PaymentModal({
  isOpen,
  onClose,
  depositAmount,
  termMonths,
  totalPremium,
  sponsorUsed,
  customerPayment,
  allPersons,
  primaryPackageName,
}: PaymentModalProps) {
  const [paymentMethod, setPaymentMethod] = useState<'ocb_account' | 'vietqr' | 'card'>('ocb_account');
  const [paymentStep, setPaymentStep] = useState<'review' | 'processing' | 'success'>('review');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [transactionCode] = useState(() => `OCB-INS-${Math.floor(100000 + Math.random() * 900000)}`);
  const [paymentDate] = useState(() => new Date().toLocaleString('vi-VN'));

  if (!isOpen) return null;

  const handleStartPayment = () => {
    setPaymentStep('processing');
    setTimeout(() => {
      setPaymentStep('success');
    }, 1200);
  };

  const handleCopyAccount = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAccount(true);
    setTimeout(() => setCopiedAccount(false), 1500);
  };

  const handleResetAndClose = () => {
    setPaymentStep('review');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 15 }}
        transition={{ duration: 0.2 }}
        className="relative w-full max-w-2xl bg-white dark:bg-[#15211A] rounded-3xl shadow-2xl border border-gray-100 dark:border-emerald-900/40 overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="bg-[#146C43] px-6 py-4.5 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#EF7D1A] rounded-xl flex items-center justify-center font-black text-white text-lg shadow-inner">
              O
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold leading-tight">
                {paymentStep === 'success' ? 'Xác nhận thanh toán thành công' : 'Thanh toán phí bảo hiểm sức khỏe OCB'}
              </h3>
              <p className="text-xs text-[#CFE8DB]">Chương trình Tích lũy sinh lời - An tâm nhân đôi</p>
            </div>
          </div>
          <button
            onClick={handleResetAndClose}
            className="text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-7 max-h-[80vh] overflow-y-auto">
          {paymentStep === 'review' && (
            <div className="space-y-6">
              {/* Order summary card */}
              <div className="bg-gray-50 dark:bg-[#18261F] rounded-2xl p-4 sm:p-5 border border-gray-200/80 dark:border-emerald-900/50 space-y-3">
                <div className="flex items-center justify-between border-b border-gray-200 dark:border-emerald-900/40 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-300">
                    Chi tiết hợp đồng tham gia
                  </span>
                  <span className="text-xs font-semibold bg-[#E7F0EB] dark:bg-emerald-950/80 text-[#146C43] dark:text-emerald-300 px-2.5 py-0.5 rounded-full">
                    {allPersons.length} người được bảo hiểm
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div>
                    <span className="text-gray-500 dark:text-gray-300 block text-[11px]">Tiết kiệm kèm theo:</span>
                    <span className="font-bold text-gray-800 dark:text-gray-100">
                      {formatCurrency(depositAmount)}đ ({termMonths} tháng)
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 dark:text-gray-300 block text-[11px]">Tổng phí chuẩn cả hồ sơ:</span>
                    <span className="font-bold text-gray-800 dark:text-gray-100">{formatCurrency(totalPremium)}đ</span>
                  </div>
                  <div>
                    <span className="text-gray-500 dark:text-gray-300 block text-[11px]">Ưu đãi hỗ trợ:</span>
                    <span className="font-bold text-[#EF7D1A] dark:text-orange-400">-{formatCurrency(sponsorUsed)}đ</span>
                  </div>
                  <div>
                    <span className="text-gray-500 dark:text-gray-300 block text-[11px]">Gói người được bảo hiểm:</span>
                    <span className="font-bold text-[#146C43] dark:text-emerald-400 truncate block">{primaryPackageName}</span>
                  </div>
                </div>

                {/* Final Total row */}
                <div className="pt-3 border-t border-gray-200 dark:border-emerald-900/40 flex items-center justify-between">
                  <span className="text-sm font-black text-gray-800 dark:text-gray-100">
                    Số tiền khách hàng thực thanh toán:
                  </span>
                  <span className="text-2xl font-black text-[#146C43] dark:text-emerald-400">
                    {formatCurrency(customerPayment)}đ
                  </span>
                </div>
              </div>

              {/* Payment Methods Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-700 dark:text-gray-200">
                  Chọn phương thức thanh toán:
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('ocb_account')}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                      paymentMethod === 'ocb_account'
                        ? 'border-[#146C43] dark:border-emerald-400 bg-[#E7F0EB]/50 dark:bg-emerald-950/60 shadow-xs'
                        : 'border-gray-200 dark:border-emerald-900/50 hover:border-gray-300 dark:hover:border-emerald-700/60 bg-white dark:bg-[#18261F]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <Building2 className={`w-5 h-5 ${paymentMethod === 'ocb_account' ? 'text-[#146C43] dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400'}`} />
                      {paymentMethod === 'ocb_account' && (
                        <CheckCircle2 className="w-4 h-4 text-[#146C43] dark:text-emerald-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900 dark:text-gray-100">Tài khoản OCB OMNI</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-300 mt-0.5">Trừ tự động từ số dư</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('vietqr')}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                      paymentMethod === 'vietqr'
                        ? 'border-[#146C43] dark:border-emerald-400 bg-[#E7F0EB]/50 dark:bg-emerald-950/60 shadow-xs'
                        : 'border-gray-200 dark:border-emerald-900/50 hover:border-gray-300 dark:hover:border-emerald-700/60 bg-white dark:bg-[#18261F]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <QrCode className={`w-5 h-5 ${paymentMethod === 'vietqr' ? 'text-[#146C43] dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400'}`} />
                      {paymentMethod === 'vietqr' && (
                        <CheckCircle2 className="w-4 h-4 text-[#146C43] dark:text-emerald-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900 dark:text-gray-100">Quét mã VietQR</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-300 mt-0.5">Quét bằng app ngân hàng</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3.5 rounded-xl border-2 text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#146C43] dark:border-emerald-400 bg-[#E7F0EB]/50 dark:bg-emerald-950/60 shadow-xs'
                        : 'border-gray-200 dark:border-emerald-900/50 hover:border-gray-300 dark:hover:border-emerald-700/60 bg-white dark:bg-[#18261F]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <CreditCard className={`w-5 h-5 ${paymentMethod === 'card' ? 'text-[#146C43] dark:text-emerald-400' : 'text-gray-400 dark:text-gray-400'}`} />
                      {paymentMethod === 'card' && (
                        <CheckCircle2 className="w-4 h-4 text-[#146C43] dark:text-emerald-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900 dark:text-gray-100">Thẻ ATM / Quốc tế</div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-300 mt-0.5">Nội địa, Visa, Mastercard</div>
                    </div>
                  </button>
                </div>
              </div>

              {/* Method Detail View */}
              {paymentMethod === 'ocb_account' && (
                <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/40 border border-[#146C43]/20 dark:border-emerald-800/60 rounded-xl text-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 dark:text-gray-200">Tài khoản nguồn OCB OMNI:</span>
                    <span className="font-bold text-[#146C43] dark:text-emerald-300">0786536410 (VND)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 dark:text-gray-200">Chủ tài khoản:</span>
                    <span className="font-bold text-gray-900 dark:text-gray-100">Đào Huy Minh (Người được bảo hiểm)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-gray-700 dark:text-gray-200">Số dư khả dụng:</span>
                    <span className="font-bold text-gray-900 dark:text-gray-100">5.000.000.000 đ</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-300 pt-1 border-t border-emerald-100 dark:border-emerald-900/50">
                    <Smartphone className="w-3.5 h-3.5 text-[#146C43] dark:text-emerald-400" />
                    <span>Hệ thống sẽ gửi mã xác thực Smart OTP qua ứng dụng OCB OMNI để hoàn tất thanh toán.</span>
                  </div>
                </div>
              )}

              {paymentMethod === 'vietqr' && (
                <div className="p-4 bg-gray-50 dark:bg-[#18261F] border border-gray-200 dark:border-emerald-900/50 rounded-xl text-xs flex flex-col sm:flex-row items-center gap-4">
                  {/* Generated QR Code mock SVG */}
                  <div className="w-32 h-32 bg-white p-2 rounded-xl border border-gray-300 shadow-inner flex flex-col items-center justify-center relative flex-shrink-0">
                    <div className="grid grid-cols-5 gap-1 w-full h-full p-1">
                      {Array.from({ length: 25 }).map((_, i) => (
                        <div 
                          key={i} 
                          className={`rounded-2xs ${
                            [0, 1, 2, 4, 5, 8, 10, 12, 14, 16, 18, 20, 21, 24].includes(i)
                              ? 'bg-[#146C43]' 
                              : [3, 7, 11, 15, 19, 23].includes(i) 
                              ? 'bg-[#EF7D1A]' 
                              : 'bg-gray-200'
                          }`} 
                        />
                      ))}
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-6 h-6 bg-[#EF7D1A] text-white rounded-md flex items-center justify-center font-black text-[10px] shadow-sm">
                        O
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 flex-1 w-full">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 dark:text-gray-300">Ngân hàng thụ hưởng:</span>
                      <strong className="text-gray-800 dark:text-gray-100">OCB (Ngân hàng Phương Đông)</strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 dark:text-gray-300">Số tài khoản thu hộ:</span>
                      <div className="flex items-center gap-1">
                        <strong className="text-[#146C43] dark:text-emerald-400">000499998888</strong>
                        <button 
                          onClick={() => handleCopyAccount('000499998888')}
                          className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-0.5"
                          title="Sao chép số tài khoản"
                        >
                          {copiedAccount ? <Check className="w-3.5 h-3.5 text-green-600 dark:text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-500 dark:text-gray-300">Nội dung thanh toán:</span>
                      <strong className="text-gray-800 dark:text-gray-100">{transactionCode}</strong>
                    </div>
                    <div className="flex justify-between items-center pt-1 border-t border-gray-200 dark:border-emerald-900/50">
                      <span className="text-gray-500 dark:text-gray-300">Số tiền:</span>
                      <strong className="text-base text-[#146C43] dark:text-emerald-400">{formatCurrency(customerPayment)}đ</strong>
                    </div>
                  </div>
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="p-4 bg-gray-50 dark:bg-[#18261F] border border-gray-200 dark:border-emerald-900/50 rounded-xl text-xs space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1">Số thẻ thanh toán:</label>
                    <input 
                      type="text" 
                      placeholder="9704 xxxx xxxx xxxx hoặc 4xxx xxxx xxxx xxxx" 
                      className="w-full px-3 py-2 bg-white dark:bg-[#121E17] border border-gray-300 dark:border-emerald-800/70 rounded-lg text-xs font-semibold text-gray-800 dark:text-gray-100 focus:border-[#146C43] dark:focus:border-emerald-500 outline-none"
                      defaultValue="9704 2201 8492 1029"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1">Họ tên in trên thẻ:</label>
                      <input 
                        type="text" 
                        placeholder="DAO HUY MINH" 
                        className="w-full px-3 py-2 bg-white dark:bg-[#121E17] border border-gray-300 dark:border-emerald-800/70 rounded-lg text-xs font-semibold text-gray-800 dark:text-gray-100 uppercase focus:border-[#146C43] dark:focus:border-emerald-500 outline-none"
                        defaultValue="DAO HUY MINH"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-200 mb-1">Ngày hết hạn (MM/YY):</label>
                      <input 
                        type="text" 
                        placeholder="12/28" 
                        className="w-full px-3 py-2 bg-white dark:bg-[#121E17] border border-gray-300 dark:border-emerald-800/70 rounded-lg text-xs font-semibold text-gray-800 dark:text-gray-100 focus:border-[#146C43] dark:focus:border-emerald-500 outline-none"
                        defaultValue="08/29"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-300">
                  <Lock className="w-3.5 h-3.5 text-[#146C43] dark:text-emerald-400" />
                  <span>Bảo mật chuẩn quốc tế PCI-DSS & 3D Secure</span>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleResetAndClose}
                    className="flex-1 sm:flex-none px-4 py-2.5 border border-gray-300 dark:border-emerald-800/70 hover:bg-gray-100 dark:hover:bg-[#1E2E25] rounded-xl text-xs font-bold text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    onClick={handleStartPayment}
                    className="flex-1 sm:flex-none px-6 py-2.5 bg-[#146C43] hover:bg-[#0E4E31] active:scale-98 text-white rounded-xl text-xs font-bold shadow-md shadow-[#146C43]/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <span>Xác nhận thanh toán {formatCurrency(customerPayment)}đ</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {paymentStep === 'processing' && (
            <div className="py-12 text-center space-y-4">
              <div className="inline-block relative">
                <div className="w-16 h-16 border-4 border-[#146C43]/20 border-t-[#146C43] rounded-full animate-spin mx-auto" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-[#146C43] dark:text-emerald-400" />
                </div>
              </div>
              <div>
                <h4 className="text-base font-bold text-gray-900 dark:text-gray-100">Đang tiến hành giao dịch an toàn...</h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Vui lòng không đóng trình duyệt trong khi hệ thống OCB xử lý chứng nhận bảo hiểm.
                </p>
              </div>
            </div>
          )}

          {paymentStep === 'success' && (
            <div className="space-y-6 py-2">
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-[#E7F0EB] dark:bg-emerald-950/80 text-[#146C43] dark:text-emerald-300 rounded-full flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
                </div>
                <h4 className="text-xl font-black text-gray-900 dark:text-gray-100">Thanh toán phí bảo hiểm thành công!</h4>
                <p className="text-xs text-gray-600 dark:text-gray-300 max-w-md mx-auto">
                  Hồ sơ bảo hiểm sức khỏe OCB đã được phê duyệt và kích hoạt tự động với khoản hỗ trợ ngân sách OCB.
                </p>
              </div>

              {/* Receipt details */}
              <div className="bg-gray-50 dark:bg-[#1B2921] rounded-2xl p-4 sm:p-5 border border-gray-200 dark:border-emerald-900/40 text-xs space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 dark:text-gray-400">Mã giao dịch OCB:</span>
                  <span className="font-mono font-bold text-gray-900 dark:text-gray-100 text-sm">{transactionCode}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 dark:text-gray-400">Thời gian ghi nhận:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{paymentDate}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 dark:text-gray-400">Số tiền khách hàng đã thanh toán:</span>
                  <span className="text-base font-black text-[#146C43] dark:text-emerald-400">{formatCurrency(customerPayment)}đ</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500 dark:text-gray-400">Khoản ưu đãi đã khấu trừ:</span>
                  <span className="font-bold text-[#EF7D1A]">{formatCurrency(sponsorUsed)}đ</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-gray-200 dark:border-emerald-900/40">
                  <span className="text-gray-500 dark:text-gray-400">Danh sách người tham gia:</span>
                  <span className="font-semibold text-gray-800 dark:text-gray-200">{allPersons.length} người</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="w-full sm:w-auto px-4 py-2.5 border border-gray-300 dark:border-emerald-900/60 hover:bg-gray-100 dark:hover:bg-[#1B2921] rounded-xl text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>In biên lai</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full sm:w-auto px-6 py-2.5 bg-[#146C43] hover:bg-[#0E4E31] text-white rounded-xl text-xs font-bold shadow-md transition-all cursor-pointer"
                >
                  Hoàn tất & Đóng
                </button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
