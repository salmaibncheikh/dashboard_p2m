import { TrendingUp, TrendingDown } from 'lucide-react';
import { motion } from 'motion/react';

interface Metrics {
  psnr: number;
  ssim: number;
  sam: number;
  lpips: number;
}

interface MetricsPanelProps {
  srMetrics: Metrics | null;
  enhancedMetrics: Metrics | null;
}

function MetricCard({
  label,
  value,
  unit,
  description,
  higherIsBetter = true,
  index
}: {
  label: string;
  value: number;
  unit?: string;
  description: string;
  higherIsBetter?: boolean;
  index: number;
}) {
  const getQualityColor = (val: number, metric: string) => {
    if (metric === 'PSNR') {
      if (val >= 30) return 'text-green-500';
      if (val >= 25) return 'text-yellow-500';
      return 'text-red-500';
    }
    if (metric === 'SSIM') {
      if (val >= 0.9) return 'text-green-500';
      if (val >= 0.8) return 'text-yellow-500';
      return 'text-red-500';
    }
    if (metric === 'SAM') {
      if (val <= 3) return 'text-green-500';
      if (val <= 5) return 'text-yellow-500';
      return 'text-red-500';
    }
    if (metric === 'LPIPS') {
      if (val <= 0.1) return 'text-green-500';
      if (val <= 0.2) return 'text-yellow-500';
      return 'text-red-500';
    }
    return 'text-foreground';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="p-4 rounded-lg border border-border bg-card hover:bg-accent/50 transition-colors"
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className={`text-2xl mt-1 ${getQualityColor(value, label)}`}>
            {value.toFixed(label === 'SSIM' || label === 'LPIPS' ? 4 : 2)}
            {unit && <span className="text-sm ml-1">{unit}</span>}
          </p>
        </div>
        {higherIsBetter ? (
          <TrendingUp className="w-4 h-4 text-green-500" />
        ) : (
          <TrendingDown className="w-4 h-4 text-green-500" />
        )}
      </div>
      <p className="text-xs text-muted-foreground">{description}</p>
    </motion.div>
  );
}

export function MetricsPanel({ srMetrics, enhancedMetrics }: MetricsPanelProps) {
  const metrics = enhancedMetrics || srMetrics;

  if (!metrics) {
    return (
      <div className="flex items-center justify-center h-64 border border-dashed border-border rounded-lg">
        <p className="text-muted-foreground">
          Run the pipeline to see evaluation metrics
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3>Evaluation Metrics</h3>
        <div className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm">
          {enhancedMetrics ? 'Enhanced vs HR' : 'SR vs HR'}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="PSNR"
          value={metrics.psnr}
          unit="dB"
          description="Peak Signal-to-Noise Ratio"
          higherIsBetter={true}
          index={0}
        />
        <MetricCard
          label="SSIM"
          value={metrics.ssim}
          description="Structural Similarity Index"
          higherIsBetter={true}
          index={1}
        />
        <MetricCard
          label="SAM"
          value={metrics.sam}
          unit="°"
          description="Spectral Angle Mapper"
          higherIsBetter={false}
          index={2}
        />
        <MetricCard
          label="LPIPS"
          value={metrics.lpips}
          description="Perceptual Similarity"
          higherIsBetter={false}
          index={3}
        />
      </div>

      {srMetrics && enhancedMetrics && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-4 rounded-lg border border-border bg-muted/50"
        >
          <h4 className="mb-3">Improvement from SR to Enhanced</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">PSNR</p>
              <p className={enhancedMetrics.psnr > srMetrics.psnr ? 'text-green-500' : 'text-red-500'}>
                {enhancedMetrics.psnr > srMetrics.psnr ? '+' : ''}
                {(enhancedMetrics.psnr - srMetrics.psnr).toFixed(2)} dB
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">SSIM</p>
              <p className={enhancedMetrics.ssim > srMetrics.ssim ? 'text-green-500' : 'text-red-500'}>
                {enhancedMetrics.ssim > srMetrics.ssim ? '+' : ''}
                {(enhancedMetrics.ssim - srMetrics.ssim).toFixed(4)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">SAM</p>
              <p className={enhancedMetrics.sam < srMetrics.sam ? 'text-green-500' : 'text-red-500'}>
                {enhancedMetrics.sam < srMetrics.sam ? '-' : '+'}
                {Math.abs(enhancedMetrics.sam - srMetrics.sam).toFixed(2)}°
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">LPIPS</p>
              <p className={enhancedMetrics.lpips < srMetrics.lpips ? 'text-green-500' : 'text-red-500'}>
                {enhancedMetrics.lpips < srMetrics.lpips ? '-' : '+'}
                {Math.abs(enhancedMetrics.lpips - srMetrics.lpips).toFixed(4)}
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
