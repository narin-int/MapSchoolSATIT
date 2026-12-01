import { useCallback, useEffect, useRef, useState } from 'react';
import { SchoolMapHUD } from './components/SchoolMapHUD';
import { ProjectedLabel, SchoolMapEngine } from './scene/SchoolMapEngine';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SchoolMapEngine | null>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<number>(10.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [showMenu, setShowMenu] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const handleLabelsProject = useCallback((labels: ProjectedLabel[]) => {
    for (const item of labels) {
      const el = labelRefs.current[item.id];
      if (!el) continue;
      if (!item.visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      } else {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${item.x.toFixed(1)}px, ${item.y.toFixed(1)}px, 0)`;
      }
    }
  }, []);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const engine = new SchoolMapEngine(mountEl, {
      onBuildingSelect: (id) => {
        setSelectedId(id);
      },
      onLabelsProject: handleLabelsProject,
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleLabelsProject]);

  const handleSelectBuilding = useCallback((id: string | null) => {
    setSelectedId(id);
    engineRef.current?.focusBuilding(id);
  }, []);

  const handleTimeChange = useCallback((hour: number) => {
    setTimeOfDay(hour);
    engineRef.current?.setTimeOfDay(hour);
  }, []);

  const setLabelRef = useCallback(
    (id: string) => (el: HTMLButtonElement | null) => {
      labelRefs.current[id] = el;
    },
    [],
  );

  // Keyboard shortcuts: Esc = Overview, H = Toggle UI
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSelectBuilding(null);
      } else if (e.key === 'h' || e.key === 'H') {
        setZenMode((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectBuilding]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-200">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        className="h-full w-full"
        aria-label="แผนที่โรงเรียน 3 มิติ"
      />

      {/* Semantic 2D HUD Overlay */}
      <SchoolMapHUD
        selectedId={selectedId}
        timeOfDay={timeOfDay}
        showLabels={showLabels}
        showMenu={showMenu}
        zenMode={zenMode}
        contextLost={contextLost}
        onSelectBuilding={handleSelectBuilding}
        onTimeChange={handleTimeChange}
        onToggleLabels={() => setShowLabels((v) => !v)}
        onToggleMenu={() => setShowMenu((v) => !v)}
        onToggleZenMode={() => setZenMode((v) => !v)}
        setLabelRef={setLabelRef}
      />
    </main>
  );
}
