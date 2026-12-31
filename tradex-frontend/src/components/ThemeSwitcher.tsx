import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import { useTheme, type ThemeConfig } from '../context/ThemeContext';

interface ThemeSwitcherProps {
  compact?: boolean;
}

export function ThemeSwitcher({ compact = false }: ThemeSwitcherProps) {
  const { theme, themes, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const lightThemes = themes.filter((t) => t.mode === 'light');
  const darkThemes = themes.filter((t) => t.mode === 'dark');

  const renderThemeRow = (item: ThemeConfig) => {
    const active = item.id === theme.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          setTheme(item.id);
          setOpen(false);
        }}
        className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition ${
          active
            ? 'bg-indigo-50 ring-1 ring-indigo-200/70'
            : 'hover:bg-slate-100'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-black/10 shadow-sm"
            style={{
              background: `linear-gradient(135deg, ${item.swatches[1]} 0%, ${item.swatches[2]} 100%)`,
            }}
          >
            <span
              className="h-2.5 w-2.5 rounded-full border border-white/60"
              style={{ backgroundColor: item.swatches[0] }}
            />
          </span>
          <div>
            <p className="text-xs font-bold text-slate-900 leading-tight">{item.name}</p>
            <p className="text-[11px] text-slate-500">{item.subtitle}</p>
          </div>
        </div>
        {active && (
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-white">
            <Check className="h-3 w-3" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700"
        title={`Theme: ${theme.name} — click to switch`}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-black/10"
          style={{
            background: `linear-gradient(135deg, ${theme.swatches[1]}, ${theme.swatches[2]})`,
          }}
        />
        {!compact && <span className="hidden xl:inline">{theme.name}</span>}
        <Palette className="h-3.5 w-3.5 opacity-75" />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-popover card-elevated absolute right-0 z-50 mt-2 w-72 p-3 shadow-2xl"
        >
          <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Color Themes
            </span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
              5 Presets
            </span>
          </div>

          <div className="space-y-2.5">
            <div>
              <p className="mb-1 flex items-center gap-1 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Sun className="h-3 w-3" />
                Light Editions
              </p>
              <div className="space-y-1">{lightThemes.map(renderThemeRow)}</div>
            </div>

            <div className="border-t border-slate-200 pt-2">
              <p className="mb-1 flex items-center gap-1 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Moon className="h-3 w-3" />
                Dark Terminals
              </p>
              <div className="space-y-1">{darkThemes.map(renderThemeRow)}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
