export type FacilityType =
  | "empty"
  | "main_hall"
  | "ai_lab"
  | "research_center"
  | "media_tower"
  | "dormitory";

export type CommandType =
  | "build_facility"
  | "research_boost"
  | "pr_campaign"
  | "joint_research"
  | "headhunt"
  | "policy_change";

export interface FacilitySpec {
  name: string;
  shortName: string;
  buildCost: number;      // 基本建設費（万円）
  maintenance: number;    // 四半期維持費（万円）
  capacityBonus: number;  // 収容定員増加（人）
  researchBonus: number;  // 毎ターン研究力加算（pt）
  brandBonus: number;     // 毎ターンブランド力加算（pt）
  description: string;
}

export const FACILITY_SPECS: Record<Exclude<FacilityType, "empty">, FacilitySpec> = {
  main_hall: {
    name: "大学本館",
    shortName: "本館",
    buildCost: 15000, // 1.5億円
    maintenance: 1200,
    capacityBonus: 400,
    researchBonus: 5,
    brandBonus: 10,
    description: "キャンパスの象徴。学生定員とブランド力を底上げする",
  },
  ai_lab: {
    name: "AI・データサイエンス棟",
    shortName: "AI棟",
    buildCost: 12000, // 1.2億円
    maintenance: 1000,
    capacityBonus: 200,
    researchBonus: 18,
    brandBonus: 12,
    description: "最先端の計算機環境。研究力と現代的ブランドを両立",
  },
  research_center: {
    name: "先端研究センター",
    shortName: "研セ",
    buildCost: 18000, // 1.8億円
    maintenance: 1500,
    capacityBonus: 50,
    researchBonus: 30,
    brandBonus: 8,
    description: "大型科研費や共同研究の拠点。研究力を大幅に引き上げる",
  },
  media_tower: {
    name: "広報・メディアタワー",
    shortName: "広報",
    buildCost: 9000, // 9,000万円
    maintenance: 800,
    capacityBonus: 50,
    researchBonus: 2,
    brandBonus: 25,
    description: "SNS・オープンキャンパス発信拠点。受験生への訴求力抜群",
  },
  dormitory: {
    name: "スマート学生寮・学食",
    shortName: "学寮",
    buildCost: 8000, // 8,000万円
    maintenance: 600,
    capacityBonus: 350,
    researchBonus: 0,
    brandBonus: 8,
    description: "低維持費で収容定員を大きく確保し、学費収入の土台を作る",
  },
};

export const COMMAND_COSTS = {
  research_boost: 5000,  // 5,000万円
  pr_campaign: 4000,     // 4,000万円
  joint_research: 3000,  // 3,000万円
  headhunt: 8000,        // 8,000万円
  policy_change: 500,    // 500万円
} as const;

/**
 * 引き抜き成功率の事前計算（サーバー側エンジンと同一ロジック）
 */
export function calcHeadhuntSuccessRate(
  attacker: { brandPower: number; researchPower: number },
  defender: { brandPower: number; researchPower: number }
): number {
  const atkScore = attacker.brandPower * 0.6 + attacker.researchPower * 0.4;
  const defScore = defender.brandPower * 0.6 + defender.researchPower * 0.4;
  const rawRate = 0.5 + (atkScore - defScore) / 400;
  return Math.round(Math.max(0.2, Math.min(0.8, rawRate)) * 100);
}