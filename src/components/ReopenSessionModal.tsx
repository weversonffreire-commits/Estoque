import React, { useState } from 'react';
import { InventorySession, User } from '../types';
import { RotateCcw, AlertTriangle, X, Check } from 'lucide-react';

interface ReopenSessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: InventorySession;
  user: User;
  onConfirmReopen: (reason: string) => void;
}

export const ReopenSessionModal: React.FC<ReopenSessionModalProps> = ({
  isOpen,
  onClose,
  session,
  user,
  onConfirmReopen,
}) => {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirmReopen(reason.trim() || 'Ajuste e recontagem de estoque');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-6 text-center border-b border-slate-100 bg-slate-50">
          <div className="w-14 h-14 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center mb-3 shadow-xs">
            <RotateCcw className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900">Reabrir Sessão de Contagem</h3>
          <p className="text-xs text-slate-500 mt-1">
            Esta ação reativará a contagem para correções e recontagens de produtos.
          </p>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p>
              Ao reabrir, você poderá alterar as contagens de qualquer item e gerar novas versões atualizadas do arquivo CSV.
            </p>
          </div>

          <div>
            <label className="block text-slate-700 font-bold mb-1">
              Motivo da Reabertura (Auditoria):
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ex: Identificado erro de contagem no Corredor 3..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-amber-500 shadow-2xs"
            />
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>Confirmar Reabertura</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
