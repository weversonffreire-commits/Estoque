import React, { useState, useMemo, useDeferredValue } from 'react';
import { InventorySession, InventoryItem, User } from '../types';
import { formatCurrencyBRL } from '../utils/kpiCalculator';
import {
  Plus,
  Trash2,
  Copy,
  Layers,
  Edit3,
  Search,
  CheckSquare,
  Square,
  AlertTriangle,
  CheckCircle2,
  SlidersHorizontal,
  X,
  Check,
  ArrowUpDown,
  Filter,
  PackagePlus,
  Download,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';

interface ProductManagementProps {
  session: InventorySession;
  user: User;
  onUpdateItems: (updatedItems: InventoryItem[], logAction?: string) => void;
  onOpenColumnManager: () => void;
  initialFilter?: string;
}

export const ProductManagement: React.FC<ProductManagementProps> = ({
  session,
  user,
  onUpdateItems,
  onOpenColumnManager,
  initialFilter = 'all',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [statusFilter, setStatusFilter] = useState<string>(initialFilter);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [sortField, setSortField] = useState<string>('sku');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isBatchDuplicateOpen, setIsBatchDuplicateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  // Form states
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [batchDuplicateSuffix, setBatchDuplicateSuffix] = useState('-COPIA');
  const [batchDuplicateLocation, setBatchDuplicateLocation] = useState('');

  // Reset page when filter or search changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (filter: string) => {
    setStatusFilter(filter);
    setCurrentPage(1);
  };

  // Memoized Fast Filtering
  const filteredItems = useMemo(() => {
    const term = deferredSearchTerm.toLowerCase().trim();
    return session.items.filter((item) => {
      // Status filter
      if (statusFilter === 'pending' && item.countedQty !== null) return false;
      if (statusFilter === 'match' && (item.countedQty === null || item.countedQty !== item.systemQty)) return false;
      if (statusFilter === 'surplus' && (item.countedQty === null || item.countedQty <= item.systemQty)) return false;
      if (statusFilter === 'shortage' && (item.countedQty === null || item.countedQty >= item.systemQty)) return false;
      if (statusFilter === 'divergent' && (item.countedQty === null || item.countedQty === item.systemQty)) return false;

      // Search term
      if (!term) return true;
      return (
        item.sku.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term) ||
        item.location.toLowerCase().includes(term) ||
        Object.values(item.raw).some((v) => String(v).toLowerCase().includes(term))
      );
    });
  }, [session.items, statusFilter, deferredSearchTerm]);

  // Memoized Fast Sorting
  const sortedItems = useMemo(() => {
    const list = [...filteredItems];
    list.sort((a, b) => {
      const valA: unknown = a[sortField as keyof InventoryItem] ?? a.raw[sortField] ?? '';
      const valB: unknown = b[sortField as keyof InventoryItem] ?? b.raw[sortField] ?? '';

      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortDirection === 'asc' ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
    return list;
  }, [filteredItems, sortField, sortDirection]);

  // Pagination Slice
  const totalPages = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (validCurrentPage - 1) * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, validCurrentPage, pageSize]);

  // Fast O(1) selection lookup
  const selectedItemIdsSet = useMemo(() => new Set(selectedItemIds), [selectedItemIds]);

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  // Selection handlers
  const handleSelectPage = () => {
    const pageIds = paginatedItems.map((i) => i.id);
    const allPageSelected = pageIds.every((id) => selectedItemIdsSet.has(id));
    if (allPageSelected) {
      setSelectedItemIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedItemIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleSelectAllFiltered = () => {
    if (selectedItemIds.length === filteredItems.length && filteredItems.length > 0) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(filteredItems.map((i) => i.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  // Delete Individual Product
  const handleDeleteSingle = (item: InventoryItem) => {
    if (confirm(`Deseja realmente excluir o produto "${item.sku} - ${item.description}" do inventário?`)) {
      const updated = session.items.filter((i) => i.id !== item.id);
      setSelectedItemIds((prev) => prev.filter((id) => id !== item.id));
      onUpdateItems(updated, `Excluiu o produto ${item.sku}`);
    }
  };

  // Batch Delete Products
  const handleBatchDelete = () => {
    if (selectedItemIds.length === 0) return;
    if (
      confirm(
        `Confirma a exclusão de ${selectedItemIds.length} produto(s) selecionado(s)? Esta ação removerá os itens da lista.`
      )
    ) {
      const updated = session.items.filter((i) => !selectedItemIdsSet.has(i.id));
      const count = selectedItemIds.length;
      setSelectedItemIds([]);
      onUpdateItems(updated, `Excluiu ${count} produto(s) em lote`);
    }
  };

  // Duplicate Single Product
  const handleDuplicateSingle = (item: InventoryItem) => {
    const newSku = `${item.sku}-DUP`;
    const newId = `item-${Date.now()}-${newSku.replace(/\s+/g, '_')}`;
    const newRaw = { ...item.raw };
    if (session.columnMappings.skuCol) {
      newRaw[session.columnMappings.skuCol] = newSku;
    }

    const newItem: InventoryItem = {
      ...item,
      id: newId,
      sku: newSku,
      raw: newRaw,
      countedQty: null,
      status: 'not_counted',
      countedAt: null,
      countedBy: null,
      notes: `Duplicado de ${item.sku}`,
      historyLogs: [],
    };

    const updated = [newItem, ...session.items];
    onUpdateItems(updated, `Duplicou o produto ${item.sku} para ${newSku}`);
  };

  // Batch Duplicate Selected Products
  const handleBatchDuplicateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItemIds.length === 0) return;

    const selectedItems = session.items.filter((i) => selectedItemIdsSet.has(i.id));
    const duplicatedItems: InventoryItem[] = selectedItems.map((item, idx) => {
      const newSku = `${item.sku}${batchDuplicateSuffix}`;
      const newId = `item-batch-${Date.now()}-${idx}-${newSku.replace(/\s+/g, '_')}`;
      const newRaw = { ...item.raw };
      
      if (session.columnMappings.skuCol) {
        newRaw[session.columnMappings.skuCol] = newSku;
      }
      if (batchDuplicateLocation && session.columnMappings.locationCol) {
        newRaw[session.columnMappings.locationCol] = batchDuplicateLocation;
      }

      return {
        ...item,
        id: newId,
        sku: newSku,
        location: batchDuplicateLocation || item.location,
        raw: newRaw,
        countedQty: null,
        status: 'not_counted',
        countedAt: null,
        countedBy: null,
        notes: `Duplicado em lote a partir de ${item.sku}`,
        historyLogs: [],
      };
    });

    const updated = [...duplicatedItems, ...session.items];
    const count = duplicatedItems.length;
    setIsBatchDuplicateOpen(false);
    setSelectedItemIds([]);
    onUpdateItems(updated, `Duplicou ${count} produto(s) em massa com sufixo "${batchDuplicateSuffix}"`);
  };

  // Open Create Modal
  const handleOpenCreateModal = () => {
    const initialRaw: Record<string, string> = {};
    session.headers.forEach((h) => {
      initialRaw[h] = '';
    });
    setFormData(initialRaw);
    setIsCreateModalOpen(true);
  };

  // Save New Product
  const handleCreateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const skuCol = session.columnMappings.skuCol;
    const descCol = session.columnMappings.descCol;
    const qtyCol = session.columnMappings.systemQtyCol;

    const sku = formData[skuCol] || `ITEM-${Date.now()}`;
    const desc = formData[descCol] || 'Novo Produto';
    const sysQty = parseFloat(formData[qtyCol] || '0') || 0;
    const unitPrice = session.columnMappings.unitPriceCol
      ? parseFloat(formData[session.columnMappings.unitPriceCol] || '0') || 0
      : 0;
    const location = session.columnMappings.locationCol
      ? formData[session.columnMappings.locationCol] || 'Geral'
      : 'Geral';
    const category = session.columnMappings.categoryCol
      ? formData[session.columnMappings.categoryCol] || 'Geral'
      : 'Geral';

    const newItem: InventoryItem = {
      id: `item-${Date.now()}-${sku.replace(/\s+/g, '_')}`,
      sku,
      description: desc,
      systemQty: sysQty,
      countedQty: null,
      status: 'not_counted',
      unitPrice,
      location,
      category,
      raw: { ...formData },
      countedAt: null,
      countedBy: null,
      notes: 'Criado manualmente pelo operador',
      historyLogs: [],
    };

    const updated = [newItem, ...session.items];
    setIsCreateModalOpen(false);
    onUpdateItems(updated, `Criou novo produto ${newItem.sku}`);
  };

  // Open Edit Modal
  const handleOpenEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    const rawData: Record<string, string> = {};
    session.headers.forEach((h) => {
      rawData[h] = item.raw[h] !== undefined ? String(item.raw[h]) : '';
    });
    setFormData(rawData);
    setIsEditModalOpen(true);
  };

  // Save Edit Product
  const handleEditProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    const skuCol = session.columnMappings.skuCol;
    const descCol = session.columnMappings.descCol;
    const qtyCol = session.columnMappings.systemQtyCol;

    const sku = formData[skuCol] || editingItem.sku;
    const desc = formData[descCol] || editingItem.description;
    const sysQty = parseFloat(formData[qtyCol] || '0') || 0;
    const unitPrice = session.columnMappings.unitPriceCol
      ? parseFloat(formData[session.columnMappings.unitPriceCol] || '0') || 0
      : editingItem.unitPrice;
    const location = session.columnMappings.locationCol
      ? formData[session.columnMappings.locationCol] || 'Geral'
      : editingItem.location;
    const category = session.columnMappings.categoryCol
      ? formData[session.columnMappings.categoryCol] || 'Geral'
      : editingItem.category;

    const updatedItem: InventoryItem = {
      ...editingItem,
      sku,
      description: desc,
      systemQty: sysQty,
      unitPrice,
      location,
      category,
      raw: { ...formData },
    };

    // Re-evaluate status
    if (updatedItem.countedQty !== null) {
      if (updatedItem.countedQty === updatedItem.systemQty) {
        updatedItem.status = 'match';
      } else if (updatedItem.countedQty > updatedItem.systemQty) {
        updatedItem.status = 'divergent_surplus';
      } else {
        updatedItem.status = 'divergent_shortage';
      }
    }

    const updated = session.items.map((i) => (i.id === editingItem.id ? updatedItem : i));
    setIsEditModalOpen(false);
    setEditingItem(null);
    onUpdateItems(updated, `Editou dados do produto ${updatedItem.sku}`);
  };

  // Batch mark as counted equal to system
  const handleBatchMarkAsMatched = () => {
    if (selectedItemIds.length === 0) return;
    const updated = session.items.map((item) => {
      if (selectedItemIdsSet.has(item.id)) {
        return {
          ...item,
          countedQty: item.systemQty,
          status: 'match' as const,
          countedAt: new Date().toISOString(),
          countedBy: user.name,
        };
      }
      return item;
    });
    const count = selectedItemIds.length;
    setSelectedItemIds([]);
    onUpdateItems(updated, `Confirmou ${count} item(ns) com contagem igual ao sistema`);
  };

  // Dynamic additional headers
  const dynamicHeaders = useMemo(() => {
    return session.headers.filter(
      (h) =>
        h !== session.columnMappings.skuCol &&
        h !== session.columnMappings.descCol &&
        h !== session.columnMappings.systemQtyCol
    );
  }, [session.headers, session.columnMappings]);

  return (
    <div className="space-y-4">
      
      {/* Action Bar: Search, Filters, New Product, Batch Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Pesquisar em qualquer coluna (Código, Descrição, Lote, Local)..."
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
            />
          </div>

          {/* Primary Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleOpenCreateModal}
              className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Produto</span>
            </button>

            <button
              onClick={onOpenColumnManager}
              className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
              <span>Gerenciar Colunas</span>
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-slate-400 font-bold text-[10px] uppercase tracking-wider mr-1">Filtrar:</span>
            <button
              onClick={() => handleStatusFilterChange('all')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'all' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              Todos ({session.items.length})
            </button>
            <button
              onClick={() => handleStatusFilterChange('pending')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'pending' ? 'bg-amber-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              Não Contados ({session.items.filter((i) => i.countedQty === null).length})
            </button>
            <button
              onClick={() => handleStatusFilterChange('match')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'match' ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              Bateu ({session.items.filter((i) => i.countedQty !== null && i.countedQty === i.systemQty).length})
            </button>
            <button
              onClick={() => handleStatusFilterChange('surplus')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'surplus' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              Sobra (+) ({session.items.filter((i) => i.countedQty !== null && i.countedQty > i.systemQty).length})
            </button>
            <button
              onClick={() => handleStatusFilterChange('shortage')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                statusFilter === 'shortage' ? 'bg-rose-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              Falta (-) ({session.items.filter((i) => i.countedQty !== null && i.countedQty < i.systemQty).length})
            </button>
          </div>

          {/* Batch Actions Toolbar when items are selected */}
          {selectedItemIds.length > 0 && (
            <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1 rounded-lg">
              <span className="text-blue-700 font-bold text-xs font-mono">
                {selectedItemIds.length} selecionado(s)
              </span>
              <button
                onClick={() => setIsBatchDuplicateOpen(true)}
                className="px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs"
                title="Duplicar selecionados em massa"
              >
                <Copy className="w-3 h-3" />
                <span>Duplicar em Massa</span>
              </button>
              <button
                onClick={handleBatchMarkAsMatched}
                className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs"
                title="Marcar selecionados com contagem igual ao sistema"
              >
                <Check className="w-3 h-3" />
                <span>Validar Saldo</span>
              </button>
              <button
                onClick={handleBatchDelete}
                className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold flex items-center gap-1 shadow-xs"
                title="Excluir selecionados"
              >
                <Trash2 className="w-3 h-3" />
                <span>Excluir</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Dynamic Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto max-h-[600px]">
          <table className="w-full text-left text-xs border-collapse">
            {/* Table Header */}
            <thead className="sticky top-0 z-20 bg-slate-50 text-slate-700 border-b border-slate-200 font-bold select-none shadow-2xs">
              <tr>
                {/* Select Page / All Checkbox */}
                <th className="px-3 py-3 w-10 text-center">
                  <button 
                    onClick={handleSelectPage} 
                    className="text-slate-400 hover:text-slate-700"
                    title="Selecionar todos da página atual"
                  >
                    {paginatedItems.length > 0 && paginatedItems.every((i) => selectedItemIdsSet.has(i.id)) ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>

                {/* Fixed Essential Columns */}
                <th
                  onClick={() => handleSort('sku')}
                  className="px-3 py-3 cursor-pointer hover:text-blue-600 whitespace-nowrap"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Código / SKU</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                <th
                  onClick={() => handleSort('description')}
                  className="px-3 py-3 cursor-pointer hover:text-blue-600 whitespace-nowrap min-w-[200px]"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Descrição do Produto</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                <th
                  onClick={() => handleSort('systemQty')}
                  className="px-3 py-3 text-right cursor-pointer hover:text-blue-600 whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>Qtd Sistema</span>
                    <ArrowUpDown className="w-3 h-3 text-slate-400" />
                  </div>
                </th>

                <th className="px-3 py-3 text-right whitespace-nowrap">
                  Qtd Contada
                </th>

                <th className="px-3 py-3 text-center whitespace-nowrap">
                  Status & Divergência
                </th>

                {/* Additional Dynamic CSV Columns */}
                {dynamicHeaders.map((header) => (
                  <th
                    key={header}
                    onClick={() => handleSort(header)}
                    className="px-3 py-3 cursor-pointer hover:text-blue-600 whitespace-nowrap text-slate-500 font-mono text-[11px]"
                  >
                    <div className="flex items-center gap-1">
                      <span>{header}</span>
                      <ArrowUpDown className="w-3 h-3 text-slate-400" />
                    </div>
                  </th>
                ))}

                {/* Row Actions */}
                <th className="px-3 py-3 text-right whitespace-nowrap pr-4">
                  Ações
                </th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={10 + dynamicHeaders.length} className="py-16 text-center text-slate-400 text-xs">
                    Nenhum produto encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item) => {
                  const isSelected = selectedItemIdsSet.has(item.id);
                  const isCounted = item.countedQty !== null;
                  const diff = isCounted ? item.countedQty! - item.systemQty : 0;

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? 'bg-blue-50/60' : ''
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="px-3 py-2.5 text-center">
                        <button
                          onClick={() => handleToggleSelect(item.id)}
                          className="text-slate-400 hover:text-slate-700"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>

                      {/* SKU */}
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-600 whitespace-nowrap">
                        {item.sku}
                      </td>

                      {/* Description */}
                      <td className="px-3 py-2.5 font-semibold text-slate-800">
                        <div className="max-w-xs truncate" title={item.description}>
                          {item.description}
                        </div>
                      </td>

                      {/* System Qty */}
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-700">
                        {item.systemQty}
                      </td>

                      {/* Counted Qty */}
                      <td className="px-3 py-2.5 text-right font-mono font-bold">
                        {isCounted ? (
                          <span
                            className={
                              diff === 0
                                ? 'text-emerald-600'
                                : diff > 0
                                ? 'text-blue-600'
                                : 'text-rose-600'
                            }
                          >
                            {item.countedQty}
                          </span>
                        ) : (
                          <span className="text-slate-400">--</span>
                        )}
                      </td>

                      {/* Status / Divergence Badge */}
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        {isCounted ? (
                          diff === 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Correto
                            </span>
                          ) : diff > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200 font-mono">
                              Sobra (+{diff})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 font-mono">
                              Falta ({diff})
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            Pendente
                          </span>
                        )}
                      </td>

                      {/* Dynamic CSV Raw Columns */}
                      {dynamicHeaders.map((header) => (
                        <td
                          key={header}
                          className="px-3 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap"
                        >
                          {item.raw[header] !== undefined && item.raw[header] !== ''
                            ? String(item.raw[header])
                            : '-'}
                        </td>
                      ))}

                      {/* Action buttons (Edit, Duplicate, Delete) */}
                      <td className="px-3 py-2.5 text-right whitespace-nowrap pr-4">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditModal(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                            title="Editar Dados do Produto"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDuplicateSingle(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-colors"
                            title="Duplicar Produto Simples"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteSingle(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 transition-colors"
                            title="Excluir Produto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* High-Performance Pagination Bar */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3 text-slate-600">
            <span>
              Mostrando{' '}
              <strong className="text-slate-900">
                {sortedItems.length === 0 ? 0 : (validCurrentPage - 1) * pageSize + 1}
              </strong>{' '}
              a{' '}
              <strong className="text-slate-900">
                {Math.min(validCurrentPage * pageSize, sortedItems.length)}
              </strong>{' '}
              de <strong className="text-slate-900">{sortedItems.length}</strong> produtos
            </span>

            <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
              <span className="text-slate-500">Linhas por pág:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded bg-white border border-slate-200 text-slate-700 font-semibold focus:outline-none focus:border-blue-500"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value={200}>200</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={validCurrentPage <= 1}
              className="p-1.5 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Primeira Página"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validCurrentPage <= 1}
              className="p-1.5 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Página Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="px-3 py-1 font-mono text-slate-700 font-bold bg-white border border-slate-200 rounded">
              {validCurrentPage} / {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validCurrentPage >= totalPages}
              className="p-1.5 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Próxima Página"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={validCurrentPage >= totalPages}
              className="p-1.5 rounded bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              title="Última Página"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* MODAL: Criar Novo Produto */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <PackagePlus className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Adicionar Novo Produto ao Estoque</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProductSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <p className="text-xs text-slate-500">
                Preencha os campos abaixo. Todos os dados serão sincronizados com as colunas do CSV original:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {session.headers.map((header) => {
                  const isSku = header === session.columnMappings.skuCol;
                  const isDesc = header === session.columnMappings.descCol;
                  const isQty = header === session.columnMappings.systemQtyCol;

                  return (
                    <div key={header} className={isDesc ? 'sm:col-span-2' : ''}>
                      <label className="block text-slate-700 font-bold mb-1">
                        {header} {(isSku || isDesc || isQty) && <span className="text-rose-500">*</span>}
                      </label>
                      <input
                        type={isQty ? 'number' : 'text'}
                        required={isSku || isDesc || isQty}
                        value={formData[header] || ''}
                        onChange={(e) => setFormData({ ...formData, [header]: e.target.value })}
                        placeholder={`Digite ${header}...`}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-500 font-mono text-xs shadow-2xs"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  Cadastrar Produto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Editar Produto */}
      {isEditModalOpen && editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Editar Produto: {editingItem.sku}</h3>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditProductSubmit} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {session.headers.map((header) => {
                  const isSku = header === session.columnMappings.skuCol;
                  const isDesc = header === session.columnMappings.descCol;
                  const isQty = header === session.columnMappings.systemQtyCol;

                  return (
                    <div key={header} className={isDesc ? 'sm:col-span-2' : ''}>
                      <label className="block text-slate-700 font-bold mb-1">
                        {header} {(isSku || isDesc || isQty) && <span className="text-rose-500">*</span>}
                      </label>
                      <input
                        type={isQty ? 'number' : 'text'}
                        required={isSku || isDesc || isQty}
                        value={formData[header] ?? ''}
                        onChange={(e) => setFormData({ ...formData, [header]: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-500 font-mono text-xs shadow-2xs"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition-colors"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Duplicação em Massa */}
      {isBatchDuplicateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Copy className="w-5 h-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">Duplicar Produtos em Massa</h3>
              </div>
              <button
                onClick={() => setIsBatchDuplicateOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Você selecionou <strong className="text-slate-900 font-mono">{selectedItemIds.length}</strong> produtos. Eles serão clonados e inseridos no inventário com as opções abaixo:
            </p>

            <form onSubmit={handleBatchDuplicateSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Sufixo a adicionar no Código / SKU:
                </label>
                <input
                  type="text"
                  required
                  value={batchDuplicateSuffix}
                  onChange={(e) => setBatchDuplicateSuffix(e.target.value)}
                  placeholder="Ex: -LOTE2 ou -SETORB"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-blue-500 shadow-2xs"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Nova Localização / Endereço (Opcional):
                </label>
                <input
                  type="text"
                  value={batchDuplicateLocation}
                  onChange={(e) => setBatchDuplicateLocation(e.target.value)}
                  placeholder="Ex: Corredor Sul - Prat 05"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBatchDuplicateOpen(false)}
                  className="px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-xs transition-colors"
                >
                  Confirmar Duplicação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
