import { termRules, packageRules, premiumRules, ageRules, paymentPolicy } from './config';

export interface EngineInput {
  termMonths: number;
  depositAmount: number;
  customerAge: number;
  primaryRelationship?: string;
  primarySelectedPackageId?: string;
  familyRegistration?: boolean;
  additionalMembers?: {
    id: string;
    relationship: string;
    age: number;
    selectedPackageId?: string;
  }[];
}

export interface EligiblePackage {
  packageId: string;
  packageName: string;
  coverageAmount: number;
  coverageText: string;
  standardPremium: number;
  ocbSponsor: number;
  remainingCustomerPayment: number;
  eligible: boolean;
  disabledReason?: string;
  maxQuantity: number;
  isStandard?: boolean;
}

export interface PersonResult {
  id: string;
  relationship: string;
  age: number;
  ageBand?: string;
  eligiblePackages: EligiblePackage[];
  sponsorUsed: number;
  selectedPackageId?: string;
}

export interface FinancialSummary {
  ocbSponsor: number;
  sponsorUsed: number;
  remainingSponsor: number;
  totalPremium: number;
  customerPayment: number;
  customerContributionRatio: number;
  minimumTargetPremium: number;
  gapToValid: number;
  status: 'UNDER_TARGET' | 'VALID';
}

export type PackageAvailability = 'AVAILABLE_NOW' | 'ADD_MEMBERS_TO_UNLOCK' | 'NOT_ELIGIBLE';

export interface PackageEvaluation {
  packageId: string;
  packageName: string;
  coverageAmount: number;
  coverageText: string;
  status: PackageAvailability;
  
  // Real numbers for current headcount:
  currentHeadcount: number;
  currentTotalPremium: number;
  currentSponsorUsed: number;
  currentCustomerPayment: number;
  currentCustomerRatio: number;
  
  // For ADD_MEMBERS_TO_UNLOCK:
  requiredMinMembers: number;
  additionalMembersNeeded: number;
  estimatedTotalPremium: number;
  estimatedSponsorUsed: number;
  estimatedCustomerPayment: number;
  estimatedCustomerRatio: number;
  
  // Hierarchy & display labels:
  recommendationType?: 'OPTIMAL' | 'UPSELL' | 'PREMIUM';
  tagLabel?: string;
  explanation: string;
}

export interface RecommendationCombo {
  id: string;
  packageId: string;
  packageName: string;
  requiredMemberCount: number;
  totalPremium: number;
  sponsorUsed: number;
  customerPayment: number;
  customerContributionRatio: number;
  remainingSponsor: number;
  gapToValid: number;
  financialStatus: 'UNDER_TARGET' | 'VALID';
  headcountStatus: 'MATCH' | 'MISMATCH';
  recommendationType?: 'OPTIMAL' | 'UPSELL' | 'PREMIUM';
}

export interface EngineResult {
  status: 'SUCCESS' | 'ERROR';
  validationErrors: Record<string, string>;
  inputs: EngineInput;
  financials?: {
    maximumInterestRate: number;
    ocbSponsor: number;
    minimumCustomerContribution: number;
  };
  term?: { months: number; maxInterestRate: number; sponsorRate: number; active: boolean; minDeposit: number; sponsorCalculationMonths: number; };
  insurance?: {
    primary: PersonResult;
    family: PersonResult[];
    initialSponsorBudget: number;
    remainingSponsorBudget: number;
    financialSummary: FinancialSummary;
    packageEvaluations: PackageEvaluation[];
    recommendations: RecommendationCombo[];
  };
}

