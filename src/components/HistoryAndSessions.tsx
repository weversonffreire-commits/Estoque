import React, { useState, useEffect } from 'react';
import { InventorySession, User } from '../types';
import {
  getSavedSessionsList,
  deleteSavedSession,
  clearAllDatabase,
  getSyncStatus,
  subscribeSyncStatus,
  subscribeToFirebaseSessions,
} from '../utils/storage';
import { firestoreDbName, isFirebaseConfigured } from '../lib/firebase';
import {
  History,
  FolderArchive,
  Clock,
  UserCheck,
  CheckCircle2,
  Trash2,
  Download,
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  Cloud,
  RefreshCw,
  Database,
  ShieldAlert,
  HardDrive
} from 'lucide-react';

interface HistoryAndSessionsProps {
  currentSession: InventorySession | null;
  user: User;
  onLoadSession: (session: InventorySession) => void;
  onOpenUpload: () => void;
  onDatabaseCleared?: () => void;
}

export const HistoryAndSessions: React.FC<HistoryAndSessionsProps> = ({
  currentSession,
  user,
  onLoadSession,
  onOpenUpload,
  onDatabaseCleared,
}) => {
  const [savedSessions, setSavedSessions] = useState<InventorySession[]>(() => getSavedSessionsList());
  const [syncStatus, setSyncStatus] = useState(getSyncStatus());
  const [isClearing, setIsClearing] = useState(false);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState(false);

  useEffect(() => {
    setSavedSessions(getSavedSessionsList());
  }, [currentSession]);

  useEffect(() => {
    const unsubStatus = subscribeSyncStatus((status) => setSyncStatus(status));
    const unsubFirebase = subscribeToFirebaseSessions((sessions) => {
      setSavedSessions(sessions);
    });

    return () => {
      unsubStatus();
      if (unsubFirebase) unsubFirebase();
    };
  }, []);

  const handleExportJSON = (session: InventorySession) => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(session, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute('href', dataStr);
    dlAnchorElem.setAttribute('download', `backup_sessao_${session.id}.json`);
    dlAnchorElem.click();
  };

  const handleExecuteClearDatabase = async () => {
    setIsClearing(true);
    try {
      await clearAllDatabase();
      setSavedSessions([]);
      setShowClearConfirmModal(false);
      if (onDatabaseCleared) {
        onDatabaseCleared();
      }
    } catch (err) {
      console.error('Falha ao limpar banco de dados:', err);
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Firebase Cloud Database Status Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-900 to-slate-900 text-white shadow-sm border border-blue-800/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-blue-500/20 text-blue-300 border border-blue-400/30 shrink-0">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Banco de Dados Firebase Conectado</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Sincronização em Tempo Real
                </span>
              </div>
              <p className="text-xs text-blue-200/80 mt-0.5">
                Banco: <span className="font-mono font-semibold text-white">contagem de estoque</span> ({firestoreDbName})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowClearConfirmModal(true)}
              className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/40 text-xs font-bold transition-all flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar Todo o Banco de Dados</span>
            </button>
          </div>
        </div>
      </div>

      {/* Current Session Audit Trail */}
      {currentSession && (
        <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Log de Auditoria da Sessão Atual</h3>
                <p className="text-xs text-slate-500">{currentSession.title}</p>
              </div>
            </div>
            <span className="text-xs text-slate-400 font-mono">
              {currentSession.logs.length} registros
            </span>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {currentSession.logs.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs font-medium">
                Nenhum evento registrado ainda.
              </div>
            ) : (
              [...currentSession.logs].reverse().map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="w-2 h-2 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                    <div>
                      <div className="font-semibold text-slate-800">{log.description}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>Operador: <strong className="text-slate-700">{log.user}</strong></span>
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono shrink-0">
                    {new Date(log.timestamp).toLocaleString('pt-BR')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Saved / Historical Sessions in Storage */}
      <div className="p-6 rounded-xl bg-white border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-purple-50 text-purple-600 border border-purple-200">
              <FolderArchive className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Sessões de Inventário Sincronizadas na Nuvem</h3>
              <p className="text-xs text-slate-500">
                Acesse inventários salvos no Firebase ou inicie uma nova contagem
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenUpload}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Novo Arquivo CSV</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {savedSessions.length === 0 ? (
            <div className="col-span-2 py-12 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <HardDrive className="w-8 h-8 mx-auto text-slate-300" />
              <p className="font-semibold text-slate-600">Nenhum inventário salvo no banco de dados.</p>
              <p className="text-[11px] text-slate-400">Carregue uma planilha CSV para iniciar o primeiro inventário.</p>
            </div>
          ) : (
            savedSessions.map((sess) => {
              const isCurrent = currentSession?.id === sess.id;

              return (
                <div
                  key={sess.id}
                  className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                    isCurrent
                      ? 'bg-blue-50/40 border-blue-500 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="text-xs font-bold text-slate-900 truncate max-w-[200px]">
                        {sess.title}
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          sess.status === 'completed'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : sess.status === 'in_progress'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {sess.status === 'completed'
                          ? 'Finalizado'
                          : sess.status === 'in_progress'
                          ? 'Em Andamento'
                          : 'Pausado'}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 space-y-0.5">
                      <div>Arquivo: <span className="font-mono text-slate-700 font-medium">{sess.fileName}</span></div>
                      <div>
                        {sess.items.length} itens • {sess.headers.length} colunas
                      </div>
                      <div className="text-slate-400 text-[10px]">
                        Última alteração: {new Date(sess.updatedAt).toLocaleString('pt-BR')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      {!isCurrent && (
                        <button
                          onClick={() => onLoadSession(sess)}
                          className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-2xs"
                        >
                          Carregar Sessão
                        </button>
                      )}
                      {isCurrent && (
                        <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Sessão Ativa
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleExportJSON(sess)}
                        title="Baixar Backup JSON da Sessão"
                        className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`Excluir permanentemente o inventário "${sess.title}" do Firebase e local?`)) {
                            await deleteSavedSession(sess.id);
                            setSavedSessions(getSavedSessionsList());
                          }
                        }}
                        title="Excluir Sessão Salva"
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Confirmation Modal to Clear Entire Database */}
      {showClearConfirmModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-rose-50 text-rose-600 border border-rose-200">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Limpar Todo o Banco de Dados?</h3>
                <p className="text-xs text-slate-500">Ação permanente e irreversível</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
              Esta ação irá apagar <strong>todas as sessões, produtos, contagens e logs</strong> armazenados no <strong>Firebase Firestore (contagem de estoque)</strong> e no armazenamento local deste dispositivo.
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isClearing}
                onClick={() => setShowClearConfirmModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isClearing}
                onClick={handleExecuteClearDatabase}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {isClearing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Limpando Banco...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Sim, Limpar Tudo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
