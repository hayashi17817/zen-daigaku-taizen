import React, { useState, useEffect } from "react";
import { BottomSheet } from "./BottomSheet";
import { SlotSelector } from "./SlotSelector";
import {
  COMMAND_COSTS,
  CommandType,
  calcHeadhuntSuccessRate,
} from "@shared/constants";
import { Swords, Handshake, FlaskConical, Megaphone, Sliders } from "lucide-react";

export interface RivalSummary {
  id: number;
  name: string;
  researchPower: number;
  brandPower: number;
  annualTuition: number;
  students: number;
}

interface StrategyActionSheetProps {
  isOpen: boolean;
  initialMode: "rival" | "policy";
  initialTargetRivalId?: number | null;
  myUniv: {
    id: number;
    funds: number;
    researchPower: number;
    brandPower: number;
    annualTuition: number;
  };
  rivals: RivalSummary[];
  occupiedSlots: number[];
  onClose: () => void;
  onSubmitCommand: (payload: {
    slotOrder: number;
    commandType: CommandType;
    targetUniversityId?: number | null;
    paramValue?: number | null;
  }) => Promise<void>;
}

export function StrategyActionSheet({
  isOpen,
  initialMode,
  initialTargetRivalId,
  myUniv,
  rivals,
  occupiedSlots,
  onClose,
  onSubmitCommand,
}: StrategyActionSheetProps) {
  const otherRivals = rivals.filter((r) => r.id !== myUniv.id);
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [targetRivalId, setTargetRivalId] = useState<number>(
    initialTargetRivalId ?? otherRivals[0]?.id ?? 0
  );
  const [tuitionDraft, setTuitionDraft] = useState<number>(myUniv.annualTuition);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const firstEmpty = [1, 2, 3].find((s) => !occupiedSlots.includes(s)) ?? 1;
      setSelectedSlot(firstEmpty);
      if (initialTargetRivalId) {
        setTargetRivalId(initialTargetRivalId);
      } else if (otherRivals.length > 0 && !targetRivalId) {
        setTargetRivalId(otherRivals[0].id);
      }
      setTuitionDraft(myUniv.annualTuition);
    }
  }, [isOpen, initialTargetRivalId, occupiedSlots, myUniv.annualTuition]);

  const targetRival = otherRivals.find((r) => r.id === targetRivalId);
  const headhuntRate = targetRival
    ? calcHeadhuntSuccessRate(myUniv, targetRival)
    : 50;

  const execute = async (
    commandType: CommandType,
    extra?: { targetUniversityId?: number; paramValue?: number }
  ) => {
    setSubmitting(true);
    try {
      await onSubmitCommand({
        slotOrder: selectedSlot,
        commandType,
        targetUniversityId: extra?.targetUniversityId ?? null,
        paramValue: extra?.paramValue ?? null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={
        initialMode === "rival"
          ? "他大学への工作・連携オペレーション"
          : "学内戦略・学費改定コマンド"
      }
      subtitle={`保有資金: ${(myUniv.funds / 10000).toFixed(2)}億円（${myUniv.funds.toLocaleString()}万円）`}
      accentColor={initialMode === "rival" ? "rose" : "amber"}
    >
      <SlotSelector
        selectedSlot={selectedSlot}
        onChangeSlot={setSelectedSlot}
        occupiedSlots={occupiedSlots}
      />

      {initialMode === "rival" ? (
        <div className="space-y-4">
          {/* ターゲット大学セレクター */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-300">
              対象ライバル大学を選択
            </label>
            <select
              value={targetRivalId}
              onChange={(e) => setTargetRivalId(Number(e.target.value))}
              className="w-full p-2.5 bg-slate-950 border-2 border-slate-700 text-sm text-white font-pixel outline-none focus:border-rose-400"
            >
              {otherRivals.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}（研究{r.researchPower} / 評判{r.brandPower}）
                </option>
              ))}
            </select>
          </div>

          {targetRival && (
            <>
              {/* コマンド1: スター教授の引き抜き交渉（直接対決） */}
              <div className="pixel-card border-rose-500/70 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-sm text-rose-400 flex items-center gap-1.5">
                    <Swords className="w-4 h-4" /> スター教授の引き抜き交渉
                  </span>
                  <span className="font-pixel text-xs text-amber-300">
                    {COMMAND_COSTS.headhunt.toLocaleString()}万円
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {targetRival.name}の看板研究者をヘッドハンティングします。成功すると相手の研究力・評判を奪い自大学へ吸収。失敗すると炎上し自校の評判が低下します。
                </p>

                {/* 勝率メーター */}
                <div className="bg-slate-950 p-2 border border-slate-800 space-y-1">
                  <div className="flex justify-between text-[11px] font-pixel">
                    <span className="text-slate-400">予想交渉成功率</span>
                    <span
                      className={
                        headhuntRate >= 55
                          ? "text-emerald-400"
                          : headhuntRate >= 40
                          ? "text-amber-300"
                          : "text-rose-400"
                      }
                    >
                      {headhuntRate}%
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-rose-500 transition-all"
                      style={{ width: `${headhuntRate}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    submitting || myUniv.funds < COMMAND_COSTS.headhunt
                  }
                  onClick={() =>
                    execute("headhunt", { targetUniversityId: targetRival.id })
                  }
                  className="w-full py-2.5 bg-rose-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-pixel text-xs font-bold pixel-btn"
                >
                  ▶ 引き抜き工作を予約する
                </button>
              </div>

              {/* コマンド2: 共同研究コンソーシアム */}
              <div className="pixel-card p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-pixel text-sm text-cyan-300 flex items-center gap-1.5">
                    <Handshake className="w-4 h-4" /> 共同研究コンソーシアム締結
                  </span>
                  <span className="font-pixel text-xs text-amber-300">
                    {COMMAND_COSTS.joint_research.toLocaleString()}万円
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  相手の研究所と提携し、確実に研究力+22ptを獲得（相手にも+14pt）。リスクなしで研究力を伸ばせます。
                </p>
                <button
                  type="button"
                  disabled={
                    submitting || myUniv.funds < COMMAND_COSTS.joint_research
                  }
                  onClick={() =>
                    execute("joint_research", {
                      targetUniversityId: targetRival.id,
                    })
                  }
                  className="w-full py-2.5 bg-cyan-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-pixel text-xs font-bold pixel-btn"
                >
                  ▶ 共同研究を予約する
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* 特別研究プロジェクト */}
          <div className="pixel-card p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-pixel text-sm text-purple-300 flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4" /> 特別研究プロジェクト推進
              </span>
              <span className="font-pixel text-xs text-amber-300">
                {COMMAND_COSTS.research_boost.toLocaleString()}万円
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              学内研究チームに大型予算を投下し、研究力を一気に +25〜40pt 引き上げます。
            </p>
            <button
              type="button"
              disabled={
                submitting || myUniv.funds < COMMAND_COSTS.research_boost
              }
              onClick={() => execute("research_boost")}
              className="w-full py-2.5 bg-purple-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-pixel text-xs font-bold pixel-btn"
            >
              ▶ 研究投資を予約する
            </button>
          </div>

          {/* 全国広報キャンペーン */}
          <div className="pixel-card p-3 space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-pixel text-sm text-amber-300 flex items-center gap-1.5">
                <Megaphone className="w-4 h-4" /> 全国Web広告＆オープンキャンパス
              </span>
              <span className="font-pixel text-xs text-amber-300">
                {COMMAND_COSTS.pr_campaign.toLocaleString()}万円
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              ブランド力 +15〜25pt に加え、発動ターンの志願者吸引力を1.35倍にブーストして受験生を奪い取ります。
            </p>
            <button
              type="button"
              disabled={submitting || myUniv.funds < COMMAND_COSTS.pr_campaign}
              onClick={() => execute("pr_campaign")}
              className="w-full py-2.5 bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-pixel text-xs font-bold pixel-btn"
            >
              ▶ 広報キャンペーンを予約する
            </button>
          </div>

          {/* 年間学費改定スライダー（50万〜150万円） */}
          <div className="pixel-card p-3 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="font-pixel text-sm text-emerald-300 flex items-center gap-1.5">
                <Sliders className="w-4 h-4" /> 年間授業料の改定
              </span>
              <span className="font-pixel text-xs text-amber-300">
                事務費 {COMMAND_COSTS.policy_change}万円
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              値下げすると受験生が殺到し、値上げすると四半期ごとの学費収入が増えます。
            </p>

            <div className="bg-slate-950 p-2.5 border border-slate-800 space-y-2">
              <div className="flex justify-between items-baseline">
                <span className="text-xs text-slate-400">改定後の年間学費</span>
                <span className="font-pixel text-base text-emerald-300">
                  {tuitionDraft}万円 / 年
                  <span className="text-[10px] text-slate-400 ml-1">
                    (四半期 {(tuitionDraft / 4).toFixed(1)}万)
                  </span>
                </span>
              </div>
              <input
                type="range"
                min={50}
                max={150}
                step={5}
                value={tuitionDraft}
                onChange={(e) => setTuitionDraft(Number(e.target.value))}
                className="w-full accent-emerald-400"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-pixel">
                <span>50万(国立水準・人気◎)</span>
                <span>100万(標準)</span>
                <span>150万(高収益)</span>
              </div>
            </div>

            <button
              type="button"
              disabled={
                submitting || myUniv.funds < COMMAND_COSTS.policy_change
              }
              onClick={() =>
                execute("policy_change", { paramValue: tuitionDraft })
              }
              className="w-full py-2.5 bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-pixel text-xs font-bold pixel-btn"
            >
              ▶ 年間学費を {tuitionDraft}万円 に改定予約
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}