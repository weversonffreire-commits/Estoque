import React, { useState, useEffect, useCallback } from 'react';
import {
  User,
  InventorySession,
  InventoryItem,
  ColumnMapping,
} from './types';
import {
  getStoredUser,
  setStoredUser,
  getActiveSession,
  saveActiveSession,
  getSoundPreference,
  setSoundPreference,
  initializeStorage,
  subscribeToFirebaseSessions,
  clearAllDatabase,
} from './utils/storage';
import { parseCSVContent, buildInventoryItems } from './utils/csvParser';
import { SAMPLE_DATASETS } from './utils/mockSamples';
import { LoginScreen } from './components/LoginScreen';
import { Navbar } from './components/Navbar';
import { DashboardKPIs } from './components/DashboardKPIs';
import { CountingMode } from './components/CountingMode';
import { ProductManagement } from './components/ProductManagement';
import { HistoryAndSessions } from './components/HistoryAndSessions';
import { FileUploadModal } from './components/FileUploadModal';
import { ExportModal } from './components/ExportModal';
import { FinishSessionModal } from './components/FinishSessionModal';
import { ReopenSessionModal } from './components/ReopenSessionModal';
import { ColumnManagerModal } from './components/ColumnManagerModal';
import {
  Boxes,
  UploadCloud,
  FileSpreadsheet,
  ScanBarcode,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Database
} from 'lucide-react';

