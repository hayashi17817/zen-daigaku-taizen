import React, { useState, useEffect } from "react";
import { BottomSheet } from "./BottomSheet";
import { SlotSelector } from "./SlotSelector";
import { FacilityPixelIcon } from "./FacilityPixelIcon";
import {
  FACILITY_SPECS,
  FacilityType,
  CommandType,
} from "@shared/constants";
import { ArrowUpCircle } from "lucide-react";

export interface SelectedTile {
  x: number;
  y: number;
  facilityType: FacilityType;
  level: number;
}

interface TileActionSheetProps {
  tile: SelectedTile | null;
  currentFunds: number; // 万円
  occupiedSlots: number[];
  onClose: () => void;
  onSubmitCommand: (payload: {
    slotOrder: number;
    commandType: CommandType;
    targetX: number;
    targetY: number;
    facilityType: Exclude<FacilityType, "empty">;
  }) => Promise<void>;
}

export function TileActionSheet({
  tile,
  currentFunds,
  occupiedSlots,
  onClose,
  onSubmitCommand,
}: TileActionSheetProps) {
  const [selectedSlot, setSelectedSlot] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  // 開いた瞬間に最初の空きスロットを自動選択
  useEffect(() => {
    if (tile) {
      const firstEmpty = [1, 2, 3].find((s) => !occupiedSlots.includes(s)) ?? 1;
      setSelectedSlot(firstEmpty);
    }
  }, [tile, occupiedSlots]);

  if (!tile) return null;

  const isEmpty = tile.facilityType === "empty";
  const existingSpec = !isEmpty ? FACILITY_SPECS[tile.facilityType] : null;
  const upgradeCost = existingSpec
    ? Math.round(existingSpec.buildCost * (1 + tile.level * 0.5))
    : 0;

  const handleSelectFacility = async (
    facilityType: Exclude<FacilityType, "empty">
  ) => {
    setSubmitting(true);
    try {
      await onSubmitCommand({
        slotOrder: selectedSlot,
        commandType: "build_facility",
        targetX: tile.x,
        targetY: tile.y,
        facilityType,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheet
      isOpen={Boolean(tile)}
      onClose={onClose}
      title={
        isEmpty
          ? `区画 (${tile.x}, ${tile.y}) に施設を新設`
          : `${existingSpec?.name} Lv.${tile.level} (${tile.x}, ${tile.y})`
      }
      subtitle={`現在の保有資金: ${(currentFunds / 10000).toFixed(2)}億円（${currentFunds.toLocaleString()}万円）`}
      accentColor="cyan"
    >
      <SlotSelector
        selectedSlot={selectedSlot}
        onChangeSlot={setSelectedSlot}
        occupiedSlots={occupiedSlots}
      />

      {!isEmpty && existingSpec && tile.facilityType !== "empty" ? (
        <div className="space-y-3">
          <div className="pixel-card p-3 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-950 border border-cyan-500/40 shrink-0">
                <FacilityPixelIcon
                  facilityType={tile.facilityType}
                  level={tile.level}
                  className="w-11 h-11"
                />
              </div>
              <div className="text-xs text-slate-300 leading-relaxed">
                {existingSpec.description}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1 text-[11px] bg-slate-950 p-2 border border-slate-800">
              <div>
                <span className="text-slate-400 block text-[9px]">定員効果</span>
                <span className="font-pixel text-sky-300">
                  +{Math.round(existingSpec.capacityBonus * (1 + (tile.level - 1) * 0.4))}人
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px]">研究/期</span>
                <span className="font-pixel text-purple-300">
                  +{Math.round(existingSpec.researchBonus * (1 + (tile.level - 1) * 0.4))}pt
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[9px]">維持費/期</span>
                <span className="font-pixel text-rose-300">
                  -{Math.round(existingSpec.maintenance * (1 + (tile.level - 1) * 0.4)).toLocaleString()}万
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting || currentFunds < upgradeCost}
            onClick={() =>
              handleSelectFacility(
                tile.facilityType as Exclude<FacilityType, "empty">
              )
            }
            className="w-full py-3 px-4 bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-pixel text-sm font-bold flex items-center justify-between pixel-btn"
          >
            <span className="flex items-center gap-1.5">
              <ArrowUpCircle className="w-4 h-4" />
              Lv.{tile.level + 1} へ増築予約
            </span>
            <span>{upgradeCost.toLocaleString()}万円</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-slate-300">
            建設する施設を選択
          </div>
          {(
            Object.entries(FACILITY_SPECS) as Array<
              [Exclude<FacilityType, "empty">, (typeof FACILITY_SPECS)["ai_lab"]]
            >
          ).map(([key, spec]) => {
            const canAfford = currentFunds >= spec.buildCost;
            return (
              <button
                key={key}
                type="button"
                disabled={submitting || !canAfford}
                onClick={() => handleSelectFacility(key)}
                className={`w-full text-left p-3 border-2 transition ${
                  canAfford
                    ? "bg-slate-950 border-slate-700 hover:border-cyan-400"
                    : "bg-slate-950/40 border-slate-900 opacity-50"
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* ドット絵施設アイコン */}
                  <div className="p-1.5 bg-slate-900 border border-slate-800 shrink-0 mt-0.5">
                    <FacilityPixelIcon
                      facilityType={key}
                      level={1}
                      className="w-10 h-10"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-sm text-cyan-300 truncate">
                        {spec.name}
                      </span>
                      <span
                        className={`font-pixel text-xs shrink-0 ${
                          canAfford ? "text-amber-300" : "text-rose-400"
                        }`}
                      >
                        {spec.buildCost.toLocaleString()}万円
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {spec.description}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-pixel mt-2.5 pt-1.5 border-t border-slate-800/80">
                  <span className="text-sky-300">定員+{spec.capacityBonus}</span>
                  <span className="text-purple-300">
                    研究+{spec.researchBonus}/期
                  </span>
                  <span className="text-amber-300">
                    評判+{spec.brandBonus}/期
                  </span>
                  <span className="text-slate-400">
                    維持費 {spec.maintenance.toLocaleString()}万/期
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
}