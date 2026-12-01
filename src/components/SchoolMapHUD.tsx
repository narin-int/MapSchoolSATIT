import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  LampFloor,
  MapPin,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Sun,
  Sunset,
  Tag,
} from 'lucide-react';
import {
  CAMPUS_LANDMARKS,
  CampusLandmark,
  CampusZone,
  SCHOOL_FULL_NAME,
} from '../data/campusData';

interface SchoolMapHUDProps {
  selectedId: string | null;
  timeOfDay: number;
  showLabels: boolean;
  showMenu: boolean;
  zenMode: boolean;
  contextLost: boolean;
  onSelectBuilding: (id: string | null) => void;
  onTimeChange: (hour: number) => void;
  onToggleLabels: () => void;
  onToggleMenu: () => void;
  onToggleZenMode: () => void;
  setLabelRef: (id: string) => (el: HTMLButtonElement | null) => void;
}

const ZONE_ORDER: CampusZone[] = [
  'ด้านหน้า (ทิศใต้)',
  'โซนกลาง',
  'โซนซ้าย',
  'โซนขวา',
];

function formatThaiClock(hourFloat: number): string {
  const totalMinutes = Math.round(hourFloat * 60);
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export const SchoolMapHUD: React.FC<SchoolMapHUDProps> = ({
  selectedId,
  timeOfDay,
  showLabels,
  showMenu,
  zenMode,
  contextLost,
  onSelectBuilding,
  onTimeChange,
  onToggleLabels,
  onToggleMenu,
  onToggleZenMode,
  setLabelRef,
}) => {
  const isNight = timeOfDay >= 18.4 || timeOfDay < 6.8;
  const isSunset = timeOfDay >= 16.5 && timeOfDay < 18.4;

  const selectedIndex = selectedId
    ? CAMPUS_LANDMARKS.findIndex((l) => l.id === selectedId)
    : -1;
  const selectedLandmark: CampusLandmark | null =
    selectedIndex >= 0 ? CAMPUS_LANDMARKS[selectedIndex] : null;

  const handleStep = (delta: number) => {
    if (selectedIndex < 0) {
      onSelectBuilding(CAMPUS_LANDMARKS[0].id);
      return;
    }
    const nextIdx =
      (selectedIndex + delta + CAMPUS_LANDMARKS.length) % CAMPUS_LANDMARKS.length;
    onSelectBuilding(CAMPUS_LANDMARKS[nextIdx].id);
  };

  // Surface tokens (solid/high-opacity rgba without backdrop-filter for smooth WebGL)
  const panelSurface = isNight
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-xl'
    : 'bg-white/95 text-slate-900 border-slate-200/90 shadow-lg';

  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';
  const subtleDivider = isNight ? 'border-slate-800' : 'border-slate-100';

  const phaseLabel = isNight
    ? 'กลางคืน'
    : isSunset
      ? 'ยามเย็น'
      : 'กลางวัน';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* 1. Floating 3D Thai Building Labels */}
      {showLabels && (
        <div
          className="pointer-events-none fixed inset-0 overflow-hidden"
          aria-label="ป้ายชื่ออาคาร 3 มิติ"
        >
          {CAMPUS_LANDMARKS.map((lm) => {
            const isActive = selectedId === lm.id;
            return (
              <button
                key={lm.id}
                ref={setLabelRef(lm.id)}
                type="button"
                onClick={() => onSelectBuilding(lm.id)}
                style={{ transform: 'translate3d(-9999px, -9999px, 0)' }}
                className={`pointer-events-auto fixed left-0 top-0 -translate-x-1/2 -translate-y-full cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-blue-500 ${
                  isActive
                    ? 'z-20 border-blue-600 bg-blue-600 text-white shadow-md'
                    : isNight
                      ? 'z-10 border-slate-700 bg-slate-900/92 text-slate-100 hover:border-blue-400 hover:bg-slate-800 shadow-md'
                      : 'z-10 border-slate-200/95 bg-white/95 text-slate-800 hover:border-blue-500 hover:text-blue-700 shadow-sm'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: isActive ? '#ffffff' : lm.accentColor }}
                  />
                  <span className="font-display">{lm.shortLabel}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 2. Top Header Bar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 p-3 sm:p-4">
        <div
          className={`pointer-events-auto flex min-w-0 items-center gap-3 rounded-xl border px-3.5 py-2 transition-colors duration-200 ${panelSurface}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display truncate text-sm font-semibold tracking-tight sm:text-base">
              {SCHOOL_FULL_NAME}
            </h1>
            <p className={`truncate text-xs ${mutedText}`}>
              แผนที่โรงเรียน 3 มิติ · ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-2">
          {!zenMode && (
            <>
              <button
                type="button"
                onClick={() => onSelectBuilding(null)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${panelSurface} ${
                  selectedId === null
                    ? 'ring-2 ring-blue-500/70'
                    : 'hover:border-blue-400'
                }`}
                title="กลับสู่มุมมองภาพรวมทั้งหมด"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">ภาพรวมทั้งหมด</span>
              </button>

              <button
                type="button"
                onClick={onToggleLabels}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${panelSurface} ${
                  showLabels ? 'border-blue-500/70' : ''
                }`}
                title="แสดงหรือซ่อนป้ายชื่ออาคารบนแผนที่ 3 มิติ"
              >
                <Tag className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {showLabels ? 'ซ่อนป้ายอาคาร' : 'แสดงป้ายอาคาร'}
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleZenMode}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${panelSurface}`}
            title={zenMode ? 'แสดงเมนูควบคุม' : 'ซ่อนเมนูเพื่อดูแผนที่เต็มจอ'}
          >
            {zenMode ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>แสดงเมนู</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">ซ่อนเมนู</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* 3. Left Building Navigation Menu (เมนูด้านซ้ายสำหรับเลือกกดไปดูแต่ละอาคาร) */}
      {!zenMode && (
        <aside className="pointer-events-none fixed top-20 bottom-4 left-3 z-20 flex items-start sm:left-4">
          {showMenu ? (
            <div
              className={`pointer-events-auto flex max-h-full w-64 flex-col rounded-xl border transition-colors duration-200 sm:w-68 ${panelSurface}`}
            >
              <div
                className={`flex items-center justify-between border-b px-3.5 py-2.5 ${subtleDivider}`}
              >
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  <span className="font-display text-sm font-semibold">
                    สถานที่ภายในโรงเรียน
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onToggleMenu}
                  className={`cursor-pointer rounded-lg p-1.5 transition-colors ${
                    isNight
                      ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                  aria-label="พับเมนูด้านซ้าย"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>

              <div className="campus-scroll flex-1 space-y-3 overflow-y-auto p-2.5">
                <button
                  type="button"
                  onClick={() => onSelectBuilding(null)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                    selectedId === null
                      ? 'bg-blue-600 text-white'
                      : isNight
                        ? 'text-slate-200 hover:bg-slate-800'
                        : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="font-display">มุมมองภาพรวมโรงเรียน</span>
                  <span className="opacity-75">360°</span>
                </button>

                {ZONE_ORDER.map((zone) => {
                  const items = CAMPUS_LANDMARKS.filter((l) => l.zone === zone);
                  return (
                    <div key={zone} className="space-y-1">
                      <div
                        className={`px-2 text-[11px] font-semibold ${mutedText}`}
                      >
                        {zone}
                      </div>
                      {items.map((item) => {
                        const active = selectedId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectBuilding(item.id)}
                            className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                              active
                                ? 'bg-blue-600 font-medium text-white'
                                : isNight
                                  ? 'text-slate-200 hover:bg-slate-800'
                                  : 'text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor: active
                                  ? '#ffffff'
                                  : item.accentColor,
                              }}
                            />
                            <span className="truncate">{item.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onToggleMenu}
              className={`pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${panelSurface}`}
            >
              <PanelLeftOpen className="h-4 w-4 text-blue-600" />
              <span className="font-display">รายชื่ออาคาร</span>
            </button>
          )}
        </aside>
      )}

      {/* 4. Right Day/Night Time Control Panel (แถบปรับเวลา กลางวัน/กลางคืน ด้านขวา) */}
      {!zenMode && (
        <aside className="pointer-events-none fixed top-20 right-3 z-20 sm:right-4">
          <div
            className={`pointer-events-auto w-56 rounded-xl border p-3.5 transition-colors duration-200 ${panelSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {isNight ? (
                  <Moon className="h-4 w-4 text-amber-400" />
                ) : isSunset ? (
                  <Sunset className="h-4 w-4 text-orange-500" />
                ) : (
                  <Sun className="h-4 w-4 text-amber-500" />
                )}
                <span className="font-display text-xs font-semibold">
                  ช่วงเวลา · {phaseLabel}
                </span>
              </div>
              <span className="font-mono-num text-xs font-semibold">
                {formatThaiClock(timeOfDay)} น.
              </span>
            </div>

            <div className="mt-3">
              <input
                type="range"
                min={6}
                max={24}
                step={0.1}
                value={timeOfDay}
                onChange={(e) => onTimeChange(parseFloat(e.target.value))}
                aria-label="ปรับเวลา กลางวัน และ กลางคืน"
                className="time-slider w-full rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, #fbbf24 0%, #60a5fa 32%, #f97316 68%, #1e293b 86%, #0f172a 100%)',
                }}
              />
              <div
                className={`mt-1 flex justify-between text-[11px] ${mutedText}`}
              >
                <span>06:00</span>
                <span>12:00</span>
                <span>18:00</span>
                <span>24:00</span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => onTimeChange(10.5)}
                className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  !isNight && !isSunset
                    ? 'bg-blue-600 text-white'
                    : isNight
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                กลางวัน
              </button>
              <button
                type="button"
                onClick={() => onTimeChange(17.6)}
                className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  isSunset
                    ? 'bg-orange-500 text-white'
                    : isNight
                      ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                ยามเย็น
              </button>
              <button
                type="button"
                onClick={() => onTimeChange(21.2)}
                className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium transition-colors ${
                  isNight
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                กลางคืน
              </button>
            </div>

            <div
              className={`mt-3 flex items-center gap-2 border-t pt-2.5 text-[11px] ${subtleDivider} ${
                isNight ? 'text-amber-300' : mutedText
              }`}
            >
              <LampFloor className="h-3.5 w-3.5 shrink-0" />
              <span>
                {isNight
                  ? 'ไฟอาคารและไฟถนนเปิดสว่างแล้ว'
                  : 'เลื่อนไปกลางคืนเพื่อเปิดไฟอาคาร'}
              </span>
            </div>
          </div>
        </aside>
      )}

      {/* 5. Bottom Selected Building Detail Card */}
      {!zenMode && selectedLandmark && (
        <div className="pointer-events-none fixed right-4 bottom-4 left-4 z-20 flex justify-center">
          <div
            className={`pointer-events-auto w-full max-w-lg rounded-xl border p-4 transition-colors duration-200 ${panelSurface}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className={`text-xs font-medium ${mutedText}`}>
                  {selectedLandmark.zone}
                  {selectedLandmark.code
                    ? ` · อาคารหมายเลข ${selectedLandmark.code}`
                    : ''}
                </div>
                <h2 className="font-display mt-0.5 text-base font-semibold leading-snug">
                  {selectedLandmark.name}
                </h2>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  className={`cursor-pointer rounded-lg border p-1.5 transition-colors ${
                    isNight
                      ? 'border-slate-700 hover:bg-slate-800'
                      : 'border-slate-200 hover:bg-slate-100'
                  }`}
                  title="อาคารก่อนหน้า"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  className={`cursor-pointer rounded-lg border p-1.5 transition-colors ${
                    isNight
                      ? 'border-slate-700 hover:bg-slate-800'
                      : 'border-slate-200 hover:bg-slate-100'
                  }`}
                  title="อาคารถัดไป"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectBuilding(null)}
                  className="ml-1 cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                >
                  ภาพรวม
                </button>
              </div>
            </div>

            <p className={`mt-2 text-xs leading-relaxed sm:text-sm ${mutedText}`}>
              {selectedLandmark.description}
            </p>

            <div className={`mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs ${mutedText}`}>
              {selectedLandmark.highlights.map((h, i) => (
                <React.Fragment key={h}>
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <span>{h}</span>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WebGL Context Lost Fallback Notice */}
      {contextLost && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-6 text-center text-white">
          <div className="max-w-sm rounded-xl border border-slate-700 bg-slate-900 p-6">
            <h2 className="font-display text-lg font-semibold">
              กำลังกู้คืนการแสดงผล 3 มิติ
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              กรุณารอสักครู่หรือรีเฟรชหน้าเว็บหากแผนที่ 3 มิติไม่กลับมาแสดงผล
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
