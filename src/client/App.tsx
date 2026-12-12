import React, { useEffect, useState } from "react";
import {
  Building2,
  Swords,
  Newspaper,
  Trophy,
  FastForward,
  Coins,
  Users,
  FlaskConical,
  Sparkles,
  Sliders,
} from "lucide-react";
import { FacilityType, CommandType } from "@shared/constants";
import {
  CommandQueueBar,
  QueuedCommandItem,
} from "./components/CommandQueueBar";
import { TileActionSheet, SelectedTile } from "./components/TileActionSheet";
import { StrategyActionSheet } from "./components/StrategyActionSheet";
import { CampusGrid } from "./components/CampusGrid";
import { OnboardingMission } from "./components/OnboardingMission";

type TabKey = "campus" | "rivals" | "news" | "ranking";

interface GameState {
  world: {
    id: number;
    name: string;
    currentTurn: number;
    nextTickAt: string;
  };
  myUniversity: {
    id: number;
    name: string;
    funds: number;
    students: number;
    studentCapacity: number;
    researchPower: number;
    brandPower: number;
    annualTuition: number;
    tiles: Array<{
      id: number;
      x: number;
      y: number;
      facilityType: FacilityType;
      level: number;
    }>;
    commands: QueuedCommandItem[];
  } | null;
  rivals: Array<{
    id: number;
    name: string;
    isNpc: boolean;
    students: number;
    researchPower: number;
    brandPower: number;
    annualTuition: number;
    totalScore: number;
  }>;
  logs: Array<{
    id: number;
    turn: number;
    category: string;
    headline: string;
    detail: string;
  }>;
}

const TOKEN_KEY = "zen_daigaku_session_token";
const GUIDE_DISMISSED_KEY = "zen_daigaku_guide_dismissed";

export function App() {
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem(TOKEN_KEY)
  );
  const [guideDismissed, setGuideDismissed] = useState<boolean>(
    () => localStorage.getItem(GUIDE_DISMISSED_KEY) === "true"
  );
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("campus");
  const [univName, setUnivName] = useState("");
  const [style, setStyle] = useState<
    "public_model" | "private_tech" | "global_elite"
  >("private_tech");
  const [loading, setLoading] = useState(false);

  // ボトムシート開閉状態
  const [selectedTile, setSelectedTile] = useState<SelectedTile | null>(null);
  const [strategySheet, setStrategySheet] = useState<{
    open: boolean;
    mode: "rival" | "policy";
    targetRivalId?: number | null;
  }>({ open: false, mode: "policy" });

