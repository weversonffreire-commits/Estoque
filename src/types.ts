export type UserRole = 'operador' | 'supervisor' | 'administrador';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  matricula: string;
  email?: string;
}

export type CountStatus = 'not_counted' | 'match' | 'divergent_surplus' | 'divergent_shortage';

export interface InventoryItem {
  id: string;
  raw: Record<string, string | number>;
  sku: string;
  description: string;
  location: string;
  category: string;
  unitPrice: number;
  systemQty: number;
  countedQty: number | null;
  status: CountStatus;
  countedAt: string | null;
  countedBy: string | null;
  notes?: string;
  historyLogs?: {
    timestamp: string;
    countedBy: string;
    prevQty: number | null;
    newQty: number;
    type: 'manual' | 'scanner' | 'batch' | 'reset';
  }[];
}

export interface ColumnMapping {
  skuCol: string;
  descCol: string;
  systemQtyCol: string;
  unitPriceCol?: string;
  locationCol?: string;
  categoryCol?: string;
}

export type InventorySessionStatus = 'draft' | 'in_progress' | 'paused' | 'completed';

export interface SessionAuditLog {
  id: string;
  timestamp: string;
  user: string;
  action: 'create' | 'import' | 'start' | 'pause' | 'resume' | 'complete' | 'reopen' | 'batch_edit' | 'delete_col' | 'export';
  description: string;
}

export interface InventorySession {
  id: string;
  title: string;
  fileName: string;
  fileSize?: number;
  delimiter: string;
  headers: string[];
  columnMappings: ColumnMapping;
  items: InventoryItem[];
  status: InventorySessionStatus;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  completedBy: string | null;
  reopenedAt?: string | null;
  reopenedBy?: string | null;
  logs: SessionAuditLog[];
}

export interface InventoryKPIs {
  totalItems: number;
  countedItems: number;
  pendingItems: number;
  matchItems: number;
  surplusItems: number;
  shortageItems: number;
  accuracyRate: number; // 0 to 100
  progressRate: number; // 0 to 100
  totalSystemQty: number;
  totalCountedQty: number;
  divergenceQty: number;
  totalSystemValue: number;
  totalCountedValue: number;
  divergenceValue: number;
  surplusValue: number;
  shortageValue: number;
}

export interface CSVExportOptions {
  fileName: string;
  delimiter: ',' | ';';
  mode: 'replace_qty' | 'append_audit_cols' | 'only_divergent';
  includeTimestamp: boolean;
  includeOperator: boolean;
}
