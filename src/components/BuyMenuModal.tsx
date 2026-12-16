import { X } from 'lucide-react';
import { BUY_CATALOG, canPurchaseItem, WEAPONS } from '../game/rules';
import type { BuyItemId, HudSnapshot } from '../game/types';

interface BuyMenuModalProps {
  hud: HudSnapshot;
  onBuy: (itemId: BuyItemId) => void;
  onClose: () => void;
}

function getWeaponStats(itemId: BuyItemId) {
  if (itemId === 'kevlar' || itemId === 'defusekit') return null;
  const spec = WEAPONS[itemId];
  const dmgPct = Math.min(100, Math.round((spec.damage / 112) * 100));
  const rpm = spec.fireInterval > 0 ? Math.min(100, Math.round((1 / spec.fireInterval / 12) * 100)) : 20;
  const apPct = Math.round(spec.armorPenetration * 100);
  return { dmgPct, rpm, apPct };
}

export function BuyMenuModal({ hud, onBuy, onClose }: BuyMenuModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(10, 9, 7, 0.72)' }}>
      <div
        className="w-full max-w-4xl border border-[#f5c156]/40 p-4 sm:p-5 shadow-2xl max-h-[92vh] overflow-y-auto"
        style={{ backgroundColor: 'rgba(20, 17, 14, 0.96)' }}
        role="dialog"
        aria-label="Armory Buy Menu"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3.5">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f5efe6]">
              Tactical Armory · {hud.playerTeam === 'ct' ? 'Counter-Terrorist' : 'Terrorist'}
            </h2>
            <p className="text-xs text-[#b9a890] mt-0.5">
              Hotkeys 1–9, 0, -, =, U, L, X, C or click to equip · Available Cash:{' '}
              <span className="font-mono-num font-bold text-[#6ee774]">${hud.cash}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Buy Menu"
            className="w-8 h-8 flex items-center justify-center border border-white/15 text-[#d4c7b4] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {BUY_CATALOG.map((item) => {
            const check = canPurchaseItem(
              item.id,
              hud.cash,
              hud.armor,
              hud.loadout,
              hud.hasDefuseKit,
              hud.playerTeam,
            );
            const stats = getWeaponStats(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`buy-item-${item.id}`}
                disabled={!check.allowed}
                onClick={() => onBuy(item.id)}
                className={`text-left p-2.5 border transition-colors ${
                  check.allowed
                    ? 'border-white/15 hover:border-[#f5c156] hover:bg-[#f5c156]/10 cursor-pointer'
                    : 'border-white/5 opacity-50 cursor-not-allowed'
                }`}
                style={{ backgroundColor: 'rgba(28, 24, 20, 0.9)' }}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="text-xs font-semibold text-[#f5efe6] truncate">
                    [{item.hotkey}] {item.label}
                  </span>
                  <span
                    className={`font-mono-num text-xs font-bold shrink-0 ${
                      hud.cash >= item.price ? 'text-[#6ee774]' : 'text-[#ef4444]'
                    }`}
                  >
                    ${item.price}
                  </span>
                </div>
                <div className="text-[11px] text-[#b9a890] truncate">
                  {item.category} · {check.allowed ? item.description : check.reason}
                </div>
                {stats && (
                  <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[10px] font-mono-num text-[#9e8f7a]">
                    <div>
                      <div className="flex justify-between"><span>DMG</span><span>{WEAPONS[item.id as keyof typeof WEAPONS].damage}</span></div>
                      <div className="h-1 bg-black/60 mt-0.5"><div className="h-full bg-[#f5c156]" style={{ width: `${stats.dmgPct}%` }} /></div>
                    </div>
                    <div>
                      <div className="flex justify-between"><span>ROF</span><span>{stats.rpm}%</span></div>
                      <div className="h-1 bg-black/60 mt-0.5"><div className="h-full bg-[#7dd3fc]" style={{ width: `${stats.rpm}%` }} /></div>
                    </div>
                    <div>
                      <div className="flex justify-between"><span>AP</span><span>{stats.apPct}%</span></div>
                      <div className="h-1 bg-black/60 mt-0.5"><div className="h-full bg-[#6ee774]" style={{ width: `${stats.apPct}%` }} /></div>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 pt-3 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-semibold bg-[#f5c156] text-[#14110e] hover:bg-[#ffd073] cursor-pointer"
          >
            Return to Match
          </button>
        </div>
      </div>
    </div>
  );
}