/*
  const fetchState = async (currentToken: string | null) => {
    const res = await fetch("/api/game/state", {
      headers: currentToken ? { "X-Session-Token": currentToken } : {},
    });
    if (res.ok) {
      const data = await res.json();
      setGameState(data);
    }
  };
*/

  const fetchState = async (sessionToken?: string | null, retryCount = 0) => {
    try {
      const headers: Record<string, string> = {};
      if (sessionToken) {
        headers["X-Session-Token"] = sessionToken;
      }

      const res = await fetch("/api/game/state", { headers });

      // ローカルのサーバー起動待ちや、Renderのスリープ復帰中は自動リトライする
      if (!res.ok) {
        if (retryCount < 12 && [500, 502, 503, 504].includes(res.status)) {
          setTimeout(() => fetchState(sessionToken, retryCount + 1), 1500);
          return;
        }
        throw new Error(`Server error: ${res.status}`);
      }

      const data = await res.json();
      setGameState(data);
      setLoading(false);
    } catch (err) {
      if (retryCount < 12) {
        setTimeout(() => fetchState(sessionToken, retryCount + 1), 1500);
        return;
      }
      console.error("Failed to fetch game state:", err);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState(token);
  }, [token]);

  // 初見ガイドを閉じる
  const handleDismissGuide = () => {
    localStorage.setItem(GUIDE_DISMISSED_KEY, "true");
    setGuideDismissed(true);
  };

  // 新規開学ハンドラ
  const handleCreateUniversity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!univName.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/game/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ universityName: univName, style }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem(TOKEN_KEY, data.sessionToken);
        setToken(data.sessionToken);
      } else {
        alert(data.error ?? "エラーが発生しました");
      }
    } finally {
      setLoading(false);
    }
  };

  // コマンド予約API呼び出し
  const handleQueueCommand = async (payload: {
    slotOrder: number;
    commandType: CommandType;
    targetX?: number | null;
    targetY?: number | null;
    facilityType?: Exclude<FacilityType, "empty"> | null;
    targetUniversityId?: number | null;
    paramValue?: number | null;
  }) => {
    if (!token) return;
    const res = await fetch("/api/game/commands", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Session-Token": token,
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await fetchState(token);
    } else {
      const err = await res.json();
      alert(err.error ?? "予約に失敗しました");
    }
  };

  // 予約キャンセルAPI呼び出し
  const handleCancelSlot = async (slotOrder: number) => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/game/commands/${slotOrder}`, {
        method: "DELETE",
        headers: { "X-Session-Token": token },
      });
      if (res.ok) {
        await fetchState(token);
      }
    } finally {
      setLoading(false);
    }
  };

  // 審査員・テスト用：1ターン即進行
  const handleDemoTick = async () => {
    setLoading(true);
    try {
      await fetch("/api/game/demo-tick", { method: "POST" });
      await fetchState(token);
    } finally {
      setLoading(false);
    }
  };

  // 未設立時はモバイルファーストのオンボーディング画面を表示
  if (gameState && !gameState.myUniversity) {
    return (
      <div className="min-h-dvh bg-slate-950 flex justify-center">
        <main className="w-full max-w-[440px] min-h-dvh bg-slate-900 border-x border-slate-800 p-5 flex flex-col justify-center">
          <div className="pixel-card-cyan p-5 space-y-5">
            <div>
              <span className="inline-block px-2 py-0.5 text-xs font-pixel bg-cyan-950 text-cyan-300 border border-cyan-500 mb-2">
                SIMULATION × HAKONIWA
              </span>
              <h1 className="text-3xl font-pixel text-white tracking-wider">
                全大学大全
              </h1>
              <p className="text-xs text-slate-400 mt-1">
                ライバル校と受験生・研究者を奪い合う非同期ターン制大学経営ゲーム
              </p>
            </div>

            <form onSubmit={handleCreateUniversity} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  設立する大学名（2〜16文字）
                </label>
                <input
                  type="text"
                  required
                  maxLength={16}
                  placeholder="例：ネオ掛川デジタル大学"
                  value={univName}
                  onChange={(e) => setUnivName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-950 border-2 border-slate-700 focus:border-cyan-400 outline-none text-sm text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-300">
                  建学の理念・経営モデル
                </label>
                {[
                  {
                    id: "public_model",
                    title: "公立イノベーション型",
                    desc: "資金4.5億円 / 年間学費55万円（受験生人気◎）",
                  },
                  {
                    id: "private_tech",
                    title: "先端テック私立型",
                    desc: "資金5.5億円 / 年間学費105万円（研究力スタートダッシュ）",
                  },
                  {
                    id: "global_elite",
                    title: "グローバル難関私大型",
                    desc: "資金6.5億円 / 年間学費140万円（高資金・高ブランド）",
                  },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setStyle(preset.id as any)}
                    className={`w-full text-left p-3 border-2 transition ${
                      style === preset.id
                        ? "border-cyan-400 bg-cyan-950/40"
                        : "border-slate-800 bg-slate-950/60"
                    }`}
                  >
                    <div className="font-pixel text-sm text-cyan-300">
                      {preset.title}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {preset.desc}
                    </div>
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-cyan-400 text-slate-950 font-pixel text-base font-bold pixel-btn"
              >
                {loading ? "認可申請中..." : "▶ この内容で開学する"}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const univ = gameState?.myUniversity;
  const occupiedSlots = univ ? univ.commands.map((c) => c.slotOrder) : [];

  return (
    <div className="min-h-dvh bg-slate-950 flex justify-center">
      {/* スマホ縦画面基準のメインコンテナ */}
      <div className="w-full max-w-[440px] min-h-dvh bg-slate-900 border-x border-slate-800 flex flex-col pb-16">
        {/* 上部固定HUD：ターン表示＆経営4指標 */}
        <header className="sticky top-0 z-20 bg-slate-950/95 backdrop-blur border-b-2 border-slate-800 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-pixel text-cyan-400">
                TURN {gameState?.world.currentTurn ?? 1} / 第
                {(((gameState?.world.currentTurn ?? 1) - 1) % 4) + 1}四半期
              </div>
              <h1 className="font-pixel text-base text-white truncate max-w-[230px]">
                {univ?.name ?? "読込中..."}
              </h1>
            </div>

            <button
              onClick={handleDemoTick}
              disabled={loading}
              className="px-2.5 py-1.5 bg-amber-400 text-slate-950 font-pixel text-xs font-bold flex items-center gap-1 pixel-btn"
              title="審査・テスト用に即座に1ターン進めます"
            >
              <FastForward className="w-3.5 h-3.5" />
              1期進める
            </button>
          </div>

          {/* 4コアパラメータバー */}
          {univ && (
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="bg-slate-900 border border-slate-800 p-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] text-emerald-400">
                  <Coins className="w-3 h-3" /> 資金
                </div>
                <div className="font-pixel text-xs text-white mt-0.5">
                  {(univ.funds / 10000).toFixed(2)}億
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] text-sky-400">
                  <Users className="w-3 h-3" /> 学生
                </div>
                <div className="font-pixel text-xs text-white mt-0.5">
                  {univ.students}/{univ.studentCapacity}
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] text-purple-400">
                  <FlaskConical className="w-3 h-3" /> 研究
                </div>
                <div className="font-pixel text-xs text-white mt-0.5">
                  {univ.researchPower}pt
                </div>
              </div>
              <div className="bg-slate-900 border border-slate-800 p-1.5">
                <div className="flex items-center justify-center gap-1 text-[10px] text-amber-400">
                  <Sparkles className="w-3 h-3" /> 評判
                </div>
                <div className="font-pixel text-xs text-white mt-0.5">
                  {univ.brandPower}pt
                </div>
              </div>
            </div>
          )}
        </header>

        {/* メインコンテンツ領域（タブ切替） */}
        <main className="flex-1 p-3 space-y-3 overflow-y-auto">
          {/* 初見3ステップガイド（未完了または未閉鎖時のみ表示） */}
          {univ && !guideDismissed && (
            <OnboardingMission
              hasBuiltOrQueuedFacility={
                univ.tiles.filter((t) => t.facilityType !== "empty").length >
                  1 ||
                univ.commands.some((c) => c.commandType === "build_facility")
              }
              hasInteractedWithRival={univ.commands.some(
                (c) =>
                  c.commandType === "headhunt" ||
                  c.commandType === "joint_research"
              )}
              hasAdvancedTurn={(gameState?.world.currentTurn ?? 1) >= 2}
              onDismiss={handleDismissGuide}
            />
          )}

          {/* 予約コマンドキュー管理バー（常設） */}
          {univ && gameState && (
            <CommandQueueBar
              commands={univ.commands}
              rivals={gameState.rivals}
              onCancelSlot={handleCancelSlot}
              disabled={loading}
            />
          )}

          {activeTab === "campus" && univ && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-sm text-cyan-300">
                  ■ キャンパス箱庭マップ (6×6)
                </h2>
                <span className="text-[11px] text-slate-400">
                  年間学費: {univ.annualTuition}万円
                </span>
              </div>

              {/* 6x6 ドット絵SVG箱庭グリッド */}
              <CampusGrid
                tiles={univ.tiles}
                commands={univ.commands}
                onSelectTile={(tile) =>
                  setSelectedTile({
                    x: tile.x,
                    y: tile.y,
                    facilityType: tile.facilityType,
                    level: tile.level,
                  })
                }
              />

              {/* 学内戦略・広報・学費改定シートを開くボタン */}
              <button
                type="button"
                onClick={() =>
                  setStrategySheet({ open: true, mode: "policy" })
                }
                className="w-full py-2.5 px-3 bg-slate-950 border-2 border-amber-400/80 text-amber-300 font-pixel text-xs flex items-center justify-center gap-2 pixel-btn"
              >
                <Sliders className="w-4 h-4" />
                学内戦略・広報・学費改定を予約する
              </button>
            </section>
          )}

          {activeTab === "rivals" && gameState && (
            <section className="space-y-2.5">
              <h2 className="font-pixel text-sm text-rose-400">
                ■ 競合大学一覧（引き抜き・共同研究）
              </h2>
              {gameState.rivals
                .filter((r) => r.id !== univ?.id)
                .map((rival) => (
                  <div key={rival.id} className="pixel-card p-3 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="font-pixel text-sm text-white">
                        {rival.name}
                      </span>
                      <span className="text-xs font-pixel text-amber-300">
                        学費 {rival.annualTuition}万/年
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 flex gap-3">
                      <span>学生 {rival.students}名</span>
                      <span>研究 {rival.researchPower}pt</span>
                      <span>評判 {rival.brandPower}pt</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setStrategySheet({
                          open: true,
                          mode: "rival",
                          targetRivalId: rival.id,
                        })
                      }
                      className="w-full py-2 bg-rose-950/70 border border-rose-500 text-rose-300 font-pixel text-xs flex items-center justify-center gap-1.5 hover:bg-rose-900/60"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      教授引き抜き・共同研究を仕掛ける
                    </button>
                  </div>
                ))}
            </section>
          )}

          {activeTab === "news" && gameState && (
            <section className="space-y-2">
              <h2 className="font-pixel text-sm text-amber-300">
                ■ 大学業界ニュースタイムライン
              </h2>
              {gameState.logs.map((log) => (
                <div key={log.id} className="pixel-card p-2.5 space-y-1">
                  <div className="text-[10px] font-pixel text-cyan-400">
                    TURN {log.turn}
                  </div>
                  <div className="text-xs font-bold text-white">
                    {log.headline}
                  </div>
                  <div className="text-[11px] text-slate-400">{log.detail}</div>
                </div>
              ))}
            </section>
          )}

          {activeTab === "ranking" && gameState && (
            <section className="space-y-2">
              <h2 className="font-pixel text-sm text-emerald-300">
                ■ 全国大学総合ランキング
              </h2>
              {gameState.rivals.map((r, idx) => (
                <div
                  key={r.id}
                  className={`pixel-card p-3 flex items-center justify-between ${
                    r.id === univ?.id ? "border-cyan-400" : ""
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-pixel text-base text-amber-400 w-5">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-pixel text-sm text-white">
                        {r.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        学生 {r.students}名 / 研究 {r.researchPower}pt
                      </div>
                    </div>
                  </div>
                  <div className="font-pixel text-sm text-cyan-300">
                    {r.totalScore.toLocaleString()} pt
                  </div>
                </div>
              ))}
            </section>
          )}
        </main>

        {/* 下部固定ナビゲーションバー（親指操作最適化） */}
        <nav className="fixed bottom-0 w-full max-w-[440px] bg-slate-950 border-t-2 border-slate-800 grid grid-cols-4">
          {[
            { key: "campus", label: "キャンパス", icon: Building2 },
            { key: "rivals", label: "対決・交渉", icon: Swords },
            { key: "news", label: "ニュース", icon: Newspaper },
            { key: "ranking", label: "ランキング", icon: Trophy },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as TabKey)}
              className={`py-2.5 flex flex-col items-center gap-1 text-[10px] font-pixel transition ${
                activeTab === key
                  ? "text-cyan-400 bg-cyan-950/30"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>

        {/* タイル施設建設・増築ボトムシート */}
        {univ && (
          <TileActionSheet
            tile={selectedTile}
            currentFunds={univ.funds}
            occupiedSlots={occupiedSlots}
            onClose={() => setSelectedTile(null)}
            onSubmitCommand={handleQueueCommand}
          />
        )}

        {/* 引き抜き対決・学費改定ボトムシート */}
        {univ && gameState && (
          <StrategyActionSheet
            isOpen={strategySheet.open}
            initialMode={strategySheet.mode}
            initialTargetRivalId={strategySheet.targetRivalId}
            myUniv={univ}
            rivals={gameState.rivals}
            occupiedSlots={occupiedSlots}
            onClose={() =>
              setStrategySheet((prev) => ({ ...prev, open: false }))
            }
            onSubmitCommand={handleQueueCommand}
          />
        )}
      </div>
    </div>
  );
}