import React, { useMemo, useState } from 'react';
import { Check, Eye, Plus, Search, Trash2, X } from 'lucide-react';
import { BUILTIN_WORD_PACKS, WordPack } from '../data/wordPacks';
import { collectWordsFromPacks } from '../utils/gameEngine';

interface WordPacksPageProps {
  selectedPackIds: string[];
  customPacks: WordPack[];
  onChangeSelected: (ids: string[]) => void;
  onAddCustomPack: (pack: WordPack) => void;
  onDeleteCustomPack: (id: string) => void;
  onDone: () => void;
}

export const WordPacksPage: React.FC<WordPacksPageProps> = ({
  selectedPackIds,
  customPacks,
  onChangeSelected,
  onAddCustomPack,
  onDeleteCustomPack,
  onDone,
}) => {
  const [langFilter, setLangFilter] = useState<'all' | 'ru' | 'en'>('ru');
  const [catFilter, setCatFilter] = useState<'all' | 'official' | 'community' | 'adult' | 'custom'>('all');
  const [search, setSearch] = useState('');
  const [previewPack, setPreviewPack] = useState<WordPack | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newLang, setNewLang] = useState<'ru' | 'en'>('ru');
  const [newWordsRaw, setNewWordsRaw] = useState('');

  const allPacks = useMemo(() => [...BUILTIN_WORD_PACKS, ...customPacks], [customPacks]);
  const totalUniqueWords = useMemo(
    () => collectWordsFromPacks(selectedPackIds, customPacks).length,
    [selectedPackIds, customPacks]
  );

  const filteredPacks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allPacks.filter((p) => {
      if (langFilter !== 'all' && p.language !== langFilter) return false;
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [allPacks, langFilter, catFilter, search]);

  const togglePack = (id: string) => {
    if (selectedPackIds.includes(id)) {
      if (selectedPackIds.length === 1) return; // Always keep at least 1 pack
      onChangeSelected(selectedPackIds.filter((x) => x !== id));
    } else {
      onChangeSelected([...selectedPackIds, id]);
    }
  };

  const handleSaveCustom = () => {
    const parsed = Array.from(
      new Set(
        newWordsRaw
          .split(/[\n,;]+/)
          .map((w) => w.trim().toUpperCase())
          .filter((w) => w.length >= 2)
      )
    );
    if (!newName.trim() || parsed.length < 16) return;
    const pack: WordPack = {
      id: `custom_${Date.now()}`,
      name: newName.trim(),
      language: newLang,
      category: 'custom',
      adult: false,
      description: 'Пользовательский словарь',
      words: parsed,
    };
    onAddCustomPack(pack);
    onChangeSelected([...selectedPackIds, pack.id]);
    setNewName('');
    setNewWordsRaw('');
    setCreating(false);
  };

  const parsedCustomCount = useMemo(
    () =>
      new Set(
        newWordsRaw
          .split(/[\n,;]+/)
          .map((w) => w.trim().toUpperCase())
          .filter((w) => w.length >= 2)
      ).size,
    [newWordsRaw]
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-wide text-stone-100">
            Паки слов
          </h1>
          <p className="text-xs text-stone-400 mt-0.5 tabular-nums">
            Выбрано словарей: {selectedPackIds.length} · Уникальных слов в колоде: {totalUniqueWords}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="min-h-[42px] px-3.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Свой пак
          </button>
          <button
            type="button"
            onClick={onDone}
            className="min-h-[42px] px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            Готово
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск словаря..."
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#1B1815] border border-stone-800 text-sm text-stone-100 placeholder:text-stone-500 focus:outline-none focus:border-amber-500/70"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#1B1815] border border-stone-800 rounded-xl">
            {([
              { id: 'ru', label: 'Русский' },
              { id: 'en', label: 'English' },
              { id: 'all', label: 'Все языки' },
            ] as const).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLangFilter(l.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  langFilter === l.id
                    ? 'bg-stone-700 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#1B1815] border border-stone-800 rounded-xl overflow-x-auto">
            {([
              { id: 'all', label: 'Все' },
              { id: 'official', label: 'Официальные' },
              { id: 'community', label: 'Сообщество' },
              { id: 'adult', label: '18+' },
              { id: 'custom', label: 'Свои' },
            ] as const).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCatFilter(c.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  catFilter === c.id
                    ? 'bg-stone-700 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pack List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filteredPacks.map((pack) => {
          const selected = selectedPackIds.includes(pack.id);
          return (
            <div
              key={pack.id}
              className={`rounded-2xl border p-4 flex items-start gap-3 transition-colors ${
                selected
                  ? 'bg-amber-600/12 border-amber-500/75'
                  : 'bg-[#1B1815] border-stone-800 hover:border-stone-700'
              }`}
            >
              <button
                type="button"
                onClick={() => togglePack(pack.id)}
                className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                  selected
                    ? 'bg-amber-500 border-amber-400 text-stone-950'
                    : 'bg-stone-900 border-stone-700 text-transparent'
                }`}
                aria-label={`Выбрать ${pack.name}`}
              >
                <Check className="w-4 h-4 stroke-[3]" />
              </button>

              <div
                className="min-w-0 flex-1 cursor-pointer"
                onClick={() => togglePack(pack.id)}
              >
                <div className="text-sm font-semibold text-stone-100 leading-snug">
                  {pack.name}
                </div>
                <div className="text-xs text-stone-400 mt-0.5 tabular-nums">
                  {pack.words.length} слов · {pack.language === 'ru' ? 'Русский' : 'English'}
                  {pack.adult ? ' · 18+' : ''}
                </div>
                <div className="text-xs text-stone-500 mt-1 line-clamp-1">
                  {pack.description}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setPreviewPack(pack)}
                  className="min-w-[38px] min-h-[38px] rounded-lg bg-stone-900 hover:bg-stone-800 text-stone-400 hover:text-stone-100 flex items-center justify-center transition-colors"
                  aria-label="Посмотреть слова"
                >
                  <Eye className="w-4 h-4" />
                </button>
                {pack.category === 'custom' && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomPack(pack.id)}
                    className="min-w-[38px] min-h-[38px] rounded-lg bg-stone-900 hover:bg-red-950 text-stone-400 hover:text-red-400 flex items-center justify-center transition-colors"
                    aria-label="Удалить словарь"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredPacks.length === 0 && (
        <div className="p-8 rounded-2xl bg-[#1B1815] border border-stone-800 text-center text-sm text-stone-400">
          Словари по вашему фильтру не найдены.
        </div>
      )}

      {/* Preview Words Modal */}
      {previewPack && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setPreviewPack(null)}
        >
          <div
            className="w-full max-w-lg max-h-[82dvh] flex flex-col bg-[#1B1815] border border-stone-800 rounded-t-3xl sm:rounded-3xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-800">
              <div>
                <h3 className="font-display text-lg font-semibold text-stone-100">
                  {previewPack.name}
                </h3>
                <p className="text-xs text-stone-400 tabular-nums">
                  {previewPack.words.length} слов · {previewPack.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPack(null)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-stone-800 text-stone-300 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto pt-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs text-stone-300">
              {previewPack.words.map((w) => (
                <div
                  key={w}
                  className="px-2.5 py-1.5 rounded-lg bg-stone-900/90 border border-stone-800/80 truncate"
                >
                  {w}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Pack Creator Modal */}
      {creating && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setCreating(false)}
        >
          <div
            className="w-full max-w-lg bg-[#1B1815] border border-stone-800 rounded-t-3xl sm:rounded-3xl p-5 space-y-4 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-stone-100">
                Создать свой пак слов
              </h3>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl bg-stone-800 text-stone-300 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Название пака (например: Мемы компании)"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-stone-900 border border-stone-800 text-sm text-stone-100 placeholder:text-stone-500"
              />

              <div className="flex items-center gap-2">
                <span className="text-xs text-stone-400">Язык:</span>
                {(['ru', 'en'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setNewLang(lang)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium ${
                      newLang === lang
                        ? 'bg-stone-700 text-white'
                        : 'bg-stone-900 text-stone-400'
                    }`}
                  >
                    {lang === 'ru' ? 'Русский' : 'English'}
                  </button>
                ))}
              </div>

              <textarea
                value={newWordsRaw}
                onChange={(e) => setNewWordsRaw(e.target.value)}
                rows={6}
                placeholder="Введите слова через запятую или с новой строки (минимум 16 слов)..."
                className="w-full p-3.5 rounded-xl bg-stone-900 border border-stone-800 text-sm text-stone-100 placeholder:text-stone-500 resize-none"
              />

              <div className="flex items-center justify-between text-xs text-stone-400 tabular-nums">
                <span>Найдено уникальных слов: {parsedCustomCount}</span>
                <span>Минимум 16 слов</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveCustom}
              disabled={!newName.trim() || parsedCustomCount < 16}
              className="w-full min-h-[48px] rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 font-semibold text-sm transition-colors"
            >
              Сохранить словарь
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