export default function App() {
  // State
  const [user, setUser] = useState<User | null>(() => getStoredUser());
  const [session, setSession] = useState<InventorySession | null>(() => getActiveSession());
  const [activeTab, setActiveTab] = useState<'dashboard' | 'products' | 'counting' | 'history'>('dashboard');
  const [productStatusFilter, setProductStatusFilter] = useState<string>('all');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => getSoundPreference());
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [isReopenModalOpen, setIsReopenModalOpen] = useState(false);
  const [isColumnManagerOpen, setIsColumnManagerOpen] = useState(false);

  // Hydrate storage from Firebase/IndexedDB on mount
  useEffect(() => {
    initializeStorage().then((hydrated) => {
      if (hydrated.user && !user) {
        setUser(hydrated.user);
      }
      if (hydrated.activeSession) {
        setSession(hydrated.activeSession);
      }
    });

    const unsubscribe = subscribeToFirebaseSessions((sessions) => {
      if (sessions.length === 0) {
        setSession(null);
      } else {
        setSession((current) => {
          if (!current) return sessions[0];
          const match = sessions.find((s) => s.id === current.id);
          return match || sessions[0];
        });
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Save session changes with debounce / auto-save
  const persistSession = useCallback((updatedSession: InventorySession | null) => {
    setSession(updatedSession);
    saveActiveSession(updatedSession);
    setLastSavedAt(new Date());
  }, []);

  // User Auth Handlers
  const handleLogin = (loggedUser: User) => {
    setUser(loggedUser);
    setStoredUser(loggedUser);
  };

  const handleLogout = () => {
    setUser(null);
    setStoredUser(null);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundPreference(next);
  };

  // Inventory Session Handlers
  const handleSessionLoaded = (newSession: InventorySession) => {
    persistSession(newSession);
    setActiveTab('dashboard');
  };

  const handleSavePause = () => {
    if (!session) return;
    const updated: InventorySession = {
      ...session,
      status: 'paused',
      logs: [
        ...session.logs,
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: user?.name || 'Operador',
          action: 'pause',
          description: 'Pausou a contagem para continuar mais tarde.',
        },
      ],
    };
    persistSession(updated);
  };

  const handleStartResume = () => {
    if (!session) return;
    const updated: InventorySession = {
      ...session,
      status: 'in_progress',
      logs: [
        ...session.logs,
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: user?.name || 'Operador',
          action: 'resume',
          description: 'Retomou o processo de contagem física.',
        },
      ],
    };
    persistSession(updated);
  };

  const handleConfirmFinish = () => {
    if (!session) return;
    const updated: InventorySession = {
      ...session,
      status: 'completed',
      completedAt: new Date().toISOString(),
      completedBy: user?.name || 'Operador',
      logs: [
        ...session.logs,
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: user?.name || 'Operador',
          action: 'complete',
          description: 'Finalizou o inventário e consolidou as contagens.',
        },
      ],
    };
    persistSession(updated);
  };

  const handleConfirmReopen = (reason: string) => {
    if (!session) return;
    const updated: InventorySession = {
      ...session,
      status: 'in_progress',
      reopenedAt: new Date().toISOString(),
      reopenedBy: user?.name || 'Operador',
      logs: [
        ...session.logs,
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: user?.name || 'Operador',
          action: 'reopen',
          description: `Reabriu o inventário. Motivo: ${reason}`,
        },
      ],
    };
    persistSession(updated);
  };

  // Update Individual Item Count and Raw Columns
  const handleUpdateItemCount = (
    itemId: string,
    countedQty: number,
    notes?: string,
    mode: 'manual' | 'scanner' | 'batch' | 'reset' = 'manual',
    updatedRaw?: Record<string, any>
  ) => {
    if (!session) return;

    const updatedItems = session.items.map((item) => {
      if (item.id === itemId) {
        const raw = updatedRaw ? { ...item.raw, ...updatedRaw } : item.raw;

        const skuCol = session.columnMappings.skuCol;
        const descCol = session.columnMappings.descCol;
        const qtyCol = session.columnMappings.systemQtyCol;
        const unitPriceCol = session.columnMappings.unitPriceCol;
        const locationCol = session.columnMappings.locationCol;
        const categoryCol = session.columnMappings.categoryCol;

        const sku = updatedRaw && skuCol && updatedRaw[skuCol] !== undefined ? String(updatedRaw[skuCol]) : item.sku;
        const description = updatedRaw && descCol && updatedRaw[descCol] !== undefined ? String(updatedRaw[descCol]) : item.description;
        const systemQty = updatedRaw && qtyCol && updatedRaw[qtyCol] !== undefined ? (parseFloat(String(updatedRaw[qtyCol])) || item.systemQty) : item.systemQty;
        const unitPrice = updatedRaw && unitPriceCol && updatedRaw[unitPriceCol] !== undefined ? (parseFloat(String(updatedRaw[unitPriceCol])) || item.unitPrice) : item.unitPrice;
        const location = updatedRaw && locationCol && updatedRaw[locationCol] !== undefined ? String(updatedRaw[locationCol]) : item.location;
        const category = updatedRaw && categoryCol && updatedRaw[categoryCol] !== undefined ? String(updatedRaw[categoryCol]) : item.category;

        let status: InventoryItem['status'] = 'match';
        if (countedQty > systemQty) status = 'divergent_surplus';
        else if (countedQty < systemQty) status = 'divergent_shortage';

        const historyLogs = item.historyLogs ? [...item.historyLogs] : [];
        historyLogs.unshift({
          timestamp: new Date().toISOString(),
          countedBy: user?.name || 'Operador',
          prevQty: item.countedQty,
          newQty: countedQty,
          type: mode,
        });

        return {
          ...item,
          sku,
          description,
          systemQty,
          unitPrice,
          location,
          category,
          raw,
          countedQty,
          status,
          notes: notes !== undefined ? notes : item.notes,
          countedAt: new Date().toISOString(),
          countedBy: user?.name || 'Operador',
          historyLogs,
        };
      }
      return item;
    });

    const updatedSession: InventorySession = {
      ...session,
      status: session.status === 'paused' ? 'in_progress' : session.status,
      items: updatedItems,
    };

    persistSession(updatedSession);
  };

  // Update Product List (CRUD / Batch operations)
  const handleUpdateItems = (updatedItems: InventoryItem[], logAction?: string) => {
    if (!session) return;

    const logs = [...session.logs];
    if (logAction) {
      logs.push({
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        user: user?.name || 'Operador',
        action: 'batch_edit',
        description: logAction,
      });
    }

    const updatedSession: InventorySession = {
      ...session,
      items: updatedItems,
      logs,
    };

    persistSession(updatedSession);
  };

  // Update Headers & Column Mappings
  const handleUpdateHeaders = (
    newHeaders: string[],
    newMapping: ColumnMapping,
    updatedItems: InventoryItem[],
    auditDescription: string
  ) => {
    if (!session) return;

    const updatedSession: InventorySession = {
      ...session,
      headers: newHeaders,
      columnMappings: newMapping,
      items: updatedItems,
      logs: [
        ...session.logs,
        {
          id: `log-${Date.now()}`,
          timestamp: new Date().toISOString(),
          user: user?.name || 'Operador',
          action: 'delete_col',
          description: auditDescription,
        },
      ],
    };

    persistSession(updatedSession);
  };

  // Navigate to Products tab with a pre-selected filter
  const handleNavigateToProductsWithFilter = (filter = 'all') => {
    setProductStatusFilter(filter);
    setActiveTab('products');
  };

  // If not logged in, render simple login screen
  if (!user) {
    return <LoginScreen onLogin={handleLogin} activeSession={session} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-100 selection:text-blue-900">
      
      {/* Top Navbar & Quick Action Bar */}
      <Navbar
        user={user}
        session={session}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenUpload={() => setIsUploadModalOpen(true)}
        onOpenExport={() => setIsExportModalOpen(true)}
        onOpenFinish={() => setIsFinishModalOpen(true)}
        onOpenReopen={() => setIsReopenModalOpen(true)}
        onOpenColumnManager={() => setIsColumnManagerOpen(true)}
        onSavePause={handleSavePause}
        onStartResume={handleStartResume}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        onLogout={handleLogout}
        lastSavedAt={lastSavedAt}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {session ? (
          <>
            {activeTab === 'dashboard' && (
              <DashboardKPIs
                session={session}
                onNavigateToCounting={() => setActiveTab('counting')}
                onNavigateToProducts={handleNavigateToProductsWithFilter}
                onOpenExport={() => setIsExportModalOpen(true)}
                onSavePause={handleSavePause}
                onOpenReopen={() => setIsReopenModalOpen(true)}
                onOpenFinish={() => setIsFinishModalOpen(true)}
                onOpenColumnManager={() => setIsColumnManagerOpen(true)}
              />
            )}

            {activeTab === 'counting' && (
              <CountingMode
                session={session}
                user={user}
                onUpdateItemCount={handleUpdateItemCount}
                soundEnabled={soundEnabled}
                onToggleSound={handleToggleSound}
              />
            )}

            {activeTab === 'products' && (
              <ProductManagement
                session={session}
                user={user}
                onUpdateItems={handleUpdateItems}
                onOpenColumnManager={() => setIsColumnManagerOpen(true)}
                initialFilter={productStatusFilter}
              />
            )}

            {activeTab === 'history' && (
              <HistoryAndSessions
                currentSession={session}
                user={user}
                onLoadSession={handleSessionLoaded}
                onOpenUpload={() => setIsUploadModalOpen(true)}
                onDatabaseCleared={() => {
                  setSession(null);
                  setActiveTab('dashboard');
                }}
              />
            )}
          </>
        ) : activeTab === 'history' ? (
          <HistoryAndSessions
            currentSession={null}
            user={user}
            onLoadSession={handleSessionLoaded}
            onOpenUpload={() => setIsUploadModalOpen(true)}
            onDatabaseCleared={() => {
              setSession(null);
              setActiveTab('dashboard');
            }}
          />
        ) : (
          /* Empty State if No Active Session */
          <div className="max-w-xl mx-auto my-12 p-8 rounded-2xl bg-white border border-slate-200 text-center shadow-xs space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 mx-auto flex items-center justify-center shadow-xs">
              <Boxes className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Nenhum inventário ativo</h2>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                Banco de Dados <strong>contagem de estoque</strong> conectado no Firebase. Carregue um arquivo .CSV com sua lista de produtos ou selecione uma de nossas bases de exemplo para iniciar a contagem sincronizada.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setIsUploadModalOpen(true)}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm inline-flex items-center gap-2 shadow-xs transition-colors"
              >
                <UploadCloud className="w-5 h-5" />
                <span>Carregar Arquivo CSV de Estoque</span>
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <Database className="w-4 h-4 text-blue-600" />
                <span>Banco de Dados & Sessões</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Bento Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-700">CONTAGEM DE ESTOQUE | BGST</span>
          <span className="text-slate-300">•</span>
          <span>Ambiente de Alta Disponibilidade</span>
        </div>
        <div className="flex items-center gap-2 text-[11px]">
          <span>Operador Ativo: <strong className="text-slate-800">{user.name}</strong></span>
          <span className="text-slate-300">•</span>
          <span className="font-mono text-slate-600">{user.matricula}</span>
        </div>
      </footer>

      {/* Dynamic Modals */}
      <FileUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        user={user}
        onSessionLoaded={handleSessionLoaded}
      />

      {session && (
        <>
          <ExportModal
            isOpen={isExportModalOpen}
            onClose={() => setIsExportModalOpen(false)}
            session={session}
          />

          <FinishSessionModal
            isOpen={isFinishModalOpen}
            onClose={() => setIsFinishModalOpen(false)}
            session={session}
            user={user}
            onConfirmFinish={handleConfirmFinish}
            onOpenExport={() => setIsExportModalOpen(true)}
          />

          <ReopenSessionModal
            isOpen={isReopenModalOpen}
            onClose={() => setIsReopenModalOpen(false)}
            session={session}
            user={user}
            onConfirmReopen={handleConfirmReopen}
          />

          <ColumnManagerModal
            isOpen={isColumnManagerOpen}
            onClose={() => setIsColumnManagerOpen(false)}
            session={session}
            onUpdateHeaders={handleUpdateHeaders}
          />
        </>
      )}
    </div>
  );
}
