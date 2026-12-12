import React from "react";
import { FacilityType } from "@shared/constants";

interface FacilityPixelIconProps {
  facilityType: FacilityType;
  level?: number;
  className?: string;
}

/**
 * 16x16 ピクセルグリッドベースのネオ・レトロ施設アイコン
 */
export function FacilityPixelIcon({
  facilityType,
  level = 1,
  className = "w-9 h-9",
}: FacilityPixelIconProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* 共通：接地シャドウ（アイソメトリックな立体感） */}
      {facilityType !== "empty" && (
        <rect x="2" y="14" width="12" height="1" fill="#020617" opacity="0.85" />
      )}

      {/* ===================================================================
          0. 空き地（ネオングリッド開発予定区画）
         =================================================================== */}
      {facilityType === "empty" && (
        <g>
          {/* 区画コーナーマーカー */}
          <rect x="2" y="2" width="2" height="1" fill="#10b981" opacity="0.45" />
          <rect x="2" y="3" width="1" height="1" fill="#10b981" opacity="0.45" />
          <rect x="12" y="2" width="2" height="1" fill="#10b981" opacity="0.45" />
          <rect x="13" y="3" width="1" height="1" fill="#10b981" opacity="0.45" />
          <rect x="2" y="13" width="2" height="1" fill="#10b981" opacity="0.45" />
          <rect x="2" y="12" width="1" height="1" fill="#10b981" opacity="0.45" />
          <rect x="12" y="13" width="2" height="1" fill="#10b981" opacity="0.45" />
          <rect x="13" y="12" width="1" height="1" fill="#10b981" opacity="0.45" />

          {/* 中央ホログラム十字 */}
          <rect x="7" y="6" width="2" height="4" fill="#34d399" opacity="0.65" />
          <rect x="6" y="7" width="4" height="2" fill="#34d399" opacity="0.65" />
        </g>
      )}

      {/* ===================================================================
          1. 大学本館（クラシック赤レンガ時計台 × シアンネオンクロック）
         =================================================================== */}
      {facilityType === "main_hall" && (
        <g>
          {/* 時計塔尖塔 */}
          <rect x="7" y="1" width="2" height="1" fill="#22d3ee" />
          <rect x="6" y="2" width="4" height="1" fill="#cbd5e1" />
          {/* 時計塔本体 */}
          <rect x="5" y="3" width="6" height="11" fill="#b91c1c" />
          <rect x="6" y="3" width="4" height="11" fill="#dc2626" />
          {/* 左右翼棟 */}
          <rect x="2" y="7" width="3" height="7" fill="#991b1b" />
          <rect x="11" y="7" width="3" height="7" fill="#991b1b" />
          {/* 石造り屋根ライン */}
          <rect x="2" y="6" width="3" height="1" fill="#e2e8f0" />
          <rect x="11" y="6" width="3" height="1" fill="#e2e8f0" />
          {/* ネオン時計盤 */}
          <rect x="7" y="4" width="2" height="2" fill="#083344" />
          <rect x="7" y="4" width="1" height="1" fill="#22d3ee" />
          <rect x="8" y="5" width="1" height="1" fill="#67e8f9" />
          {/* 翼棟の窓 */}
          <rect x="3" y="8" width="1" height="2" fill="#fde047" />
          <rect x="12" y="8" width="1" height="2" fill="#fde047" />
          <rect x="3" y="11" width="1" height="1" fill="#fef08a" />
          <rect x="12" y="11" width="1" height="1" fill="#fef08a" />
          {/* 正面エントランスアーチ */}
          <rect x="7" y="10" width="2" height="4" fill="#fbbf24" />
          <rect x="7" y="11" width="2" height="3" fill="#0f172a" />
        </g>
      )}

      {/* ===================================================================
          2. AI・データサイエンス棟（ガラス張り量子サーバータワー）
         =================================================================== */}
      {facilityType === "ai_lab" && (
        <g>
          {/* 屋上通信フィン */}
          <rect x="4" y="2" width="1" height="2" fill="#38bdf8" />
          <rect x="11" y="3" width="1" height="2" fill="#c084fc" />
          {/* メインガラス筐体 */}
          <rect x="3" y="4" width="10" height="10" fill="#0f172a" />
          <rect x="4" y="4" width="8" height="10" fill="#1e293b" />
          {/* 外枠ネオンフレーム */}
          <rect x="3" y="4" width="1" height="10" fill="#22d3ee" />
          <rect x="12" y="5" width="1" height="9" fill="#0284c7" />
          <rect x="3" y="4" width="9" height="1" fill="#67e8f9" />
          {/* サーバーラック発光ライン */}
          <rect x="5" y="6" width="2" height="1" fill="#22d3ee" />
          <rect x="9" y="6" width="2" height="1" fill="#22d3ee" />
          <rect x="5" y="8" width="2" height="1" fill="#38bdf8" />
          <rect x="9" y="8" width="2" height="1" fill="#38bdf8" />
          <rect x="5" y="10" width="2" height="1" fill="#22d3ee" />
          <rect x="9" y="10" width="2" height="1" fill="#22d3ee" />
          {/* 中央AI量子コア（脈動） */}
          <rect
            x="7"
            y="7"
            width="2"
            height="3"
            fill="#e879f9"
            className="animate-pixel-blink"
          />
          {/* 1階エントランス */}
          <rect x="6" y="12" width="4" height="2" fill="#083344" />
          <rect x="7" y="12" width="2" height="2" fill="#22d3ee" />
        </g>
      )}

      {/* ===================================================================
          3. 先端研究センター（観測ドーム × 大型パラボラアンテナ）
         =================================================================== */}
      {facilityType === "research_center" && (
        <g>
          {/* パラボラアンテナ（右上） */}
          <rect x="11" y="2" width="2" height="1" fill="#f8fafc" />
          <rect x="10" y="3" width="1" height="2" fill="#cbd5e1" />
          <rect x="11" y="4" width="2" height="1" fill="#94a3b8" />
          <rect x="12" y="2" width="1" height="1" fill="#f43f5e" className="animate-pixel-blink" />
          <rect x="11" y="5" width="1" height="4" fill="#64748b" />

          {/* 観測ドーム（左上） */}
          <rect x="4" y="4" width="4" height="1" fill="#e2e8f0" />
          <rect x="3" y="5" width="6" height="3" fill="#cbd5e1" />
          <rect x="5" y="5" width="2" height="2" fill="#a855f7" />

          {/* 研究ラボ基部 */}
          <rect x="2" y="8" width="12" height="6" fill="#334155" />
          <rect x="2" y="8" width="12" height="1" fill="#a855f7" />
          {/* 研究室窓 */}
          <rect x="4" y="10" width="2" height="2" fill="#c084fc" />
          <rect x="7" y="10" width="2" height="2" fill="#e9d5ff" />
          <rect x="10" y="10" width="2" height="2" fill="#c084fc" />
        </g>
      )}

      {/* ===================================================================
          4. 広報・メディアタワー（大型LEDサイネージ × 電波塔）
         =================================================================== */}
      {facilityType === "media_tower" && (
        <g>
          {/* 頂上アンテナ＆電波パルス */}
          <rect x="7" y="1" width="2" height="4" fill="#94a3b8" />
          <rect x="7" y="1" width="2" height="1" fill="#fbbf24" className="animate-pixel-blink" />
          <rect x="5" y="2" width="1" height="1" fill="#22d3ee" opacity="0.8" />
          <rect x="10" y="2" width="1" height="1" fill="#22d3ee" opacity="0.8" />

          {/* 大型LEDデジタルサイネージ */}
          <rect x="2" y="5" width="12" height="5" fill="#0f172a" />
          <rect x="2" y="5" width="12" height="1" fill="#fbbf24" />
          <rect x="2" y="9" width="12" height="1" fill="#fbbf24" />
          {/* サイネージ画面内のネオン表示 */}
          <rect x="3" y="6" width="4" height="3" fill="#22d3ee" />
          <rect x="8" y="6" width="5" height="1" fill="#f43f5e" />
          <rect x="8" y="8" width="3" height="1" fill="#fde047" />

          {/* タワー脚部・スタジオロビー */}
          <rect x="6" y="10" width="4" height="4" fill="#475569" />
          <rect x="5" y="12" width="6" height="2" fill="#334155" />
          <rect x="7" y="12" width="2" height="2" fill="#fbbf24" />
        </g>
      )}

      {/* ===================================================================
          5. スマート学生寮・学食（モダンレジデンス × 屋上緑化 × カフェ照明）
         =================================================================== */}
      {facilityType === "dormitory" && (
        <g>
          {/* 屋上緑化テラス */}
          <rect x="2" y="4" width="5" height="1" fill="#34d399" />
          <rect x="9" y="3" width="5" height="1" fill="#10b981" />

          {/* レジデンス棟（左右2棟） */}
          <rect x="2" y="5" width="5" height="9" fill="#475569" />
          <rect x="9" y="4" width="5" height="10" fill="#334155" />

          {/* 寮室の温かい窓明かり */}
          <rect x="3" y="6" width="1" height="1" fill="#fde047" />
          <rect x="5" y="6" width="1" height="1" fill="#fef08a" />
          <rect x="3" y="8" width="1" height="1" fill="#fef08a" />
          <rect x="5" y="8" width="1" height="1" fill="#fde047" />

          <rect x="10" y="5" width="1" height="1" fill="#fde047" />
          <rect x="12" y="5" width="1" height="1" fill="#fde047" />
          <rect x="10" y="7" width="1" height="1" fill="#fef08a" />
          <rect x="12" y="7" width="1" height="1" fill="#38bdf8" />
          <rect x="10" y="9" width="1" height="1" fill="#fde047" />

          {/* 1階スマート学食ラウンジ */}
          <rect x="2" y="11" width="12" height="3" fill="#92400e" />
          <rect x="3" y="11" width="10" height="2" fill="#fbbf24" />
          <rect x="5" y="11" width="1" height="2" fill="#78350f" />
          <rect x="10" y="11" width="1" height="2" fill="#78350f" />
        </g>
      )}

      {/* ===================================================================
          レベルアップ装飾（Lv.2以上で右上にゴールド・ネオンスター表示）
         =================================================================== */}
      {facilityType !== "empty" && level >= 2 && (
        <g className="animate-pixel-float">
          <rect
            x="13"
            y="1"
            width="2"
            height="2"
            fill={level >= 3 ? "#f43f5e" : "#fbbf24"}
          />
          <rect x="14" y="0" width="1" height="1" fill="#fef08a" />
        </g>
      )}
    </svg>
  );
}