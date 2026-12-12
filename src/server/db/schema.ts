import {
  pgTable,
  serial,
  text,
  integer,
  bigint,
  timestamp,
  boolean,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/**
 * 1. ワールド（リーグ）テーブル
 * 本番用「メインリーグ」と、審査員・体験用の「サンドボックス」を管理
 */
export const worlds = pgTable("worlds", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(), // 例: "2026冬 メインリーグ", "体験入学キャンパス"
  mode: text("mode").notNull().default("realtime"), // "realtime" | "sandbox"
  currentTurn: integer("current_turn").notNull().default(1), // 1ターン = 1クォーター(3ヶ月)
  turnIntervalMinutes: integer("turn_interval_minutes").notNull().default(30),
  nextTickAt: timestamp("next_tick_at", { withTimezone: true }).notNull(),
  // 毎ターンの市場全体の志願者プール基準値（全大学でこれを奪い合う）
  baseApplicantPool: integer("base_applicant_pool").notNull().default(2000),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/**
 * 2. 大学テーブル（プレイヤーの分身）
 */
export const universities = pgTable(
  "universities",
  {
    id: serial("id").primaryKey(),
    worldId: integer("world_id")
      .notNull()
      .references(() => worlds.id, { onDelete: "cascade" }),
    // ゲスト即プレイ対応のトークン（将来的な認証拡張にも対応可能）
    sessionToken: text("session_token").notNull(),
    name: text("name").notNull(), // 例: "ネオ掛川工科大学"
    isNpc: boolean("is_npc").notNull().default(false), // 初期対戦相手用のNPC大学フラグ

    // コア経営パラメータ（金額単位: 万円）
    funds: bigint("funds", { mode: "number" }).notNull().default(50000), // 初期5億円
    students: integer("students").notNull().default(400), // 在籍学生数（人）
    studentCapacity: integer("student_capacity").notNull().default(600), // キャンパス収容定員
    researchPower: integer("research_power").notNull().default(100), // 研究力 (pt)
    brandPower: integer("brand_power").notNull().default(100), // ブランド・偏差値指数 (pt)

    // 経営方針（対決・差別化要素）
    annualTuition: integer("annual_tuition").notNull().default(100), // 年間学費（万円: 50〜150）
    admissionRate: integer("admission_rate").notNull().default(50), // 合格率方針（%: 絞ると偏差値UP、広げると人数確保）

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("universities_world_name_idx").on(table.worldId, table.name),
    index("universities_session_idx").on(table.sessionToken),
  ]
);

/**
 * 3. 箱庭キャンパスタイル（6x6 グリッド）
 */
export const campusTiles = pgTable(
  "campus_tiles",
  {
    id: serial("id").primaryKey(),
    universityId: integer("university_id")
      .notNull()
      .references(() => universities.id, { onDelete: "cascade" }),
    x: integer("x").notNull(), // 0 〜 5
    y: integer("y").notNull(), // 0 〜 5
    // "empty" | "main_hall" | "ai_lab" | "research_center" | "media_tower" | "dormitory"
    facilityType: text("facility_type").notNull().default("empty"),
    level: integer("level").notNull().default(1),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("campus_tiles_univ_xy_idx").on(table.universityId, table.x, table.y),
  ]
);

/**
 * 4. 予約コマンドキュー（非同期ターン制の核＆他大学への攻撃・連携予約）
 */
export const commandQueues = pgTable(
  "command_queues",
  {
    id: serial("id").primaryKey(),
    universityId: integer("university_id")
      .notNull()
      .references(() => universities.id, { onDelete: "cascade" }),
    slotOrder: integer("slot_order").notNull(), // 1, 2, 3（次ターンで1番目が実行され繰り上がる）
    // "build_facility" | "research_boost" | "pr_campaign" | "joint_research" | "headhunt" | "policy_change"
    commandType: text("command_type").notNull(),

    // ターゲット情報（コマンド種別に応じて使用）
    targetX: integer("target_x"), // 建設・増築対象のX座標
    targetY: integer("target_y"), // 建設・増築対象のY座標
    facilityType: text("facility_type"), // 建設する施設種別
    targetUniversityId: integer("target_university_id").references(() => universities.id, {
      onDelete: "set null",
    }), // 引き抜き・共同研究・ネガティブキャンペーン等の対戦相手大学ID
    paramValue: integer("param_value"), // 学費改定値などの数値パラメータ

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("command_queues_univ_slot_idx").on(table.universityId, table.slotOrder),
  ]
);

/**
 * 5. ターンニュース・対戦ログ（歴史年表＆他大学との干渉結果）
 */
export const turnLogs = pgTable(
  "turn_logs",
  {
    id: serial("id").primaryKey(),
    worldId: integer("world_id")
      .notNull()
      .references(() => worlds.id, { onDelete: "cascade" }),
    turn: integer("turn").notNull(),
    // "build" | "admission_war" | "headhunt" | "alliance" | "crisis"
    category: text("category").notNull(),
    actorUniversityId: integer("actor_university_id").references(() => universities.id, {
      onDelete: "set null",
    }),
    targetUniversityId: integer("target_university_id").references(() => universities.id, {
      onDelete: "set null",
    }),
    headline: text("headline").notNull(), // 例: "【引き抜き成功】ネオ掛川工科大が青空学院大のスター教授を電撃獲得！"
    detail: text("detail").notNull(), // 例: "研究力 +35pt / 青空学院大は研究力 -25pt・ブランド力 -10pt"
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("turn_logs_world_turn_idx").on(table.worldId, table.turn),
  ]
);

/**
 * リレーション定義（Drizzle Relational Queries用）
 */
export const worldsRelations = relations(worlds, ({ many }) => ({
  universities: many(universities),
  turnLogs: many(turnLogs),
}));

export const universitiesRelations = relations(universities, ({ one, many }) => ({
  world: one(worlds, {
    fields: [universities.worldId],
    references: [worlds.id],
  }),
  tiles: many(campusTiles),
  commands: many(commandQueues, { relationName: "issued_commands" }),
}));

export const campusTilesRelations = relations(campusTiles, ({ one }) => ({
  university: one(universities, {
    fields: [campusTiles.universityId],
    references: [universities.id],
  }),
}));

export const commandQueuesRelations = relations(commandQueues, ({ one }) => ({
  university: one(universities, {
    fields: [commandQueues.universityId],
    references: [universities.id],
    relationName: "issued_commands",
  }),
  targetUniversity: one(universities, {
    fields: [commandQueues.targetUniversityId],
    references: [universities.id],
    relationName: "targeted_commands",
  }),
}));