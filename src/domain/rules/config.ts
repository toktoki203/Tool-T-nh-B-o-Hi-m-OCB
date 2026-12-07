export const termRules = [
  { months: 1, maxInterestRate: 4.75, sponsorRate: 1.0, active: true, minDeposit: 500000000, sponsorCalculationMonths: 1 },
  { months: 2, maxInterestRate: 4.75, sponsorRate: 1.0, active: true, minDeposit: 500000000, sponsorCalculationMonths: 2 },
  { months: 3, maxInterestRate: 4.75, sponsorRate: 1.0, active: true, minDeposit: 500000000, sponsorCalculationMonths: 3 },
  { months: 4, maxInterestRate: 4.75, sponsorRate: 1.0, active: true, minDeposit: 500000000, sponsorCalculationMonths: 4 },
  { months: 5, maxInterestRate: 4.75, sponsorRate: 1.0, active: true, minDeposit: 500000000, sponsorCalculationMonths: 5 },
  { months: 6, maxInterestRate: 8.80, sponsorRate: 0.1, active: true, minDeposit: 3000000000, sponsorCalculationMonths: 6 },
  { months: 9, maxInterestRate: 8.80, sponsorRate: 0.1, active: true, minDeposit: 3000000000, sponsorCalculationMonths: 6 },
  { months: 10, maxInterestRate: 8.20, sponsorRate: 0.1, active: true, minDeposit: 3000000000, sponsorCalculationMonths: 6 },
  { months: 11, maxInterestRate: 8.20, sponsorRate: 0.1, active: true, minDeposit: 3000000000, sponsorCalculationMonths: 6 },
  { months: 12, maxInterestRate: 8.50, sponsorRate: 0.1, active: true, minDeposit: 3000000000, sponsorCalculationMonths: 6 },
  { months: 24, maxInterestRate: 8.00, sponsorRate: 0.5, active: true, minDeposit: 500000000, sponsorCalculationMonths: 12 },
  { months: 36, maxInterestRate: 8.00, sponsorRate: 0.5, active: true, minDeposit: 500000000, sponsorCalculationMonths: 12 },
];

export const packageRules = [
  { id: 'PACKAGE_1', name: 'Gói 1', coverageAmount: 200000000, coverageText: '200 triệu', active: true },
  { id: 'PACKAGE_2', name: 'Gói 2', coverageAmount: 350000000, coverageText: '350 triệu', active: true },
  { id: 'PACKAGE_3', name: 'Gói 3', coverageAmount: 573000000, coverageText: '573 triệu', active: true },
  { id: 'PACKAGE_4', name: 'Gói 4', coverageAmount: 855000000, coverageText: '855 triệu', active: true },
  { id: 'PACKAGE_5', name: 'Gói 5', coverageAmount: 1052000000, coverageText: '1.052 tỷ', active: true },
  { id: 'PACKAGE_6', name: 'Gói 6', coverageAmount: 1196000000, coverageText: '1.196 tỷ', active: true },
];

export const ageRules = [
  { id: 'AGE_3_4', min: 3, max: 4, label: 'Từ 3 – 4 tuổi', shortLabel: '3 – 4 tuổi', defaultAge: 4 },
  { id: 'AGE_5_17', min: 5, max: 17, label: 'Từ 5 – 17 tuổi', shortLabel: '5 – 17 tuổi', defaultAge: 12 },
  { id: 'AGE_18_45', min: 18, max: 45, label: 'Từ 18 – 45 tuổi', shortLabel: '18 – 45 tuổi', defaultAge: 32 },
  { id: 'AGE_46_65', min: 46, max: 65, label: 'Từ 46 – 65 tuổi', shortLabel: '46 – 65 tuổi', defaultAge: 50 },
];

