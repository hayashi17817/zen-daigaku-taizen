import React from "react";
import { FACILITY_SPECS, FacilityType } from "@shared/constants";
import { FacilityPixelIcon } from "./FacilityPixelIcon";
import { QueuedCommandItem } from "./CommandQueueBar";

export interface CampusTileItem {
  id: number;
  x: number;
  y: number;
  facilityType: FacilityType;
  level: number;
}

interface CampusGridProps {
  tiles: CampusTileItem[];
  commands: QueuedCommandItem[];
  onSelectTile: (tile: CampusTileItem) => void;
}

export function CampusGrid({
  tiles,
  commands,
  onSelectTile,
}: CampusGridProps) {
  // 座標ごとに予約済みスロット番号をマッピング
  const reservedMap = new Map<string, number>();
  for (const cmd of commands) {
    if (
      cmd.commandType === "build_facility" &&
      cmd.targetX !== null &&
      cmd.targetY !== null
    ) {
      reservedMap.set(`${cmd.targetX},${cmd.targetY}`, cmd.slotOrder);
    }
  }

  return (
    <div className="relative p-2 bg-slate-950 border-2 border-slate-800 shadow-[inset_0_0_24px_rgba(2,6,23,0.95)]">
      {/* キャンパスの背景グリッド線装飾 */}
      <div className="grid grid-cols-6 gap-1.5">
        {tiles.map((tile) => {
          const isEmpty = tile.facilityType === "empty";
          const spec = !isEmpty ? FACILITY_SPECS[tile.facilityType] : null;
          const reservedSlot = reservedMap.get(`${tile.x},${tile.y}`);

          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelectTile(tile)}
              className={`group relative aspect-square flex flex-col items-center justify-between p-1 border transition-all active:scale-95 ${
                reservedSlot
                  ? "bg-amber-950/40 border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.3)]"
                  : isEmpty
                  ? "bg-slate-900/70 border-slate-800/90 hover:border-emerald-400/70"
                  : "bg-slate-900 border-cyan-500/60 hover:border-cyan-300 shadow-[0_2px_0_#083344]"
              }`}
              title={
                isEmpty
                  ? `空き地 (${tile.x}, ${tile.y})`
                  : `${spec?.name} Lv.${tile.level}`
              }
            >
              {/* 左上座標（極小ドット表記） */}
              <div className="w-full flex items-center justify-between leading-none">
                <span className="text-[7px] font-pixel text-slate-600 group-hover:text-slate-400">
                  {tile.x},{tile.y}
                </span>
                {reservedSlot && (
                  <span className="px-1 bg-amber-400 text-slate-950 font-pixel text-[7px] font-bold">
                    予{reservedSlot}
                  </span>
                )}
              </div>

              {/* 中央：ネオ・レトロSVGアイコン */}
              <FacilityPixelIcon
                facilityType={tile.facilityType}
                level={tile.level}
                className="w-7 h-7 sm:w-8 sm:h-8 my-auto"
              />

              {/* 下部ラベル */}
              <div className="w-full text-center leading-none truncate">
                {isEmpty ? (
                  <span className="text-[8px] font-pixel text-emerald-500/70 group-hover:text-emerald-300">
                    空き地
                  </span>
                ) : (
                  <span className="text-[8px] font-pixel text-cyan-200">
                    {spec?.shortName}
                    <span className="text-amber-300 ml-0.5">L{tile.level}</span>
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}