export function calculateEngine(input: EngineInput): EngineResult {
  const errors: Record<string, string> = {};

  if (!input.termMonths) errors.termMonths = 'Vui lòng chọn kỳ hạn';
  if (!input.depositAmount || input.depositAmount <= 0) errors.depositAmount = 'Vui lòng nhập số tiền gửi';
  
  if (!input.customerAge) errors.customerAge = 'Vui lòng chọn khung độ tuổi';
  else if (input.customerAge < 3 || input.customerAge > 65) errors.customerAge = 'Chương trình áp dụng cho khách hàng từ 3 đến 65 tuổi';

  if (input.familyRegistration && input.additionalMembers) {
    input.additionalMembers.forEach((m, idx) => {
      if (!m.age) errors[`member_${m.id}_age`] = 'Vui lòng nhập tuổi';
      else if (m.age < 3 || m.age > 65) errors[`member_${m.id}_age`] = 'Chương trình áp dụng cho khách hàng từ 3 đến 65 tuổi';
      if (!m.relationship) errors[`member_${m.id}_rel`] = 'Vui lòng chọn mối quan hệ';
    });
  }

  const term = termRules.find(t => t.months === input.termMonths && t.active);
  if (!term && input.termMonths) errors.termMonths = 'Kỳ hạn không hợp lệ';
  
  if (term && input.depositAmount && input.depositAmount < term.minDeposit) {
    errors.depositAmount = `Số tiền gửi tối thiểu cho kỳ hạn ${term.months} tháng là ${formatCurrency(term.minDeposit)} VNĐ`;
  }

  const hasPrimaryErrors = !!(errors.termMonths || errors.depositAmount || errors.customerAge);

  if (hasPrimaryErrors) {
    return { status: 'ERROR', validationErrors: errors, inputs: input };
  }

  const initialSponsorBudget = Math.round(input.depositAmount * (term!.sponsorRate / 100) * (term!.sponsorCalculationMonths / 12));
  let remainingSponsorBudget = initialSponsorBudget;
  const minimumCustomerContribution = Math.round(initialSponsorBudget * 0.5);

  const getPremiumForPerson = (age: number, packageId: string): number => {
    const ageRule = ageRules.find(a => age >= a.min && age <= a.max);
    if (!ageRule || !packageId || packageId === 'SKIP') return 0;
    return premiumRules[ageRule.id]?.[packageId] || 0;
  };

  const currentSelections = [
    { id: 'primary', age: input.customerAge, packageId: input.primarySelectedPackageId }
  ];
  if (input.familyRegistration && input.additionalMembers) {
    input.additionalMembers.forEach(m => {
       currentSelections.push({ id: m.id, age: m.age, packageId: m.selectedPackageId });
    });
  }

  const calculateForPerson = (
    id: string, 
    relationship: string, 
    age: number, 
    selectedPackageId: string | undefined, 
    currentRemaining: number,
    isPrimary: boolean
  ): { personResult: PersonResult; newRemaining: number } => {
    const ageRule = ageRules.find(a => age >= a.min && age <= a.max);
    const options: EligiblePackage[] = [];
    let sponsorUsed = 0;
    
    const premiumOfOthers = currentSelections
      .filter(s => s.id !== id)
      .reduce((sum, s) => sum + getPremiumForPerson(s.age, s.packageId || 'SKIP'), 0);

    if (!ageRule) {
      for (const pkg of packageRules.filter(p => p.active)) {
        options.push({
          packageId: pkg.id, packageName: pkg.name, coverageAmount: pkg.coverageAmount, coverageText: pkg.coverageText,
          standardPremium: 0, ocbSponsor: 0, remainingCustomerPayment: 0, eligible: false, disabledReason: 'Độ tuổi không phù hợp', maxQuantity: 0, isStandard: false
        });
      }
    } else {
      const minRequiredCustomerPayment = Math.round(initialSponsorBudget * 0.5);

      for (const pkg of packageRules.filter(p => p.active)) {
        const standardPremium = premiumRules[ageRule.id][pkg.id];
        const ocbSponsorAmount = Math.min(standardPremium, currentRemaining);
        const remainingCustomerPayment = Math.max(standardPremium - ocbSponsorAmount, 0);
        
        // Nguyên tắc duyệt dựa trên TỔNG phí của cả nhóm
        const hypotheticalTotalPremium = premiumOfOthers + standardPremium;
        const maxSponsorForGroup = Math.min(hypotheticalTotalPremium, initialSponsorBudget);
        const groupCustomerPayment = hypotheticalTotalPremium - maxSponsorForGroup;
        
        const eligible = initialSponsorBudget === 0 || groupCustomerPayment > minRequiredCustomerPayment;
        const disabledReason = eligible 
          ? undefined 
          : `Sau khi trừ ưu đãi, khách hàng cần đóng trên 50% giá trị OCB tài trợ (trên ${minRequiredCustomerPayment.toLocaleString('vi-VN')}đ)`;
        const maxQuantity = 1;
        
        options.push({
          packageId: pkg.id,
          packageName: pkg.name,
          coverageAmount: pkg.coverageAmount,
          coverageText: pkg.coverageText,
          standardPremium,
          ocbSponsor: ocbSponsorAmount,
          remainingCustomerPayment,
          eligible,
          disabledReason,
          maxQuantity,
          isStandard: false
        });
      }

      // Sort valid options by standardPremium ascending
      options.sort((a, b) => a.standardPremium - b.standardPremium);

      // Identify the "gói chuẩn" (the first eligible package meeting the rule)
      let foundStandard = false;
      for (const opt of options) {
        if (opt.eligible && !foundStandard) {
          opt.isStandard = true;
          foundStandard = true;
        } else {
          opt.isStandard = false;
        }
      }
    }

    if (selectedPackageId) {
      const selectedOpt = options.find(o => o.packageId === selectedPackageId);
      if (selectedOpt) {
        sponsorUsed = selectedOpt.ocbSponsor;
      }
    }

    return {
      personResult: {
        id,
        relationship,
        age,
        ageBand: ageRule?.label,
        eligiblePackages: options,
        sponsorUsed,
        selectedPackageId
      },
      newRemaining: currentRemaining - sponsorUsed
    };
  };

  // Primary Customer
  const primaryCalc = calculateForPerson('primary', input.primaryRelationship || 'Bản thân', input.customerAge, input.primarySelectedPackageId, remainingSponsorBudget, true);
  const primaryResult = primaryCalc.personResult;
  remainingSponsorBudget = primaryCalc.newRemaining;

  // Additional Members
  const familyResults: PersonResult[] = [];
  if (input.familyRegistration && input.additionalMembers) {
    for (const member of input.additionalMembers) {
      const calc = calculateForPerson(member.id, member.relationship, member.age, member.selectedPackageId, remainingSponsorBudget, false);
      familyResults.push(calc.personResult);
      remainingSponsorBudget = calc.newRemaining;
    }
  }

  const allPersons = [primaryResult, ...familyResults];
  const financialSummary = calculateFinancialSummary(allPersons, initialSponsorBudget);
  const recommendations = generateRecommendations(input, initialSponsorBudget);
  const packageEvaluations = evaluatePackages(input, initialSponsorBudget);

  return {
    status: Object.keys(errors).length > 0 ? 'ERROR' : 'SUCCESS',
    validationErrors: errors,
    inputs: input,
    financials: {
      maximumInterestRate: term!.maxInterestRate,
      ocbSponsor: initialSponsorBudget,
      minimumCustomerContribution
    },
    term,
    insurance: {
      primary: primaryResult,
      family: familyResults,
      initialSponsorBudget,
      remainingSponsorBudget,
      financialSummary,
      packageEvaluations,
      recommendations
    }
  };
}

