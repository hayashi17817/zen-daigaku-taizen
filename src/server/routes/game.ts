import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { eq, and, desc, asc, gt, sql } from "drizzle-orm";
import crypto from "crypto";
import { db } from "../db/client";
import {
  worlds,
  universities,
  campusTiles,
  commandQueues,
  turnLogs,
} from "../db/schema";
import { ensureInitialWorld } from "../db/seed";
import { simulateTurn } from "../domain/turnEngine";

export const gameRoute = new Hono();

const createUnivSchema = z.object({
  universityName: z
    .string()
    .trim()
    .min(2, "大学名は2文字以上で入力してください")
    .max(16, "大学名は16文字以内で入力してください"),
  // 初期経営スタイル選択（リアルな学費モデル）
  style: z.enum(["public_model", "private_tech", "global_elite"]),
});

const queueCommandSchema = z.object({
  slotOrder: z.number().int().min(1).max(3),
  commandType: z.enum([
    "build_facility",
    "research_boost",
    "pr_campaign",
    "joint_research",
    "headhunt",
    "policy_change",
  ]),
  targetX: z.number().int().min(0).max(5).nullable().optional(),
  targetY: z.number().int().min(0).max(5).nullable().optional(),
  facilityType: z
    .enum(["main_hall", "ai_lab", "research_center", "media_tower", "dormitory"])
    .nullable()
    .optional(),
  targetUniversityId: z.number().int().positive().nullable().optional(),
  paramValue: z.number().int().min(50).max(150).nullable().optional(),
});

/**
 * 1. 新規大学設立（ワンクリック体験入学）
 * POST /api/game/init
 */
gameRoute.post("/init", zValidator("json", createUnivSchema), async (c) => {
  const world = await ensureInitialWorld();
  const { universityName, style } = c.req.valid("json");

  // 大学名重複チェック
  const dup = await db.query.universities.findFirst({
    where: and(
      eq(universities.worldId, world.id),
      eq(universities.name, universityName)
    ),
  });
  if (dup) {
    return c.json({ error: "その大学名はすでに登録されています" }, 409);
  }

  // スタイル別の初期ステータス（単位: 万円）
  const presets = {
    public_model: {
      funds: 45000, // 4.5億円
      annualTuition: 55, // 年間55万円（受験生人気が高い）
      researchPower: 115,
      brandPower: 110,
    },
    private_tech: {
      funds: 55000, // 5.5億円
      annualTuition: 105, // 年間105万円（標準私立）
      researchPower: 125,
      brandPower: 95,
    },
    global_elite: {
      funds: 65000, // 6.5億円
      annualTuition: 140, // 年間140万円（高収益・ブランド重視）
      researchPower: 95,
      brandPower: 125,
    },
  }[style];

  const sessionToken = crypto.randomUUID();

  const created = await db.transaction(async (tx) => {
    const [univ] = await tx
      .insert(universities)
      .values({
        worldId: world.id,
        sessionToken,
        name: universityName,
        isNpc: false,
        funds: presets.funds,
        students: 400,
        studentCapacity: 600,
        researchPower: presets.researchPower,
        brandPower: presets.brandPower,
        annualTuition: presets.annualTuition,
        admissionRate: 50,
      })
      .returning();

    // 6x6 キャンパス初期タイル生成（中央(2,2)に大学本館）
    const initialTiles = [];
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 6; x++) {
        initialTiles.push({
          universityId: univ.id,
          x,
          y,
          facilityType: x === 2 && y === 2 ? "main_hall" : "empty",
          level: 1,
        });
      }
    }
    await tx.insert(campusTiles).values(initialTiles);

    await tx.insert(turnLogs).values({
      worldId: world.id,
      turn: world.currentTurn,
      category: "build",
      actorUniversityId: univ.id,
      headline: `【新規開学】「${univ.name}」が文部科学省の認可を受け開学！`,
      detail: `初期資金 ${univ.funds.toLocaleString()}万円 / 年間学費 ${univ.annualTuition}万円`,
    });

    return univ;
  });

  return c.json({
    sessionToken,
    universityId: created.id,
  });
});

/**
 * 2. ゲーム全体状態の取得（マイ大学・6x6マップ・予約キュー・ライバルランキング・ニュース）
 * GET /api/game/state
 */
gameRoute.get("/state", async (c) => {
  const world = await ensureInitialWorld();
  const token = c.req.header("X-Session-Token") ?? "";

  const myUniversity = token
    ? await db.query.universities.findFirst({
        where: and(
          eq(universities.worldId, world.id),
          eq(universities.sessionToken, token)
        ),
        with: {
          tiles: {
            orderBy: [asc(campusTiles.y), asc(campusTiles.x)],
          },
          commands: {
            orderBy: [asc(commandQueues.slotOrder)],
          },
        },
      })
    : null;

  // ランキング＆対戦相手一覧（総合スコア順）
  const allUnivs = await db.query.universities.findMany({
    where: eq(universities.worldId, world.id),
  });

  const rivals = allUnivs
    .map((u) => ({
      id: u.id,
      name: u.name,
      isNpc: u.isNpc,
      students: u.students,
      researchPower: u.researchPower,
      brandPower: u.brandPower,
      annualTuition: u.annualTuition,
      // 総合評価スコア
      totalScore: Math.round(
        u.brandPower * 10 + u.researchPower * 10 + u.students * 1.5
      ),
    }))
    .sort((a, b) => b.totalScore - a.totalScore);

  const logs = await db.query.turnLogs.findMany({
    where: eq(turnLogs.worldId, world.id),
    orderBy: [desc(turnLogs.id)],
    limit: 20,
  });

  return c.json({
    world: {
      id: world.id,
      name: world.name,
      currentTurn: world.currentTurn,
      nextTickAt: world.nextTickAt,
      turnIntervalMinutes: world.turnIntervalMinutes,
    },
    myUniversity,
    rivals,
    logs,
  });
});

