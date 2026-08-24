import React, { useState, useRef, useEffect, useMemo, useDeferredValue, useCallback } from 'react';
import { InventorySession, InventoryItem, User } from '../types';
import { playSuccessBeep, playDivergenceBeep } from '../utils/sound';
import { formatCurrencyBRL } from '../utils/kpiCalculator';
import {
  ScanBarcode,
  Search,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  MapPin,
  Tag,
  Package,
  Layers,
  ArrowRight,
  ArrowLeft,
  Check,
  Volume2,
  VolumeX,
  History,
  FileText,
  Filter
} from 'lucide-react';

interface CountingModeProps {
  session: InventorySession;
  user: User;
  onUpdateItemCount: (
    itemId: string,
    countedQty: number,
    notes?: string,
    mode?: 'manual' | 'scanner' | 'batch' | 'reset',
    updatedRaw?: Record<string, any>
  ) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const CountingMode: React.FC<CountingModeProps> = ({
  session,
  user,
  onUpdateItemCount,
  soundEnabled,
  onToggleSound,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(
    session.items[0]?.id || null
  );
  const [manualQtyInput, setManualQtyInput] = useState<string>('');
  const [itemNotes, setItemNotes] = useState<string>('');
  const [rawFields, setRawFields] = useState<Record<string, string>>({});
  const [viewFilter, setViewFilter] = useState<'all' | 'pending' | 'divergent'>('all');
  const [recentCounts, setRecentCounts] = useState<{ id: string; sku: string; desc: string; qty: number; time: string }[]>([]);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRef = useRef<HTMLInputElement>(null);

  // Fast O(1) lookup Map by Item ID
  const itemMap = useMemo(() => {
    const map = new Map<string, InventoryItem>();
    for (const it of session.items) {
      map.set(it.id, it);
    }
    return map;
  }, [session.items]);

  // Fast O(1) lookup Map by SKU and Barcode (case-insensitive)
  const skuLookupMap = useMemo(() => {
    const map = new Map<string, InventoryItem>();
    for (const it of session.items) {
      map.set(it.sku.toLowerCase().trim(), it);
      // If there's an explicit barcode column in raw
      for (const val of Object.values(it.raw)) {
        if (typeof val === 'string' && val.trim().length > 3) {
          map.set(val.toLowerCase().trim(), it);
        }
      }
    }
    return map;
  }, [session.items]);

  // Memoized Filtered Items for Quick Selection List
  const filteredItems = useMemo(() => {
    const q = deferredSearchQuery.toLowerCase().trim();

    return session.items.filter((item) => {
      // Filter by counting view status
      if (viewFilter === 'pending' && item.countedQty !== null) return false;
      if (viewFilter === 'divergent' && (item.countedQty === null || item.countedQty === item.systemQty)) return false;

      // Filter by search query
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        Object.values(item.raw).some((val) => String(val).toLowerCase().includes(q))
      );
    });
  }, [session.items, deferredSearchQuery, viewFilter]);

  // Cap DOM rendering of the left sidebar list to max 60 items for 60fps performance
  const visibleListItems = useMemo(() => {
    return filteredItems.slice(0, 60);
  }, [filteredItems]);

  // Currently active item
  const activeItem = useMemo(() => {
    if (selectedItemId && itemMap.has(selectedItemId)) {
      return itemMap.get(selectedItemId)!;
    }
    return filteredItems[0] || session.items[0] || null;
  }, [selectedItemId, itemMap, filteredItems, session.items]);

  // Keep notes, manual input, and raw fields in sync when selected item changes
  useEffect(() => {
    if (activeItem) {
      setManualQtyInput(activeItem.countedQty !== null ? String(activeItem.countedQty) : '');
      setItemNotes(activeItem.notes || '');

      const initialRaw: Record<string, string> = {};
      session.headers.forEach((h) => {
        initialRaw[h] = activeItem.raw[h] !== undefined && activeItem.raw[h] !== null ? String(activeItem.raw[h]) : '';
      });
      Object.entries(activeItem.raw).forEach(([k, v]) => {
        if (initialRaw[k] === undefined) {
          initialRaw[k] = v !== undefined && v !== null ? String(v) : '';
        }
      });
      setRawFields(initialRaw);
    }
  }, [activeItem?.id, session.headers]);

  // Check if any spreadsheet fields were modified
  const hasRawChanges = useMemo(() => {
    if (!activeItem) return false;
    return Object.entries(rawFields).some(([k, v]) => {
      const orig = activeItem.raw[k] !== undefined && activeItem.raw[k] !== null ? String(activeItem.raw[k]) : '';
      return (v ?? '') !== orig;
    });
  }, [rawFields, activeItem]);

  // Reset raw fields to original item state
  const handleResetRawFields = () => {
    if (!activeItem) return;
    const initialRaw: Record<string, string> = {};
    session.headers.forEach((h) => {
      initialRaw[h] = activeItem.raw[h] !== undefined && activeItem.raw[h] !== null ? String(activeItem.raw[h]) : '';
    });
    Object.entries(activeItem.raw).forEach(([k, v]) => {
      if (initialRaw[k] === undefined) {
        initialRaw[k] = v !== undefined && v !== null ? String(v) : '';
      }
    });
    setRawFields(initialRaw);
  };

  // Focus search bar on mount
  useEffect(() => {
    searchInputRef.current?.focus();
  }, []);

  const executeCount = useCallback(
    (
      itemId: string,
      newQty: number,
      notes?: string,
      type: 'manual' | 'scanner' | 'batch' | 'reset' = 'manual',
      updatedRaw?: Record<string, any>
    ) => {
      const item = itemMap.get(itemId);
      if (!item) return;

      onUpdateItemCount(itemId, newQty, notes, type, updatedRaw);

      // Audio Feedback
      if (soundEnabled) {
        if (newQty === item.systemQty) {
          playSuccessBeep();
        } else {
          playDivergenceBeep();
        }
      }

      // Add to recent counts history
      setRecentCounts((prev) => [
        {
          id: item.id,
          sku: item.sku,
          desc: item.description,
          qty: newQty,
          time: new Date().toLocaleTimeString('pt-BR'),
        },
        ...prev.slice(0, 9),
      ]);
    },
    [itemMap, onUpdateItemCount, soundEnabled]
  );

  // Barcode / Enter key submit handler for search input
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    // Fast O(1) lookup
    const exactMatch = skuLookupMap.get(query.toLowerCase());

    if (exactMatch) {
      setSelectedItemId(exactMatch.id);
      // Fast scanner mode: auto increment +1 if scanned directly
      const current = exactMatch.countedQty !== null ? exactMatch.countedQty : 0;
      const newQty = current + 1;
      executeCount(exactMatch.id, newQty, exactMatch.notes, 'scanner');
      setSearchQuery('');
    } else if (filteredItems.length > 0) {
      setSelectedItemId(filteredItems[0].id);
    }
  };