export function calculateFinancialSummary(persons: PersonResult[], initialSponsorBudget: number): FinancialSummary {
  let totalPremium = 0;
  let sponsorUsed = 0;
  
  persons.forEach(p => {
    if (p.selectedPackageId && p.selectedPackageId !== 'SKIP') {
      const pkg = p.eligiblePackages.find(op => op.packageId === p.selectedPackageId);
      if (pkg) {
        totalPremium += pkg.standardPremium;
        sponsorUsed += pkg.ocbSponsor;
      }
    }
  });

  const remainingSponsor = initialSponsorBudget - sponsorUsed;
  const customerPayment = totalPremium - sponsorUsed;
  const customerContributionRatio = totalPremium > 0 ? (customerPayment / totalPremium) : 0;
  
  const minimumCustomerPayment = Math.round(initialSponsorBudget * 0.5);
  const minimumTargetPremium = initialSponsorBudget + minimumCustomerPayment; 
  const gapToValid = Math.max(minimumCustomerPayment - customerPayment, 0);

  // Status is VALID if customer payment exceeds 50% of OCB sponsor
  const status = (initialSponsorBudget === 0 ? totalPremium > 0 : customerPayment > minimumCustomerPayment) ? 'VALID' : 'UNDER_TARGET';

  return {
    ocbSponsor: initialSponsorBudget,
    sponsorUsed,
    remainingSponsor,
    totalPremium,
    customerPayment,
    customerContributionRatio,
    minimumTargetPremium,
    gapToValid,
    status
  };
}