/**
 * 3. ターンコマンドの予約（スロット1〜3へ登録・上書き）
 * POST /api/game/commands
 */
gameRoute.post(
  "/commands",
  zValidator("json", queueCommandSchema),
  async (c) => {
    const token = c.req.header("X-Session-Token");
    if (!token) return c.json({ error: "セッションが見つかりません" }, 401);

    const payload = c.req.valid("json");
    const univ = await db.query.universities.findFirst({
      where: eq(universities.sessionToken, token),
    });
    if (!univ) return c.json({ error: "大学が見つかりません" }, 404);

    if (
      (payload.commandType === "headhunt" ||
        payload.commandType === "joint_research") &&
      payload.targetUniversityId === univ.id
    ) {
      return c.json({ error: "自大学をターゲットには指定できません" }, 400);
    }

    // 既存スロットがあれば削除して差し替え
    await db
      .delete(commandQueues)
      .where(
        and(
          eq(commandQueues.universityId, univ.id),
          eq(commandQueues.slotOrder, payload.slotOrder)
        )
      );

    const [inserted] = await db
      .insert(commandQueues)
      .values({
        universityId: univ.id,
        slotOrder: payload.slotOrder,
        commandType: payload.commandType,
        targetX: payload.targetX ?? null,
        targetY: payload.targetY ?? null,
        facilityType: payload.facilityType ?? null,
        targetUniversityId: payload.targetUniversityId ?? null,
        paramValue: payload.paramValue ?? null,
      })
      .returning();

    return c.json({ command: inserted });
  }
);

/**
 * 4. 予約コマンドのキャンセル（削除後に後続スロットを繰り上げ）
 * DELETE /api/game/commands/:slotOrder
 */
gameRoute.delete("/commands/:slotOrder", async (c) => {
  const token = c.req.header("X-Session-Token");
  if (!token) return c.json({ error: "Unauthorized" }, 401);

  const slotOrder = Number(c.req.param("slotOrder"));
  if (![1, 2, 3].includes(slotOrder)) {
    return c.json({ error: "不正なスロット番号です" }, 400);
  }

  const univ = await db.query.universities.findFirst({
    where: eq(universities.sessionToken, token),
  });
  if (!univ) return c.json({ error: "大学が見つかりません" }, 404);

  await db.transaction(async (tx) => {
    await tx
      .delete(commandQueues)
      .where(
        and(
          eq(commandQueues.universityId, univ.id),
          eq(commandQueues.slotOrder, slotOrder)
        )
      );

    await tx
      .update(commandQueues)
      .set({ slotOrder: sql`${commandQueues.slotOrder} - 1` })
      .where(
        and(
          eq(commandQueues.universityId, univ.id),
          gt(commandQueues.slotOrder, slotOrder)
        )
      );
  });

  return c.json({ ok: true });
});

/**
 * 5. 【審査員・体験デモ用】手動で即座に1ターン進行させるエンドポイント
 * POST /api/game/demo-tick
 */
gameRoute.post("/demo-tick", async (c) => {
  const world = await ensureInitialWorld();

  const result = await db.transaction(async (tx) => {
    const univRecords = await tx.query.universities.findMany({
      where: eq(universities.worldId, world.id),
      with: { tiles: true, commands: true },
    });

    const sim = simulateTurn({
      worldId: world.id,
      currentTurn: world.currentTurn,
      baseApplicantPool: world.baseApplicantPool,
      universities: univRecords as any,
    });

    for (const u of sim.universities) {
      await tx
        .update(universities)
        .set({
          funds: u.funds,
          students: u.students,
          studentCapacity: u.studentCapacity,
          researchPower: u.researchPower,
          brandPower: u.brandPower,
          annualTuition: u.annualTuition,
          updatedAt: new Date(),
        })
        .where(eq(universities.id, u.id));

      for (const tile of u.tiles) {
        await tx
          .update(campusTiles)
          .set({
            facilityType: tile.facilityType,
            level: tile.level,
            updatedAt: new Date(),
          })
          .where(eq(campusTiles.id, tile.id));
      }

      await tx
        .delete(commandQueues)
        .where(
          and(
            eq(commandQueues.universityId, u.id),
            eq(commandQueues.slotOrder, 1)
          )
        );

      await tx
        .update(commandQueues)
        .set({ slotOrder: sql`${commandQueues.slotOrder} - 1` })
        .where(
          and(
            eq(commandQueues.universityId, u.id),
            gt(commandQueues.slotOrder, 1)
          )
        );
    }

    if (sim.logs.length > 0) {
      await tx.insert(turnLogs).values(sim.logs);
    }

    await tx
      .update(worlds)
      .set({
        currentTurn: sim.nextTurn,
        nextTickAt: new Date(Date.now() + world.turnIntervalMinutes * 60 * 1000),
      })
      .where(eq(worlds.id, world.id));

    return sim.nextTurn;
  });

  return c.json({ ok: true, currentTurn: result });
});