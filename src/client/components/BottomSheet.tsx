import React, { useEffect } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  accentColor?: "cyan" | "rose" | "amber";
  children: React.ReactNode;
}

export function BottomSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  accentColor = "cyan",
  children,
}: BottomSheetProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const borderClass =
    accentColor === "rose"
      ? "border-rose-500"
      : accentColor === "amber"
      ? "border-amber-400"
      : "border-cyan-400";

  const titleClass =
    accentColor === "rose"
      ? "text-rose-400"
      : accentColor === "amber"
      ? "text-amber-300"
      : "text-cyan-300";

  return (
    <div className="fixed inset-0 z-50 flex justify-center items-end">
      {/* 暗転バックドロップ */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-[2px] transition-opacity"
      />

      {/* ボトムシート本体 */}
      <div
        className={`relative z-10 w-full max-w-[440px] max-h-[85dvh] bg-slate-900 border-t-2 border-x-2 ${borderClass} shadow-2xl flex flex-col animate-sheet-up`}
      >
        {/* ドラッグハンドル風インジケーター */}
        <div className="w-full flex justify-center pt-2 pb-1">
          <div className="w-10 h-1 bg-slate-700 rounded-full" />
        </div>

        {/* ヘッダー */}
        <div className="px-4 pb-3 border-b border-slate-800 flex items-start justify-between gap-2">
          <div>
            <h3 className={`font-pixel text-base font-bold ${titleClass}`}>
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white bg-slate-950 border border-slate-700"
            aria-label="閉じる"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* スクロール可能なコンテンツ領域 */}
        <div className="p-4 overflow-y-auto space-y-4 pb-8">{children}</div>
      </div>
    </div>
  );
}