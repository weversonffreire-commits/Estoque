import { InventoryItem, InventoryKPIs } from '../types';

export function calculateInventoryKPIs(items: InventoryItem[]): InventoryKPIs {
  const totalItems = items.length;
  if (totalItems === 0) {
    return {
      totalItems: 0,
      countedItems: 0,
      pendingItems: 0,
      matchItems: 0,
      surplusItems: 0,
      shortageItems: 0,
      accuracyRate: 100,
      progressRate: 0,
      totalSystemQty: 0,
      totalCountedQty: 0,
      divergenceQty: 0,
      totalSystemValue: 0,
      totalCountedValue: 0,
      divergenceValue: 0,
      surplusValue: 0,
      shortageValue: 0,
    };
  }

  let countedItems = 0;
  let matchItems = 0;
  let surplusItems = 0;
  let shortageItems = 0;

  let totalSystemQty = 0;
  let totalCountedQty = 0;
  let totalSystemValue = 0;
  let totalCountedValue = 0;
  let surplusValue = 0;
  let shortageValue = 0;

  for (const item of items) {
    const sysQty = item.systemQty || 0;
    const price = item.unitPrice || 0;

    totalSystemQty += sysQty;
    totalSystemValue += sysQty * price;

    if (item.countedQty !== null) {
      countedItems++;
      const counted = item.countedQty;
      totalCountedQty += counted;
      totalCountedValue += counted * price;

      const diff = counted - sysQty;
      if (diff === 0) {
        matchItems++;
      } else if (diff > 0) {
        surplusItems++;
        surplusValue += diff * price;
      } else {
        shortageItems++;
        shortageValue += Math.abs(diff) * price;
      }
    }
  }

  const pendingItems = totalItems - countedItems;
  const progressRate = totalItems > 0 ? Math.round((countedItems / totalItems) * 1000) / 10 : 0;
  const accuracyRate = countedItems > 0 ? Math.round((matchItems / countedItems) * 1000) / 10 : 100;
  const divergenceQty = totalCountedQty - totalSystemQty;
  const divergenceValue = totalCountedValue - totalSystemValue;

  return {
    totalItems,
    countedItems,
    pendingItems,
    matchItems,
    surplusItems,
    shortageItems,
    accuracyRate,
    progressRate,
    totalSystemQty,
    totalCountedQty,
    divergenceQty,
    totalSystemValue,
    totalCountedValue,
    divergenceValue,
    surplusValue,
    shortageValue,
  };
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function formatNumberBR(value: number, decimals = 0): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
