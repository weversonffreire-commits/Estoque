import Papa from 'papaparse';
import { ColumnMapping, InventoryItem, CSVExportOptions } from '../types';

export interface ParseResult {
  headers: string[];
  rawRows: Record<string, string>[];
  detectedMapping: ColumnMapping;
  delimiter: string;
}

// Smart heuristic to automatically detect column roles
export function autoDetectColumns(headers: string[]): ColumnMapping {
  const normalize = (str: string) =>
    str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

  let skuCol = '';
  let descCol = '';
  let systemQtyCol = '';
  let unitPriceCol = '';
  let locationCol = '';
  let categoryCol = '';

  for (const header of headers) {
    const h = normalize(header);

    // SKU / Código / EAN / Barcode / Referencia / ID
    if (!skuCol) {
      if (
        h === 'sku' ||
        h === 'codigo' ||
        h === 'cod' ||
        h === 'ean' ||
        h === 'barcode' ||
        h === 'referencia' ||
        h === 'ref' ||
        h === 'id' ||
        h.includes('codigo') ||
        h.includes('sku') ||
        h.includes('cod_item')
      ) {
        skuCol = header;
        continue;
      }
    }

    // Description / Nome / Produto / Item / Titulo
    if (!descCol) {
      if (
        h === 'descricao' ||
        h === 'nome' ||
        h === 'produto' ||
        h === 'item' ||
        h === 'titulo' ||
        h === 'description' ||
        h.includes('desc') ||
        h.includes('nome_prod') ||
        h.includes('produto')
      ) {
        descCol = header;
        continue;
      }
    }

    // Quantity / Saldo / Estoque / Qtd / Quantidade
    if (!systemQtyCol) {
      if (
        h === 'quantidade' ||
        h === 'qtd' ||
        h === 'saldo' ||
        h === 'estoque' ||
        h === 'estoque_sistema' ||
        h === 'qtd_sistema' ||
        h === 'qty' ||
        h === 'quant' ||
        h.includes('saldo') ||
        h.includes('estoque') ||
        h.includes('qtd')
      ) {
        systemQtyCol = header;
        continue;
      }
    }

    // Unit Price / Valor / Custo / Preco
    if (!unitPriceCol) {
      if (
        h === 'preco' ||
        h === 'custo' ||
        h === 'valor' ||
        h === 'preco_unitario' ||
        h === 'vl_unitario' ||
        h === 'unit_price' ||
        h === 'custo_unitario' ||
        h.includes('preco') ||
        h.includes('custo') ||
        h.includes('valor')
      ) {
        unitPriceCol = header;
        continue;
      }
    }

    // Location / Local / Endereco / Posicao / Almoxarifado / Corredor
    if (!locationCol) {
      if (
        h === 'localizacao' ||
        h === 'local' ||
        h === 'endereco' ||
        h === 'posicao' ||
        h === 'rua' ||
        h === 'almoxarifado' ||
        h === 'prateleira' ||
        h.includes('local') ||
        h.includes('endereco') ||
        h.includes('posicao')
      ) {
        locationCol = header;
        continue;
      }
    }

    // Category / Grupo / Departamento / Familia / Tipo
    if (!categoryCol) {
      if (
        h === 'categoria' ||
        h === 'grupo' ||
        h === 'departamento' ||
        h === 'familia' ||
        h === 'tipo' ||
        h === 'secao' ||
        h.includes('cat') ||
        h.includes('grupo')
      ) {
        categoryCol = header;
        continue;
      }
    }
  }

  // Fallbacks if not detected
  if (!skuCol && headers.length > 0) skuCol = headers[0];
  if (!descCol && headers.length > 1) descCol = headers[1];
  if (!systemQtyCol) {
    // Find numeric column if possible
    const qtyFallback = headers.find(
      (h) => h !== skuCol && h !== descCol && /qtd|quant|saldo|num/i.test(h)
    );
    systemQtyCol = qtyFallback || headers[2] || headers[0];
  }

  return {
    skuCol: skuCol || headers[0] || 'CODIGO',
    descCol: descCol || headers[1] || headers[0] || 'DESCRICAO',
    systemQtyCol: systemQtyCol || 'QUANTIDADE',
    unitPriceCol: unitPriceCol || undefined,
    locationCol: locationCol || undefined,
    categoryCol: categoryCol || undefined,
  };
}

export function parseCSVContent(fileContent: string): Promise<ParseResult> {
  return new Promise((resolve, reject) => {
    // Auto-detect delimiter (, or ; or \t)
    const firstLine = fileContent.split('\n')[0] || '';
    let delimiter = ',';
    const semicolons = (firstLine.match(/;/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;
    const tabs = (firstLine.match(/\t/g) || []).length;

    if (semicolons > commas && semicolons > tabs) {
      delimiter = ';';
    } else if (tabs > commas && tabs > semicolons) {
      delimiter = '\t';
    }

    Papa.parse<Record<string, string>>(fileContent, {
      header: true,
      skipEmptyLines: 'greedy',
      delimiter: delimiter,
      transformHeader: (header) => header.trim(),
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          reject(new Error(`Erro ao ler CSV: ${results.errors[0]?.message || 'Formato inválido'}`));
          return;
        }

        const headers = (results.meta.fields || []).filter(h => h && h.trim().length > 0);
        if (headers.length === 0) {
          reject(new Error('Nenhuma coluna identificada no arquivo CSV.'));
          return;
        }

        const detectedMapping = autoDetectColumns(headers);

        resolve({
          headers,
          rawRows: results.data,
          detectedMapping,
          delimiter,
        });
      },
      error: (error: Error) => {
        reject(error);
      },
    });
  });
}

