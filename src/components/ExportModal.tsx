import React, { useState } from 'react';
import { InventorySession, CSVExportOptions } from '../types';
import { generateExportCSV, triggerDownload } from '../utils/csvParser';
import {
  Download,
  FileSpreadsheet,
  CheckCircle2,
  X,
  Layers,
  Settings2,
  Sparkles,
  FileText
} from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: InventorySession;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  session,
}) => {
  const [options, setOptions] = useState<CSVExportOptions>({
    fileName: 'estoque.csv',
    delimiter: ';',
    mode: 'replace_qty',
    includeTimestamp: true,
    includeOperator: true,
  });

  if (!isOpen) return null;

  // Generate preview of CSV content
  const previewCSV = generateExportCSV(
    session.items.slice(0, 4),
    session.headers,
    session.columnMappings,
    options
  );

  const handleDownload = () => {
    const fullCSV = generateExportCSV(
      session.items,
      session.headers,
      session.columnMappings,
      options
    );

    const safeName = options.fileName.endsWith('.csv')
      ? options.fileName
      : `${options.fileName}.csv`;

    triggerDownload(fullCSV, safeName);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Exportar Arquivo estoque.csv Atualizado</h3>
              <p className="text-xs text-slate-500">
                Preserva todas as {session.headers.length} colunas originais com os saldos físicos apurados
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* Export Mode Selection */}
          <div className="space-y-3">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
              Modo de Atualização dos Dados:
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Option 1: Replace Quantity */}
              <button
                type="button"
                onClick={() => setOptions({ ...options, mode: 'replace_qty' })}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  options.mode === 'replace_qty'
                    ? 'bg-blue-50/80 border-blue-500 text-slate-900 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="font-bold text-slate-900 mb-1 flex items-center justify-between">
                  <span>Atualizar Saldo Real</span>
                  {options.mode === 'replace_qty' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Substitui a coluna <code className="text-blue-600 font-mono font-bold">{session.columnMappings.systemQtyCol}</code> diretamente pelo valor contado. Ideal para reimportar ao ERP.
                </p>
              </button>

              {/* Option 2: Append Audit Columns */}
              <button
                type="button"
                onClick={() => setOptions({ ...options, mode: 'append_audit_cols' })}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  options.mode === 'append_audit_cols'
                    ? 'bg-blue-50/80 border-blue-500 text-slate-900 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="font-bold text-slate-900 mb-1 flex items-center justify-between">
                  <span>Auditoria Completa</span>
                  {options.mode === 'append_audit_cols' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Mantém o saldo original e adiciona colunas extras: <code className="text-blue-600 font-mono">QTD_CONTADA</code>, <code className="text-blue-600 font-mono">DIVERGENCIA</code>, <code className="text-blue-600 font-mono">STATUS</code>.
                </p>
              </button>

              {/* Option 3: Only Divergent */}
              <button
                type="button"
                onClick={() => setOptions({ ...options, mode: 'only_divergent' })}
                className={`p-3.5 rounded-xl border text-left transition-all ${
                  options.mode === 'only_divergent'
                    ? 'bg-blue-50/80 border-blue-500 text-slate-900 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="font-bold text-slate-900 mb-1 flex items-center justify-between">
                  <span>Apenas Divergências</span>
                  {options.mode === 'only_divergent' && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Exporta somente itens que apresentaram Sobra (+) ou Falta (-) para auditoria de perdas e compras.
                </p>
              </button>
            </div>
          </div>

          {/* Export Configurations: Delimiter & Filename */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
              Configurações do Arquivo
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Nome do Arquivo CSV:</label>
                <input
                  type="text"
                  value={options.fileName}
                  onChange={(e) => setOptions({ ...options, fileName: e.target.value })}
                  placeholder="estoque.csv"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-blue-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Separador / Delimitador:</label>
                <select
                  value={options.delimiter}
                  onChange={(e) => setOptions({ ...options, delimiter: e.target.value as ',' | ';' })}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-blue-500 shadow-2xs"
                >
                  <option value=";">Ponto e Vírgula (;) - Padrão Excel Brasil</option>
                  <option value=",">Vírgula (,) - Padrão Internacional</option>
                </select>
              </div>
            </div>
          </div>

          {/* Live Code Preview */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-800">
                Prévia do Conteúdo Gerado ({session.items.length} itens no total):
              </span>
              <span className="text-[11px] text-slate-400">Formato CSV UTF-8</span>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-400 overflow-x-auto whitespace-pre leading-relaxed max-h-40">
              {previewCSV}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Fechar
          </button>
          <button
            onClick={handleDownload}
            className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold shadow-xs flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Baixar {options.fileName} Agora</span>
          </button>
        </div>
      </div>
    </div>
  );
};
