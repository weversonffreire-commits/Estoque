import React, { useMemo } from 'react';
import { InventorySession, InventoryKPIs } from '../types';
import { calculateInventoryKPIs, formatCurrencyBRL } from '../utils/kpiCalculator';
import {
  Boxes,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Percent,
  ArrowRight,
  ScanBarcode,
  FileSpreadsheet,
  Download
} from 'lucide-react';

interface DashboardKPIsProps {
  session: InventorySession;
  onNavigateToCounting: () => void;
  onNavigateToProducts: (filterStatus?: string) => void;
  onOpenExport?: () => void;
  onSavePause?: () => void;
  onOpenReopen?: () => void;
  onOpenFinish?: () => void;
  onOpenColumnManager?: () => void;
}

export const DashboardKPIs: React.FC<DashboardKPIsProps> = ({
  session,
  onNavigateToCounting,
  onNavigateToProducts,
  onOpenExport,
}) => {
  // Memoized KPI calculations
  const kpis: InventoryKPIs = useMemo(() => {
    return calculateInventoryKPIs(session.items);
  }, [session.items]);

  // Memoized Top divergences
  const divergentItems = useMemo(() => {
    return session.items
      .filter((item) => item.countedQty !== null && item.countedQty !== item.systemQty)
      .map((item) => {
        const diff = (item.countedQty || 0) - item.systemQty;
        const diffValue = diff * (item.unitPrice || 0);
        return { ...item, diff, diffValue };
      })
      .sort((a, b) => Math.abs(b.diffValue) - Math.abs(a.diffValue))
      .slice(0, 6);
  }, [session.items]);

  return (
    <div className="space-y-6">
      
      {/* Bento Grid Top Row - 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Bento Card 1: Progresso & Total */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Progresso Geral
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Boxes className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono-numbers text-slate-900">
                {kpis.progressRate}%
              </span>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                {kpis.countedItems} de {kpis.totalItems}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden my-3">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-500"
                style={{ width: `${kpis.progressRate}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Contados: <strong className="text-slate-800">{kpis.countedItems}</strong></span>
              <span>Pendentes: <strong className="text-amber-600">{kpis.pendingItems}</strong></span>
            </div>
          </div>
        </div>

        {/* Bento Card 2: Acuracidade */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Acuracidade do Estoque
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Percent className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono-numbers text-slate-900">
                {kpis.accuracyRate}%
              </span>
              <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                {kpis.matchItems} corretos
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-2 line-clamp-2">
              Índice de conformidade entre o saldo físico apurado e os registros da planilha.
            </p>
          </div>
        </div>

        {/* Bento Card 3: Divergências & Impacto */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Divergências Físicas
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono-numbers text-slate-900">
                {kpis.surplusItems + kpis.shortageItems}
              </span>
              <span className="text-[10px] text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded">
                {kpis.divergenceValue >= 0 ? '+' : ''}{formatCurrencyBRL(kpis.divergenceValue)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-2">
              <button
                onClick={() => onNavigateToProducts('surplus')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors"
              >
                <div className="text-blue-600 font-semibold flex items-center gap-1 text-[11px]">
                  <TrendingUp className="w-3 h-3" /> Sobra (+)
                </div>
                <div className="text-slate-900 font-bold font-mono-numbers">{kpis.surplusItems} itens</div>
              </button>

              <button
                onClick={() => onNavigateToProducts('shortage')}
                className="p-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors"
              >
                <div className="text-rose-600 font-semibold flex items-center gap-1 text-[11px]">
                  <TrendingDown className="w-3 h-3" /> Falta (-)
                </div>
                <div className="text-slate-900 font-bold font-mono-numbers">{kpis.shortageItems} itens</div>
              </button>
            </div>
          </div>
        </div>

        {/* Bento Card 4: Hero Status & Action Card */}
        <div className="bg-blue-600 text-white rounded-xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] uppercase font-bold text-blue-200 tracking-wider">
                Status da Contagem
              </span>
              <div className="w-6 h-6 rounded-full bg-blue-500/40 flex items-center justify-center">
                <ScanBarcode className="w-3.5 h-3.5 text-blue-100" />
              </div>
            </div>

            <h3 className="text-lg font-bold">
              {session.status === 'in_progress' ? 'Contagem em Andamento' : session.status === 'paused' ? 'Inventário Pausado' : 'Inventário Finalizado'}
            </h3>
            <p className="text-xs text-blue-100 mt-1">
              {kpis.pendingItems > 0 ? `${kpis.pendingItems} produtos aguardando contagem ou bipagem.` : 'Todos os itens foram apurados com sucesso.'}
            </p>
          </div>

          <div className="pt-4">
            <button
              onClick={onNavigateToCounting}
              className="w-full py-2.5 px-4 rounded-lg bg-white text-blue-600 hover:bg-blue-50 font-bold text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
            >
              <ScanBarcode className="w-4 h-4" />
              <span>Abrir Modo Contagem</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bento Middle Row: 12-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Bento 8-Col: Auditoria de Divergências Críticas */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Auditoria de Divergências Críticas
              </h3>
              <p className="text-xs text-slate-500">
                Produtos com maior desvio físico ou financeiro para revisão prioritária
              </p>
            </div>
            <button
              onClick={() => onNavigateToProducts('divergent')}
              className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1"
            >
              <span>Ver todas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {divergentItems.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-100">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-800">
                Nenhuma divergência registrada até o momento!
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Conforme você realizar a contagem física, divergências de saldo aparecerão detalhadas aqui.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden bg-white">
              {divergentItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`px-2 py-1 rounded-md text-xs font-bold font-mono ${
                        item.diff > 0
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {item.diff > 0 ? `+${item.diff}` : item.diff}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                        <span className="font-mono text-blue-600">{item.sku}</span>
                        <span className="text-slate-300">•</span>
                        <span className="truncate max-w-[200px] sm:max-w-xs">{item.description}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>Local: <strong className="text-slate-700">{item.location}</strong></span>
                        <span className="text-slate-300">•</span>
                        <span>Sistema: {item.systemQty}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-emerald-600 font-semibold">Contado: {item.countedQty}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-bold font-mono ${
                        item.diffValue >= 0 ? 'text-blue-700' : 'text-rose-700'
                      }`}
                    >
                      {item.diffValue >= 0 ? '+' : ''}{formatCurrencyBRL(item.diffValue)}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Unit: {formatCurrencyBRL(item.unitPrice)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bento 4-Col: Distribuição da Contagem & Contexto do Inventário */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                Distribuição da Contagem
              </h3>
              <span className="text-xs text-slate-400 font-mono">{kpis.totalItems} itens</span>
            </div>

            {/* Segmented Visual Bar */}
            <div className="w-full h-3.5 rounded-lg bg-slate-100 flex overflow-hidden p-0.5 border border-slate-200 mb-4">
              <div
                style={{ width: `${(kpis.matchItems / (kpis.totalItems || 1)) * 100}%` }}
                className="h-full bg-emerald-500 transition-all duration-300"
                title={`Bateu: ${kpis.matchItems}`}
              />
              <div
                style={{ width: `${(kpis.surplusItems / (kpis.totalItems || 1)) * 100}%` }}
                className="h-full bg-blue-500 transition-all duration-300"
                title={`Sobra: ${kpis.surplusItems}`}
              />
              <div
                style={{ width: `${(kpis.shortageItems / (kpis.totalItems || 1)) * 100}%` }}
                className="h-full bg-rose-500 transition-all duration-300"
                title={`Falta: ${kpis.shortageItems}`}
              />
              <div
                style={{ width: `${(kpis.pendingItems / (kpis.totalItems || 1)) * 100}%` }}
                className="h-full bg-slate-300 transition-all duration-300"
                title={`Pendentes: ${kpis.pendingItems}`}
              />
            </div>

            {/* Interactive Status Badges */}
            <div className="space-y-2">
              <button
                onClick={() => onNavigateToProducts('match')}
                className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span className="text-slate-700 font-medium">Contagem Correta (Bateu)</span>
                </div>
                <span className="font-bold text-slate-900 font-mono-numbers">{kpis.matchItems}</span>
              </button>

              <button
                onClick={() => onNavigateToProducts('surplus')}
                className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  <span className="text-slate-700 font-medium">Sobra no Físico (+)</span>
                </div>
                <span className="font-bold text-slate-900 font-mono-numbers">{kpis.surplusItems}</span>
              </button>

              <button
                onClick={() => onNavigateToProducts('shortage')}
                className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="text-slate-700 font-medium">Falta no Físico (-)</span>
                </div>
                <span className="font-bold text-slate-900 font-mono-numbers">{kpis.shortageItems}</span>
              </button>

              <button
                onClick={() => onNavigateToProducts('pending')}
                className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="text-slate-700 font-medium">Pendentes de Contagem</span>
                </div>
                <span className="font-bold text-amber-600 font-mono-numbers">{kpis.pendingItems}</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={() => onNavigateToProducts()}
              className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1"
            >
              <span>Gerenciar todos os produtos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Bento Bottom Dark Context & Audit Bar */}
      <div className="bg-slate-800 text-white rounded-xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-slate-700 flex items-center justify-center text-blue-400">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>{session.fileName || session.title}</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 text-[10px] font-mono">
                {session.headers.length} Colunas Preservadas
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Valor Total Sistema: {formatCurrencyBRL(kpis.totalSystemValue)} • Contado: {formatCurrencyBRL(kpis.totalCountedValue)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigateToProducts()}
            className="px-3.5 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold text-white transition-colors"
          >
            Tabela de Dados
          </button>
          {onOpenExport && (
            <button
              onClick={onOpenExport}
              className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar CSV</span>
            </button>
          )}
        </div>
      </div>

    </div>
  );
};
