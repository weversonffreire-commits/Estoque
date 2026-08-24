import React, { useState } from 'react';
import { User, InventorySession, UserRole } from '../types';
import {
  getStoredOperators,
  saveStoredOperator,
  deleteStoredOperator,
  clearAllOperators,
  setStoredUser,
} from '../utils/storage';
import {
  Boxes,
  ShieldCheck,
  UserCheck,
  ArrowRight,
  CheckCircle2,
  UserPlus,
  Trash2,
  Users,
  Shield,
  Briefcase,
  BadgeCheck,
} from 'lucide-react';

interface LoginScreenProps {
  onLogin: (user: User) => void;
  activeSession: InventorySession | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin, activeSession }) => {
  const [operators, setOperators] = useState<User[]>(() => getStoredOperators());
  const [selectedUser, setSelectedUser] = useState<User | null>(() => {
    const list = getStoredOperators();
    return list.length > 0 ? list[0] : null;
  });

  // Form state for creating / identifying new operator
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('operador');
  const [matricula, setMatricula] = useState('');
  const [email, setEmail] = useState('');
  const [isRegisteringNew, setIsRegisteringNew] = useState(operators.length === 0);

  const handleCreateAndLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const generatedMatricula = matricula.trim() || `BGST-${Math.floor(1000 + Math.random() * 9000)}`;
    const newUser: User = {
      id: `user-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: name.trim(),
      role: role,
      matricula: generatedMatricula,
      email: email.trim() || undefined,
    };

    saveStoredOperator(newUser);
    setStoredUser(newUser);
    const updated = getStoredOperators();
    setOperators(updated);
    onLogin(newUser);
  };

  const handleSelectExistingLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    setStoredUser(selectedUser);
    onLogin(selectedUser);
  };

  const handleDeleteOperator = (e: React.MouseEvent, operatorId: string) => {
    e.stopPropagation();
    deleteStoredOperator(operatorId);
    const updated = getStoredOperators();
    setOperators(updated);
    if (selectedUser?.id === operatorId) {
      setSelectedUser(updated.length > 0 ? updated[0] : null);
    }
    if (updated.length === 0) {
      setIsRegisteringNew(true);
    }
  };

  const handleClearAllOperators = () => {
    if (window.confirm('Deseja realmente apagar todos os operadores cadastrados?')) {
      clearAllOperators();
      setOperators([]);
      setSelectedUser(null);
      setIsRegisteringNew(true);
      setName('');
      setMatricula('');
      setEmail('');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Background visual accents */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-100/50 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 text-white mb-4 shadow-sm">
            <Boxes className="w-8 h-8" />
          </div>
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold tracking-wider uppercase">
              BGST Logistics & Supply
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            CONTAGEM DE ESTOQUE
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Sistema de inventário, auditoria e conciliação em tempo real
          </p>
        </div>

        {/* Active session banner if any */}
        {activeSession && (
          <div className="mb-4 p-4 rounded-xl bg-white border border-slate-200 text-left shadow-xs">
            <div className="flex items-center gap-2 text-emerald-700 text-xs font-bold mb-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Sessão em andamento detectada</span>
            </div>
            <p className="text-sm font-semibold text-slate-900 truncate">{activeSession.title}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              {activeSession.items.length} itens • {activeSession.status === 'completed' ? 'Finalizado' : 'Em andamento'}
            </p>
          </div>
        )}

        {/* Login / Registration Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 mb-5">
            <div className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
              <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
                <UserCheck className="w-4 h-4" />
              </div>
              <span>
                {isRegisteringNew || operators.length === 0
                  ? 'Identificação do Novo Operador'
                  : 'Selecione o Operador'}
              </span>
            </div>
            {operators.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                {operators.length} {operators.length === 1 ? 'operador' : 'operadores'}
              </span>
            )}
          </div>

          {operators.length > 0 && !isRegisteringNew ? (
            /* Select existing operator form */
            <form onSubmit={handleSelectExistingLogin} className="space-y-4">
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {operators.map((op) => {
                  const isSelected = selectedUser?.id === op.id;
                  return (
                    <div
                      key={op.id}
                      onClick={() => setSelectedUser(op)}
                      className={`w-full p-3 rounded-xl border transition-all flex items-center justify-between cursor-pointer group ${
                        isSelected
                          ? 'bg-blue-50/70 border-blue-500 text-slate-900 shadow-2xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                            isSelected
                              ? 'bg-blue-600 text-white'
                              : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                          }`}
                        >
                          {op.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {op.name}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-2">
                            <span className="capitalize font-medium text-slate-600">{op.role}</span>
                            <span className="text-slate-300">•</span>
                            <span className="font-mono text-slate-500">{op.matricula}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => handleDeleteOperator(e, op.id)}
                          title="Apagar operador"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        {isSelected && (
                          <div className="w-2.5 h-2.5 rounded-full bg-blue-600 ring-4 ring-blue-100 mr-1" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setIsRegisteringNew(true)}
                  className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1.5 hover:underline underline-offset-2"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Novo Operador</span>
                </button>

                <button
                  type="button"
                  onClick={handleClearAllOperators}
                  className="text-xs text-rose-600 hover:text-rose-700 font-semibold hover:underline underline-offset-2"
                >
                  Apagar Todos
                </button>
              </div>

              <button
                type="submit"
                disabled={!selectedUser}
                className="w-full mt-3 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <span>Acessar com {selectedUser?.name || 'Operador'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* Register / Enter New Operator Form */
            <form onSubmit={handleCreateAndLogin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nome Completo do Operador <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: João da Silva"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-2xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Função / Cargo
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-2xs"
                  >
                    <option value="operador">Operador de Estoque</option>
                    <option value="supervisor">Supervisor</option>
                    <option value="administrador">Administrador</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Matrícula / ID (Opcional)
                  </label>
                  <input
                    type="text"
                    value={matricula}
                    onChange={(e) => setMatricula(e.target.value)}
                    placeholder="Ex: BGST-1040"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-2xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  E-mail Corporativo (Opcional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Ex: operador@empresa.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 shadow-2xs"
                />
              </div>

              {operators.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsRegisteringNew(false)}
                  className="text-xs text-slate-500 hover:text-slate-700 font-semibold pt-1 inline-block"
                >
                  ← Voltar para lista de operadores ({operators.length})
                </button>
              )}

              <button
                type="submit"
                className="w-full mt-3 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-xs"
              >
                <span>Cadastrar & Acessar Sistema</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Sistema Seguro • BGST Supply Chain</span>
          </div>
        </div>
      </div>
    </div>
  );
};
