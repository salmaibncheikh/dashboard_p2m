import { Play, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

interface ProcessingControlsProps {
  onRunPipeline: () => void;
  isProcessing: boolean;
  enableSR: boolean;
  enableContrast: boolean;
  onToggleSR: (enabled: boolean) => void;
  onToggleContrast: (enabled: boolean) => void;
  progress: number;
}

export function ProcessingControls({
  onRunPipeline,
  isProcessing,
  enableSR,
  enableContrast,
  onToggleSR,
  onToggleContrast,
  progress,
}: ProcessingControlsProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3">
        <label className="flex items-center justify-between p-3 rounded-lg border border-border bg-card cursor-pointer hover:bg-accent/50 transition-colors">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-chart-1"></span>
            Enable Super-Resolution (OpenSR)
          </span>
          <input
            type="checkbox"
            checked={enableSR}
            onChange={(e) => onToggleSR(e.target.checked)}
            className="w-4 h-4 rounded border-border"
            disabled={isProcessing}
          />
        </label>

        <label className="flex items-center justify-between p-3 rounded-lg border border-border bg-card cursor-pointer hover:bg-accent/50 transition-colors">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-chart-2"></span>
            Enable Contrast Enhancement (MIRNet-v2)
          </span>
          <input
            type="checkbox"
            checked={enableContrast}
            onChange={(e) => onToggleContrast(e.target.checked)}
            className="w-4 h-4 rounded border-border"
            disabled={isProcessing}
          />
        </label>
      </div>

      <button
        onClick={onRunPipeline}
        disabled={isProcessing || (!enableSR && !enableContrast)}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {isProcessing ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Processing...
          </>
        ) : (
          <>
            <Play className="w-5 h-5" />
            Run Pipeline
          </>
        )}
      </button>

      {isProcessing && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="space-y-2"
        >
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Progress</span>
            <span className="text-foreground">{progress}%</span>
          </div>
          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-chart-1 to-chart-2"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </motion.div>
      )}
    </div>
  );
}
