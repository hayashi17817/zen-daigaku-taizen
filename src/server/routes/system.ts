import { Hono } from "hono";
import { eq, and, gt, sql } from "drizzle-orm";
import { db } from "../db/client";
import {
  worlds,
  universities,
  campusTiles,
  commandQueues,
  turnLogs,
} from "../db/schema";
import { simulateTurn } from "../domain/turnEngine";

export const systemRoute = new Hono();

/**
 * 定期バッチ用 ターン進行API
 * POST /api/system/tick?worldId=1
 */
systemRoute.post("/tick", async (c) => {
  // 1. シークレットキー認証（第三者による不正なターン進行を防止）
  const authHeader = c.req.header("Authorization");
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret || authHeader !== `Bearer ${expectedSecret}`) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const worldId = Number(c.req.query("worldId") ?? "1");

  // 2. DBトランザクション内で一括更新
  const response = await db.transaction(async (tx) => {
    const world = await tx.query.worlds.findFirst({
      where: eq(worlds.id, worldId),
    });
    if (!world) {
      return { status: 404 as const, body: { error: "World not found" } };
    }

    // ワールド内の全大学・タイル・コマンドを一括取得
    const univRecords = await tx.query.universities.findMany({
      where: eq(universities.worldId, worldId),
      with: {
        tiles: true,
        commands: true,
      },
    });

    // 純粋関数エンジンでシミュレーション実行
    const simResult = simulateTurn({
      worldId: world.id,
      currentTurn: world.currentTurn,
      baseApplicantPool: world.baseApplicantPool,
      universities: univRecords as any,
    });

    // 3. 計算結果をDBへ反映
    for (const u of simResult.universities) {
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

      // 消化したスロット1のコマンドを削除し、残りのスロット番号を1つ繰り上げる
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

    // 4. ターンニュースログを保存
    if (simResult.logs.length > 0) {
      await tx.insert(turnLogs).values(simResult.logs);
    }

    // 5. ワールドのターン数と次回実行予定時刻を更新
    const nextTickAt = new Date(
      Date.now() + world.turnIntervalMinutes * 60 * 1000
    );
    await tx
      .update(worlds)
      .set({
        currentTurn: simResult.nextTurn,
        nextTickAt,
      })
      .where(eq(worlds.id, world.id));

    return {
      status: 200 as const,
      body: {
        ok: true,
        previousTurn: world.currentTurn,
        currentTurn: simResult.nextTurn,
        logsGenerated: simResult.logs.length,
      },
    };
  });

  return c.json(response.body, response.status);
});