export function generateRecommendations(inputs: EngineInput, initialSponsorBudget: number): RecommendationCombo[] {
  const combos: RecommendationCombo[] = [];
  const primaryAge = inputs.customerAge;
  const activePackages = packageRules.filter(p => p.active);
  
  const currentMembers = [{ age: primaryAge }];
  if (inputs.familyRegistration && inputs.additionalMembers) {
    inputs.additionalMembers.forEach(m => {
      currentMembers.push({ age: m.age || primaryAge }); 
    });
  }
  const currentMemberCount = currentMembers.length;

  for (const pkg of activePackages) {
    const maxHeadcount = Math.min(Math.max(currentMemberCount + 2, 4), 10);
    for (let n = 1; n <= maxHeadcount; n++) {
      let totalPremium = 0;
      for (let i = 0; i < n; i++) {
        const age = i < currentMemberCount ? currentMembers[i].age : primaryAge;
        const ageRule = ageRules.find(a => age >= a.min && age <= a.max);
        if (ageRule) {
          totalPremium += premiumRules[ageRule.id][pkg.id];
        }
      }

      const sponsorUsed = Math.min(totalPremium, initialSponsorBudget);
      const customerPayment = totalPremium - sponsorUsed;
      const ratio = totalPremium > 0 ? (customerPayment / totalPremium) : 0;
      const minRequired = Math.round(initialSponsorBudget * 0.5);
      const financialStatus = (initialSponsorBudget === 0 ? totalPremium > 0 : customerPayment > minRequired) ? 'VALID' : 'UNDER_TARGET';
      const headcountStatus = n === currentMemberCount ? 'MATCH' : 'MISMATCH';
      const gapToValid = Math.max(minRequired - customerPayment, 0);

      combos.push({
        id: `${pkg.id}_x${n}`,
        packageId: pkg.id,
        packageName: pkg.name,
        requiredMemberCount: n,
        totalPremium,
        sponsorUsed,
        customerPayment,
        customerContributionRatio: ratio,
        remainingSponsor: initialSponsorBudget - sponsorUsed,
        gapToValid,
        financialStatus,
        headcountStatus
      });
    }
  }

  const validCombos = combos.filter(c => c.financialStatus === 'VALID');
  validCombos.sort((a, b) => a.totalPremium - b.totalPremium);

  const recommendations: RecommendationCombo[] = [];
  
  const optimal = validCombos.find(c => c.totalPremium >= initialSponsorBudget * 2);
  if (optimal) {
    optimal.recommendationType = 'OPTIMAL';
    recommendations.push(optimal);
  }

  const upsellCands = validCombos.filter(c => c.totalPremium > (optimal?.totalPremium || 0) && c.packageId !== optimal?.packageId);
  if (upsellCands.length > 0) {
    const upsell = upsellCands[0];
    upsell.recommendationType = 'UPSELL';
    recommendations.push(upsell);
  }

  const premiumCands = validCombos.filter(c => c.totalPremium > (recommendations[1]?.totalPremium || 0) && c.packageId !== recommendations[1]?.packageId);
  if (premiumCands.length > 0) {
    const prem = premiumCands[0];
    prem.recommendationType = 'PREMIUM';
    recommendations.push(prem);
  }

  return recommendations;
}

