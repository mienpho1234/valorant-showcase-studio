import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toCanvas, toPng } from 'html-to-image';
import {
  Download,
  FilePlus2,
  FolderOpen,
  Redo2,
  Save,
  Undo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Loader2,
  PanelLeft,
  PanelRight,
  Smartphone,
  RotateCw,
} from 'lucide-react';
import {
  createInitialState,
  DragPayload,
  ExtraSection,
  PlayerCardItem,
  ProjectState,
  ShopConfig,
  SkinItem,
  SlotAssignment,
  SprayItem,
  ThemeId,
  ValorantCatalog,
  WEAPON_DEFS,
} from './types';
import { fetchValorantCatalog } from './services/valorantApi';
import { LeftLibrary } from './components/LeftLibrary';
import { SelectedTarget, ShowcasePoster } from './components/ShowcasePoster';
import { RightInspector } from './components/RightInspector';
import { useTouchDrag } from './hooks/useTouchDrag';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const STORAGE_KEY = 'valo_edit_tool_mobile_v1';

function skinToAssignment(skin: SkinItem): SlotAssignment {
  return {
    skinUuid: skin.uuid,
    skinName: skin.displayName,
    weaponKey: skin.weaponKey,
    weaponName: skin.weaponName,
    imageUrl: skin.imageUrl,
    chromaUuid: skin.chromas[0]?.uuid,
    tierColor: skin.tierColor,
    tierIcon: skin.tierIcon,
    highlighted: !skin.isDefault,
  };
}

function normalizeExtraSection(sec: Partial<ExtraSection>): ExtraSection {
  const slots = Array.isArray(sec.slots) ? sec.slots : [null, null, null, null];
  return {
    id: sec.id || `sec_${Date.now()}`,
    weaponKey: sec.weaponKey || 'any',
    title: sec.title || 'VANDAL',
    slots,
    itemScale: typeof sec.itemScale === 'number' ? sec.itemScale : 100,
    rotation: typeof sec.rotation === 'number' ? sec.rotation : 0,
    rowHeight: typeof sec.rowHeight === 'number' ? sec.rowHeight : 104,
    customRotation: sec.customRotation,
  };
}

function applyAutoTilt(sec: ExtraSection): ExtraSection {
  if (sec.customRotation || sec.weaponKey === 'melee') return sec;
  const filledCount = sec.slots.filter(Boolean).length;
  if (filledCount >= 6 && sec.rotation === 0) {
    return { ...sec, rotation: 30 };
  }
  return sec;
}

function loadSavedState(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<ProjectState>;
    const initial = createInitialState();
    const mergedConfig = { ...initial.config, ...(parsed.config || {}) };
    // Reset old default sample currency numbers to 0 automatically
    if (
      mergedConfig.vp === '119' &&
      mergedConfig.rp === '50' &&
      mergedConfig.kc === '7.448'
    ) {
      mergedConfig.vp = '0';
      mergedConfig.rp = '0';
      mergedConfig.kc = '0';
    }
    return {
      config: mergedConfig,
      slots: { ...initial.slots, ...(parsed.slots || {}) },
      miniSlots:
        parsed.miniSlots && typeof parsed.miniSlots === 'object'
          ? parsed.miniSlots
          : {},
      extraSections: Array.isArray(parsed.extraSections)
        ? parsed.extraSections.map(normalizeExtraSection)
        : [],
      playerCard: parsed.playerCard || null,
      expressions:
        Array.isArray(parsed.expressions) && parsed.expressions.length === 5
          ? parsed.expressions
          : initial.expressions,
    };
  } catch {
    return createInitialState();
  }
}

