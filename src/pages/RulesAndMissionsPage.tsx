import React, { useState } from 'react';
import { BookOpen, Check, Compass, Play } from 'lucide-react';
import { DUET_MISSIONS } from '../data/missions';
import { RULES_SECTIONS } from '../data/rulesContent';
import { DuetMission } from '../types/game';

interface RulesAndMissionsPageProps {
  completedMissions: string[];
  onToggleMissionCompleted: (id: string) => void;
  onStartMission: (mission: DuetMission) => void;
}

export const RulesAndMissionsPage: React.FC<RulesAndMissionsPageProps> = ({
  completedMissions,
  onToggleMissionCompleted,
  onStartMission,
}) => {
  const [tab, setTab] = useState<'missions' | 'rules'>('missions');
  const [selectedMission, setSelectedMission] = useState<DuetMission>(DUET_MISSIONS[0]);
  const [ruleFilter, setRuleFilter] = useState<'all' | 'classic' | 'duet' | 'clues' | 'hybrid'>('all');

  const isUnlocked = (m: DuetMission): boolean => {
    if (m.starter) return true;
    if (completedMissions.includes(m.id)) return true;
    return m.connectsTo.some((neighborId) => completedMissions.includes(neighborId));
  };

  // Deduplicated edges for SVG map routes
  const edges: Array<[DuetMission, DuetMission]> = [];
  const seenEdge = new Set<string>();
  for (const m of DUET_MISSIONS) {
    for (const targetId of m.connectsTo) {
      const key = [m.id, targetId].sort().join('--');
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      const target = DUET_MISSIONS.find((x) => x.id === targetId);
      if (target) edges.push([m, target]);
    }
  }

  const visibleRules =
    ruleFilter === 'all'
      ? RULES_SECTIONS
      : RULES_SECTIONS.filter((r) => r.category === ruleFilter);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-10 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-wide text-stone-100">
            Правила и Карта миссий
          </h1>
          <p className="text-xs text-stone-400 mt-0.5 tabular-nums">
            Официальные правила Базовой, Дуэта и 18+ · Пройдено миссий: {completedMissions.length}/{DUET_MISSIONS.length}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#1B1815] border border-stone-800 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setTab('missions')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'missions' ? 'bg-emerald-700/80 text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <Compass className="w-4 h-4" />
            Карта миссий
          </button>
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              tab === 'rules' ? 'bg-stone-700 text-white' : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Справочник
          </button>
        </div>
      </div>

      {tab === 'missions' ? (
        <div className="space-y-5">
          {/* Interactive Mission Map Canvas */}
          <div className="rounded-3xl bg-[#162019] border border-emerald-900/60 p-4 overflow-x-auto">
            <div className="relative min-w-[660px] h-[390px] mx-auto">
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {edges.map(([a, b]) => {
                  const activePath =
                    completedMissions.includes(a.id) || completedMissions.includes(b.id);
                  return (
                    <line
                      key={`${a.id}-${b.id}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={activePath ? '#34D399' : '#2D4A38'}
                      strokeWidth={activePath ? 0.5 : 0.35}
                      strokeDasharray={activePath ? undefined : '1 1'}
                    />
                  );
                })}
              </svg>

              {DUET_MISSIONS.map((m) => {
                const done = completedMissions.includes(m.id);
                const unlocked = isUnlocked(m);
                const isSelected = selectedMission.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMission(m)}
                    style={{ left: `${m.x}%`, top: `${m.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group transition-transform ${
                      isSelected ? 'scale-110 z-20' : 'z-10 hover:scale-105'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold transition-colors ${
                        done
                          ? 'bg-emerald-500 border-emerald-200 text-stone-950'
                          : isSelected
                          ? 'bg-amber-500 border-amber-200 text-stone-950'
                          : unlocked
                          ? 'bg-[#1D3324] border-emerald-400 text-emerald-200'
                          : 'bg-stone-900 border-stone-600 text-stone-500'
                      }`}
                    >
                      {done ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : ''}
                    </span>
                    <span
                      className={`mt-0.5 px-1.5 py-0.5 rounded bg-[#0E1610]/90 text-[10px] font-medium whitespace-nowrap tabular-nums ${
                        isSelected
                          ? 'text-amber-300'
                          : done
                          ? 'text-emerald-300'
                          : unlocked
                          ? 'text-stone-100'
                          : 'text-stone-500'
                      }`}
                    >
                      {m.name} {m.turns}–{m.mistakes}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Mission Details & Launch Bar */}
          <div className="rounded-2xl bg-[#1B1815] border border-stone-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs text-emerald-400 font-medium">
                {completedMissions.includes(selectedMission.id)
                  ? 'Миссия выполнена'
                  : isUnlocked(selectedMission)
                  ? 'Доступна для прохождения'
                  : 'Рекомендуется пройти соседний город, но можно запустить сразу'}
              </div>
              <h2 className="text-2xl font-display font-bold tracking-wide text-stone-100">
                {selectedMission.name} · {selectedMission.turns}–{selectedMission.mistakes}
              </h2>
              <p className="text-xs text-stone-400 tabular-nums">
                Ходов (жетонов времени): {selectedMission.turns} · Допустимых ошибок: {selectedMission.mistakes}
                {selectedMission.mistakes < selectedMission.turns
                  ? ` · Жетонов с галочкой: ${selectedMission.turns - selectedMission.mistakes} (превышение лимита ошибок стоит 2 жетона)`
                  : ' · Стандартный запас без штрафа x2'}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleMissionCompleted(selectedMission.id)}
                className="min-h-[46px] px-4 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium whitespace-nowrap transition-colors"
              >
                {completedMissions.includes(selectedMission.id)
                  ? 'Снять отметку'
                  : 'Отметить пройденной'}
              </button>
              <button
                type="button"
                onClick={() => onStartMission(selectedMission)}
                className="min-h-[46px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                Играть
              </button>
            </div>
          </div>

          {/* Compact City Directory for easy mobile tapping */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {DUET_MISSIONS.map((m) => {
              const done = completedMissions.includes(m.id);
              const active = selectedMission.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMission(m)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-emerald-950/50 border-emerald-500 text-stone-50'
                      : done
                      ? 'bg-[#17211A] border-emerald-900/70 text-emerald-100'
                      : 'bg-[#1B1815] border-stone-800 text-stone-300 hover:border-stone-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="truncate">{m.name}</span>
                    {done && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[11px] font-mono text-stone-400 mt-0.5 tabular-nums">
                    {m.turns} ходов · {m.mistakes} ош.
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Rule Category Filter */}
          <div className="flex items-center gap-1 p-1 bg-[#1B1815] border border-stone-800 rounded-xl overflow-x-auto">
            {([
              { id: 'all', label: 'Все разделы' },
              { id: 'classic', label: 'Базовая' },
              { id: 'duet', label: 'Дуэт' },
              { id: 'clues', label: 'Подсказки' },
              { id: 'hybrid', label: 'Гибридный режим' },
            ] as const).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setRuleFilter(f.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  ruleFilter === f.id
                    ? 'bg-stone-700 text-white'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleRules.map((section) => (
              <section
                key={section.id}
                className="rounded-2xl bg-[#1B1815] border border-stone-800 p-5 space-y-4"
              >
                <h2 className="font-display text-xl font-semibold tracking-wide text-stone-100">
                  {section.title}
                </h2>
                <div className="space-y-3.5 divide-y divide-stone-800/80">
                  {section.items.map((item, idx) => (
                    <div key={item.heading} className={idx > 0 ? 'pt-3.5' : ''}>
                      <h3 className="text-sm font-semibold text-amber-400/95 mb-1">
                        {item.heading}
                      </h3>
                      <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
