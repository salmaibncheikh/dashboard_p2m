import { useCallback, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Loader2,
  Satellite,
  Search,
  Upload,
} from 'lucide-react';
import { motion } from 'motion/react';
import { SampleSummary } from '../lib/dashboard-api';

interface EnhancedImageUploaderProps {
  currentSampleId: string | null;
  isUploading: boolean;
  onImageSelect: (file: File) => void;
  onSampleSelect: (sampleId: string) => void;
  selectedImage: string | null;
  samples: SampleSummary[];
  uploadFeedback: {
    confidence: 'exact' | 'medium' | 'none' | 'error' | 'loading';
    matched: boolean;
    matchedAssetLabel?: string;
    message: string;
    sampleName?: string;
  } | null;
}

export function EnhancedImageUploader({
  currentSampleId,
  isUploading,
  onImageSelect,
  onSampleSelect,
  selectedImage,
  samples,
  uploadFeedback,
}: EnhancedImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      setIsDragging(false);

      const files = event.dataTransfer.files;
      if (files.length > 0 && files[0].type.startsWith('image/')) {
        onImageSelect(files[0]);
      }
    },
    [onImageSelect]
  );

  const handleFileInput = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      if (files && files.length > 0) {
        onImageSelect(files[0]);
      }
    },
    [onImageSelect]
  );

  const filteredSamples = samples.filter((sample) => {
    const normalizedQuery = searchTerm.trim().toLowerCase();
    if (!normalizedQuery) {
      return true;
    }

    return (
      sample.name.toLowerCase().includes(normalizedQuery) ||
      sample.folderName.toLowerCase().includes(normalizedQuery) ||
      sample.index.toString().includes(normalizedQuery)
    );
  });

  const feedbackTone =
    uploadFeedback?.confidence === 'exact'
      ? 'border-emerald-500/30 text-emerald-300'
      : uploadFeedback?.confidence === 'medium'
        ? 'border-amber-500/30 text-amber-300'
        : uploadFeedback?.confidence === 'loading'
          ? 'border-cyan-500/30 text-cyan-300'
          : 'border-rose-500/30 text-rose-300';

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center">
          <Satellite className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
          <h3 className="text-xl neon-text">Input Source</h3>
          <p className="text-sm text-slate-400">Upload ou sélection d’un sample</p>
        </div>
      </div>

      <motion.div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        animate={{
          borderColor: isDragging ? 'rgba(34, 211, 238, 0.5)' : 'rgba(34, 211, 238, 0.1)',
          backgroundColor: isDragging ? 'rgba(34, 211, 238, 0.05)' : 'rgba(15, 23, 42, 0.6)',
        }}
        className="relative glass-panel rounded-xl p-8 border-2 border-dashed transition-all duration-300 overflow-hidden group"
      >
        <input
          type="file"
          id="file-upload"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          accept="image/*"
          onChange={handleFileInput}
        />

        <motion.div
          animate={{ opacity: isDragging ? 0.3 : 0.05 }}
          className="absolute inset-0 bg-gradient-to-br from-cyan-500 to-emerald-500"
        />

        <div className="relative flex flex-col items-center justify-center space-y-4">
          <motion.div
            animate={{
              scale: isDragging ? 1.1 : 1,
              rotate: isDragging ? 5 : 0,
            }}
            className="w-16 h-16 rounded-xl bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center"
          >
            {isUploading ? (
              <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
            ) : (
              <Upload className="w-8 h-8 text-cyan-400" />
            )}
          </motion.div>

          <div className="text-center">
            <p className="text-slate-300 mb-1">
              {isDragging ? 'Dépose l’image ici' : 'Dépose une image satellite ici'}
            </p>
            <p className="text-sm text-slate-500">ou clique pour parcourir tes fichiers</p>
            <p className="text-xs text-slate-600 mt-2">
              PNG, JPG, TIFF. Le backend cherche une correspondance exacte parmi les sorties calculées.
            </p>
          </div>
        </div>
      </motion.div>

      {selectedImage && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-panel rounded-xl overflow-hidden border border-cyan-500/20 image-glow"
        >
          <div className="aspect-video relative bg-slate-900/50">
            <img src={selectedImage} alt="Uploaded preview" className="w-full h-full object-contain" />
            <div className="absolute top-3 left-3 px-3 py-1.5 glass-panel-strong rounded-lg border border-cyan-500/20 flex items-center gap-2">
              <ImageIcon className="w-3 h-3 text-cyan-400" />
              <span className="text-xs text-cyan-400">Preview chargée</span>
            </div>
          </div>
        </motion.div>
      )}

      {uploadFeedback && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`glass-panel rounded-xl p-4 border ${feedbackTone}`}
        >
          <div className="flex items-start gap-3">
            {uploadFeedback.confidence === 'loading' ? (
              <Loader2 className="w-5 h-5 mt-0.5 animate-spin" />
            ) : uploadFeedback.matched ? (
              <CheckCircle2 className="w-5 h-5 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 mt-0.5" />
            )}

            <div className="space-y-1">
              <p className="text-sm">{uploadFeedback.message}</p>
              {uploadFeedback.sampleName && (
                <p className="text-xs text-slate-400">
                  Sample ciblé: {uploadFeedback.sampleName}
                  {uploadFeedback.matchedAssetLabel ? ` • Asset: ${uploadFeedback.matchedAssetLabel}` : ''}
                </p>
              )}
            </div>
          </div>
        </motion.div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h4 className="text-sm text-slate-400">Samples indexés</h4>
          <span className="text-xs text-slate-500">{samples.length} dossiers</span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Chercher par nom, index, dossier..."
            className="w-full rounded-xl border border-cyan-500/10 bg-slate-950/60 pl-10 pr-4 py-3 text-sm text-slate-200 placeholder:text-slate-500 outline-none focus:border-cyan-500/30"
          />
        </div>

        <div className="max-h-[480px] overflow-y-auto pr-1 custom-scrollbar">
          <div className="grid grid-cols-2 gap-3">
            {filteredSamples.map((sample, index) => (
              <motion.button
                key={sample.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.04 }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSampleSelect(sample.id)}
                className={`relative group rounded-lg overflow-hidden border-2 transition-all duration-300 ${
                  currentSampleId === sample.id
                    ? 'border-cyan-500/50 image-glow'
                    : 'border-cyan-500/10 hover:border-cyan-500/30'
                }`}
              >
                <div className="aspect-square relative bg-slate-900/50">
                  {sample.previewUrl ? (
                    <img src={sample.previewUrl} alt={sample.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500 text-xs">
                      Preview indisponible
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                  <div className="absolute bottom-2 left-2 right-2">
                    <p className="text-xs text-slate-300 truncate">{sample.name}</p>
                    <p className="text-[10px] text-slate-500 truncate">
                      PSNR: {sample.metricsSummary.psnrPretrained?.toFixed(2) ?? '--'} dB
                    </p>
                  </div>

                  {currentSampleId === sample.id && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute top-2 right-2 w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </motion.div>
                  )}
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {!filteredSamples.length && (
          <div className="glass-panel rounded-xl p-4 border border-cyan-500/10 text-sm text-slate-400">
            Aucun sample ne correspond à cette recherche.
          </div>
        )}
      </div>
    </div>
  );
}
