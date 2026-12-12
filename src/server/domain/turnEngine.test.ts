import { describe, expect, it } from "vitest";
import { simulateTurn, UniversityState } from "./turnEngine";

function createMockUniversity(
  overrides: Partial<UniversityState> & { id: number; name: string }
): UniversityState {
  return {
    worldId: 1,
    isNpc: false,
    funds: 50000, // 5億円
    students: 400,
    studentCapacity: 600,
    researchPower: 100,
    brandPower: 100,
    annualTuition: 100, // 年100万円（四半期25万円）
    admissionRate: 50,
    tiles: [
      {
        id: overrides.id * 100 + 1,
        universityId: overrides.id,
        x: 2,
        y: 2,
        facilityType: "main_hall",
        level: 1,
      },
      {
        id: overrides.id * 100 + 2,
        universityId: overrides.id,
        x: 0,
        y: 0,
        facilityType: "empty",
        level: 1,
      },
    ],
    commands: [],
    ...overrides,
  };
}

describe("simulateTurn - 『全大学大全』ターン進行エンジン", () => {
  it("施設建設コマンドが正常に実行され、資金が減少し新施設が配置される", () => {
    const univ = createMockUniversity({
      id: 1,
      name: "掛川デジタル大学",
      funds: 50000,
      commands: [
        {
          id: 10,
          universityId: 1,
          slotOrder: 1,
          commandType: "build_facility",
          targetX: 0,
          targetY: 0,
          facilityType: "ai_lab", // コスト 12,000万円
          targetUniversityId: null,
          paramValue: null,
        },
      ],
    });

    const result = simulateTurn({
      worldId: 1,
      currentTurn: 1,
      baseApplicantPool: 1000,
      universities: [univ],
      rng: () => 0.5,
    });

    const updated = result.universities[0];
    const builtTile = updated.tiles.find((t) => t.x === 0 && t.y === 0);

    expect(result.nextTurn).toBe(2);
    expect(result.consumedCommandIds).toEqual([10]);
    expect(builtTile?.facilityType).toBe("ai_lab");
    expect(builtTile?.level).toBe(1);
    expect(updated.studentCapacity).toBe(800); // 基礎200 + 本館400 + AIラボ200
  });

  it("資金不足の建設コマンドはスキップされ、中止ログが記録される", () => {
    const univ = createMockUniversity({
      id: 1,
      name: "貧乏学院大学",
      funds: 3000, // AIラボ(12,000万円)には不足
      commands: [
        {
          id: 11,
          universityId: 1,
          slotOrder: 1,
          commandType: "build_facility",
          targetX: 0,
          targetY: 0,
          facilityType: "ai_lab",
          targetUniversityId: null,
          paramValue: null,
        },
      ],
    });

    const result = simulateTurn({
      worldId: 1,
      currentTurn: 1,
      baseApplicantPool: 1000,
      universities: [univ],
    });

    const updated = result.universities[0];
    const tile = updated.tiles.find((t) => t.x === 0 && t.y === 0);

    expect(tile?.facilityType).toBe("empty");
    expect(result.logs.some((l) => l.headline.includes("建設中止"))).toBe(true);
  });

  it("引き抜きコマンド成功時、相手大学の研究力とブランド力を奪い自大学に加算する", () => {
    const attacker = createMockUniversity({
      id: 1,
      name: "攻めの工科大学",
      brandPower: 150,
      researchPower: 150,
      commands: [
        {
          id: 20,
          universityId: 1,
          slotOrder: 1,
          commandType: "headhunt",
          targetX: null,
          targetY: null,
          facilityType: null,
          targetUniversityId: 2,
          paramValue: null,
        },
      ],
    });

    const defender = createMockUniversity({
      id: 2,
      name: "守りの文理大学",
      brandPower: 100,
      researchPower: 100,
    });

    // rng = 0.01 で必ず引き抜き成功させる
    const result = simulateTurn({
      worldId: 1,
      currentTurn: 1,
      baseApplicantPool: 1000,
      universities: [attacker, defender],
      rng: () => 0.01,
    });

    const nextAttacker = result.universities.find((u) => u.id === 1)!;
    const nextDefender = result.universities.find((u) => u.id === 2)!;

    expect(nextAttacker.researchPower).toBeGreaterThan(150);
    expect(nextDefender.researchPower).toBeLessThan(100);
    expect(
      result.logs.some(
        (l) =>
          l.category === "headhunt" &&
          l.actorUniversityId === 1 &&
          l.targetUniversityId === 2
      )
    ).toBe(true);
  });

  it("受験戦争で低学費・高ブランドの大学が高学費大学より多くの新入生を獲得する", () => {
    const popularUniv = createMockUniversity({
      id: 1,
      name: "公立風イノベーション大",
      students: 200,
      studentCapacity: 1000,
      brandPower: 150,
      annualTuition: 50, // 年50万円（人気が高い）
      admissionRate: 80,
    });

    const expensiveUniv = createMockUniversity({
      id: 2,
      name: "高額マンモス私大",
      students: 200,
      studentCapacity: 1000,
      brandPower: 100,
      annualTuition: 150, // 年150万円（割高）
      admissionRate: 80,
    });

    const result = simulateTurn({
      worldId: 1,
      currentTurn: 1,
      baseApplicantPool: 2000,
      universities: [popularUniv, expensiveUniv],
    });

    const nextPopular = result.universities.find((u) => u.id === 1)!;
    const nextExpensive = result.universities.find((u) => u.id === 2)!;

    expect(nextPopular.students).toBeGreaterThan(nextExpensive.students);
  });
});