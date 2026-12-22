import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Eye,
  EyeOff,
  Map as MapIcon,
  Menu,
  Moon,
  RotateCcw,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { CameraRequest, SchoolMapCanvas } from './components/SchoolMapCanvas';
import { CAMPUS_LOCATIONS, LOCATION_BY_ID } from './data/campusLocations';
import { downloadSingleFileHtml } from './utils/exportSingleHtml';

function formatThaiTime(hour: number): string {
  const wrapped = ((hour % 24) + 24) % 24;
  const hh = Math.floor(wrapped);
  const mm = Math.floor((wrapped - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} น.`;
}

function getTimePeriodLabel(hour: number): string {
  if (hour >= 6 && hour < 16.5) return 'กลางวัน';
  if (hour >= 16.5 && hour < 19) return 'เย็น / อาทิตย์ตก';
  if (hour >= 4.5 && hour < 6) return 'เช้ามืด';
  return 'กลางคืน';
}

export default function App() {
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [menuOpen, setMenuOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [cameraRequest, setCameraRequest] = useState<CameraRequest | null>(null);

  const isNightUi = useMemo(() => {
    const sunElev = Math.sin(((timeOfDay - 6) / 12) * Math.PI);
    return sunElev < 0.02;
  }, [timeOfDay]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isNightUi);
  }, [isNightUi]);

  const handleSelectLocation = useCallback((id: string) => {
    setSelectedId(id);
    setCameraRequest((prev) => ({
      type: 'location',
      locationId: id,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMenuOpen(false);
    }
  }, []);

  const handleResetView = useCallback((mode: 'overview' | 'topdown') => {
    setCameraRequest((prev) => ({
      type: mode,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const selectedLocation = selectedId ? LOCATION_BY_ID[selectedId] : null;

  const panelSurface =
    'bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-100 border border-slate-200/90 dark:border-slate-700/80 shadow-lg';

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-sky-200 dark:bg-slate-950">
      {/* Full-viewport 3D Campus Canvas */}
      <SchoolMapCanvas
        timeOfDay={timeOfDay}
        selectedId={selectedId}
        showLabels={showLabels}
        isNightUi={isNightUi}
        cameraRequest={cameraRequest}
        onSelectLocation={handleSelectLocation}
      />

      {/* Top-Left Brand Header + Left Building Selector Menu */}
      <div className="pointer-events-none fixed left-3 top-3 z-30 flex max-h-[calc(100vh-24px)] flex-col gap-2.5 sm:left-4 sm:top-4">
        {/* School Title Card */}
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-2xl px-3.5 py-2.5 ${panelSurface}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold leading-tight sm:text-[15px]">
              โรงเรียนสามพรานวิทยา
            </h1>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              แผนที่ 3 มิติ · อ้างอิงภาพถ่ายทางอากาศจริง
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="ml-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            aria-label={menuOpen ? 'ซ่อนเมนูอาคาร' : 'เปิดเมนูอาคาร'}
            title={menuOpen ? 'ซ่อนเมนู' : 'เปิดเมนู'}
          >
            {menuOpen ? <ChevronLeft className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Collapsible Left Building Menu */}
        {menuOpen && (
          <aside
            className={`pointer-events-auto flex w-60 flex-col overflow-hidden rounded-2xl sm:w-64 ${panelSurface}`}
            aria-label="รายชื่ออาคารและสถานที่"
          >
            <div className="flex items-center justify-between border-b border-slate-200/80 px-3.5 py-2.5 dark:border-slate-700/80">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                เลือกดูอาคารและสถานที่ ({CAMPUS_LOCATIONS.length})
              </span>
              <button
                type="button"
                onClick={() => setShowLabels((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-medium text-teal-700 transition-colors hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-slate-800"
                title={showLabels ? 'ซ่อนป้ายชื่อลอย' : 'แสดงป้ายชื่อลอย'}
              >
                {showLabels ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                <span>{showLabels ? 'ป้ายเปิด' : 'ป้ายปิด'}</span>
              </button>
            </div>

            <nav className="thin-scroll max-h-[52vh] space-y-0.5 overflow-y-auto p-2 sm:max-h-[56vh]">
              {CAMPUS_LOCATIONS.map((loc) => {
                const isActive = selectedId === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectLocation(loc.id)}
                    className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                      isActive
                        ? 'bg-teal-700 text-white shadow-sm'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/70 dark:ring-slate-900/70"
                      style={{ backgroundColor: isActive ? '#fde047' : loc.accentColor }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium leading-tight">
                        {loc.name}
                      </span>
                      <span
                        className={`block truncate text-[10.5px] leading-tight ${
                          isActive
                            ? 'text-teal-100'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {loc.positionNote}
                      </span>
                    </span>
                    <ChevronRight
                      className={`h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                        isActive ? 'text-white' : 'text-slate-400'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            {/* Quick Camera Views & Standalone HTML Download */}
            <div className="space-y-1.5 border-t border-slate-200/80 p-2.5 dark:border-slate-700/80">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleResetView('overview')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11.5px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>ภาพรวม 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleResetView('topdown')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11.5px] font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  <span>มุมสูงตรง</span>
                </button>
              </div>
              <button
                type="button"
                onClick={downloadSingleFileHtml}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11.5px] font-medium text-white transition-colors hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <Download className="h-3.5 w-3.5" />
                <span>ดาวน์โหลดไฟล์ HTML เดี่ยว</span>
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Right Side: Day / Night Time Slider Panel */}
      <div
        className={`fixed right-3 top-3 z-30 w-44 rounded-2xl p-3 sm:right-4 sm:top-4 sm:w-56 ${panelSurface}`}
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {isNightUi ? (
              <Moon className="h-4 w-4 text-sky-400" />
            ) : timeOfDay >= 16.5 && timeOfDay < 19 ? (
              <Sunset className="h-4 w-4 text-orange-500" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span className="text-xs font-semibold">ช่วงเวลา</span>
          </div>
          <span className="text-xs font-bold tabular-nums text-amber-600 dark:text-sky-300">
            {formatThaiTime(timeOfDay)}
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={24}
          step={0.1}
          value={timeOfDay}
          onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
          aria-label="แถบปรับช่วงเวลากลางวันและกลางคืน"
          className="time-slider w-full"
          style={{
            background:
              'linear-gradient(90deg, #0f172a 0%, #1e3a8a 18%, #60a5fa 32%, #fde047 52%, #fb923c 72%, #1e293b 86%, #0f172a 100%)',
          }}
        />

        <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400">
          <span>00:00</span>
          <span className="font-medium text-slate-700 dark:text-slate-200">
            {getTimePeriodLabel(timeOfDay)}
          </span>
          <span>24:00</span>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-1">
          <button
            type="button"
            onClick={() => setTimeOfDay(10.5)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
              timeOfDay >= 6 && timeOfDay < 16.5
                ? 'bg-amber-500 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Sun className="h-3 w-3 shrink-0" />
            <span>กลางวัน</span>
          </button>
          <button
            type="button"
            onClick={() => setTimeOfDay(17.75)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
              timeOfDay >= 16.5 && timeOfDay < 19
                ? 'bg-orange-500 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Sunset className="h-3 w-3 shrink-0" />
            <span>เย็น</span>
          </button>
          <button
            type="button"
            onClick={() => setTimeOfDay(21.5)}
            className={`inline-flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors ${
              timeOfDay >= 19 || timeOfDay < 6
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <Moon className="h-3 w-3 shrink-0" />
            <span>กลางคืน</span>
          </button>
        </div>

        <p className="mt-2 text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
          {isNightUi
            ? 'เปิดไฟอาคาร ไฟโดม และไฟถนนแล้ว'
            : 'เลื่อนไปกลางคืนเพื่อเปิดไฟอาคารและไฟถนน'}
        </p>
      </div>

      {/* Bottom Detail Drawer when a location is selected */}
      {selectedLocation ? (
        <div
          className={`fixed bottom-3 left-1/2 z-30 w-[min(500px,calc(100vw-24px))] -translate-x-1/2 rounded-2xl p-4 sm:bottom-4 ${panelSurface}`}
          role="dialog"
          aria-label={`รายละเอียด ${selectedLocation.name}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: selectedLocation.accentColor }}
                  aria-hidden="true"
                />
                <span>{selectedLocation.categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedLocation.positionNote}</span>
                {selectedLocation.floors && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{selectedLocation.floors}</span>
                  </>
                )}
              </div>
              <h2 className="mt-0.5 text-base font-bold sm:text-lg">{selectedLocation.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label="ปิดรายละเอียด"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-[13px]">
            {selectedLocation.description}
          </p>

          <ul className="mt-2.5 space-y-1 text-xs text-slate-700 dark:text-slate-300">
            {selectedLocation.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span
                  className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600 dark:bg-sky-400"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 pt-2.5 dark:border-slate-700/80">
            <button
              type="button"
              onClick={() => handleResetView('overview')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>กลับภาพรวม</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectLocation(selectedLocation.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-teal-800"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>ซูมไปที่จุดนี้</span>
            </button>
          </div>
        </div>
      ) : (
        /* Subtle unobtrusive bottom control hint */
        <div
          className={`pointer-events-none fixed bottom-3 left-1/2 z-20 hidden -translate-x-1/2 rounded-full px-4 py-1.5 text-xs font-medium sm:block ${panelSurface}`}
        >
          ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกขวาเพื่อเลื่อนแผนที่ · คลิกอาคารหรือป้ายชื่อเพื่อดูรายละเอียด
        </div>
      )}
    </div>
  );
}
