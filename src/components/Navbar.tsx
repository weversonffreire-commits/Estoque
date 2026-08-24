import React, { useState, useEffect } from 'react';
import { User, InventorySession } from '../types';
import { getSyncStatus, subscribeSyncStatus } from '../utils/storage';
import { firestoreDbName, isFirebaseConfigured } from '../lib/firebase';
import {
  Boxes,
  LayoutDashboard,
  PackageSearch,
  ScanBarcode,
  UploadCloud,
  Download,
  Save,
  CheckCircle2,
  RotateCcw,
  Volume2,
  VolumeX,
  LogOut,
  SlidersHorizontal,
  History,
  FileSpreadsheet,
  Clock,
  PlayCircle,
  Cloud,
  CloudCheck,
  CloudOff,
  RefreshCw
} from 'lucide-react';

interface NavbarProps {
  user: User;
  session: InventorySession | null;
  activeTab: 'dashboard' | 'products' | 'counting' | 'history';
  setActiveTab: (tab: 'dashboard' | 'products' | 'counting' | 'history') => void;
  onOpenUpload: () => void;
  onOpenExport: () => void;
  onOpenFinish: () => void;
  onOpenReopen: () => void;
  onOpenColumnManager: () => void;
  onSavePause: () => void;
  onStartResume: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onLogout: () => void;
  lastSavedAt: Date | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  session,
  activeTab,
  setActiveTab,
  onOpenUpload,
  onOpenExport,
  onOpenFinish,
  onOpenReopen,
  onOpenColumnManager,
  onSavePause,
  onStartResume,
  soundEnabled,
  onToggleSound,
  onLogout,
  lastSavedAt,
}) => {
  const [syncStatus, setSyncStatus] = useState(getSyncStatus());

  useEffect(() => {
    return subscribeSyncStatus((s) => setSyncStatus(s));
  }, []);

  const getStatusBadge = () => {
    if (!session) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200">
          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
          Sem Inventário Ativo
        </span>
      );
    }

    switch (session.status) {
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse ring-2 ring-blue-200" />
            Em Andamento
          </span>
        );
      case 'paused':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Pausado / Salvo
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Finalizado
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            Rascunho
          </span>
        );
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      {/* Top Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Brand Identity */}
          <div className="flex items-center gap-3 min-w-max">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-600 text-white font-bold shadow-xs">
              B
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-slate-900">
                  CONTAGEM DE ESTOQUE
                </span>
                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-600 text-[10px] font-mono font-bold border border-blue-100">
                  BGST
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                {session ? (
                  <span className="truncate max-w-[180px] sm:max-w-[240px] text-slate-600 font-medium">
                    {session.fileName || session.title}
                  </span>
                ) : (
                  <span>Carregue um arquivo .CSV para iniciar</span>
                )}
              </div>
            </div>
          </div>

          {/* Center Tabs Navigation */}
          {session && (
            <nav className="hidden md:flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-white text-slate-900 shadow-xs font-bold border border-slate-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Dashboard KPIs</span>
              </button>

              <button
                onClick={() => setActiveTab('products')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'products'
                    ? 'bg-white text-slate-900 shadow-xs font-bold border border-slate-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <PackageSearch className="w-3.5 h-3.5" />
                <span>Produtos & Gestão ({session.items.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('counting')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'counting'
                    ? 'bg-blue-600 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <ScanBarcode className="w-3.5 h-3.5" />
                <span>Modo Contagem Ágil</span>
              </button>

              <button
                onClick={() => setActiveTab('history')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'history'
                    ? 'bg-white text-slate-900 shadow-xs font-bold border border-slate-200/60'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Sessões & Auditoria</span>
              </button>
            </nav>
          )}

          {/* Right Action Tools & User Profile */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Cloud Sync Status */}
            {isFirebaseConfigured && (
              <div
                title={`Banco de Dados Firebase Firestore conectado: ${firestoreDbName}`}
                className={`hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] font-semibold border ${
                  syncStatus === 'synced' || syncStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : syncStatus === 'syncing'
                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                    : syncStatus === 'error'
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
              >
                {syncStatus === 'syncing' ? (
                  <RefreshCw className="w-3 h-3 text-blue-600 animate-spin" />
                ) : syncStatus === 'error' ? (
                  <CloudOff className="w-3 h-3 text-rose-600" />
                ) : (
                  <Cloud className="w-3 h-3 text-emerald-600" />
                )}
                <span className="truncate max-w-[110px]">
                  {syncStatus === 'syncing' ? 'Sincronizando' : 'Firebase Nuvem'}
                </span>
              </div>
            )}

            {/* Status pill */}
            <div className="hidden sm:block">{getStatusBadge()}</div>

            {/* Sound toggle */}
            <button
              onClick={onToggleSound}
              title={soundEnabled ? 'Som ativado (clique para mutar)' : 'Som desativado (clique para ativar)'}
              className={`p-2 rounded-lg border text-xs transition-colors ${
                soundEnabled
                  ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-600'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-blue-600" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* User Profile Info & Logout */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="hidden lg:block text-right">
                <div className="text-xs font-bold text-slate-900 leading-tight">{user.name}</div>
                <div className="text-[10px] text-slate-500 capitalize">{user.role}</div>
              </div>
              <button
                onClick={onLogout}
                title="Trocar de operador / Sair"
                className="p-2 rounded-lg bg-white hover:bg-red-50 hover:text-rose-600 border border-slate-200 text-slate-500 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Tab Navigation Bar */}
        {session && (
          <div className="flex md:hidden items-center justify-between pb-3 pt-1 border-t border-slate-100 overflow-x-auto gap-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'dashboard' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>KPIs</span>
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'products' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <PackageSearch className="w-3.5 h-3.5" />
              <span>Produtos</span>
            </button>
            <button
              onClick={() => setActiveTab('counting')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'counting' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <ScanBarcode className="w-3.5 h-3.5" />
              <span>Contar</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                activeTab === 'history' ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Histórico</span>
            </button>
          </div>
        )}
      </div>

      {/* Sub-ActionBar with Bento Workflow Actions */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 sm:px-6 lg:px-8 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          
          {/* Left: Upload & Column Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors shadow-xs"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Carregar Novo CSV</span>
            </button>

            {session && (
              <button
                onClick={onOpenColumnManager}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold transition-colors shadow-xs"
                title="Gerenciar, renomear ou excluir colunas da planilha"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                <span>Gerenciar Colunas ({session.headers.length})</span>
              </button>
            )}
          </div>

          {/* Right: State actions (Save/Pause, Reopen, Finish, Export CSV) */}
          {session && (
            <div className="flex items-center gap-2 flex-wrap">
              {/* Auto-save time notice */}
              {lastSavedAt && (
                <div className="hidden lg:flex items-center gap-1 text-[11px] text-slate-500 mr-2">
                  <Clock className="w-3 h-3 text-emerald-600" />
                  <span>Salvo automaticamente</span>
                </div>
              )}

              {/* Status specific workflow buttons */}
              {session.status === 'in_progress' && (
                <button
                  onClick={onSavePause}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold transition-colors shadow-xs"
                  title="Salva todo o progresso atual para continuar mais tarde"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Salvar e Pausar</span>
                </button>
              )}

              {session.status === 'paused' && (
                <button
                  onClick={onStartResume}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors shadow-xs"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>Retomar Contagem</span>
                </button>
              )}

              {session.status !== 'completed' ? (
                <button
                  onClick={onOpenFinish}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 font-semibold transition-colors shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Finalizar Contagem</span>
                </button>
              ) : (
                <button
                  onClick={onOpenReopen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold transition-colors shadow-xs"
                  title="Reabrir sessão finalizada para correções ou ajustes"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reabrir Inventário</span>
                </button>
              )}

              {/* Export updated CSV */}
              <button
                onClick={onOpenExport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors shadow-xs"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar estoque.csv Atualizado</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
