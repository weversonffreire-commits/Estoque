import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { InventorySession, User } from '../types';
import { calculateInventoryKPIs, formatCurrencyBRL } from '../utils/kpiCalculator';
import { playCompleteFanfare } from '../utils/sound';
import {
  CheckCircle2,
  Download,
  AlertTriangle,
  Boxes,
  Sparkles,
  X,
  RotateCcw,
  ArrowRight
} from 'lucide-react';

interface FinishSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: InventorySession;
  user: User;
  onConfirmFinish: () => void;
  onOpenExport: () => void;
}

export const FinishSessionModal: React.FC<FinishSessionModalProps> = ({
  isOpen,
  onClose,
  session,
  user,
  onConfirmFinish,
  onOpenExport,
}) => {
  if (!isOpen) return null;

  const kpis = calculateInventoryKPIs(session.items);

  useEffect(() => {
    // Trigger confetti celebration
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
      playCompleteFanfare();
    } catch {
      // ignore
    }
  }, []);

  const handleFinishAndDownload = () => {
    onConfirmFinish();
    onClose();
    onOpenExport();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-6 text-center bg-slate-50 border-b border-slate-100 relative">
          <div className="w-14 h-14 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center mb-3 shadow-xs">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Fechamento do Inventário</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Finalizar Contagem de Estoque
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Revise os resultados finais da conciliação antes de consolidar os dados
          </p>
        </div>

        {/* Summary KPIs */}
        <div className="p-6 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Itens Contados</span>
              <div className="text-xl font-bold text-slate-900 font-mono-numbers mt-0.5">
                {kpis.countedItems} <span className="text-xs text-slate-400 font-normal">/ {kpis.totalItems}</span>
              </div>
              <span className="text-[10px] text-emerald-600 font-bold">{kpis.progressRate}% concluído</span>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-slate-200 shadow-2xs">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Acuracidade Final</span>
              <div className="text-xl font-bold text-emerald-600 font-mono-numbers mt-0.5">
                {kpis.accuracyRate}%
              </div>
              <span className="text-[10px] text-slate-500">{kpis.matchItems} itens 100% corretos</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex justify-between items-center text-slate-700">
              <span className="font-medium">Divergência Total de Quantidade:</span>
              <strong className={`font-mono text-sm ${kpis.divergenceQty >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>
                {kpis.divergenceQty >= 0 ? `+${kpis.divergenceQty}` : kpis.divergenceQty} un
              </strong>
            </div>
            <div className="flex justify-between items-center text-slate-700">
              <span className="font-medium">Impacto Financeiro Estimado:</span>
              <strong className={`font-mono text-sm ${kpis.divergenceValue >= 0 ? 'text-blue-600' : 'text-rose-600'}`}>
                {kpis.divergenceValue >= 0 ? '+' : ''}{formatCurrencyBRL(kpis.divergenceValue)}
              </strong>
            </div>
            <div className="flex justify-between items-center text-slate-500 text-[11px] pt-2 border-t border-slate-200">
              <span>Sobra (+): <strong className="text-slate-800">{kpis.surplusItems}</strong></span>
              <span>Falta (-): <strong className="text-slate-800">{kpis.shortageItems}</strong></span>
              <span>Pendentes: <strong className="text-slate-800">{kpis.pendingItems}</strong></span>
            </div>
          </div>

          {kpis.pendingItems > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Atenção: Existem <strong>{kpis.pendingItems}</strong> produto(s) ainda não contados. Caso finalize agora, eles manterão o saldo original na exportação padrão.
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-slate-100 bg-slate-50 space-y-2.5">
          <button
            onClick={handleFinishAndDownload}
            className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Finalizar e Baixar estoque.csv Atualizado</span>
          </button>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              onClick={onClose}
              className="flex-1 py-2 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition-colors"
            >
              Continuar Contando
            </button>

            <button
              onClick={() => {
                onConfirmFinish();
                onClose();
              }}
              className="flex-1 py-2 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition-colors"
            >
              Apenas Finalizar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