export function sanitizeNumber(value: string | number | undefined | null): number {
  if (value === undefined || value === null) return 0;
  if (typeof value === 'number') return isNaN(value) ? 0 : value;

  const str = String(value).trim();
  if (!str) return 0;

  // Handle Brazilian currency format (1.234,56 -> 1234.56) or standard format (1,234.56)
  if (str.includes(',') && str.includes('.')) {
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      // 1.234,56
      const clean = str.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
      const parsed = parseFloat(clean);
      return isNaN(parsed) ? 0 : parsed;
    } else {
      // 1,234.56
      const clean = str.replace(/,/g, '').replace(/[^\d.-]/g, '');
      const parsed = parseFloat(clean);
      return isNaN(parsed) ? 0 : parsed;
    }
  } else if (str.includes(',')) {
    // 123,45
    const clean = str.replace(',', '.').replace(/[^\d.-]/g, '');
    const parsed = parseFloat(clean);
    return isNaN(parsed) ? 0 : parsed;
  }

  const clean = str.replace(/[^\d.-]/g, '');
  const parsed = parseFloat(clean);
  return isNaN(parsed) ? 0 : parsed;
}

export function buildInventoryItems(
  rawRows: Record<string, string>[],
  mapping: ColumnMapping,
  existingItems?: InventoryItem[]
): InventoryItem[] {
  const existingMap = new Map<string, InventoryItem>();
  if (existingItems) {
    existingItems.forEach(item => existingMap.set(item.id, item));
  }

  return rawRows.map((row, index) => {
    const rawSku = String(row[mapping.skuCol] || `ITEM-${index + 1}`).trim();
    const rawDesc = String(row[mapping.descCol] || `Produto ${index + 1}`).trim();
    const rawQty = sanitizeNumber(row[mapping.systemQtyCol]);
    const rawPrice = mapping.unitPriceCol ? sanitizeNumber(row[mapping.unitPriceCol]) : 0;
    const rawLoc = mapping.locationCol ? String(row[mapping.locationCol] || '').trim() : 'Geral';
    const rawCat = mapping.categoryCol ? String(row[mapping.categoryCol] || '').trim() : 'Padrão';

    const uniqueId = `item-${index + 1}-${rawSku.replace(/\s+/g, '_')}`;

    // Preserve previously counted quantity if matching
    const existing = existingMap.get(uniqueId);
    const countedQty = existing ? existing.countedQty : null;

    let status: InventoryItem['status'] = 'not_counted';
    if (countedQty !== null) {
      if (countedQty === rawQty) {
        status = 'match';
      } else if (countedQty > rawQty) {
        status = 'divergent_surplus';
      } else {
        status = 'divergent_shortage';
      }
    }

    return {
      id: uniqueId,
      raw: { ...row }, // 100% preservation of all columns!
      sku: rawSku,
      description: rawDesc,
      systemQty: rawQty,
      countedQty: countedQty,
      status,
      unitPrice: rawPrice,
      location: rawLoc || 'Geral',
      category: rawCat || 'Geral',
      countedAt: existing?.countedAt || null,
      countedBy: existing?.countedBy || null,
      notes: existing?.notes || '',
      historyLogs: existing?.historyLogs || [],
    };
  });
}

// Generate updated CSV string preserving ALL columns plus chosen audit columns
export function generateExportCSV(
  items: InventoryItem[],
  headers: string[],
  mapping: ColumnMapping,
  options: CSVExportOptions
): string {
  // Determine which columns to output
  const rowsToExport = options.mode === 'only_divergent'
    ? items.filter(item => item.countedQty !== null && item.countedQty !== item.systemQty)
    : items;

  const exportedData = rowsToExport.map(item => {
    // Start with complete raw dictionary preserving exact columns
    const outputRow: Record<string, string | number> = {};

    // Copy all active headers
    for (const h of headers) {
      if (options.mode === 'replace_qty' && h === mapping.systemQtyCol) {
        // Replace original system quantity with the counted quantity (or system if uncounted)
        outputRow[h] = item.countedQty !== null ? item.countedQty : item.systemQty;
      } else {
        outputRow[h] = item.raw[h] !== undefined ? item.raw[h] : '';
      }
    }

    // In append mode or when explicitly requested, add auditing columns
    if (options.mode === 'append_audit_cols' || options.mode === 'only_divergent') {
      outputRow['QTD_CONTADA'] = item.countedQty !== null ? item.countedQty : '';
      outputRow['DIVERGENCIA'] = item.countedQty !== null ? (item.countedQty - item.systemQty) : '';
      
      let statusLabel = 'NAO_CONTADO';
      if (item.countedQty !== null) {
        if (item.countedQty === item.systemQty) statusLabel = 'CORRETO';
        else if (item.countedQty > item.systemQty) statusLabel = 'SOBRA';
        else statusLabel = 'FALTA';
      }
      outputRow['STATUS_CONTAGEM'] = statusLabel;

      if (options.includeTimestamp) {
        outputRow['DATA_CONTAGEM'] = item.countedAt ? new Date(item.countedAt).toLocaleString('pt-BR') : '';
      }
      if (options.includeOperator) {
        outputRow['OPERADOR'] = item.countedBy || '';
      }
      if (item.notes) {
        outputRow['OBSERVACOES'] = item.notes;
      }
    }

    return outputRow;
  });

  return Papa.unparse(exportedData, {
    delimiter: options.delimiter,
    quotes: true,
    header: true,
  });
}

export function triggerDownload(content: string, filename: string, mimeType = 'text/csv;charset=utf-8;') {
  const blob = new Blob(['\uFEFF' + content], { type: mimeType }); // Add BOM for Excel UTF-8
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
