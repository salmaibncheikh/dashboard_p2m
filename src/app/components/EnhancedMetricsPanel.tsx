import { motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Image as ImageIcon,
  TableProperties,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import type { MetricEntry } from '../lib/dashboard-api';

interface EnhancedMetricsPanelProps {
  featureSpaceScatterUrl: string | null;
  metricMap: Record<string, number | string> | null;
  metrics: MetricEntry[];
  reflectanceCurves: {
    hrVsSr: string | null;
    lrVsSrDown: string | null;
  };
  sampleName?: string | null;
}

function readMetricValue(metricMap: Record<string, number | string> | null, key: string) {
  if (!metricMap) {
    return null;
  }

  const value = metricMap[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function formatMetric(value: number | null, digits = 4) {
  if (value === null) {
    return '--';
  }

  return value.toFixed(digits);
}

export function EnhancedMetricsPanel({
  featureSpaceScatterUrl,
  metricMap,
  metrics,
  reflectanceCurves,
  sampleName,
}: EnhancedMetricsPanelProps) {
  if (!metricMap || !metrics.length) {
    return (
      <div className="glass-panel rounded-2xl p-12 flex items-center justify-center border border-cyan-500/10">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center">
            <Activity className="w-8 h-8 text-cyan-400" />
          </div>
          <p className="text-slate-400">
            Selectionne un sample pour afficher `metrics.txt` et les courbes de reflectance
          </p>
        </div>
      </div>
    );
  }

  const overviewMetrics = [
    {
      betterWhenHigher: true,
      bicubic: readMetricValue(metricMap, 'psnr_bicubic'),
      label: 'PSNR',
      pretrained: readMetricValue(metricMap, 'psnr_pretrained'),
      unit: 'dB',
    },
    {
      betterWhenHigher: true,
      bicubic: readMetricValue(metricMap, 'ssim_bicubic'),
      label: 'SSIM',
      pretrained: readMetricValue(metricMap, 'ssim_pretrained'),
      unit: '',
    },
    {
      betterWhenHigher: false,
      bicubic: readMetricValue(metricMap, 'sam_bicubic'),
      label: 'SAM',
      pretrained: readMetricValue(metricMap, 'sam_pretrained'),
      unit: 'deg',
    },
    {
      betterWhenHigher: false,
      bicubic: readMetricValue(metricMap, 'ergas_bicubic'),
      label: 'ERGAS',
      pretrained: readMetricValue(metricMap, 'ergas_pretrained'),
      unit: '',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center">
            <Zap className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-xl neon-text">Metrics & Reflectance</h3>
            <p className="text-sm text-slate-400">
              {sampleName ? `${sampleName} | donnees extraites de metrics.txt` : 'Aucun sample charge'}
            </p>
          </div>
        </div>
        <motion.div
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="px-4 py-2 rounded-full glass-panel border border-cyan-500/20"
        >
          <span className="text-xs text-cyan-400 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            METRICS FILE PARSED
          </span>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {overviewMetrics.map((metric, index) => {
          const delta =
            metric.pretrained !== null && metric.bicubic !== null
              ? metric.pretrained - metric.bicubic
              : null;
          const improved =
            delta !== null
              ? metric.betterWhenHigher
                ? delta >= 0
                : delta <= 0
              : null;

          return (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="glass-panel rounded-xl p-5 border border-cyan-500/10"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-cyan-400" />
                  <p className="text-sm text-slate-300">{metric.label}</p>
                </div>
                {improved === null ? null : improved ? (
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                ) : (
                  <TrendingDown className="w-4 h-4 text-rose-400" />
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-end justify-between">
                  <span className="text-xs text-slate-500">Pretrained</span>
                  <span className="text-lg text-cyan-300 font-semibold">
                    {formatMetric(metric.pretrained, metric.label === 'SSIM' ? 4 : 3)}
                    {metric.unit ? ` ${metric.unit}` : ''}
                  </span>
                </div>

                <div className="flex items-end justify-between">
                  <span className="text-xs text-slate-500">Bicubic</span>
                  <span className="text-sm text-slate-300">
                    {formatMetric(metric.bicubic, metric.label === 'SSIM' ? 4 : 3)}
                    {metric.unit ? ` ${metric.unit}` : ''}
                  </span>
                </div>

                <div className="pt-3 border-t border-cyan-500/10 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Delta</span>
                  <span
                    className={`text-sm font-medium ${
                      improved === null
                        ? 'text-slate-400'
                        : improved
                          ? 'text-emerald-400'
                          : 'text-rose-400'
                    }`}
                  >
                    {delta === null
                      ? '--'
                      : `${delta > 0 ? '+' : ''}${delta.toFixed(metric.label === 'SSIM' ? 4 : 3)}${metric.unit ? ` ${metric.unit}` : ''}`}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="glass-panel rounded-xl p-6 border border-cyan-500/10">
        <div className="flex items-center gap-2 mb-4">
          <ImageIcon className="w-5 h-5 text-cyan-400" />
          <h4 className="text-cyan-300">Feature Space Scatter</h4>
        </div>

        {featureSpaceScatterUrl ? (
          <div className="rounded-xl overflow-hidden border border-cyan-500/10 bg-slate-950/50">
            <img
              src={featureSpaceScatterUrl}
              alt="Feature Space Scatter"
              className="w-full h-full object-contain"
            />
          </div>
        ) : (
          <div className="min-h-[260px] rounded-xl border border-cyan-500/10 bg-slate-950/50 flex items-center justify-center text-slate-500 text-sm">
            Feature space scatter indisponible
          </div>
        )}
      </div>

      <div className="glass-panel rounded-xl p-6 border border-cyan-500/10">
        <div className="flex items-center gap-2 mb-4">
          <TableProperties className="w-5 h-5 text-cyan-400" />
          <h4 className="text-cyan-300">metrics.txt</h4>
        </div>

        <div className="overflow-hidden rounded-xl border border-cyan-500/10">
          <table className="w-full text-sm">
            <thead className="bg-slate-950/80">
              <tr className="text-left">
                <th className="px-4 py-3 text-slate-400 font-medium">Metric</th>
                <th className="px-4 py-3 text-slate-400 font-medium">Value</th>
                <th className="px-4 py-3 text-slate-400 font-medium">Group</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric, index) => (
                <tr
                  key={`${metric.key}-${index}`}
                  className="border-t border-cyan-500/5 hover:bg-cyan-500/5"
                >
                  <td className="px-4 py-3 text-slate-200 font-mono text-xs sm:text-sm">
                    {metric.key}
                  </td>
                  <td className="px-4 py-3 text-slate-300 font-mono text-xs sm:text-sm">
                    {metric.displayValue}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-[11px] uppercase tracking-wide ${
                        metric.group === 'pretrained'
                          ? 'bg-cyan-500/10 text-cyan-300'
                          : metric.group === 'bicubic'
                            ? 'bg-emerald-500/10 text-emerald-300'
                            : 'bg-slate-500/10 text-slate-300'
                      }`}
                    >
                      {metric.group}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass-panel rounded-xl p-6 border border-cyan-500/10">
        <div className="flex items-center gap-2 mb-4">
          <ImageIcon className="w-5 h-5 text-cyan-400" />
          <h4 className="text-cyan-300">Courbes de reflectance</h4>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {[
            {
              label: 'Reflectance LR vs SR downsampled',
              src: reflectanceCurves.lrVsSrDown,
            },
            {
              label: 'Reflectance HR vs SR',
              src: reflectanceCurves.hrVsSr,
            },
          ].map((curve, index) => (
            <motion.div
              key={curve.label}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + index * 0.08 }}
              className="rounded-xl overflow-hidden border border-cyan-500/10 bg-slate-950/50"
            >
              <div className="px-4 py-3 border-b border-cyan-500/10 bg-slate-950/80">
                <p className="text-sm text-slate-300">{curve.label}</p>
              </div>

              {curve.src ? (
                <img src={curve.src} alt={curve.label} className="w-full h-full object-contain" />
              ) : (
                <div className="min-h-[260px] flex items-center justify-center text-slate-500 text-sm">
                  Courbe indisponible
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
