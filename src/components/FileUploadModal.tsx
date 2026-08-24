import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  AlertTriangle,
  Check,
  X,
  Trash2,
  Sparkles,
  ArrowRight,
  Info,
  Layers,
  FileCode
} from 'lucide-react';
import { parseCSVContent, buildInventoryItems } from '../utils/csvParser';
import { SAMPLE_DATASETS, SampleDataset } from '../utils/mockSamples';
import { ColumnMapping, InventorySession, User } from '../types';

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
  onSessionLoaded: (newSession: InventorySession) => void;
}

export const FileUploadModal: React.FC<FileUploadModalProps> = ({
  isOpen,
  onClose,
  user,
  onSessionLoaded,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Parsed intermediate state
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<number>(0);
  const [detectedDelimiter, setDetectedDelimiter] = useState<string>(',');
  const [mappings, setMappings] = useState<ColumnMapping>({
    skuCol: '',
    descCol: '',
    systemQtyCol: '',
  });
  const [excludedColumns, setExcludedColumns] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleProcessCSVText = async (content: string, name: string, size = 0) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const parsed = await parseCSVContent(content);
      if (parsed.rawRows.length === 0) {
        throw new Error('O arquivo CSV está vazio ou sem registros válidos.');
      }
      setRawHeaders(parsed.headers);
      setRawRows(parsed.rawRows);
      setFileName(name);
      setFileSize(size);
      setDetectedDelimiter(parsed.delimiter);
      setMappings(parsed.detectedMapping);
      setExcludedColumns([]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao processar o arquivo CSV.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      handleProcessCSVText(content, file.name, file.size);
    };
    reader.onerror = () => {
      setErrorMessage('Erro ao ler o arquivo selecionado.');
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.name.endsWith('.csv') && !file.type.includes('csv') && !file.type.includes('text')) {
      setErrorMessage('Por favor selecione um arquivo com extensão .csv');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const content = ev.target?.result as string;
      handleProcessCSVText(content, file.name, file.size);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleLoadSample = (sample: SampleDataset) => {
    handleProcessCSVText(sample.csvContent, sample.filename, sample.csvContent.length);
  };

  const toggleExcludeColumn = (header: string) => {
    if (header === mappings.skuCol || header === mappings.descCol || header === mappings.systemQtyCol) {
      alert('Esta coluna está vinculada como campo obrigatório (Código, Descrição ou Quantidade). Troque o mapeamento antes de excluí-la.');
      return;
    }
    setExcludedColumns((prev) =>
      prev.includes(header) ? prev.filter((h) => h !== header) : [...prev, header]
    );
  };

  const handleConfirmImport = () => {
    if (!mappings.skuCol || !mappings.descCol || !mappings.systemQtyCol) {
      setErrorMessage('Defina as colunas obrigatórias para Código (SKU), Descrição e Quantidade.');
      return;
    }

    // Filter headers excluding user-deleted ones
    const finalHeaders = rawHeaders.filter((h) => !excludedColumns.includes(h));

    // Filter raw rows to exclude removed columns
    const cleanedRows = rawRows.map((row) => {
      const cleanRow: Record<string, string> = {};
      for (const h of finalHeaders) {
        cleanRow[h] = row[h] !== undefined ? row[h] : '';
      }
      return cleanRow;
    });

    const items = buildInventoryItems(cleanedRows, mappings);

    const newSession: InventorySession = {
      id: `session-${Date.now()}`,
      title: `Inventário - ${fileName.replace(/\.csv$/i, '')}`,
      fileName: fileName,
      fileSize: fileSize,
      delimiter: detectedDelimiter,
      headers: finalHeaders,
      columnMappings: mappings,
      items: items,
      status: 'in_progress',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
      completedBy: null,
      logs: [
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: user.name,
          action: 'import',
          description: `Importou arquivo ${fileName} com ${items.length} itens e ${finalHeaders.length} colunas.`,
        },
      ],
    };

    onSessionLoaded(newSession);
    onClose();
  };

  const activeHeaders = rawHeaders.filter((h) => !excludedColumns.includes(h));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-blue-600">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Importar Arquivo CSV de Estoque</h2>
              <p className="text-xs text-slate-500">
                Suporta estruturas de colunas flexíveis e preserva 100% dos dados originais
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {errorMessage && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block font-bold">Atenção na leitura do CSV:</strong>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}

          {rawHeaders.length === 0 ? (
            <div className="space-y-6">
              {/* Drag and Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
                  dragActive
                    ? 'border-blue-500 bg-blue-50/50'
                    : 'border-slate-300 hover:border-blue-400 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="w-14 h-14 mx-auto mb-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                  <FileSpreadsheet className="w-7 h-7" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 mb-1">
                  Arraste e solte seu arquivo .CSV aqui
                </h3>
                <p className="text-xs text-slate-500 mb-4 max-w-sm mx-auto">
                  Ou clique para selecionar no computador. Delimitadores automáticos (, ; \t) e suporte UTF-8.
                </p>
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors">
                  <UploadCloud className="w-4 h-4" />
                  Procurar Arquivo CSV
                </span>
              </div>

              {/* Sample Datasets Ready to Test */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Ou teste agora com planilhas de exemplo da BGST:
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {SAMPLE_DATASETS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleLoadSample(sample)}
                      className="text-left p-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 transition-all group flex flex-col justify-between shadow-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2 text-xs font-bold text-blue-600 group-hover:text-blue-700 mb-1">
                          <FileCode className="w-3.5 h-3.5" />
                          <span className="truncate">{sample.name}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                          {sample.description}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                        <span className="font-mono">{sample.filename}</span>
                        <span className="text-blue-600 font-bold group-hover:translate-x-0.5 transition-transform">Carregar →</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* CSV Column Mapping & Confirmation Screen */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                    <Check className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900">{fileName}</div>
                    <div className="text-[11px] text-slate-500">
                      {rawRows.length} produtos encontrados • {activeHeaders.length} colunas ativas (Delimitador: "{detectedDelimiter}")
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setRawHeaders([]);
                    setRawRows([]);
                  }}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-md bg-white border border-slate-200 shadow-2xs"
                >
                  Trocar Arquivo
                </button>
              </div>

              {/* Dynamic Column Mapping Controls */}
              <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                      Mapeamento Inteligente de Colunas
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Identificamos as colunas automaticamente. Ajuste se necessário:
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {/* SKU Column */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Coluna do Código / SKU <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={mappings.skuCol}
                      onChange={(e) => setMappings({ ...mappings, skuCol: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:border-blue-500 shadow-2xs"
                    >
                      {activeHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Description Column */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Coluna da Descrição / Nome <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={mappings.descCol}
                      onChange={(e) => setMappings({ ...mappings, descCol: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:border-blue-500 shadow-2xs"
                    >
                      {activeHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* System Quantity Column */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Coluna de Saldo / Qtd Sistema <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={mappings.systemQtyCol}
                      onChange={(e) => setMappings({ ...mappings, systemQtyCol: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:border-blue-500 shadow-2xs"
                    >
                      {activeHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Unit Price Column */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Coluna de Preço / Custo (Opcional)
                    </label>
                    <select
                      value={mappings.unitPriceCol || ''}
                      onChange={(e) => setMappings({ ...mappings, unitPriceCol: e.target.value || undefined })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:border-blue-500 shadow-2xs"
                    >
                      <option value="">-- Não Mapear Preço --</option>
                      {activeHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Location Column */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Coluna de Endereço / Local (Opcional)
                    </label>
                    <select
                      value={mappings.locationCol || ''}
                      onChange={(e) => setMappings({ ...mappings, locationCol: e.target.value || undefined })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:border-blue-500 shadow-2xs"
                    >
                      <option value="">-- Não Mapear Localização --</option>
                      {activeHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Category Column */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      Coluna de Categoria / Setor (Opcional)
                    </label>
                    <select
                      value={mappings.categoryCol || ''}
                      onChange={(e) => setMappings({ ...mappings, categoryCol: e.target.value || undefined })}
                      className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:border-blue-500 shadow-2xs"
                    >
                      <option value="">-- Não Mapear Categoria --</option>
                      {activeHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Column Management / Exclusion section */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-800">
                    Colunas Detectadas no Arquivo ({rawHeaders.length}):
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Clique em uma coluna para excluí-la ou mantê-la
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-50 border border-slate-200 max-h-36 overflow-y-auto">
                  {rawHeaders.map((header) => {
                    const isExcluded = excludedColumns.includes(header);
                    const isCore =
                      header === mappings.skuCol ||
                      header === mappings.descCol ||
                      header === mappings.systemQtyCol;

                    return (
                      <button
                        key={header}
                        type="button"
                        onClick={() => toggleExcludeColumn(header)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                          isExcluded
                            ? 'bg-rose-50 text-rose-700 border border-rose-200 line-through opacity-70'
                            : isCore
                            ? 'bg-blue-50 text-blue-700 border border-blue-300 font-bold'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-slate-400 shadow-2xs'
                        }`}
                      >
                        <span>{header}</span>
                        {isExcluded ? (
                          <span className="text-[10px] text-rose-600">(Excluída)</span>
                        ) : (
                          <Trash2 className="w-3 h-3 text-slate-400 hover:text-rose-600" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Preview Table (First 3 rows) */}
              <div>
                <div className="text-xs font-bold text-slate-800 mb-2">
                  Pré-visualização dos Dados (Primeiros Registros):
                </div>
                <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-48 bg-white shadow-2xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold">
                      <tr>
                        {activeHeaders.map((h) => (
                          <th key={h} className="px-3 py-2 whitespace-nowrap font-bold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {rawRows.slice(0, 4).map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80">
                          {activeHeaders.map((h) => (
                            <td key={h} className="px-3 py-1.5 whitespace-nowrap font-mono text-[11px]">
                              {row[h] || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            Cancelar
          </button>

          {rawHeaders.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmImport}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold flex items-center gap-2 shadow-xs transition-colors"
            >
              <span>Iniciar Inventário com {rawRows.length} Itens</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
