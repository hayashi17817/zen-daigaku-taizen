import React from "react";

interface SlotSelectorProps {
  selectedSlot: number;
  onChangeSlot: (slot: number) => void;
  occupiedSlots: number[];
}

export function SlotSelector({
  selectedSlot,
  onChangeSlot,
  occupiedSlots,
}: SlotSelectorProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[11px]">
        <span className="font-bold text-slate-300">予約スロット指定</span>
        <span className="text-slate-400">
          {occupiedSlots.includes(selectedSlot)
            ? "※既存の予約を上書きします"
            : "空きスロットにセット"}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((slot) => {
          const isOccupied = occupiedSlots.includes(slot);
          const isSelected = selectedSlot === slot;
          return (
            <button
              key={slot}
              type="button"
              onClick={() => onChangeSlot(slot)}
              className={`py-2 px-2 border-2 text-center font-pixel text-xs transition ${
                isSelected
                  ? "border-cyan-400 bg-cyan-950/70 text-cyan-200"
                  : "border-slate-800 bg-slate-950 text-slate-400"
              }`}
            >
              <div>{slot === 1 ? "SLOT 1 (次期)" : `SLOT ${slot}`}</div>
              <div className="text-[9px] mt-0.5">
                {isOccupied ? "予約済(上書)" : "空き"}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}