  const handleQuickAdd = (delta: number) => {
    if (!activeItem) return;
    const current = activeItem.countedQty !== null ? activeItem.countedQty : 0;
    const next = Math.max(0, current + delta);
    setManualQtyInput(String(next));
    executeCount(activeItem.id, next, itemNotes, 'manual', rawFields);
  };

  const advanceToNextItem = () => {
    if (!activeItem) return;
    const currentIndex = filteredItems.findIndex((it) => it.id === activeItem.id);
    if (currentIndex >= 0 && currentIndex < filteredItems.length - 1) {
      const nextItem = filteredItems[currentIndex + 1];
      setSelectedItemId(nextItem.id);
      setTimeout(() => {
        qtyInputRef.current?.focus();
        qtyInputRef.current?.select();
      }, 50);
    }
  };

  const handleDirectQtySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;
    const parsed = parseInt(manualQtyInput, 10);
    const validQty = isNaN(parsed) || parsed < 0 ? 0 : parsed;
    executeCount(activeItem.id, validQty, itemNotes, 'manual', rawFields);
    advanceToNextItem();
  };

  const handleSetSameAsSystem = () => {
    if (!activeItem) return;
    executeCount(activeItem.id, activeItem.systemQty, itemNotes, 'manual', rawFields);
    advanceToNextItem();
  };

  const handleSaveOnlyRawFields = () => {
    if (!activeItem) return;
    const currentQty = activeItem.countedQty !== null ? activeItem.countedQty : activeItem.systemQty;
    executeCount(activeItem.id, currentQty, itemNotes, 'manual', rawFields);
  };

  const handleNextItem = () => {
    advanceToNextItem();
  };

  const handlePrevItem = () => {
    if (!activeItem) return;
    const currentIndex = filteredItems.findIndex((it) => it.id === activeItem.id);
    if (currentIndex > 0) {
      setSelectedItemId(filteredItems[currentIndex - 1].id);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Left Column: Fast Item Selector / Search / Filter List */}
      <div className="lg:col-span-5 space-y-4">
        
        {/* Search Bar with Scanner Support */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <div className="relative">
              <ScanBarcode className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-600" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Bipe com o leitor ou digite SKU / Nome..."
                className="w-full pl-10 pr-20 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-blue-500 focus:bg-white font-mono placeholder:text-slate-400 transition-colors"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
              >
                Buscar
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5 flex items-center justify-between">
              <span>Leitor USB / Bluetooth ativo (Instantâneo)</span>
              <span className="font-mono text-slate-400">Pressione Enter</span>
            </p>
          </form>

          {/* Quick Filter Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80 text-xs">
            <button
              onClick={() => setViewFilter('all')}
              className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                viewFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos ({session.items.length})
            </button>
            <button
              onClick={() => setViewFilter('pending')}
              className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                viewFilter === 'pending' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pendentes ({session.items.filter((i) => i.countedQty === null).length})
            </button>
            <button
              onClick={() => setViewFilter('divergent')}
              className={`flex-1 py-1.5 rounded-md font-semibold transition-all ${
                viewFilter === 'divergent' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Divergentes ({session.items.filter((i) => i.countedQty !== null && i.countedQty !== i.systemQty).length})
            </button>
          </div>
        </div>

        {/* Scrollable Items List */}
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs max-h-[600px] flex flex-col">
          <div className="flex items-center justify-between px-2 pb-2 text-xs font-semibold text-slate-500 border-b border-slate-100 mb-2">
            <span>
              Produtos ({visibleListItems.length}
              {filteredItems.length > visibleListItems.length ? ` de ${filteredItems.length}` : ''})
            </span>
            <span className="text-[11px] text-slate-400">Clique para selecionar</span>
          </div>

          <div className="overflow-y-auto space-y-1.5 flex-1 pr-1">
            {visibleListItems.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                Nenhum produto encontrado para o filtro aplicado.
              </div>
            ) : (
              visibleListItems.map((item) => {
                const isSelected = activeItem?.id === item.id;
                const isCounted = item.countedQty !== null;
                const isMatch = isCounted && item.countedQty === item.systemQty;
                const isSurplus = isCounted && item.countedQty! > item.systemQty;

                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItemId(item.id)}
                    className={`w-full text-left p-3 rounded-lg border transition-all flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-blue-50/80 border-blue-400 text-slate-900 shadow-xs'
                        : 'bg-white border-slate-200/80 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-xs font-bold text-blue-600">{item.sku}</span>
                        {item.location && (
                          <span className="px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 text-[10px]">
                            {item.location}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800 truncate">{item.description}</p>
                    </div>

                    <div className="text-right shrink-0">
                      {isCounted ? (
                        <div className="flex flex-col items-end">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono ${
                              isMatch
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : isSurplus
                                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                            }`}
                          >
                            {item.countedQty} / {item.systemQty}
                          </span>
                          <span className="text-[10px] text-slate-500 mt-0.5 font-medium">
                            {isMatch ? 'Bateu' : isSurplus ? `+${item.countedQty! - item.systemQty}` : `${item.countedQty! - item.systemQty}`}
                          </span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-end">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-mono">
                            Esp: {item.systemQty}
                          </span>
                          <span className="text-[10px] text-amber-600 font-semibold mt-0.5">Pendente</span>
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}

            {filteredItems.length > visibleListItems.length && (
              <div className="p-2 text-center text-xs text-slate-400 font-medium">
                Refine a busca para visualizar os demais {filteredItems.length - visibleListItems.length} itens.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Active Count Card & Action Center */}
      <div className="lg:col-span-7 space-y-4">
        {activeItem ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
            
            {/* Header of Active Item */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-blue-700 text-xs font-mono font-bold">
                    {activeItem.sku}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-blue-600" />
                    {activeItem.location || 'Sem Local'}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs">
                    {activeItem.category || 'Geral'}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 leading-tight">
                  {activeItem.description}
                </h2>
              </div>

              {/* Navigation buttons between items */}
              <div className="flex items-center gap-1.5 self-end sm:self-auto">
                <button
                  onClick={handlePrevItem}
                  className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors shadow-xs"
                  title="Item Anterior"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextItem}
                  className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 transition-colors shadow-xs"
                  title="Próximo Item"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Comparison Display: Expected vs Counted */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Expected / System Quantity Box */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                  Saldo no Sistema (Planilha)
                </span>
                <div className="text-4xl font-bold text-slate-800 font-mono-numbers my-1">
                  {activeItem.systemQty}
                </div>
                <span className="text-[11px] text-slate-500 font-mono">
                  Unit: {formatCurrencyBRL(activeItem.unitPrice)}
                </span>
              </div>

              {/* Physical Counted Quantity Box */}
              <div
                className={`p-4 rounded-xl border text-center transition-all ${
                  activeItem.countedQty === null
                    ? 'bg-slate-50 border-slate-200'
                    : activeItem.countedQty === activeItem.systemQty
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : activeItem.countedQty > activeItem.systemQty
                    ? 'bg-blue-50/70 border-blue-200'
                    : 'bg-rose-50/70 border-rose-200'
                }`}
              >
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block mb-1">
                  Quantidade Contada (Físico)
                </span>
                <div
                  className={`text-4xl font-bold font-mono-numbers my-1 ${
                    activeItem.countedQty === null
                      ? 'text-amber-600'
                      : activeItem.countedQty === activeItem.systemQty
                      ? 'text-emerald-600'
                      : activeItem.countedQty > activeItem.systemQty
                      ? 'text-blue-600'
                      : 'text-rose-600'
                  }`}
                >
                  {activeItem.countedQty !== null ? activeItem.countedQty : '--'}
                </div>

                {activeItem.countedQty !== null ? (
                  <div className="text-xs font-semibold">
                    {activeItem.countedQty === activeItem.systemQty ? (
                      <span className="text-emerald-700 flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Contagem Bateu (100%)
                      </span>
                    ) : activeItem.countedQty > activeItem.systemQty ? (
                      <span className="text-blue-700 flex items-center justify-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Sobra de +{activeItem.countedQty - activeItem.systemQty} un
                      </span>
                    ) : (
                      <span className="text-rose-700 flex items-center justify-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Falta de {activeItem.countedQty - activeItem.systemQty} un
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-[11px] text-amber-600 font-medium">Aguardando contagem</span>
                )}
              </div>
            </div>

            {/* Quick Counting Actions & Numeric Keyboard */}
            <div className="space-y-2">
              <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                Incrementos Rápidos (+ / -)
              </div>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                <button
                  onClick={() => handleQuickAdd(1)}
                  className="py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> 1
                </button>
                <button
                  onClick={() => handleQuickAdd(5)}
                  className="py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> 5
                </button>
                <button
                  onClick={() => handleQuickAdd(10)}
                  className="py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> 10
                </button>
                <button
                  onClick={() => handleQuickAdd(50)}
                  className="py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> 50
                </button>
                <button
                  onClick={() => handleQuickAdd(-1)}
                  className="py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm border border-slate-200 transition-colors flex items-center justify-center gap-1"
                >
                  <Minus className="w-3.5 h-3.5" /> 1
                </button>
                <button
                  onClick={() => handleQuickAdd(-10)}
                  className="py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm border border-slate-200 transition-colors flex items-center justify-center gap-1"
                >
                  <Minus className="w-3.5 h-3.5" /> 10
                </button>
              </div>
            </div>

            {/* Direct Value Input Form */}
            <form onSubmit={handleDirectQtySubmit} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700">
                  Digitar Quantidade Exata / Confirmar:
                </label>
                <button
                  type="button"
                  onClick={handleSetSameAsSystem}
                  className="text-xs text-blue-600 hover:text-blue-700 font-semibold underline underline-offset-2"
                >
                  Definir igual ao sistema ({activeItem.systemQty})
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={qtyInputRef}
                  type="number"
                  min="0"
                  value={manualQtyInput}
                  onChange={(e) => setManualQtyInput(e.target.value)}
                  placeholder="Ex: 45"
                  className="flex-1 px-4 py-2.5 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono text-lg font-bold focus:outline-none focus:border-blue-500 shadow-xs"
                />
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition-colors flex items-center gap-2"
                  title="Salva o valor atual e avança automaticamente para o próximo produto"
                >
                  <Check className="w-4 h-4" />
                  <span>Salvar Contagem</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-80" />
                </button>
              </div>

              {/* Optional Notes */}
              <div>
                <input
                  type="text"
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="Observação da auditoria (Ex: Caixa avariada, Lote divergente)..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-xs"
                />
              </div>
            </form>

            {/* Complete Custom Raw Columns for this Product (Editable) */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-blue-600" />
                  <span className="text-[10px] uppercase font-bold text-slate-600 tracking-wider">
                    Dados Completos da Planilha ({Object.keys(rawFields).length} colunas)
                  </span>
                  {hasRawChanges && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                      Alterações não salvas
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {hasRawChanges && (
                    <button
                      type="button"
                      onClick={handleResetRawFields}
                      className="px-2 py-1 rounded text-[11px] font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-200 transition-colors"
                      title="Reverter alterações para os valores originais deste produto"
                    >
                      Reverter
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveOnlyRawFields}
                    className="px-2.5 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-[11px] transition-colors"
                    title="Salva as alterações cadastrais sem avançar para o próximo produto"
                  >
                    Salvar Dados
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                {Object.keys(rawFields).map((key) => (
                  <div
                    key={key}
                    className="p-2.5 rounded-lg bg-white border border-slate-200 shadow-2xs focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all"
                  >
                    <label className="text-[10px] text-slate-400 block truncate uppercase font-bold tracking-wider mb-1">
                      {key}
                    </label>
                    <input
                      type="text"
                      value={rawFields[key] ?? ''}
                      onChange={(e) =>
                        setRawFields((prev) => ({
                          ...prev,
                          [key]: e.target.value,
                        }))
                      }
                      placeholder="-"
                      className="w-full bg-transparent text-xs font-semibold text-slate-800 font-mono focus:outline-none placeholder:text-slate-300"
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 text-[10px] text-slate-400 italic">
                * As alterações feitas nestes campos serão gravadas automaticamente junto ao salvar a contagem.
              </div>
            </div>

            {/* Operator and audit timestamp */}
            {activeItem.countedAt && (
              <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
                <span>Última contagem: {new Date(activeItem.countedAt).toLocaleString('pt-BR')}</span>
                <span>Operador: <strong className="text-slate-700">{activeItem.countedBy}</strong></span>
              </div>
            )}
          </div>
        ) : (
          <div className="p-12 text-center bg-white border border-slate-200 rounded-xl shadow-xs">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800 mb-1">Nenhum produto selecionado</h3>
            <p className="text-xs text-slate-500">
              Selecione um produto na lista ao lado ou faça uma busca pelo código de barras.
            </p>
          </div>
        )}

        {/* Recent Counting Activity Stream */}
        {recentCounts.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2">
              <History className="w-3.5 h-3.5 text-blue-600" />
              <span>Últimos Itens Contados Nesta Sessão</span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {recentCounts.map((rc, idx) => (
                <button
                  key={`${rc.id}-${idx}`}
                  onClick={() => setSelectedItemId(rc.id)}
                  className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-blue-400 text-left shrink-0 min-w-[140px] text-xs transition-colors"
                >
                  <div className="font-mono text-[11px] font-bold text-blue-600 truncate">{rc.sku}</div>
                  <div className="text-[11px] text-slate-800 font-bold mt-0.5">Qtd: {rc.qty} un</div>
                  <div className="text-[10px] text-slate-400">{rc.time}</div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
