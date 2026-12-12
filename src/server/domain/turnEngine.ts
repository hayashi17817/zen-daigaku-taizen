import {
  COMMAND_COSTS,
  FACILITY_SPECS,
  FacilityType,
  CommandType,
} from "../../shared/constants";

export interface TileState {
  id: number;
  universityId: number;
  x: number;
  y: number;
  facilityType: FacilityType;
  level: number;
}

export interface CommandState {
  id: number;
  universityId: number;
  slotOrder: number;
  commandType: CommandType;
  targetX: number | null;
  targetY: number | null;
  facilityType: FacilityType | null;
  targetUniversityId: number | null;
  paramValue: number | null;
}

export interface UniversityState {
  id: number;
  worldId: number;
  name: string;
  isNpc: boolean;
  funds: number;           // 万円
  students: number;        // 人
  studentCapacity: number; // 人
  researchPower: number;   // pt
  brandPower: number;      // pt
  annualTuition: number;   // 万円/年 (50〜150)
  admissionRate: number;   // % (10〜100)
  tiles: TileState[];
  commands: CommandState[];
}

export interface TurnLogDraft {
  worldId: number;
  turn: number;
  category: "build" | "admission_war" | "headhunt" | "alliance" | "crisis";
  actorUniversityId: number | null;
  targetUniversityId: number | null;
  headline: string;
  detail: string;
}

export interface SimulationInput {
  worldId: number;
  currentTurn: number;
  baseApplicantPool: number;
  universities: UniversityState[];
  rng?: () => number; // テスト用に乱数を差し替え可能にする
}

export interface SimulationOutput {
  nextTurn: number;
  universities: UniversityState[];
  consumedCommandIds: number[];
  logs: TurnLogDraft[];
}

/**
 * 1ターン（1四半期 = 3ヶ月）分の全大学シミュレーションを実行する純粋関数
 */
