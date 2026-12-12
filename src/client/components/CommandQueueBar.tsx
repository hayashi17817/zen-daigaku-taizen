import React from "react";
import { Trash2, Clock } from "lucide-react";
import { FACILITY_SPECS, FacilityType, CommandType } from "@shared/constants";

export interface QueuedCommandItem {
  id: number;
  slotOrder: number;
  commandType: CommandType;
  targetX: number | null;
  targetY: number | null;
  facilityType: FacilityType | null;
  targetUniversityId: number | null;
  paramValue: number | null;
}

interface CommandQueueBarProps {
  commands: QueuedCommandItem[];
  rivals: Array<{ id: number; name: string }>;
  onCancelSlot: (slotOrder: number) => Promise<void>;
  disabled?: boolean;
}

export function CommandQueueBar({
  commands,
  rivals,
  onCancelSlot,
  disabled,
}: CommandQueueBarProps) {
  const formatCommandLabel = (cmd: QueuedCommandItem): string => {
    switch (cmd.commandType) {
      case "build_facility": {
        const spec =
          cmd.facilityType && cmd.facilityType !== "empty"
            ? FACILITY_SPECS[cmd.facilityType]
            : null;
        return `${spec?.shortName ?? "施設"}建設 (${cmd.targetX},${cmd.targetY})`;
      }
      case "research_boost":
        return "特別研究プロジェクト";
      case "pr_campaign":
        return "全国広報キャンペーン";
      case "joint_research": {
        const target = rivals.find((r) => r.id === cmd.targetUniversityId);
        return `共同研究: ${target?.name ?? "他大学"}`;
      }
      case "headhunt": {
        const target = rivals.find((r) => r.id === cmd.targetUniversityId);
        return `教授引き抜き: ${target?.name ?? "他大学"}`;
      }
      case "policy_change":
        return `年間学費改定 → ${cmd.paramValue}万円`;
      default:
        return "予約済み作戦";
    }
  };

  return (
    <div className="pixel-card p-2.5 space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-pixel text-xs text-cyan-300 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" /> ターン予約キュー（最大3期先）
        </span>
        <span className="text-[10px] text-slate-400">
          次期は SLOT 1 を実行
        </span>
      </div>

      <div className="space-y-1.5">
        {[1, 2, 3].map((slot) => {
          const cmd = commands.find((c) => c.slotOrder === slot);
          return (
            <div
              key={slot}
              className={`flex items-center justify-between px-2.5 py-1.5 border text-xs ${
                cmd
                  ? slot === 1
                    ? "bg-cyan-950/50 border-cyan-500 text-white"
                    : "bg-slate-950 border-slate-700 text-slate-200"
                  : "bg-slate-950/40 border-slate-800/80 border-dashed text-slate-500"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`font-pixel text-[10px] px-1.5 py-0.5 ${
                    slot === 1
                      ? "bg-cyan-400 text-slate-950 font-bold"
                      : "bg-slate-800 text-slate-300"
                  }`}
                >
                  {slot === 1 ? "次期" : `${slot}期先`}
                </span>
                <span className="truncate font-medium">
                  {cmd ? formatCommandLabel(cmd) : "未予約（待機）"}
                </span>
              </div>

              {cmd && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onCancelSlot(slot)}
                  className="ml-2 p-1 text-slate-400 hover:text-rose-400 transition shrink-0"
                  title="この予約を取り消す"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}