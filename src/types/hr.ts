export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No' | string;
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No';
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
}

export interface CohortStat {
  name: string;
  total: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  rate: number;
  voluntaryShare: number;
  overtimePct: number;
  avgSatisfaction: number;
  avgManagerRating: number;
  avgCtc: number;
}

export interface MonthlyExitPoint {
  key: string; // YYYY-MM
  label: string; // Apr 25
  totalExits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  highPerformerExits: number;
}

export interface ReasonStat {
  reason: string;
  count: number;
  sharePct: number;
  voluntaryCount: number;
  involuntaryCount: number;
  highPerformerCount: number;
}

export interface FactorPoint {
  category: string;
  cohort: string;
  total: number;
  exits: number;
  rate: number;
}

export interface AttritionMetrics {
  headcount: number;
  activeCount: number;
  exits: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  voluntaryShare: number;
  avgLeaverTenure: number;
  avgStayerTenure: number;
  avgLeaverCtc: number;
  avgStayerCtc: number;
  avgLeaverPromoGap: number;
  avgStayerPromoGap: number;
  overtimeCount: number;
  overtimePct: number;
  overtimeAttritionRate: number;
  nonOvertimeAttritionRate: number;
  lowSatAttritionRate: number;
  midHighSatAttritionRate: number;
  lowMgrAttritionRate: number;
  highMgrAttritionRate: number;
  highPerformerCount: number;
  highPerformerExits: number;
  highPerformerRate: number;
  highPerformerTopReason: string;
  highPerformerTopReasonCount: number;
  byDepartment: CohortStat[];
  byJobLevel: CohortStat[];
  byLocation: CohortStat[];
  byWorkMode: CohortStat[];
  monthlyTrend: MonthlyExitPoint[];
  exitReasons: ReasonStat[];
  factorComparisons: {
    overtime: FactorPoint[];
    satisfaction: FactorPoint[];
    manager: FactorPoint[];
    ctc: FactorPoint[];
    tenure: FactorPoint[];
    promoGap: FactorPoint[];
    performance: FactorPoint[];
  };
}

export interface ActionItem {
  priority: string;
  title: string;
  target: string;
  action: string;
  successMetric: string;
}

export interface BusinessQuestionAnswer {
  id: string;
  question: string;
  headline: string;
  detail: string;
}

export interface AttritionStory {
  headline: string;
  context: string[];
  insight: string[];
  actions: ActionItem[];
  questions: BusinessQuestionAnswer[];
}
