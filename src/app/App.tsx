import { useEffect, useState } from 'react';
import { AlertTriangle, Download, Satellite, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { EnhancedImageComparison } from './components/EnhancedImageComparison';
import { EnhancedImageUploader } from './components/EnhancedImageUploader';
import { EnhancedMetricsPanel } from './components/EnhancedMetricsPanel';
import { EnhancedProcessingControls } from './components/EnhancedProcessingControls';
import {
  fetchSample,
  fetchSamples,
  readFileAsDataUrl,
  reindexSamples,
  uploadAndMatch,
} from './lib/dashboard-api';
import type {
  SampleDetail,
  SampleSummary,
  UploadMatchResponse,
} from './lib/dashboard-api';

type UploadFeedbackState =
  | UploadMatchResponse
  | {
      confidence: 'error' | 'loading';
      matched: false;
      matchedAssetLabel?: string;
      message: string;
      sampleName?: string;
    };

export default function App() {
  const [samples, setSamples] = useState<SampleSummary[]>([]);
  const [selectedSample, setSelectedSample] = useState<SampleDetail | null>(null);
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [resultsDir, setResultsDir] = useState<string | null>(null);
  const [indexedAt, setIndexedAt] = useState<string | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<UploadFeedbackState | null>(null);

  useEffect(() => {
    document.documentElement.classList.add('dark');
    void initializeDashboard();
  }, []);

  async function initializeDashboard() {
    setIsBootstrapping(true);
    setError(null);

    try {
      await loadSamplesAndSelection();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Impossible de charger les samples.'
      );
    } finally {
      setIsBootstrapping(false);
    }
  }

  async function loadSamplesAndSelection(preferredSampleId?: string | null, refresh = false) {
    const response = await fetchSamples(refresh);
    setSamples(response.samples);
    setResultsDir(response.resultsDir);
    setIndexedAt(response.indexedAt);

    const nextSampleId = preferredSampleId ?? selectedSampleId ?? response.samples[0]?.id ?? null;

    if (!nextSampleId) {
      setSelectedSample(null);
      setSelectedSampleId(null);
      return;
    }

    await loadSampleDetails(nextSampleId);
  }

  async function loadSampleDetails(sampleId: string) {
    setIsLoadingSample(true);

    try {
      const response = await fetchSample(sampleId);
      setSelectedSample(response.sample);
      setSelectedSampleId(response.sample.id);
      setResultsDir(response.resultsDir);
      setIndexedAt(response.indexedAt);
      setError(null);
    } finally {
      setIsLoadingSample(false);
    }
  }

  const handleImageSelect = async (file: File) => {
    setIsUploading(true);
    setError(null);

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setUploadedPreview(dataUrl);
      setUploadFeedback({
        confidence: 'loading',
        matched: false,
        message: 'Recherche d une correspondance dans les resultats precalcules...',
      });

      const match = await uploadAndMatch({
        dataUrl,
        fileName: file.name,
        mimeType: file.type,
      });

      setUploadFeedback(match);

      if (match.matched && match.sampleId) {
        await loadSampleDetails(match.sampleId);
      }
    } catch (caughtError) {
      const message =
        caughtError instanceof Error
          ? caughtError.message
          : 'L image n a pas pu etre associee a un sample.';

      setUploadFeedback({
        confidence: 'error',
        matched: false,
        message,
      });
      setError(message);
    } finally {
      setIsUploading(false);
    }
  };

  const handleSampleSelect = async (sampleId: string) => {
    await loadSampleDetails(sampleId);
  };

  const handleRefreshResults = async () => {
    setIsRefreshing(true);
    setError(null);

    try {
      await reindexSamples();
      await loadSamplesAndSelection(selectedSampleId, true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : 'Impossible de reindexer les resultats.'
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDownload = () => {
    const downloadUrl =
      selectedSample?.images.contrast ??
      selectedSample?.images.sr ??
      selectedSample?.images.hr ??
      selectedSample?.images.lr;

    if (!downloadUrl) {
      return;
    }

    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `${selectedSample?.id ?? 'naip-sample'}-result.png`;
    link.click();
  };

  const activePreview = uploadedPreview ?? selectedSample?.images.lr ?? null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-100 grid-pattern">
      <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 via-transparent to-emerald-500/5 pointer-events-none" />

      <div className="relative mx-auto px-6 py-8 max-w-[1800px] custom-scrollbar">
        <motion.header
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                className="w-14 h-14 rounded-xl bg-gradient-to-br from-cyan-500/30 to-emerald-500/30 flex items-center justify-center backdrop-blur-xl border border-cyan-500/20"
                style={{ boxShadow: '0 0 30px rgba(34, 211, 238, 0.3)' }}
              >
                <Satellite className="w-7 h-7 text-cyan-400" />
              </motion.div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-emerald-400 to-cyan-400 bg-clip-text text-transparent neon-text">
                  NAIP Results Exploration Platform
                </h1>
                <p className="text-slate-400 mt-1">
                  Backend local sur `final` | LR / SR / SR Contraste / HR | Metrics & Reflectance
                </p>
              </div>
            </div>

            <motion.div
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="glass-panel px-4 py-2 rounded-lg border border-cyan-500/20 flex items-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span className="text-sm text-cyan-400">LOCAL API READY</span>
            </motion.div>
          </div>
        </motion.header>

        <div className="grid grid-cols-12 gap-6">
          <motion.aside
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="col-span-12 lg:col-span-3 space-y-6"
          >
            <div className="glass-panel-strong rounded-2xl p-6 border border-cyan-500/10">
              <EnhancedImageUploader
                currentSampleId={selectedSampleId}
                isUploading={isUploading}
                onImageSelect={handleImageSelect}
                onSampleSelect={handleSampleSelect}
                selectedImage={activePreview}
                samples={samples}
                uploadFeedback={uploadFeedback}
              />
            </div>

            <div className="glass-panel-strong rounded-2xl p-6 border border-cyan-500/10">
              <EnhancedProcessingControls
                indexedAt={indexedAt}
                isRefreshing={isRefreshing}
                onRefreshResults={handleRefreshResults}
                resultsDirectory={resultsDir}
                sampleCount={samples.length}
                selectedSampleName={selectedSample?.name ?? null}
              />
            </div>

            {selectedSample && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="glass-panel-strong rounded-2xl p-6 border border-cyan-500/10"
              >
                <button
                  onClick={handleDownload}
                  className="w-full glass-panel rounded-xl p-4 border border-emerald-500/20 hover:border-emerald-500/40 transition-all duration-300 flex items-center justify-center gap-3 group"
                  style={{ boxShadow: '0 0 20px rgba(16, 185, 129, 0.1)' }}
                >
                  <Download className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span className="text-emerald-400 font-medium">Export Result</span>
                </button>
              </motion.div>
            )}
          </motion.aside>

          <motion.main
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="col-span-12 lg:col-span-9 space-y-6"
          >
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-panel rounded-2xl p-5 border border-rose-500/20 flex items-start gap-3"
              >
                <AlertTriangle className="w-5 h-5 text-rose-400 mt-0.5" />
                <div>
                  <p className="text-rose-300 font-medium">Backend / chargement</p>
                  <p className="text-sm text-slate-300">{error}</p>
                </div>
              </motion.div>
            )}

            <div className="glass-panel-strong rounded-2xl p-8 border border-cyan-500/10">
              <EnhancedImageComparison
                images={{
                  contrast: selectedSample?.images.contrast ?? null,
                  hr: selectedSample?.images.hr ?? null,
                  lr: selectedSample?.images.lr ?? null,
                  sr: selectedSample?.images.sr ?? null,
                }}
                sampleName={
                  isBootstrapping
                    ? 'Chargement initial...'
                    : isLoadingSample
                      ? 'Chargement du sample...'
                      : selectedSample?.name ?? null
                }
              />
            </div>

            <div className="glass-panel-strong rounded-2xl p-8 border border-cyan-500/10">
              <EnhancedMetricsPanel
                featureSpaceScatterUrl={selectedSample?.featureSpaceScatterUrl ?? null}
                metricMap={selectedSample?.metricMap ?? null}
                metrics={selectedSample?.metrics ?? []}
                reflectanceCurves={
                  selectedSample?.reflectanceCurves ?? {
                    hrVsSr: null,
                    lrVsSrDown: null,
                  }
                }
                sampleName={selectedSample?.name ?? null}
              />
            </div>
          </motion.main>
        </div>
      </div>
    </div>
  );
}
