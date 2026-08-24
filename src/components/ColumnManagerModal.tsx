import React, { useState } from 'react';
import { InventorySession, InventoryItem, ColumnMapping } from '../types';
import {
  SlidersHorizontal,
  Trash2,
  Plus,
  X,
  Check,
  AlertTriangle,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';

interface ColumnManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: InventorySession;
  onUpdateHeaders: (
    newHeaders: string[],
    newMapping: ColumnMapping,
    updatedItems: InventoryItem[],
    auditDescription: string
  ) => void;
}

export const ColumnManagerModal: React.FC<ColumnManagerModalProps> = ({
  isOpen,
  onClose,
  session,
  onUpdateHeaders,
}) => {
  const [headers, setHeaders] = useState<string[]>([...session.headers]);
  const [mapping, setMapping] = useState<ColumnMapping>({ ...session.columnMappings });
  const [newColumnName, setNewColumnName] = useState('');
  const [newColumnDefaultValue, setNewColumnDefaultValue] = useState('');

  if (!isOpen) return null;

  const handleRemoveColumn = (headerToRemove: string) => {
    if (
      headerToRemove === mapping.skuCol ||
      headerToRemove === mapping.descCol ||
      headerToRemove === mapping.systemQtyCol
    ) {
      alert(
        `A coluna "${headerToRemove}" é obrigatória (vinculada como Código, Descrição ou Quantidade). Remapeie outra coluna antes de excluí-la.`
      );
      return;
    }

    if (
      confirm(
        `Deseja realmente remover a coluna "${headerToRemove}" do inventário? Os dados desta coluna não serão incluídos na exportação.`
      )
    ) {
      const nextHeaders = headers.filter((h) => h !== headerToRemove);
      setHeaders(nextHeaders);

      // Clean mapping if it was mapped to optional role
      const nextMapping = { ...mapping };
      if (nextMapping.unitPriceCol === headerToRemove) nextMapping.unitPriceCol = undefined;
      if (nextMapping.locationCol === headerToRemove) nextMapping.locationCol = undefined;
      if (nextMapping.categoryCol === headerToRemove) nextMapping.categoryCol = undefined;
      setMapping(nextMapping);
    }
  };

  const handleAddNewColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = newColumnName.trim().toUpperCase().replace(/\s+/g, '_');
    if (!formatted) return;

    if (headers.includes(formatted)) {
      alert('Já existe uma coluna com este nome no inventário.');
      return;
    }

    setHeaders([...headers, formatted]);
    setNewColumnName('');
    setNewColumnDefaultValue('');
  };

  const handleSaveChanges = () => {
    // Update items to strip removed raw keys and add newly added columns
    const updatedItems = session.items.map((item) => {
      const cleanRaw: Record<string, string | number> = {};
      headers.forEach((h) => {
        cleanRaw[h] = item.raw[h] !== undefined ? item.raw[h] : newColumnDefaultValue || '';
      });
      return {
        ...item,
        raw: cleanRaw,
      };
    });

    onUpdateHeaders(
      headers,
      mapping,
      updatedItems,
      `Atualizou estrutura de colunas (Total: ${headers.length} colunas)`
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Gerenciar Colunas da Planilha</h3>
              <p className="text-xs text-slate-500">
                Adicione, remova ou configure as colunas mantidas no inventário e exportação
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* Info callout */}
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p>
              O sistema mantém 100% de todas as colunas dinâmicas encontradas no seu CSV. Use esta tela para excluir colunas indesejadas ou criar novos campos personalizados para a exportação final.
            </p>
          </div>

          {/* Add New Column Form */}
          <form onSubmit={handleAddNewColumn} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 shadow-2xs">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
              Adicionar Nova Coluna ao Documento
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nome da Coluna:</label>
                <input
                  type="text"
                  required
                  value={newColumnName}
                  onChange={(e) => setNewColumnName(e.target.value)}
                  placeholder="Ex: FORNECEDOR ou DATA_VALIDADE"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono uppercase focus:border-blue-500 shadow-2xs"
                />
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">Valor Padrão Inicial (Opcional):</label>
                <input
                  type="text"
                  value={newColumnDefaultValue}
                  onChange={(e) => setNewColumnDefaultValue(e.target.value)}
                  placeholder="Ex: Geral ou Pendente"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:border-blue-500 shadow-2xs"
                />
              </div>
            </div>
            <div className="text-right">
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Incluir Coluna</span>
              </button>
            </div>
          </form>

          {/* Active Columns List with Delete option */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Colunas Ativas ({headers.length}):
              </span>
              <span className="text-slate-500 font-medium">Campos essenciais possuem tags dedicadas</span>
            </div>

            <div className="space-y-2">
              {headers.map((header) => {
                const isSku = header === mapping.skuCol;
                const isDesc = header === mapping.descCol;
                const isQty = header === mapping.systemQtyCol;
                const isCore = isSku || isDesc || isQty;

                return (
                  <div
                    key={header}
                    className="p-3 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-3 shadow-2xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-2 rounded-full bg-blue-600" />
                      <span className="font-mono font-bold text-slate-900 text-xs">{header}</span>
                      {isSku && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                          Código / SKU (Chave)
                        </span>
                      )}
                      {isDesc && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                          Descrição / Nome
                        </span>
                      )}
                      {isQty && (
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                          Saldo / Quantidade
                        </span>
                      )}
                    </div>

                    {!isCore ? (
                      <button
                        onClick={() => handleRemoveColumn(header)}
                        className="px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors flex items-center gap-1.5 font-semibold"
                        title="Excluir esta coluna permanentemente"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Excluir Coluna</span>
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400 italic font-medium">Coluna Essencial</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Cancelar
          </button>
          <button
            onClick={handleSaveChanges}
            className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs flex items-center gap-2 transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>Aplicar Alterações de Coluna</span>
          </button>
        </div>
      </div>
    </div>
  );
};