export function evaluatePackages(inputs: EngineInput, initialSponsorBudget: number): PackageEvaluation[] {
  const activePackages = packageRules.filter(p => p.active);
  const primaryAge = inputs.customerAge;
  
  // Real members currently registered
  const members: { age: number; relationship: string }[] = [];
  if (primaryAge >= 3 && primaryAge <= 65) {
    members.push({ age: primaryAge, relationship: inputs.primaryRelationship || 'Bản thân' });
  }
  if (inputs.familyRegistration && inputs.additionalMembers) {
    inputs.additionalMembers.forEach((m, idx) => {
      if (m.age >= 3 && m.age <= 65) {
        members.push({ age: m.age, relationship: m.relationship || `Người thân ${idx + 1}` });
      }
    });
  }
  const currentHeadcount = Math.max(members.length, 1);

  // Representative age for estimating hypothetical additional members
  const repAge = primaryAge >= 3 && primaryAge <= 65 ? primaryAge : 30;
  const repAgeRule = ageRules.find(a => repAge >= a.min && repAge <= a.max);

  const evaluations: PackageEvaluation[] = [];

  for (const pkg of activePackages) {
    // 1. Check if all current members are age-eligible for this package
    let allEligible = true;
    let currentTotalPremium = 0;

    for (const m of members) {
      const aRule = ageRules.find(a => m.age >= a.min && m.age <= a.max);
      if (!aRule || !premiumRules[aRule.id]?.[pkg.id]) {
        allEligible = false;
        break;
      }
      currentTotalPremium += premiumRules[aRule.id][pkg.id];
    }

    if (!allEligible) {
      evaluations.push({
        packageId: pkg.id,
        packageName: pkg.name,
        coverageAmount: pkg.coverageAmount,
        coverageText: pkg.coverageText,
        status: 'NOT_ELIGIBLE',
        currentHeadcount,
        currentTotalPremium: 0,
        currentSponsorUsed: 0,
        currentCustomerPayment: 0,
        currentCustomerRatio: 0,
        requiredMinMembers: 1,
        additionalMembersNeeded: 0,
        estimatedTotalPremium: 0,
        estimatedSponsorUsed: 0,
        estimatedCustomerPayment: 0,
        estimatedCustomerRatio: 0,
        explanation: 'Độ tuổi của thành viên không nằm trong khung bảo hiểm (3 - 65 tuổi).'
      });
      continue;
    }

    // 2. Evaluate for CURRENT HEADCOUNT:
    // Rule: Sau khi trừ ưu đãi chỉ cần khách hàng đóng trên 50% của giá trị OCB tài trợ (ví dụ trên 750k)
    const currentSponsorUsed = Math.min(currentTotalPremium, initialSponsorBudget);
    const currentCustomerPayment = Math.max(currentTotalPremium - currentSponsorUsed, 0);
    const currentCustomerRatio = currentTotalPremium > 0 ? (currentCustomerPayment / currentTotalPremium) : 0;
    const minRequiredCustomerPayment = Math.round(initialSponsorBudget * 0.5);
    
    const isAvailableNow = initialSponsorBudget === 0 
      ? currentTotalPremium > 0 
      : currentCustomerPayment > minRequiredCustomerPayment;

    if (isAvailableNow) {
      evaluations.push({
        packageId: pkg.id,
        packageName: pkg.name,
        coverageAmount: pkg.coverageAmount,
        coverageText: pkg.coverageText,
        status: 'AVAILABLE_NOW',
        currentHeadcount,
        currentTotalPremium,
        currentSponsorUsed,
        currentCustomerPayment,
        currentCustomerRatio,
        requiredMinMembers: currentHeadcount,
        additionalMembersNeeded: 0,
        estimatedTotalPremium: currentTotalPremium,
        estimatedSponsorUsed: currentSponsorUsed,
        estimatedCustomerPayment: currentCustomerPayment,
        estimatedCustomerRatio: currentCustomerRatio,
        explanation: currentHeadcount === 1 
          ? 'Bạn hoàn toàn có thể tham gia cho một mình. Mức phí đã đáp ứng đầy đủ quy định ưu đãi.'
          : `Gói đã đáp ứng điều kiện tài chính cho ${currentHeadcount} người hiện tại.`
      });
    } else {
      // 3. Package is LOCKED with current headcount -> Needs extra members
      // Calculate minimum extra members needed so Total Premium > 2 * S
      const repPremium = (repAgeRule && premiumRules[repAgeRule.id]?.[pkg.id]) || 2000000;
      const targetPremium = initialSponsorBudget + minRequiredCustomerPayment + 1;
      const gap = Math.max(targetPremium - currentTotalPremium, 0);
      const extraNeeded = Math.max(1, Math.ceil(gap / repPremium));
      const requiredMinMembers = currentHeadcount + extraNeeded;

      const estimatedTotalPremium = currentTotalPremium + extraNeeded * repPremium;
      const estimatedSponsorUsed = Math.min(estimatedTotalPremium, initialSponsorBudget);
      const estimatedCustomerPayment = estimatedTotalPremium - estimatedSponsorUsed;
      const estimatedCustomerRatio = estimatedTotalPremium > 0 ? (estimatedCustomerPayment / estimatedTotalPremium) : 0;

      const explanation = currentHeadcount === 1
        ? `Một người chưa đạt mức tham gia phù hợp. Thêm ${extraNeeded} thành viên để sử dụng phương án này.`
        : `Với mức ưu đãi hiện tại, ${pkg.name} phù hợp khi đăng ký tối thiểu ${requiredMinMembers} người (cần thêm ${extraNeeded} người).`;

      evaluations.push({
        packageId: pkg.id,
        packageName: pkg.name,
        coverageAmount: pkg.coverageAmount,
        coverageText: pkg.coverageText,
        status: 'ADD_MEMBERS_TO_UNLOCK',
        currentHeadcount,
        currentTotalPremium,
        currentSponsorUsed,
        currentCustomerPayment,
        currentCustomerRatio,
        requiredMinMembers,
        additionalMembersNeeded: extraNeeded,
        estimatedTotalPremium,
        estimatedSponsorUsed,
        estimatedCustomerPayment,
        estimatedCustomerRatio,
        explanation
      });
    }
  }

  // 4. Assign recommendation hierarchy to AVAILABLE_NOW packages
  const availablePackages = evaluations.filter(e => e.status === 'AVAILABLE_NOW');
  // Sort by premium ascending:
  // Lowest valid package is the OPTIMAL recommendation (e.g. Gói 4 for 1 person, or Gói 3 for 2 people)
  availablePackages.sort((a, b) => a.currentTotalPremium - b.currentTotalPremium);

  if (availablePackages.length > 0) {
    availablePackages[0].recommendationType = 'OPTIMAL';
    availablePackages[0].tagLabel = 'PHÙ HỢP NHẤT';
  }
  if (availablePackages.length > 1) {
    availablePackages[1].recommendationType = 'UPSELL';
    availablePackages[1].tagLabel = 'TĂNG QUYỀN LỢI';
  }
  for (let i = 2; i < availablePackages.length; i++) {
    availablePackages[i].recommendationType = 'PREMIUM';
    availablePackages[i].tagLabel = 'QUYỀN LỢI CAO';
  }

  return evaluations;
}