export const premiumRules: Record<string, Record<string, number>> = {
  'AGE_3_4': { 'PACKAGE_1': 1541000, 'PACKAGE_2': 2577000, 'PACKAGE_3': 4337000, 'PACKAGE_4': 6443000, 'PACKAGE_5': 9441000, 'PACKAGE_6': 11284000 },
  'AGE_5_17': { 'PACKAGE_1': 1566000, 'PACKAGE_2': 2627000, 'PACKAGE_3': 4402000, 'PACKAGE_4': 6545000, 'PACKAGE_5': 9124000, 'PACKAGE_6': 10760000 },
  'AGE_18_45': { 'PACKAGE_1': 1590000, 'PACKAGE_2': 2675000, 'PACKAGE_3': 4285000, 'PACKAGE_4': 6326000, 'PACKAGE_5': 9041000, 'PACKAGE_6': 10726000 },
  'AGE_46_65': { 'PACKAGE_1': 1860000, 'PACKAGE_2': 3215000, 'PACKAGE_3': 5306000, 'PACKAGE_4': 7816000, 'PACKAGE_5': 10968000, 'PACKAGE_6': 13012000 },
};

export const paymentPolicy = {
  mode: 'FIFTY_PERCENT_OF_SPONSOR' // Alternate: 'PREMIUM_GAP'
};

export const benefitRules = [
  { name: 'Tử vong/TTDB do tai nạn', p1: '200–350tr', p2: '200–350tr', p3: '573tr', p4: '855tr', p5: '1.052 tỷ', p6: '1.196 tỷ' },
  { name: 'Chi phí y tế do tai nạn', p1: '50–100tr', p2: '50–100tr', p3: '100tr', p4: '150tr', p5: '150tr', p6: '150tr' },
  { name: 'TV/TTDB do ốm bệnh, thai sản', p1: '50tr', p2: '50tr', p3: '50tr', p4: '100tr', p5: '100tr', p6: '150tr' },
  { name: 'Nằm viện do ốm bệnh/năm', p1: '—', p2: '—', p3: '30tr', p4: '50tr', p5: '50tr', p6: '70tr' },
  { name: 'Viện phí/ngày', p1: '—', p2: '—', p3: '1.5tr', p4: '2.5tr', p5: '2.5tr', p6: '3.5tr' },
  { name: 'Phẫu thuật chăm sóc nhập viện', p1: '—', p2: '—', p3: '2.1tr', p4: '3.5tr', p5: '3.5tr', p6: '4.9tr' },
  { name: 'Y tá tại nhà/năm', p1: '—', p2: '—', p3: '1tr', p4: '1.67tr', p5: '1.67tr', p6: '2.33tr' },
  { name: 'Vận chuyển y tế khẩn cấp', p1: '—', p2: '—', p3: '30tr', p4: '50tr', p5: '50tr', p6: '70tr' },
  { name: 'Phẫu thuật do ốm bệnh/năm', p1: '—', p2: '—', p3: '30tr', p4: '50tr', p5: '50tr', p6: '70tr' },
  { name: 'Phẫu thuật ngoại trú/lần', p1: '—', p2: '—', p3: '900k', p4: '1.5tr', p5: '1.5tr', p6: '2.1tr' },
  { name: 'Cấy ghép nội tạng/năm', p1: '—', p2: '—', p3: '60tr', p4: '100tr', p5: '100tr', p6: '140tr' },
  { name: 'Thai sản nội trú', p1: '—', p2: '—', p3: '3tr', p4: '5tr', p5: '5tr', p6: '7tr' },
  { name: 'Điều trị ngoại trú', p1: '—', p2: '—', p3: '—', p4: '4tr', p5: '4tr', p6: '6tr' },
  { name: 'Răng/nha khoa', p1: '—', p2: '—', p3: '—', p4: '2tr', p5: '2tr', p6: '3tr' },
  { name: 'Quyền lợi mở rộng 10–16', p1: '100–200tr', p2: '100–200tr', p3: '300tr', p4: '400tr', p5: '400tr', p6: '600tr' },
];
