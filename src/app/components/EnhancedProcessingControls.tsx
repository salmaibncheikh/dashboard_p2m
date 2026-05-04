import { Cpu, Database, FolderTree, Loader2, RefreshCcw } from 'lucide-react';
import { motion } from 'motion/react';

interface EnhancedProcessingControlsProps {
  indexedAt: string | null;
  isRefreshing: boolean;
  onRefreshResults: () => void;
  resultsDirectory: string | null;
  sampleCount: number;
  selectedSampleName: string | null;
}

export function EnhancedProcessingControls({
  indexedAt,
  isRefreshing,
  onRefreshResults,
  resultsDirectory,
  sampleCount,
  selectedSampleName,
}: EnhancedProcessingControlsProps) {
  const formattedIndexedAt = indexedAt
    ? new Date(indexedAt).toLocaleString('fr-FR', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : '—';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center">
          <Cpu className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h3 className="text-xl neon-text">Backend Local</h3>
          <p className="text-sm text-slate-400">Indexation du dossier de résultats</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="glass-panel rounded-xl p-4 border border-cyan-500/10">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center shrink-0">
              <FolderTree className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-1">Répertoire surveillé</p>
              <p className="text-sm text-slate-200 break-all">
                {resultsDirectory ?? 'Chargement du backend...'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="glass-panel rounded-xl p-4 border border-cyan-500/10">
            <div className="flex items-center gap-3 mb-2">
              <Database className="w-4 h-4 text-cyan-400" />
              <p className="text-sm text-slate-400">Samples</p>
            </div>
            <p className="text-2xl text-cyan-300 font-semibold">{sampleCount}</p>
          </div>

          <div className="glass-panel rounded-xl p-4 border border-cyan-500/10">
            <div className="flex items-center gap-3 mb-2">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <p className="text-sm text-slate-400">Dernière indexation</p>
            </div>
            <p className="text-sm text-slate-200">{formattedIndexedAt}</p>
          </div>
        </div>
      </div>

      <motion.button
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        onClick={onRefreshResults}
        disabled={isRefreshing}
        className="w-full relative overflow-hidden group"
      >
        <div
          className={`glass-panel-strong rounded-xl p-4 border transition-all duration-300 ${
            isRefreshing
              ? 'border-cyan-500/50'
              : 'border-cyan-500/20 hover:border-cyan-500/40'
          }`}
        >
          <div className="flex items-center justify-center gap-3">
            {isRefreshing ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
                <span className="text-cyan-400 font-medium">Actualisation de l’index...</span>
              </>
            ) : (
              <>
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/30 to-emerald-500/30 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <RefreshCcw className="w-5 h-5 text-cyan-400" />
                </div>
                <span className="text-cyan-400 font-medium">Réindexer les résultats</span>
              </>
            )}
          </div>
        </div>

        {!isRefreshing && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-cyan-500/0 via-cyan-500/10 to-cyan-500/0"
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          />
        )}
      </motion.button>

      <div className="glass-panel rounded-xl p-4 border border-cyan-500/10">
        <p className="text-sm text-slate-400 mb-2">Sample actif</p>
        <p className="text-sm text-slate-200">{selectedSampleName ?? 'Aucun sample chargé'}</p>
        <p className="text-xs text-slate-500 mt-3">
          L’upload ne déclenche pas de modèle. Il fait une recherche de correspondance parmi les sorties déjà calculées dans `final`.
        </p>
      </div>
    </div>
  );
}
