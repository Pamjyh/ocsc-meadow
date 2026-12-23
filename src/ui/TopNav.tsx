import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  getSceneOption,
  SCENE_CATALOG,
  type SceneId,
} from '../features/meadow/sceneCatalog';
import type { AppRoute } from '../services/router';
import { LiquidGlassIcon } from './LiquidGlassIcon';
import './TopNav.css';

interface TopNavProps {
  siteTitle: string;
  route: AppRoute;
  focusMode: boolean;
  sceneId: SceneId;
  sfxEnabled: boolean;
  onNavigate: (next: AppRoute) => void;
  onToggleFocusMode: () => void;
  onSelectScene: (sceneId: SceneId) => void;
  onEnterZen: () => void;
  onToggleSfx: () => void;
  onOpenCommandPalette: () => void;
}

export function TopNav({
  siteTitle,
  route,
  focusMode,
  sceneId,
  sfxEnabled,
  onNavigate,
  onToggleFocusMode,
  onSelectScene,
  onEnterZen,
  onToggleSfx,
  onOpenCommandPalette,
}: TopNavProps) {
  const isExams = route.name === 'exams' || route.name === 'exam-runner';
  const activeTabKey = route.name === 'study' ? 'study' : isExams ? 'exams' : 'dashboard';
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerWrapRef = useRef<HTMLDivElement | null>(null);
  const navLinksRef = useRef<HTMLElement | null>(null);
  const [pillStyle, setPillStyle] = useState<{ x: number; w: number; ready: boolean }>({
    x: 0,
    w: 0,
    ready: false,
  });
  const activeScene = getSceneOption(sceneId);

  // Measure active tab button for silky sliding Liquid Glass pill (re-measures after font load & resize - F89)
  useLayoutEffect(() => {
    let cancelled = false;
    const updatePill = () => {
      if (cancelled) return;
      const nav = navLinksRef.current;
      if (!nav) return;
      const activeBtn = nav.querySelector<HTMLButtonElement>(`[data-nav-tab="${activeTabKey}"]`);
      if (!activeBtn) return;
      setPillStyle({ x: activeBtn.offsetLeft, w: activeBtn.offsetWidth, ready: true });
    };
    updatePill();
    window.addEventListener('resize', updatePill);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && navLinksRef.current) {
      ro = new ResizeObserver(updatePill);
      ro.observe(navLinksRef.current);
    }
    void document.fonts?.ready.then(updatePill);
    return () => {
      cancelled = true;
      window.removeEventListener('resize', updatePill);
      ro?.disconnect();
    };
  }, [activeTabKey]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        pickerWrapRef.current &&
        !pickerWrapRef.current.contains(e.target as Node)
      ) {
        setPickerOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickerOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [pickerOpen]);

  return (
    <header className="top-nav">
      <div className="top-nav-inner">
        <button
          type="button"
          className="top-nav-brand"
          onClick={() => onNavigate({ name: 'dashboard' })}
        >
          <LiquidGlassIcon name="meadow" tone="meadow" size="sm" shape="circle" />
          <span>{siteTitle}</span>
        </button>

        <nav className="top-nav-links" aria-label="เมนูหลัก" ref={navLinksRef}>
          {pillStyle.ready && (
            <span
              className="top-nav-active-pill"
              aria-hidden="true"
              style={{
                width: `${pillStyle.w}px`,
                transform: `translate3d(${pillStyle.x}px, 0, 0)`,
              }}
            />
          )}
          <button
            type="button"
            data-nav-tab="dashboard"
            aria-current={route.name === 'dashboard' ? 'page' : undefined}
            className={`top-nav-link${route.name === 'dashboard' ? ' top-nav-link--active' : ''}`}
            onClick={() => onNavigate({ name: 'dashboard' })}
          >
            <LiquidGlassIcon name="home" tone="sky" size="sm" shape="circle" />
            <span>หน้าแรก</span>
          </button>
          <button
            type="button"
            data-nav-tab="study"
            aria-current={route.name === 'study' ? 'page' : undefined}
            className={`top-nav-link${route.name === 'study' ? ' top-nav-link--active' : ''}`}
            onClick={() => onNavigate({ name: 'study', docId: null })}
          >
            <LiquidGlassIcon name="book" tone="meadow" size="sm" shape="circle" />
            <span>คลังเนื้อหา</span>
          </button>
          <button
            type="button"
            data-nav-tab="exams"
            aria-current={isExams ? 'page' : undefined}
            className={`top-nav-link${isExams ? ' top-nav-link--active' : ''}`}
            onClick={() => onNavigate({ name: 'exams', tab: 'interactive' })}
          >
            <LiquidGlassIcon name="exam" tone="amber" size="sm" shape="circle" />
            <span>คลังข้อสอบ</span>
          </button>
        </nav>

        <div className="top-nav-actions">
          <button
            type="button"
            className="top-nav-cmdk-btn"
            onClick={onOpenCommandPalette}
            aria-label="เปิดหน้าต่างค้นหาและคำสั่งด่วน"
            title="ค้นหาบทเรียนและคำสั่งด่วน (⌘K / Ctrl+K)"
          >
            <span aria-hidden="true">🔍</span>
            <kbd className="cmdk-nav-kbd">
              {typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform)
                ? '⌘K'
                : 'Ctrl K'}
            </kbd>
          </button>

          <div className="scene-picker-wrap" ref={pickerWrapRef}>
            <button
              type="button"
              className={`top-nav-scene-btn${pickerOpen ? ' top-nav-scene-btn--open' : ''}`}
              onClick={() => setPickerOpen((prev) => !prev)}
              aria-expanded={pickerOpen}
              aria-haspopup="dialog"
              aria-label="เปลี่ยนภาพพื้นหลัง"
              title="เปลี่ยนภาพพื้นหลัง"
            >
              <span className="scene-btn-thumb-wrap" aria-hidden="true">
                <img
                  src={activeScene.previewUrl}
                  alt=""
                  className="scene-btn-thumb"
                />
              </span>
              <span className="scene-btn-label">พื้นหลัง</span>
            </button>

            {pickerOpen && (
              <div
                className="scene-picker-popover"
                role="dialog"
                aria-label="เลือกภาพพื้นหลัง"
              >
                <div className="scene-picker-grid">
                  {SCENE_CATALOG.map((scene) => {
                    const isSelected = scene.id === sceneId;
                    return (
                      <button
                        key={scene.id}
                        type="button"
                        className={`scene-picker-item${
                          isSelected ? ' scene-picker-item--active' : ''
                        }`}
                        aria-label={scene.ariaLabel}
                        aria-pressed={isSelected}
                        onClick={() => {
                          onSelectScene(scene.id);
                          setPickerOpen(false);
                        }}
                      >
                        <span className="scene-item-preview">
                          <img
                            src={scene.previewUrl}
                            alt=""
                            className="scene-item-img"
                            loading="lazy"
                          />
                          {isSelected && (
                            <span className="scene-item-check" aria-hidden="true">
                              ✓
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`top-nav-sfx-btn${sfxEnabled ? '' : ' top-nav-sfx-btn--muted'}`}
            onClick={onToggleSfx}
            aria-pressed={sfxEnabled}
            aria-label={sfxEnabled ? 'ปิดเสียงเอฟเฟกต์ปุ่มกด' : 'เปิดเสียงเอฟเฟกต์ปุ่มกด'}
            title={sfxEnabled ? 'เสียงเอฟเฟกต์ปุ่มกด: เปิด' : 'เสียงเอฟเฟกต์ปุ่มกด: ปิด'}
          >
            <span aria-hidden="true">{sfxEnabled ? '🔊' : '🔇'}</span>
          </button>

          <button
            type="button"
            className="top-nav-zen-btn"
            onClick={onEnterZen}
            aria-label="เข้าสู่โหมด Zen เต็มจอ"
            title="โหมด Zen เต็มจอ (ซ่อนหน้าต่างเพื่อโฟกัส)"
          >
            <span className="zen-btn-icon" aria-hidden="true">⛶</span>
            <span className="zen-btn-label">Zen</span>
          </button>

          <button
            type="button"
            className={`top-nav-focus-btn${focusMode ? ' top-nav-focus-btn--on' : ''}`}
            onClick={onToggleFocusMode}
            aria-pressed={focusMode}
            aria-label={focusMode ? 'ปิดโหมดนิ่ง' : 'เปิดโหมดนิ่ง'}
            title="หยุดภาพเคลื่อนไหวเพื่อลดการรบกวนสายตา"
          >
            <LiquidGlassIcon
              name="focus"
              tone={focusMode ? 'meadow' : 'neutral'}
              size="sm"
              shape="circle"
            />
            <span className="focus-btn-label">
              {focusMode ? 'โหมดนิ่ง: เปิด' : 'โหมดนิ่ง'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