export const formatCurrency = (val: number) => {
  if (!val) return '0';
  return new Intl.NumberFormat('vi-VN').format(val);
};

export const formatAbbreviatedMoney = (val: number) => {
  if (val >= 1000000000) return (val / 1000000000).toLocaleString('vi-VN') + ' tỷ';
  if (val >= 1000000) return (val / 1000000).toLocaleString('vi-VN') + ' triệu';
  return formatCurrency(val);
};

export function getStandardPackageIdForPerson(age: number, initialSponsorBudget: number): string | undefined {
  const ageRule = ageRules.find(a => age >= a.min && age <= a.max);
  if (!ageRule) return undefined;
  const minRequiredCustomerPayment = Math.round(initialSponsorBudget * 0.5);

  const activePackages = [...packageRules.filter(p => p.active)];
  activePackages.sort((a, b) => {
    const premA = premiumRules[ageRule.id][a.id] || 0;
    const premB = premiumRules[ageRule.id][b.id] || 0;
    return premA - premB;
  });

  for (const pkg of activePackages) {
    const standardPremium = premiumRules[ageRule.id][pkg.id];
    const maxSponsorApplicable = Math.min(standardPremium, initialSponsorBudget);
    const customerPaymentForPackage = standardPremium - maxSponsorApplicable;
    const eligible = initialSponsorBudget === 0 || customerPaymentForPackage > minRequiredCustomerPayment;
    if (eligible) {
      return pkg.id;
    }
  }
  return activePackages[activePackages.length - 1]?.id || 'PACKAGE_1';
}

