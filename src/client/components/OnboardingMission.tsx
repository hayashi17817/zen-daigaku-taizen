import React from "react";
import { CheckCircle2, Circle, X, Sparkles } from "lucide-react";

interface OnboardingMissionProps {
  hasBuiltOrQueuedFacility: boolean; // 施設建設または予約済みか
  hasInteractedWithRival: boolean;   // 他大学へのコマンド予約済みか
  hasAdvancedTurn: boolean;          // ターンが2以上進んだか
  onDismiss: () => void;
}

export function OnboardingMission({
  hasBuiltOrQueuedFacility,
  hasInteractedWithRival,
  hasAdvancedTurn,
  onDismiss,
}: OnboardingMissionProps) {
  const steps = [
    {
      done: hasBuiltOrQueuedFacility,
      label: "6×6マップの「空き地」をタップして施設建設を予約",
    },
    {
      done: hasInteractedWithRival,
      label: "下部「対決・交渉」からライバル校へ引き抜き/連携を予約",
    },
    {
      done: hasAdvancedTurn,
      label: "右上の「1期進める」を押してターン経過とニュースを確認",
    },
  ];

  const allDone = steps.every((s) => s.done);

  return (
    <div className="pixel-card-cyan p-3 space-y-2 relative">
      <div className="flex items-center justify-between">
        <span className="font-pixel text-xs text-cyan-300 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          {allDone ? "開学ミッション達成！" : "はじめての大学経営ガイド"}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-white p-0.5"
          aria-label="ガイドを閉じる"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {allDone ? (
        <div className="text-xs text-emerald-300 font-medium">
          基本操作はマスターしました！予約した作戦は定期ターン更新（または「1期進める」）で実行されます。
        </div>
      ) : (
        <ul className="space-y-1.5">
          {steps.map((step, i) => (
            <li
              key={i}
              className={`flex items-start gap-1.5 text-[11px] ${
                step.done ? "text-slate-500 line-through" : "text-slate-200"
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              )}
              <span>{step.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}