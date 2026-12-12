import { eq } from "drizzle-orm";
import { db } from "./client";
import { worlds, universities, campusTiles, turnLogs } from "./schema";

/**
 * 初期ワールドと対戦用ライバルNPC大学を保証する（冪等）
 */
export async function ensureInitialWorld() {
  const existing = await db.query.worlds.findFirst({
    where: eq(worlds.id, 1),
  });
  if (existing) return existing;

  const [world] = await db
    .insert(worlds)
    .values({
      name: "2026冬 大学群雄割拠リーグ",
      mode: "realtime",
      currentTurn: 1,
      turnIntervalMinutes: 30,
      nextTickAt: new Date(Date.now() + 30 * 60 * 1000),
      baseApplicantPool: 2400,
    })
    .returning();

  // 特徴の異なるライバルNPC大学（初ターンから受験戦争・引き抜きの相手になる）
  const npcs = [
    {
      name: "帝都総合大学",
      funds: 80000, // 8億円
      students: 650,
      studentCapacity: 800,
      researchPower: 140,
      brandPower: 150,
      annualTuition: 60, // 国立風・低学費高ブランド
      admissionRate: 35,
    },
    {
      name: "サイバー未来工科大学",
      funds: 65000,
      students: 480,
      studentCapacity: 700,
      researchPower: 165, // 研究力特化
      brandPower: 115,
      annualTuition: 110,
      admissionRate: 55,
    },
    {
      name: "大江戸マンモス学院大学",
      funds: 95000,
      students: 900,
      studentCapacity: 1200,
      researchPower: 85,
      brandPower: 120,
      annualTuition: 135, // 高学費・大量募集モデル
      admissionRate: 75,
    },
  ];

  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    const [created] = await db
      .insert(universities)
      .values({
        worldId: world.id,
        sessionToken: `npc_system_token_${i + 1}`,
        name: npc.name,
        isNpc: true,
        funds: npc.funds,
        students: npc.students,
        studentCapacity: npc.studentCapacity,
        researchPower: npc.researchPower,
        brandPower: npc.brandPower,
        annualTuition: npc.annualTuition,
        admissionRate: npc.admissionRate,
      })
      .returning();

    // 6x6タイル生成（中央(2,2)に本館、隣(3,2)に研究施設を配置）
    const tiles = [];
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 6; x++) {
        let facilityType = "empty";
        if (x === 2 && y === 2) facilityType = "main_hall";
        if (x === 3 && y === 2) facilityType = i === 1 ? "ai_lab" : "research_center";
        tiles.push({
          universityId: created.id,
          x,
          y,
          facilityType,
          level: 1,
        });
      }
    }
    await db.insert(campusTiles).values(tiles);
  }

  await db.insert(turnLogs).values({
    worldId: world.id,
    turn: 1,
    category: "admission_war",
    headline: "【開学宣言】2026年度 大学経営リーグが開幕！各校が志願者獲得へ始動",
    detail: "帝都総合大学・サイバー未来工科大学ほか有力校が参入中",
  });

  return world;
}