export const App: React.FC = () => {
  const [state, setState] = useState<ProjectState>(() => loadSavedState());
  const [past, setPast] = useState<ProjectState[]>([]);
  const [future, setFuture] = useState<ProjectState[]>([]);

  const [catalog, setCatalog] = useState<ValorantCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeWeaponTab, setActiveWeaponTab] = useState<string>('vandal');
  const [selectedTarget, setSelectedTarget] = useState<SelectedTarget | null>(null);

  const isCompactScreen = () =>
    typeof window !== 'undefined' && window.innerWidth <= 1024;

  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    isCompactScreen()
  );
  const [isPortraitMobile, setIsPortraitMobile] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerHeight > window.innerWidth && window.innerWidth < 768
      : false
  );
  const [dismissPortraitTip, setDismissPortraitTip] = useState(false);

  // PWA Install Prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );
  const [isStandalone, setIsStandalone] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
      : false
  );
  const [showIosInstallHelp, setShowIosInstallHelp] = useState(false);

  // Resizable & collapsible Left/Right sidebars (mobile starts compact & clean!)
  const [showLeftPanel, setShowLeftPanel] = useState<boolean>(() => !isCompactScreen());
  const [showRightPanel, setShowRightPanel] = useState<boolean>(() => !isCompactScreen());
  const [leftWidth, setLeftWidth] = useState<number>(() =>
    isCompactScreen() ? 236 : 292
  );
  const [rightWidth, setRightWidth] = useState<number>(() =>
    isCompactScreen() ? 248 : 296
  );
  const [resizingSide, setResizingSide] = useState<'left' | 'right' | null>(null);

  const [zoom, setZoom] = useState<number>(() => {
    if (typeof window === 'undefined') return 0.88;
    if (window.innerWidth <= 1024) {
      return Math.max(0.32, Math.min(0.85, +((window.innerWidth - 28) / 1210).toFixed(2)));
    }
    return 0.88;
  });
  const [exporting, setExporting] = useState(false);
  const [exportedPreview, setExportedPreview] = useState<{
    dataUrl: string;
    file: File;
    filename: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const posterRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const computeFitZoom = useCallback(() => {
    const posterWidth = state.config.theme === 'game' ? 1180 : 1260;
    const availW = viewportRef.current
      ? viewportRef.current.clientWidth - 24
      : window.innerWidth - 28;
    const availH = viewportRef.current
      ? viewportRef.current.clientHeight - 24
      : window.innerHeight - 64;
    const fitByW = availW / posterWidth;
    const fitByH = availH / 640;
    const target = isCompactScreen() ? Math.min(fitByW, fitByH) : Math.min(0.95, fitByW);
    return Math.max(0.28, Math.min(1.15, +target.toFixed(2)));
  }, [state.config.theme]);

  // Listen for viewport resize, orientation changes, and PWA install event
  useEffect(() => {
    const handleResize = () => {
      const compact = isCompactScreen();
      setIsMobileViewport(compact);
      setIsPortraitMobile(
        window.innerHeight > window.innerWidth && window.innerWidth < 768
      );
      if (compact) {
        setZoom(computeFitZoom());
      }
    };

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setInstallPrompt(null);
    };

    // Try locking landscape when running in fullscreen/installed PWA
    try {
      const ori = screen.orientation as unknown as {
        lock?: (mode: string) => Promise<void>;
      };
      if (ori?.lock && isCompactScreen()) {
        ori.lock('landscape').catch(() => {});
      }
    } catch {
      // ignore if browser blocks orientation lock
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [computeFitZoom]);

  const handleInstallApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
      }
    } else {
      setShowIosInstallHelp(true);
    }
  };

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  // Mouse & Touch drag handlers for resizing sidebars (works on both PC and Phone!)
  useEffect(() => {
    if (!resizingSide) return;

    const applyClientX = (clientX: number) => {
      const maxMobileW = Math.floor(window.innerWidth * 0.78);
      if (resizingSide === 'left') {
        const minW = isMobileViewport ? 165 : 210;
        const maxW = isMobileViewport ? Math.max(240, maxMobileW) : 480;
        setLeftWidth(Math.min(maxW, Math.max(minW, clientX)));
      } else if (resizingSide === 'right') {
        const minW = isMobileViewport ? 175 : 220;
        const maxW = isMobileViewport ? Math.max(240, maxMobileW) : 460;
        setRightWidth(Math.min(maxW, Math.max(minW, window.innerWidth - clientX)));
      }
    };

    const handleMouseMove = (e: MouseEvent) => applyClientX(e.clientX);
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        e.preventDefault();
        applyClientX(e.touches[0].clientX);
      }
    };
    const handleEnd = () => setResizingSide(null);

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleEnd);
    window.addEventListener('touchcancel', handleEnd);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleEnd);
    };
  }, [resizingSide, isMobileViewport]);

  const loadCatalog = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchValorantCatalog()
      .then((data) => {
        setCatalog(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu Valorant-API');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  // Auto-save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  // History helper
  const commitState = useCallback((updater: (prev: ProjectState) => ProjectState) => {
    setState((prev) => {
      const next = updater(prev);
      setPast((p) => [...p.slice(-39), prev]);
      setFuture([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setFuture((f) => [state, ...f.slice(0, 39)]);
      setState(previous);
      return p.slice(0, -1);
    });
  }, [state]);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setPast((p) => [...p.slice(-39), state]);
      setState(next);
      return f.slice(1);
    });
  }, [state]);

  // Keyboard shortcuts for Undo/Redo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (
          document.activeElement?.tagName === 'INPUT' ||
          document.activeElement?.tagName === 'TEXTAREA'
        ) {
          return;
        }
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Auto-compute summary: "X SÚNG - Y DAO (- Z BTP)"
  const computedSummary = useMemo(() => {
    let gunCount = 0;
    let meleeCount = 0;

    const countAssignment = (a: SlotAssignment | null) => {
      if (!a) return;
      if (a.weaponKey === 'melee') meleeCount += 1;
      else gunCount += 1;
    };

    Object.values(state.slots).forEach(countAssignment);
    Object.values(state.miniSlots).forEach((arr) => arr.forEach(countAssignment));
    state.extraSections.forEach((sec) => sec.slots.forEach(countAssignment));

    const parts = [`${gunCount} SÚNG`, `${meleeCount} DAO`];
    if (state.config.btpCount > 0) {
      parts.push(`${state.config.btpCount} BTP`);
    }
    return parts.join(' - ');
  }, [state.slots, state.miniSlots, state.extraSections, state.config.btpCount]);

  // Config updates
  const handleUpdateConfig = useCallback(
    (patch: Partial<ShopConfig>) => {
      commitState((prev) => ({
        ...prev,
        config: { ...prev.config, ...patch },
      }));
    },
    [commitState]
  );

  const handleSwitchTheme = useCallback(
    (theme: ThemeId) => {
      commitState((prev) => {
        const currentStatus = prev.config.statusTitle.trim().toUpperCase();
        let nextStatus = prev.config.statusTitle;
        if (
          theme === 'raze' &&
          (currentStatus.includes('DROP') || !currentStatus)
        ) {
          nextStatus = 'ACC DEAD MAIL';
        } else if (
          theme === 'fade' &&
          (currentStatus.includes('DEAD') || !currentStatus)
        ) {
          nextStatus = 'ACC DROP MAIL\nWC';
        }
        return {
          ...prev,
          config: {
            ...prev.config,
            theme,
            agentKey:
              theme === 'raze'
                ? 'raze'
                : theme === 'fade'
                  ? 'fade'
                  : prev.config.agentKey,
            statusTitle: nextStatus,
          },
        };
      });
    },
    [commitState]
  );

  const handleSelectAgent = useCallback(
    (agentKey: string) => {
      commitState((prev) => ({
        ...prev,
        config: {
          ...prev.config,
          agentKey,
          customCharacterUrl: '',
        },
      }));
    },
    [commitState]
  );

  // Drop onto Main Slot
  const handleDropMainSlot = useCallback(
    (slotId: string, payload: DragPayload) => {
      if (payload.type === 'skin') {
        const assignment = skinToAssignment(payload.skin);
        commitState((prev) => ({
          ...prev,
          slots: { ...prev.slots, [slotId]: assignment },
        }));
        setSelectedTarget({ kind: 'main', slotId });
      } else if (payload.type === 'slot-move') {
        if (payload.fromSlotId === slotId) return;
        commitState((prev) => {
          const targetExisting = prev.slots[slotId] || null;
          return {
            ...prev,
            slots: {
              ...prev.slots,
              [slotId]: payload.assignment,
              [payload.fromSlotId]: targetExisting,
            },
          };
        });
        setSelectedTarget({ kind: 'main', slotId });
      } else if (payload.type === 'extra-move') {
        commitState((prev) => {
          const targetExisting = prev.slots[slotId] || null;
          const nextSections = prev.extraSections.map((sec) => {
            if (sec.id !== payload.sectionId) return sec;
            const nextSlots = [...sec.slots];
            nextSlots[payload.slotIndex] = targetExisting;
            return { ...sec, slots: nextSlots };
          });
          return {
            ...prev,
            slots: { ...prev.slots, [slotId]: payload.assignment },
            extraSections: nextSections,
          };
        });
        setSelectedTarget({ kind: 'main', slotId });
      }
    },
    [commitState]
  );

  const handleClearMainSlot = useCallback(
    (slotId: string) => {
      commitState((prev) => ({
        ...prev,
        slots: { ...prev.slots, [slotId]: null },
      }));
    },
    [commitState]
  );

  // Mini sub-slots (add nhỏ inside a main weapon slot)
  const handleAddMiniSlot = useCallback(
    (slotId: string) => {
      let nextIdx = 0;
      commitState((prev) => {
        const cur = prev.miniSlots[slotId] || [];
        if (cur.length >= 4) {
          showToast('Tối đa 4 ô nhỏ trong 1 khung súng');
          return prev;
        }
        nextIdx = cur.length;
        return {
          ...prev,
          miniSlots: {
            ...prev.miniSlots,
            [slotId]: [...cur, null],
          },
        };
      });
      setSelectedTarget({ kind: 'mini', slotId, miniIndex: nextIdx });
      setActiveWeaponTab(slotId);
    },
    [commitState, showToast]
  );

  const handleDropMiniSlot = useCallback(
    (slotId: string, miniIndex: number, payload: DragPayload) => {
      if (payload.type !== 'skin') return;
      const assignment = skinToAssignment(payload.skin);
      commitState((prev) => {
        const cur = [...(prev.miniSlots[slotId] || [])];
        cur[miniIndex] = assignment;
        return {
          ...prev,
          miniSlots: { ...prev.miniSlots, [slotId]: cur },
        };
      });
      setSelectedTarget({ kind: 'mini', slotId, miniIndex });
    },
    [commitState]
  );

  const handleRemoveMiniSlot = useCallback(
    (slotId: string, miniIndex: number) => {
      commitState((prev) => {
        const cur = (prev.miniSlots[slotId] || []).filter((_, i) => i !== miniIndex);
        const nextMiniSlots = { ...prev.miniSlots };
        if (cur.length === 0) delete nextMiniSlots[slotId];
        else nextMiniSlots[slotId] = cur;
        return { ...prev, miniSlots: nextMiniSlots };
      });
      setSelectedTarget((prev) =>
        prev?.kind === 'mini' &&
        prev.slotId === slotId &&
        prev.miniIndex === miniIndex
          ? null
          : prev
      );
    },
    [commitState]
  );

  // Extra Sections (for guns with multiple skins!)
  const handleAddExtraSection = useCallback(
    (weaponKey: string, title?: string) => {
      const def = WEAPON_DEFS.find((w) => w.key === weaponKey);
      const sectionTitle = title || def?.label || weaponKey.toUpperCase();
      const newId = `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      commitState((prev) => ({
        ...prev,
        extraSections: [
          ...prev.extraSections,
          {
            id: newId,
            weaponKey,
            title: sectionTitle,
            slots: [null, null, null, null],
            itemScale: 100,
            rotation: 0,
            rowHeight: 104,
          },
        ],
      }));
      setSelectedTarget({ kind: 'extra', sectionId: newId, slotIndex: 0 });
      if (weaponKey !== 'any') {
        setActiveWeaponTab(weaponKey);
      }
      showToast(`Đã thêm mục ${sectionTitle} ở bên dưới`);
    },
    [commitState, showToast]
  );

  const handleUpdateExtraSection = useCallback(
    (
      sectionId: string,
      patch: Partial<
        Pick<ExtraSection, 'itemScale' | 'rotation' | 'rowHeight' | 'customRotation' | 'title'>
      >
    ) => {
      commitState((prev) => ({
        ...prev,
        extraSections: prev.extraSections.map((sec) =>
          sec.id === sectionId ? { ...sec, ...patch } : sec
        ),
      }));
    },
    [commitState]
  );

  const handleAddExtraSlot = useCallback(
    (sectionId: string) => {
      commitState((prev) => ({
        ...prev,
        extraSections: prev.extraSections.map((sec) =>
          sec.id === sectionId ? { ...sec, slots: [...sec.slots, null] } : sec
        ),
      }));
    },
    [commitState]
  );

  const handleRemoveExtraSlot = useCallback(
    (sectionId: string, slotIndex: number) => {
      commitState((prev) => ({
        ...prev,
        extraSections: prev.extraSections.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const nextSlots = sec.slots.filter((_, i) => i !== slotIndex);
          return { ...sec, slots: nextSlots.length > 0 ? nextSlots : [null] };
        }),
      }));
    },
    [commitState]
  );

  const handleRemoveExtraSection = useCallback(
    (sectionId: string) => {
      commitState((prev) => ({
        ...prev,
        extraSections: prev.extraSections.filter((s) => s.id !== sectionId),
      }));
      setSelectedTarget((prev) =>
        prev?.kind === 'extra' && prev.sectionId === sectionId ? null : prev
      );
    },
    [commitState]
  );

  const handleDropExtraSectionAppend = useCallback(
    (sectionId: string, payload: DragPayload) => {
      if (payload.type !== 'skin') return;
      const assignment = skinToAssignment(payload.skin);
      let assignedIdx = 0;
      commitState((prev) => ({
        ...prev,
        extraSections: prev.extraSections.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const nextSlots = [...sec.slots];
          const emptyIdx = nextSlots.findIndex((s) => !s);
          if (emptyIdx !== -1) {
            nextSlots[emptyIdx] = assignment;
            assignedIdx = emptyIdx;
          } else {
            nextSlots.push(assignment);
            assignedIdx = nextSlots.length - 1;
          }
          return applyAutoTilt({ ...sec, slots: nextSlots });
        }),
      }));
      setSelectedTarget({ kind: 'extra', sectionId, slotIndex: assignedIdx });
    },
    [commitState]
  );

  const handleDropExtraSlot = useCallback(
    (sectionId: string, slotIndex: number, payload: DragPayload) => {
      if (payload.type === 'skin') {
        const assignment = skinToAssignment(payload.skin);
        commitState((prev) => ({
          ...prev,
          extraSections: prev.extraSections.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextSlots = [...sec.slots];
            nextSlots[slotIndex] = assignment;
            return applyAutoTilt({ ...sec, slots: nextSlots });
          }),
        }));
        setSelectedTarget({ kind: 'extra', sectionId, slotIndex });
      } else if (payload.type === 'slot-move') {
        commitState((prev) => {
          const targetSec = prev.extraSections.find((s) => s.id === sectionId);
          const existing = targetSec?.slots[slotIndex] || null;
          return {
            ...prev,
            slots: { ...prev.slots, [payload.fromSlotId]: existing },
            extraSections: prev.extraSections.map((sec) => {
              if (sec.id !== sectionId) return sec;
              const nextSlots = [...sec.slots];
              nextSlots[slotIndex] = payload.assignment;
              return applyAutoTilt({ ...sec, slots: nextSlots });
            }),
          };
        });
        setSelectedTarget({ kind: 'extra', sectionId, slotIndex });
      } else if (payload.type === 'extra-move') {
        if (
          payload.sectionId === sectionId &&
          payload.slotIndex === slotIndex
        ) {
          return;
        }
        commitState((prev) => {
          const targetSec = prev.extraSections.find((s) => s.id === sectionId);
          const existing = targetSec?.slots[slotIndex] || null;
          return {
            ...prev,
            extraSections: prev.extraSections.map((sec) => {
              let nextSlots = [...sec.slots];
              if (sec.id === payload.sectionId) {
                nextSlots[payload.slotIndex] = existing;
              }
              if (sec.id === sectionId) {
                nextSlots[slotIndex] = payload.assignment;
              }
              return applyAutoTilt({ ...sec, slots: nextSlots });
            }),
          };
        });
        setSelectedTarget({ kind: 'extra', sectionId, slotIndex });
      }
    },
    [commitState]
  );

  const handleClearExtraSlot = useCallback(
    (sectionId: string, slotIndex: number) => {
      commitState((prev) => ({
        ...prev,
        extraSections: prev.extraSections.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const nextSlots = [...sec.slots];
          nextSlots[slotIndex] = null;
          return { ...sec, slots: nextSlots };
        }),
      }));
    },
    [commitState]
  );

  // Quick-assign skin by clicking in library
  const handleQuickAssignSkin = useCallback(
    (skin: SkinItem) => {
      const assignment = skinToAssignment(skin);

      // If a mini sub-slot is selected, assign directly into it
      if (
        selectedTarget?.kind === 'mini' &&
        selectedTarget.slotId &&
        selectedTarget.miniIndex !== undefined
      ) {
        const { slotId, miniIndex } = selectedTarget;
        commitState((prev) => {
          const cur = [...(prev.miniSlots[slotId] || [])];
          cur[miniIndex] = assignment;
          return {
            ...prev,
            miniSlots: { ...prev.miniSlots, [slotId]: cur },
          };
        });
        return;
      }

      // If an extra slot is currently selected, assign there and advance
      if (
        selectedTarget?.kind === 'extra' &&
        selectedTarget.sectionId !== undefined &&
        selectedTarget.slotIndex !== undefined
      ) {
        const { sectionId, slotIndex } = selectedTarget;
        commitState((prev) => ({
          ...prev,
          extraSections: prev.extraSections.map((sec) => {
            if (sec.id !== sectionId) return sec;
            const nextSlots = [...sec.slots];
            nextSlots[slotIndex] = assignment;
            return applyAutoTilt({ ...sec, slots: nextSlots });
          }),
        }));
        const targetSec = state.extraSections.find((s) => s.id === sectionId);
        if (targetSec) {
          const nextEmpty = targetSec.slots.findIndex(
            (s, i) => i > slotIndex && !s
          );
          if (nextEmpty !== -1) {
            setSelectedTarget({ kind: 'extra', sectionId, slotIndex: nextEmpty });
          }
        }
        return;
      }

      const targetSlotId =
        selectedTarget?.kind === 'main' && selectedTarget.slotId
          ? selectedTarget.slotId
          : WEAPON_DEFS.some((w) => w.key === skin.weaponKey)
            ? skin.weaponKey
            : 'vandal';

      commitState((prev) => ({
        ...prev,
        slots: { ...prev.slots, [targetSlotId]: assignment },
      }));
      setSelectedTarget({ kind: 'main', slotId: targetSlotId });
    },
    [selectedTarget, state.extraSections, commitState]
  );

  // Player Card & Expressions
  const handleQuickAssignCard = useCallback(
    (card: PlayerCardItem) => {
      commitState((prev) => ({
        ...prev,
        config: { ...prev.config, showBannerPanel: true },
        playerCard: {
          uuid: card.uuid,
          displayName: card.displayName,
          imageUrl: card.largeArt,
        },
      }));
      showToast(`Đã đổi Banner: ${card.displayName}`);
    },
    [commitState, showToast]
  );

  const handleDropPlayerCard = useCallback(
    (payload: DragPayload) => {
      if (payload.type !== 'card') return;
      handleQuickAssignCard(payload.card);
    },
    [handleQuickAssignCard]
  );

  const handleClearPlayerCard = useCallback(() => {
    commitState((prev) => ({ ...prev, playerCard: null }));
  }, [commitState]);

  const handleQuickAssignSpray = useCallback(
    (spray: SprayItem) => {
      commitState((prev) => {
        const nextExpr = [...prev.expressions];
        const emptyIdx = nextExpr.findIndex((x) => !x);
        const idx = emptyIdx !== -1 ? emptyIdx : 0;
        nextExpr[idx] = {
          uuid: spray.uuid,
          displayName: spray.displayName,
          imageUrl: spray.imageUrl,
        };
        return {
          ...prev,
          config: { ...prev.config, showBannerPanel: true },
          expressions: nextExpr,
        };
      });
    },
    [commitState]
  );

  const handleDropExpression = useCallback(
    (index: number, payload: DragPayload) => {
      if (payload.type !== 'spray') return;
      commitState((prev) => {
        const nextExpr = [...prev.expressions];
        nextExpr[index] = {
          uuid: payload.spray.uuid,
          displayName: payload.spray.displayName,
          imageUrl: payload.spray.imageUrl,
        };
        return { ...prev, expressions: nextExpr };
      });
    },
    [commitState]
  );

  const handleClearExpression = useCallback(
    (index: number) => {
      commitState((prev) => {
        const nextExpr = [...prev.expressions];
        nextExpr[index] = null;
        return { ...prev, expressions: nextExpr };
      });
    },
    [commitState]
  );

  // Unified Touch Long-Press Drop dispatcher
  const handleTouchDropTarget = useCallback(
    (targetId: string, payload: DragPayload) => {
      if (targetId.startsWith('main:')) {
        const slotId = targetId.slice(5);
        handleDropMainSlot(slotId, payload);
      } else if (targetId.startsWith('mini:')) {
        const parts = targetId.split(':');
        if (parts.length === 3) {
          handleDropMiniSlot(parts[1], Number(parts[2]), payload);
        }
      } else if (targetId.startsWith('extra:')) {
        const parts = targetId.split(':');
        if (parts.length === 3) {
          handleDropExtraSlot(parts[1], Number(parts[2]), payload);
        }
      } else if (targetId.startsWith('sec:')) {
        handleDropExtraSectionAppend(targetId.slice(4), payload);
      } else if (targetId === 'card') {
        handleDropPlayerCard(payload);
      } else if (targetId.startsWith('expr:')) {
        handleDropExpression(Number(targetId.slice(5)), payload);
      }
    },
    [
      handleDropMainSlot,
      handleDropMiniSlot,
      handleDropExtraSlot,
      handleDropExtraSectionAppend,
      handleDropPlayerCard,
      handleDropExpression,
    ]
  );

  const { activeDrag, startTouchCandidate, wasJustDragged } = useTouchDrag({
    longPressMs: 260,
    onDropTarget: handleTouchDropTarget,
  });

  // Inspector actions for selected slot
  const handleChangeSlotChroma = useCallback(
    (target: SelectedTarget, chromaUuid: string, imageUrl: string) => {
      commitState((prev) => {
        if (target.kind === 'main' && target.slotId) {
          const cur = prev.slots[target.slotId];
          if (!cur) return prev;
          return {
            ...prev,
            slots: {
              ...prev.slots,
              [target.slotId]: { ...cur, chromaUuid, imageUrl },
            },
          };
        }
        if (
          target.kind === 'mini' &&
          target.slotId &&
          target.miniIndex !== undefined
        ) {
          const curList = [...(prev.miniSlots[target.slotId] || [])];
          const cur = curList[target.miniIndex];
          if (!cur) return prev;
          curList[target.miniIndex] = { ...cur, chromaUuid, imageUrl };
          return {
            ...prev,
            miniSlots: { ...prev.miniSlots, [target.slotId]: curList },
          };
        }
        if (
          target.kind === 'extra' &&
          target.sectionId !== undefined &&
          target.slotIndex !== undefined
        ) {
          return {
            ...prev,
            extraSections: prev.extraSections.map((sec) => {
              if (sec.id !== target.sectionId) return sec;
              const nextSlots = [...sec.slots];
              const cur = nextSlots[target.slotIndex!];
              if (!cur) return sec;
              nextSlots[target.slotIndex!] = { ...cur, chromaUuid, imageUrl };
              return { ...sec, slots: nextSlots };
            }),
          };
        }
        return prev;
      });
    },
    [commitState]
  );

  const handleUpdateSlotTransform = useCallback(
    (target: SelectedTarget, patch: { scale?: number; rotation?: number }) => {
      if (
        target.kind !== 'extra' ||
        target.sectionId === undefined ||
        target.slotIndex === undefined
      ) {
        return;
      }
      commitState((prev) => ({
        ...prev,
        extraSections: prev.extraSections.map((sec) => {
          if (sec.id !== target.sectionId) return sec;
          const nextSlots = [...sec.slots];
          const cur = nextSlots[target.slotIndex!];
          if (!cur) return sec;
          nextSlots[target.slotIndex!] = { ...cur, ...patch };
          return { ...sec, slots: nextSlots };
        }),
      }));
    },
    [commitState]
  );

  const handleToggleSlotHighlight = useCallback(
    (target: SelectedTarget) => {
      commitState((prev) => {
        if (target.kind === 'main' && target.slotId) {
          const cur = prev.slots[target.slotId];
          if (!cur) return prev;
          return {
            ...prev,
            slots: {
              ...prev.slots,
              [target.slotId]: { ...cur, highlighted: !cur.highlighted },
            },
          };
        }
        return prev;
      });
    },
    [commitState]
  );

  const handleClearTarget = useCallback(
    (target: SelectedTarget) => {
      if (target.kind === 'main' && target.slotId) {
        handleClearMainSlot(target.slotId);
      } else if (
        target.kind === 'mini' &&
        target.slotId &&
        target.miniIndex !== undefined
      ) {
        handleRemoveMiniSlot(target.slotId, target.miniIndex);
      } else if (
        target.kind === 'extra' &&
        target.sectionId !== undefined &&
        target.slotIndex !== undefined
      ) {
        handleClearExtraSlot(target.sectionId, target.slotIndex);
      }
    },
    [handleClearMainSlot, handleRemoveMiniSlot, handleClearExtraSlot]
  );

  // Project New / Save / Load
  const handleNewProject = () => {
    if (!window.confirm('Tạo mới bảng trắng? Toàn bộ skin đang đặt sẽ reset về Random.')) {
      return;
    }
    commitState(() => createInitialState());
    setSelectedTarget(null);
    showToast('Đã tạo mới dự án');
  };

  const handleSaveJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `valorant-ms-${state.config.msCode || 'project'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã lưu file dự án (.json)');
  };

  const handleOpenJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectState;
        const initial = createInitialState();
        commitState(() => ({
          config: { ...initial.config, ...(parsed.config || {}) },
          slots: { ...initial.slots, ...(parsed.slots || {}) },
          miniSlots:
            parsed.miniSlots && typeof parsed.miniSlots === 'object'
              ? parsed.miniSlots
              : {},
          extraSections: Array.isArray(parsed.extraSections)
            ? parsed.extraSections.map(normalizeExtraSection)
            : [],
          playerCard: parsed.playerCard || null,
          expressions:
            Array.isArray(parsed.expressions) && parsed.expressions.length === 5
              ? parsed.expressions
              : initial.expressions,
        }));
        showToast('Đã mở dự án thành công');
      } catch {
        showToast('File dự án không hợp lệ');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // High-res 2x PNG Export (PC: direct download; iPhone/Mobile: native Share Sheet -> Save Image to Photos!)
  const triggerDirectDownload = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  };

  const handleShareExportedFile = async (
    file: File,
    filename: string,
    dataUrl: string
  ) => {
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.share &&
        (!navigator.canShare || navigator.canShare({ files: [file] }))
      ) {
        await navigator.share({
          files: [file],
          title: filename,
        });
        setExportedPreview(null);
        showToast('Đã mở bảng chia sẻ / Lưu ảnh!');
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
    }
    triggerDirectDownload(dataUrl, filename);
    setExportedPreview(null);
    showToast('Đã tải ảnh PNG 2x!');
  };

  // Fetch external image cleanly via CORS Blob -> HTMLImageElement (immune to iOS Safari cache tainting)
  const loadCorsImage = async (url: string): Promise<HTMLImageElement | null> => {
    if (!url) return null;
    if (url.startsWith('data:')) {
      return new Promise((resolve) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = url;
      });
    }
    try {
      const res = await fetch(url, { mode: 'cors' });
      if (!res.ok) return null;
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      return await new Promise((resolve) => {
        const im = new Image();
        im.onload = () => {
          URL.revokeObjectURL(objUrl);
          resolve(im);
        };
        im.onerror = () => {
          URL.revokeObjectURL(objUrl);
          resolve(null);
        };
        im.src = objUrl;
      });
    } catch {
      return null;
    }
  };

  // Pre-inline & downscale <img> inside poster to crisp local PNG data URLs via CORS fetch
  const prepareImagesForExport = async (root: HTMLElement) => {
    const imgs = Array.from(root.querySelectorAll('img'));
    const restores: Array<{ img: HTMLImageElement; prevSrc: string }> = [];

    await Promise.all(
      imgs.map(async (img) => {
        // Agent portrait is drawn directly onto master 2D canvas so we don't rely on iOS <foreignObject>
        if (img.classList.contains('brand-agent-art')) return;
        const prevSrc = img.getAttribute('src') || '';
        if (!prevSrc || prevSrc.startsWith('data:')) return;
        try {
          let sourceImg: HTMLImageElement | null = img;
          if (!img.complete || !img.naturalWidth) {
            sourceImg = await loadCorsImage(prevSrc);
          }
          if (!sourceImg || !sourceImg.naturalWidth || !sourceImg.naturalHeight) return;

          const maxDim = 540;
          const ratio = Math.min(
            1,
            maxDim / Math.max(sourceImg.naturalWidth, sourceImg.naturalHeight)
          );
          const w = Math.max(1, Math.round(sourceImg.naturalWidth * ratio));
          const h = Math.max(1, Math.round(sourceImg.naturalHeight * ratio));

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          let inlinedUrl = '';
          try {
            ctx.drawImage(sourceImg, 0, 0, w, h);
            inlinedUrl = canvas.toDataURL('image/png');
          } catch {
            // DOM img was tainted by non-CORS cache; re-fetch cleanly via CORS blob
            const cleanImg = await loadCorsImage(prevSrc);
            if (!cleanImg) return;
            ctx.clearRect(0, 0, w, h);
            ctx.drawImage(cleanImg, 0, 0, w, h);
            inlinedUrl = canvas.toDataURL('image/png');
          }

          restores.push({ img, prevSrc });
          img.src = inlinedUrl;
          if (typeof img.decode === 'function') {
            await img.decode().catch(() => {});
          }
        } catch {
          // keep original src on fallback
        }
      })
    );

    return () => {
      for (const { img, prevSrc } of restores) {
        img.src = prevSrc;
      }
    };
  };

  // Draw an image onto 2D canvas replicating `object-fit: cover; object-position: top center`
  const drawCoverTopCenter = (
    ctx: CanvasRenderingContext2D,
    im: HTMLImageElement,
    dx: number,
    dy: number,
    dw: number,
    dh: number
  ) => {
    const iw = im.naturalWidth;
    const ih = im.naturalHeight;
    if (!iw || !ih || !dw || !dh) return;

    const targetAspect = dw / dh;
    const imgAspect = iw / ih;
    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;

    if (imgAspect > targetAspect) {
      sh = ih;
      sw = ih * targetAspect;
      sx = (iw - sw) / 2;
      sy = 0;
    } else {
      sw = iw;
      sh = iw / targetAspect;
      sx = 0;
      sy = 0;
    }

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh);
    ctx.restore();
  };

  const handleExportPng = async () => {
    const node = posterRef.current;
    if (!node || exporting) return;
    setExporting(true);
    setSelectedTarget(null);

    let restoreImages: (() => void) | null = null;
    try {
      node.classList.add('is-exporting');
      await new Promise((r) => setTimeout(r, 60));
      restoreImages = await prepareImagesForExport(node);
      await new Promise((r) => setTimeout(r, 50));

      const ratio = 2;
      const exportOptions = {
        pixelRatio: ratio,
        cacheBust: false,
        skipAutoScale: true,
        style: {
          transform: 'none',
          margin: '0',
        },
        filter: (domNode: Node) => {
          if (domNode instanceof HTMLElement) {
            if (domNode.getAttribute('data-export-hide') === 'true') {
              return false;
            }
          }
          return true;
        },
      };

      const agentDomImg =
        state.config.theme !== 'game'
          ? (node.querySelector('img.brand-agent-art') as HTMLImageElement | null)
          : null;
      const agentSrc = agentDomImg?.getAttribute('src') || '';

      let dataUrl = '';

      if (agentDomImg && agentSrc) {
        // Measure exact unscaled coordinates of Raze/Fade relative to posterRoot
        const posterRect = node.getBoundingClientRect();
        const artRect = agentDomImg.getBoundingClientRect();
        const unscaledW = node.offsetWidth || 1260;
        const unscaledH = node.offsetHeight || 680;
        const scaleX = posterRect.width > 0 ? unscaledW / posterRect.width : 1;
        const scaleY = posterRect.height > 0 ? unscaledH / posterRect.height : 1;

        const dx = (artRect.left - posterRect.left) * scaleX * ratio;
        const dy = (artRect.top - posterRect.top) * scaleY * ratio;
        const dw = artRect.width * scaleX * ratio;
        const dh = artRect.height * scaleY * ratio;

        // Fetch clean CORS Agent image in parallel
        const cleanAgentImgPromise = loadCorsImage(agentSrc);

        // Pass 1: Background + geometric slashes (ultra-fast, skips heavy grid children)
        const bgCanvas = await toCanvas(node, {
          ...exportOptions,
          backgroundColor: '#0b0e14',
          style: {
            transform: 'none',
            margin: '0',
            width: `${unscaledW}px`,
            height: `${unscaledH}px`,
          },
          filter: (domNode: Node) => {
            if (domNode === node) return true;
            if (domNode instanceof HTMLElement) {
              return Boolean(domNode.closest('.poster-bg-accents'));
            }
            return false;
          },
        });

        // Pass 2: Foreground UI (100% transparent poster root so Raze/Fade sits cleanly behind QR/Price/Title!)
        node.classList.add('export-fg-only');
        if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
          await toCanvas(node, exportOptions).catch(() => {});
        }
        const fgCanvas = await toCanvas(node, exportOptions);
        node.classList.remove('export-fg-only');

        const cleanAgentImg = await cleanAgentImgPromise;

        // Composite all 3 layers onto master 2x HTML5 Canvas!
        const masterCanvas = document.createElement('canvas');
        masterCanvas.width = unscaledW * ratio;
        masterCanvas.height = unscaledH * ratio;
        const masterCtx = masterCanvas.getContext('2d');
        if (!masterCtx) {
          throw new Error('Không thể khởi tạo Canvas xuất ảnh');
        }

        masterCtx.drawImage(bgCanvas, 0, 0, masterCanvas.width, masterCanvas.height);
        if (cleanAgentImg) {
          drawCoverTopCenter(masterCtx, cleanAgentImg, dx, dy, dw, dh);
        }
        masterCtx.drawImage(fgCanvas, 0, 0, masterCanvas.width, masterCanvas.height);

        dataUrl = masterCanvas.toDataURL('image/png');
      } else {
        // In-Game theme (no right-sidebar Agent portrait)
        const gameOpts = {
          ...exportOptions,
          backgroundColor: '#152232',
        };
        if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
          await toPng(node, gameOpts).catch(() => {});
        }
        dataUrl = await toPng(node, gameOpts);
      }

      if (restoreImages) {
        restoreImages();
        restoreImages = null;
      }
      node.classList.remove('is-exporting', 'export-bg-only', 'export-fg-only');

      const prefix =
        state.config.theme === 'game'
          ? 'valorant-collection'
          : `${(state.config.shopName || 'valorant').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-ms${state.config.msCode || 'showcase'}`;
      const filename = `${prefix}-${state.config.theme}.png`;

      const isMobileDevice =
        isMobileViewport ||
        /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

      if (isMobileDevice) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], filename, { type: 'image/png' });

        // Try opening native iOS / Android Share Sheet directly so user taps "Save Image" straight to Photos
        if (
          navigator.share &&
          (!navigator.canShare || navigator.canShare({ files: [file] }))
        ) {
          try {
            await navigator.share({ files: [file], title: filename });
            showToast('Đã mở bảng lưu vào Album Ảnh!');
            return;
          } catch (shareErr) {
            if (
              shareErr instanceof DOMException &&
              shareErr.name === 'AbortError'
            ) {
              return;
            }
            // If iOS timed out the user gesture during rendering, open crisp 1-tap preview modal
            setExportedPreview({ dataUrl, file, filename });
            return;
          }
        }

        // Fallback on mobile browsers without Web Share files: open preview modal (long-press -> Save to Photos)
        setExportedPreview({ dataUrl, file, filename });
        return;
      }

      // Desktop PC: instant file download
      triggerDirectDownload(dataUrl, filename);
      showToast('Đã xuất ảnh PNG 2x sắc nét!');
    } catch (err) {
      console.error('Export PNG failed:', err);
      showToast('Xuất ảnh lỗi — kiểm tra kết nối mạng ảnh skin và thử lại.');
    } finally {
      if (restoreImages) restoreImages();
      node.classList.remove('is-exporting', 'export-bg-only', 'export-fg-only');
      setExporting(false);
    }
  };

  return (
    <div className={`studio-shell ${isMobileViewport ? 'is-mobile' : ''}`}>
      {/* Top Toolbar */}
      <header className="topbar">
        <div className="topbar-left">
          <img
            src="/app-icon.png"
            alt="Valorant Showcase Studio"
            className="app-logo-img"
          />
          <div className="app-brand-text">
            <div className="app-title">Valorant Showcase Studio</div>
            <div className="app-subtitle">MOBILE LANDSCAPE • VALORANT-API</div>
          </div>

          <div className="toolbar-divider" />

          <button
            type="button"
            className={`toolbar-btn ${showLeftPanel ? 'active-toggle' : ''}`}
            onClick={() => {
              setShowLeftPanel((v) => {
                const next = !v;
                if (next && isMobileViewport) setShowRightPanel(false);
                return next;
              });
            }}
            title={showLeftPanel ? 'Ẩn thanh Thư viện' : 'Mở thanh Thư viện'}
          >
            <PanelLeft size={15} />
            <span>Thư viện</span>
          </button>
        </div>

        <div className="topbar-center">
          <button
            type="button"
            className="toolbar-btn"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 size={15} />
            <span className="hide-on-xs">Undo</span>
          </button>
          <button
            type="button"
            className="toolbar-btn"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Làm lại (Ctrl+Shift+Z)"
          >
            <Redo2 size={15} />
            <span className="hide-on-xs">Redo</span>
          </button>

          <div className="toolbar-divider" />

          <button
            type="button"
            className="toolbar-btn icon-only"
            onClick={() => setZoom((z) => Math.max(0.28, +(z - 0.08).toFixed(2)))}
            title="Thu nhỏ"
          >
            <ZoomOut size={15} />
          </button>
          <span className="zoom-readout">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="toolbar-btn icon-only"
            onClick={() => setZoom((z) => Math.min(1.25, +(z + 0.08).toFixed(2)))}
            title="Phóng to"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            className="toolbar-btn icon-only"
            onClick={() => setZoom(computeFitZoom())}
            title="Vừa màn hình"
          >
            <Maximize2 size={14} />
          </button>
        </div>

        <div className="topbar-right">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={handleOpenJson}
          />
          {!isStandalone && (
            <button
              type="button"
              className="toolbar-btn install-btn"
              onClick={handleInstallApp}
              title="Cài Valorant Showcase Studio ra màn hình chính điện thoại"
            >
              <Smartphone size={14} />
              <span>Cài App</span>
            </button>
          )}
          <button type="button" className="toolbar-btn hide-on-xs" onClick={handleNewProject}>
            <FilePlus2 size={15} />
            <span>Mới</span>
          </button>
          <button
            type="button"
            className="toolbar-btn hide-on-xs"
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderOpen size={15} />
            <span>Mở</span>
          </button>
          <button type="button" className="toolbar-btn hide-on-xs" onClick={handleSaveJson}>
            <Save size={15} />
            <span>Lưu</span>
          </button>
          <button
            type="button"
            className="export-btn"
            onClick={handleExportPng}
            disabled={exporting}
          >
            {exporting ? (
              <Loader2 size={15} className="spin" />
            ) : (
              <Download size={15} />
            )}
            <span>{exporting ? 'Xuất...' : 'Xuất PNG'}</span>
          </button>

          <div className="toolbar-divider" />

          <button
            type="button"
            className={`toolbar-btn ${showRightPanel ? 'active-toggle' : ''}`}
            onClick={() => {
              setShowRightPanel((v) => {
                const next = !v;
                if (next && isMobileViewport) setShowLeftPanel(false);
                return next;
              });
            }}
            title={showRightPanel ? 'Ẩn thanh Thuộc tính' : 'Mở thanh Thuộc tính'}
          >
            <span className="hide-on-xs">Thuộc tính</span>
            <PanelRight size={15} />
          </button>
        </div>
      </header>

      {/* Main Resizable / Mobile-Drawer Workspace */}
      <main className="workspace-body">
        {showLeftPanel && (
          <>
            <div
              className={`sidebar-slot left ${
                isMobileViewport ? 'mobile-drawer' : ''
              } ${activeDrag && isMobileViewport ? 'drag-ghost-passthrough' : ''}`}
              style={{ width: `${leftWidth}px` }}
            >
              <LeftLibrary
                catalog={catalog}
                loading={loading}
                error={error}
                onRetry={loadCatalog}
                activeWeaponTab={activeWeaponTab}
                onChangeWeaponTab={setActiveWeaponTab}
                onQuickAssignSkin={handleQuickAssignSkin}
                onQuickAssignCard={handleQuickAssignCard}
                onQuickAssignSpray={handleQuickAssignSpray}
                onTouchStartItem={startTouchCandidate}
                wasJustDragged={wasJustDragged}
              />
              {isMobileViewport && (
                <div
                  className={`mobile-resize-handle right-edge ${
                    resizingSide === 'left' ? 'active' : ''
                  }`}
                  onMouseDown={() => setResizingSide('left')}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    setResizingSide('left');
                  }}
                  title="Kéo để chỉnh độ rộng Thư viện"
                >
                  <span className="resize-grip-pill" />
                </div>
              )}
            </div>
            {!isMobileViewport && (
              <div
                className={`resize-handle ${resizingSide === 'left' ? 'active' : ''}`}
                onMouseDown={() => setResizingSide('left')}
                title="Kéo để thay đổi độ rộng thanh Thư viện"
              />
            )}
          </>
        )}

        <section ref={viewportRef} className="center-viewport">
          <div
            className="zoom-container"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top center',
            }}
          >
            <ShowcasePoster
              posterRef={posterRef}
              state={state}
              catalog={catalog}
              selectedTarget={selectedTarget}
              onSelectTarget={setSelectedTarget}
              onDropMainSlot={handleDropMainSlot}
              onClearMainSlot={handleClearMainSlot}
              onAddMiniSlot={handleAddMiniSlot}
              onDropMiniSlot={handleDropMiniSlot}
              onRemoveMiniSlot={handleRemoveMiniSlot}
              onDropExtraSlot={handleDropExtraSlot}
              onDropExtraSectionAppend={handleDropExtraSectionAppend}
              onClearExtraSlot={handleClearExtraSlot}
              onAddExtraSection={handleAddExtraSection}
              onUpdateExtraSection={handleUpdateExtraSection}
              onAddExtraSlot={handleAddExtraSlot}
              onRemoveExtraSlot={handleRemoveExtraSlot}
              onRemoveExtraSection={handleRemoveExtraSection}
              onDropPlayerCard={handleDropPlayerCard}
              onClearPlayerCard={handleClearPlayerCard}
              onDropExpression={handleDropExpression}
              onClearExpression={handleClearExpression}
              computedSummary={computedSummary}
              touchHoverTargetId={activeDrag?.hoverTargetId || null}
              onTouchStartItem={startTouchCandidate}
            />
          </div>
        </section>

        {showRightPanel && (
          <>
            {!isMobileViewport && (
              <div
                className={`resize-handle ${resizingSide === 'right' ? 'active' : ''}`}
                onMouseDown={() => setResizingSide('right')}
                title="Kéo để thay đổi độ rộng thanh Thuộc tính"
              />
            )}
            <div
              className={`sidebar-slot right ${
                isMobileViewport ? 'mobile-drawer' : ''
              } ${activeDrag && isMobileViewport ? 'drag-ghost-passthrough' : ''}`}
              style={{ width: `${rightWidth}px` }}
            >
              {isMobileViewport && (
                <div
                  className={`mobile-resize-handle left-edge ${
                    resizingSide === 'right' ? 'active' : ''
                  }`}
                  onMouseDown={() => setResizingSide('right')}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    setResizingSide('right');
                  }}
                  title="Kéo để chỉnh độ rộng Thuộc tính"
                >
                  <span className="resize-grip-pill" />
                </div>
              )}
              <RightInspector
                state={state}
                catalog={catalog}
                selectedTarget={selectedTarget}
                computedSummary={computedSummary}
                onUpdateConfig={handleUpdateConfig}
                onSwitchTheme={handleSwitchTheme}
                onSelectAgent={handleSelectAgent}
                onChangeSlotChroma={handleChangeSlotChroma}
                onUpdateSlotTransform={handleUpdateSlotTransform}
                onToggleSlotHighlight={handleToggleSlotHighlight}
                onClearTarget={handleClearTarget}
                onAddMiniSlot={handleAddMiniSlot}
                onAddExtraSectionForTarget={handleAddExtraSection}
              />
            </div>
          </>
        )}
      </main>

      {/* Floating Touch Long-Press Drag Ghost */}
      {activeDrag && (
        <div
          className="touch-drag-ghost"
          style={{
            left: `${activeDrag.x}px`,
            top: `${activeDrag.y}px`,
          }}
        >
          <img src={activeDrag.imageUrl} alt={activeDrag.label} />
          <span>{activeDrag.label}</span>
        </div>
      )}

      {/* Portrait Rotate-to-Landscape Prompt */}
      {isPortraitMobile && !dismissPortraitTip && (
        <div className="rotate-overlay">
          <div className="rotate-card">
            <img src="/app-icon.png" alt="Valorant Showcase Studio" className="rotate-logo" />
            <RotateCw size={34} className="rotate-icon" />
            <h3>Xoay ngang điện thoại</h3>
            <p>
              <strong>Valorant Showcase Studio</strong> được tối ưu ở chế độ màn hình ngang để bạn
              xem trọn khung súng và chạm giữ kéo thả dễ nhất.
            </p>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setDismissPortraitTip(true)}
            >
              Vẫn tiếp tục màn hình dọc
            </button>
          </div>
        </div>
      )}

      {/* iOS / Manual PWA Install Guide Modal */}
      {showIosInstallHelp && (
        <div
          className="install-modal-backdrop"
          onClick={() => setShowIosInstallHelp(false)}
        >
          <div className="install-modal" onClick={(e) => e.stopPropagation()}>
            <div className="install-modal-head">
              <img src="/app-icon.png" alt="Valorant Showcase Studio" />
              <div>
                <h3>Cài đặt Valorant Showcase Studio</h3>
                <span>Mở toàn màn hình ngang như App riêng</span>
              </div>
            </div>
            <div className="install-steps">
              <p>
                <strong>Trên iPhone (Safari):</strong> Bấm nút <strong>Chia sẻ (↑)</strong>{' '}
                ở thanh dưới → chọn <strong>Thêm vào MH chính (Add to Home Screen)</strong>.
              </p>
              <p>
                <strong>Trên Android (Chrome):</strong> Bấm dấu <strong>⋮</strong> góc trên
                phải → chọn <strong>Cài đặt ứng dụng / Thêm vào màn hình chính</strong>.
              </p>
            </div>
            <button
              type="button"
              className="export-btn full-btn"
              onClick={() => setShowIosInstallHelp(false)}
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}

      {/* Mobile Export Preview & 1-Tap Save to Photos Modal */}
      {exportedPreview && (
        <div
          className="install-modal-backdrop"
          onClick={() => setExportedPreview(null)}
        >
          <div
            className="install-modal export-preview-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="export-preview-head">
              <strong>Ảnh đã sẵn sàng lưu vào Album!</strong>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setExportedPreview(null)}
              >
                ×
              </button>
            </div>
            <div className="export-preview-img-wrap">
              <img src={exportedPreview.dataUrl} alt={exportedPreview.filename} />
            </div>
            <div className="export-preview-tip">
              Bấm <strong>Lưu vào Album Ảnh</strong> bên dưới (hoặc nhấn giữ trực tiếp vào ảnh → <em>Lưu vào Ảnh</em>).
            </div>
            <div className="btn-row">
              <button
                type="button"
                className="export-btn full-btn"
                onClick={() =>
                  handleShareExportedFile(
                    exportedPreview.file,
                    exportedPreview.filename,
                    exportedPreview.dataUrl
                  )
                }
              >
                <Download size={15} /> Lưu vào Album Ảnh / Chia sẻ
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  triggerDirectDownload(
                    exportedPreview.dataUrl,
                    exportedPreview.filename
                  );
                  setExportedPreview(null);
                  showToast('Đã tải file PNG!');
                }}
              >
                Tải file
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="studio-toast">{toast}</div>}
    </div>
  );
};

export default App;