export function simulateTurn(input: SimulationInput): SimulationOutput {
  const rng = input.rng ?? Math.random;
  const logs: TurnLogDraft[] = [];
  const consumedCommandIds: number[] = [];

  // イミュータブルに扱うためディープコピー
  const univMap = new Map<number, UniversityState>(
    input.universities.map((u) => [
      u.id,
      {
        ...u,
        tiles: u.tiles.map((t) => ({ ...t })),
        commands: [...u.commands].sort((a, b) => a.slotOrder - b.slotOrder),
      },
    ])
  );

  // ターン内の一時ボーナス（PRキャンペーンによる志願者ブーストなど）
  const prBoostMap = new Map<number, number>();

  // =========================================================================
  // STEP 1: 各大学の予約コマンド（slotOrder === 1）を実行
  // =========================================================================
  for (const univ of univMap.values()) {
    const cmd = univ.commands.find((c) => c.slotOrder === 1);
    if (!cmd) continue;

    consumedCommandIds.push(cmd.id);

    switch (cmd.commandType) {
      case "build_facility": {
        if (
          cmd.targetX === null ||
          cmd.targetY === null ||
          !cmd.facilityType ||
          cmd.facilityType === "empty"
        ) {
          break;
        }
        const tile = univ.tiles.find(
          (t) => t.x === cmd.targetX && t.y === cmd.targetY
        );
        const spec = FACILITY_SPECS[cmd.facilityType];
        if (!tile || !spec) break;

        // 新設かLvアップかでコスト計算
        const isUpgrade = tile.facilityType === cmd.facilityType;
        const cost = isUpgrade
          ? Math.round(spec.buildCost * (1 + tile.level * 0.5))
          : spec.buildCost;

        if (univ.funds < cost) {
          logs.push({
            worldId: input.worldId,
            turn: input.currentTurn,
            category: "build",
            actorUniversityId: univ.id,
            targetUniversityId: null,
            headline: `【建設中止】${univ.name}、資金不足により${spec.name}の着工を見送り`,
            detail: `必要資金 ${cost.toLocaleString()}万円 に対し残高不足`,
          });
          break;
        }

        univ.funds -= cost;
        if (isUpgrade) {
          tile.level += 1;
        } else {
          tile.facilityType = cmd.facilityType;
          tile.level = 1;
        }

        logs.push({
          worldId: input.worldId,
          turn: input.currentTurn,
          category: "build",
          actorUniversityId: univ.id,
          targetUniversityId: null,
          headline: isUpgrade
            ? `【キャンパス拡張】${univ.name}の「${spec.name}」がLv.${tile.level}に増築！`
            : `【新施設竣工】${univ.name}に「${spec.name}」がオープン！`,
          detail: `建設費 ${cost.toLocaleString()}万円を投資`,
        });
        break;
      }

      case "research_boost": {
        const cost = COMMAND_COSTS.research_boost;
        if (univ.funds < cost) break;
        univ.funds -= cost;
        const gain = Math.round(25 + univ.researchPower * 0.1 + rng() * 15);
        univ.researchPower += gain;
        logs.push({
          worldId: input.worldId,
          turn: input.currentTurn,
          category: "build",
          actorUniversityId: univ.id,
          targetUniversityId: null,
          headline: `【研究ブレイクスルー】${univ.name}が大型研究プロジェクトの成果を発表`,
          detail: `研究力 +${gain}pt（現在 ${univ.researchPower}pt）`,
        });
        break;
      }

      case "pr_campaign": {
        const cost = COMMAND_COSTS.pr_campaign;
        if (univ.funds < cost) break;
        univ.funds -= cost;
        const brandGain = Math.round(15 + rng() * 10);
        univ.brandPower += brandGain;
        prBoostMap.set(univ.id, 1.35); // 今ターンの志願者吸引力を35%アップ
        logs.push({
          worldId: input.worldId,
          turn: input.currentTurn,
          category: "admission_war",
          actorUniversityId: univ.id,
          targetUniversityId: null,
          headline: `【広報戦略】${univ.name}のWebキャンペーン＆オープンキャンパスがSNSで話題に！`,
          detail: `ブランド力 +${brandGain}pt / 今期の志願者吸引力が大幅上昇`,
        });
        break;
      }

      case "joint_research": {
        const cost = COMMAND_COSTS.joint_research;
        const target = cmd.targetUniversityId
          ? univMap.get(cmd.targetUniversityId)
          : undefined;
        if (!target || target.id === univ.id || univ.funds < cost) break;

        univ.funds -= cost;
        const selfGain = 22;
        const partnerGain = 14;
        univ.researchPower += selfGain;
        target.researchPower += partnerGain;

        logs.push({
          worldId: input.worldId,
          turn: input.currentTurn,
          category: "alliance",
          actorUniversityId: univ.id,
          targetUniversityId: target.id,
          headline: `【共同研究締結】${univ.name}と${target.name}が次世代技術コンソーシアムを設立`,
          detail: `${univ.name} 研究力 +${selfGain}pt / ${target.name} 研究力 +${partnerGain}pt`,
        });
        break;
      }

      case "headhunt": {
        // 他大学との直接対決：スター教授の引き抜き交渉
        const cost = COMMAND_COSTS.headhunt;
        const target = cmd.targetUniversityId
          ? univMap.get(cmd.targetUniversityId)
          : undefined;
        if (!target || target.id === univ.id || univ.funds < cost) break;

        univ.funds -= cost;

        // 勝率計算：自大学のブランド力と研究力の優位性に基づく（20%〜80%にクランプ）
        const atkScore = univ.brandPower * 0.6 + univ.researchPower * 0.4;
        const defScore = target.brandPower * 0.6 + target.researchPower * 0.4;
        const rawRate = 0.5 + (atkScore - defScore) / 400;
        const successRate = Math.max(0.2, Math.min(0.8, rawRate));

        if (rng() < successRate) {
          const stolenResearch = Math.min(
            target.researchPower - 20,
            Math.max(15, Math.round(target.researchPower * 0.15))
          );
          const stolenBrand = Math.min(
            target.brandPower - 20,
            Math.max(10, Math.round(target.brandPower * 0.1))
          );

          const actualResearch = Math.max(0, stolenResearch);
          const actualBrand = Math.max(0, stolenBrand);

          target.researchPower -= actualResearch;
          target.brandPower -= actualBrand;
          univ.researchPower += actualResearch + 5; // 移籍シナジーボーナス
          univ.brandPower += actualBrand;

          logs.push({
            worldId: input.worldId,
            turn: input.currentTurn,
            category: "headhunt",
            actorUniversityId: univ.id,
            targetUniversityId: target.id,
            headline: `【電撃引き抜き成功】${univ.name}が${target.name}の看板教授をヘッドハンティング！`,
            detail: `${univ.name} 研究力+${actualResearch + 5}・ブランド+${actualBrand} / ${target.name} 研究力-${actualResearch}・ブランド-${actualBrand}`,
          });
        } else {
          // 失敗時は強引な引き抜き工作がリークされ、自大学のブランドが傷つく
          const penalty = 12;
          univ.brandPower = Math.max(10, univ.brandPower - penalty);
          logs.push({
            worldId: input.worldId,
            turn: input.currentTurn,
            category: "headhunt",
            actorUniversityId: univ.id,
            targetUniversityId: target.id,
            headline: `【引き抜き失敗】${univ.name}による${target.name}教授への移籍工作が破談・炎上`,
            detail: `${univ.name}の評判が低下（ブランド力 -${penalty}pt）`,
          });
        }
        break;
      }

      case "policy_change": {
        const cost = COMMAND_COSTS.policy_change;
        if (univ.funds < cost || cmd.paramValue === null) break;
        univ.funds -= cost;
        // paramValue を年間学費（50〜150万円）として反映
        const newTuition = Math.max(50, Math.min(150, cmd.paramValue));
        univ.annualTuition = newTuition;
        logs.push({
          worldId: input.worldId,
          turn: input.currentTurn,
          category: "admission_war",
          actorUniversityId: univ.id,
          targetUniversityId: null,
          headline: `【学費改定】${univ.name}が年間授業料を「${newTuition}万円」に設定`,
          detail:
            newTuition <= 70
              ? "低学費路線により受験生からの人気上昇が見込まれます"
              : "学費収入強化により研究・施設投資の原資拡大を狙います",
        });
        break;
      }
    }
  }

  // =========================================================================
  // STEP 2: キャンパスの施設効果（定員再計算・毎ターンの研究/ブランド基礎成長）
  // =========================================================================
  const maintenanceMap = new Map<number, number>();

  for (const univ of univMap.values()) {
    let totalCapacity = 200; // 基礎収容枠
    let totalMaintenance = 0;
    let researchGain = 0;
    let brandGain = 0;

    for (const tile of univ.tiles) {
      if (tile.facilityType === "empty") continue;
      const spec = FACILITY_SPECS[tile.facilityType];
      if (!spec) continue;

      const lvMultiplier = 1 + (tile.level - 1) * 0.4;
      totalCapacity += Math.round(spec.capacityBonus * lvMultiplier);
      totalMaintenance += Math.round(spec.maintenance * lvMultiplier);
      researchGain += Math.round(spec.researchBonus * lvMultiplier);
      brandGain += Math.round(spec.brandBonus * lvMultiplier);
    }

    univ.studentCapacity = totalCapacity;
    univ.researchPower += researchGain;
    univ.brandPower += brandGain;
    maintenanceMap.set(univ.id, totalMaintenance);
  }

  // =========================================================================
  // STEP 3: 受験戦争（全大学で限られた志願者プールを奪い合うゼロサム計算）
  // =========================================================================
  const univList = Array.from(univMap.values());
  // 市場全体の受験生数（参加大学数に応じてスケーリング）
  const totalMarketApplicants = Math.round(
    input.baseApplicantPool * (0.6 + univList.length * 0.25)
  );

  // 各大学の「受験生吸引力スコア」を算出
  // ブランド力が高いほど魅力UP、年間学費が高い（100万円超）ほど敬遠され、安いほど人気化
  const attractivenessScores = univList.map((u) => {
    const tuitionFactor = 100 / Math.max(50, u.annualTuition); // 50万なら2.0倍、100万なら1.0倍、150万なら0.67倍
    const prBoost = prBoostMap.get(u.id) ?? 1.0;
    const score = Math.max(10, u.brandPower * tuitionFactor * prBoost);
    return { univ: u, score };
  });

  const sumAttractiveness = attractivenessScores.reduce(
    (acc, item) => acc + item.score,
    0
  );

  let topRecruiter: { name: string; enrolled: number } | null = null;

  for (const { univ, score } of attractivenessScores) {
    // 1. 卒業・退学による自然減（4年制＝16ターンで入れ替わるため毎ターン約6%卒業）
    const graduated = Math.floor(univ.students * 0.06);
    univ.students = Math.max(0, univ.students - graduated);

    // 2. 志願者シェアの獲得
    const share = sumAttractiveness > 0 ? score / sumAttractiveness : 0;
    const applicants = Math.round(totalMarketApplicants * share);

    // 3. 合格率方針とキャンパス収容定員による入学者決定
    const availableSeats = Math.max(0, univ.studentCapacity - univ.students);
    const desiredAdmits = Math.round(applicants * (univ.admissionRate / 100));
    const enrolled = Math.min(availableSeats, desiredAdmits);

    univ.students += enrolled;

    // 志願倍率が高い（難関化した）大学はブランド力に微増ボーナス
    if (enrolled > 0 && applicants / enrolled >= 3.0) {
      univ.brandPower += 4;
    }

    if (!topRecruiter || enrolled > topRecruiter.enrolled) {
      topRecruiter = { name: univ.name, enrolled };
    }
  }

  if (topRecruiter && topRecruiter.enrolled > 0) {
    logs.push({
      worldId: input.worldId,
      turn: input.currentTurn,
      category: "admission_war",
      actorUniversityId: null,
      targetUniversityId: null,
      headline: `【入試速報】今期の志願者獲得トップは「${topRecruiter.name}」（新規入学者 ${topRecruiter.enrolled}名）`,
      detail: `総志願者プール ${totalMarketApplicants.toLocaleString()}名を巡る競争が確定`,
    });
  }

  // =========================================================================
  // STEP 4: 四半期決算（リアルな学費収入・研究助成金 − 施設維持費・人件費）
  // =========================================================================
  for (const univ of univMap.values()) {
    // 年間学費 ÷ 4 = 1ターンあたりの1人あたり授業料収入（例: 年100万円 → 25万円/期）
    const quarterlyTuitionPerStudent = univ.annualTuition / 4;
    const tuitionIncome = Math.round(univ.students * quarterlyTuitionPerStudent);

    // 研究力に応じた外部研究費・国庫補助金（研究力1ptあたり15万円）
    const researchGrant = univ.researchPower * 15;

    // 支出：施設維持費 ＋ 教職員人件費（学生1人あたり10万円/期）
    const maintenanceCost = maintenanceMap.get(univ.id) ?? 0;
    const facultyPayroll = univ.students * 10;

    const netCashFlow =
      tuitionIncome + researchGrant - maintenanceCost - facultyPayroll;

    univ.funds += netCashFlow;

    // 財政赤字警告
    if (univ.funds < 0) {
      univ.brandPower = Math.max(10, univ.brandPower - 10);
      logs.push({
        worldId: input.worldId,
        turn: input.currentTurn,
        category: "crisis",
        actorUniversityId: univ.id,
        targetUniversityId: null,
        headline: `【経営危機】${univ.name}が債務超過に転落！（資金 ${univ.funds.toLocaleString()}万円）`,
        detail: "緊縮財政により教育研究環境が悪化し、ブランド力が低下しています",
      });
    }
  }

  return {
    nextTurn: input.currentTurn + 1,
    universities: Array.from(univMap.values()),
    consumedCommandIds,
    logs,
  };
}