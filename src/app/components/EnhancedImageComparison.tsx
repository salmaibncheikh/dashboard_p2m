import { useState } from 'react';
import { Layers, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import ReactCompareImage from 'react-compare-image';
import { AnimatePresence, motion } from 'motion/react';

interface EnhancedImageComparisonProps {
  images: {
    contrast: string | null;
    hr: string | null;
    lr: string | null;
    sr: string | null;
  };
  sampleName?: string | null;
}

export function EnhancedImageComparison({ images, sampleName }: EnhancedImageComparisonProps) {
  const [selectedView, setSelectedView] = useState<'grid' | 'comparison'>('grid');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hoveredImage, setHoveredImage] = useState<string | null>(null);

  if (!images.lr && !images.sr && !images.contrast && !images.hr) {
    return (
      <div className="glass-panel rounded-2xl p-16 flex items-center justify-center border border-cyan-500/10 scan-effect">
        <div className="text-center space-y-4">
          <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center">
            <Layers className="w-10 h-10 text-cyan-400" />
          </div>
          <p className="text-slate-400 text-lg">
            Charge un sample ou envoie une image pour explorer les résultats NAIP
          </p>
          <p className="text-slate-500 text-sm">
            Les vues `LR`, `SR`, `SR Contraste` et `HR` apparaîtront ici
          </p>
        </div>
      </div>
    );
  }

  const ImageCard = ({ src, label, index }: { index: number; label: string; src: string | null }) => {
    if (!src) {
      return null;
    }

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: index * 0.08 }}
        onHoverStart={() => setHoveredImage(label)}
        onHoverEnd={() => setHoveredImage(null)}
        className="relative group"
      >
        <div
          className={`glass-panel rounded-xl overflow-hidden border transition-all duration-300 ${
            hoveredImage === label ? 'border-cyan-500/50 image-glow' : 'border-cyan-500/10'
          }`}
        >
          <div className="aspect-square relative overflow-hidden bg-slate-900/50">
            <motion.img
              src={src}
              alt={label}
              className="w-full h-full object-contain transition-transform duration-300"
              style={{
                transform: hoveredImage === label ? `scale(${1 + zoomLevel * 0.1})` : 'scale(1)',
              }}
            />
            {hoveredImage === label && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-gradient-to-t from-cyan-500/20 to-transparent pointer-events-none"
              />
            )}
          </div>

          <div className="absolute top-3 left-3 px-3 py-1.5 glass-panel-strong rounded-lg border border-cyan-500/20">
            <span className="text-xs text-cyan-400 font-medium">{label}</span>
          </div>

          {hoveredImage === label && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-3 right-3 p-2 glass-panel-strong rounded-lg border border-cyan-500/20"
            >
              <ZoomIn className="w-4 h-4 text-cyan-400" />
            </motion.div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 flex items-center justify-center">
            <Maximize2 className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-xl neon-text">Image Analysis</h3>
            <p className="text-sm text-slate-400">{sampleName ?? 'Aucun sample sélectionné'}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="glass-panel rounded-lg p-1 flex gap-1 border border-cyan-500/10">
            <button
              onClick={() => setSelectedView('grid')}
              className={`px-3 py-1.5 rounded text-sm transition-all ${
                selectedView === 'grid'
                  ? 'bg-cyan-500/20 text-cyan-400'
                  : 'text-slate-400 hover:text-cyan-400'
              }`}
            >
              Grid View
            </button>
            <button
              onClick={() => setSelectedView('comparison')}
              className={`px-3 py-1.5 rounded text-sm transition-all ${
                selectedView === 'comparison'
                  ? 'bg-cyan-500/20 text-cyan-400'
                  : 'text-slate-400 hover:text-cyan-400'
              }`}
            >
              Compare
            </button>
          </div>

          <div className="glass-panel rounded-lg px-3 py-1.5 flex items-center gap-2 border border-cyan-500/10">
            <button
              onClick={() => setZoomLevel(Math.max(1, zoomLevel - 1))}
              disabled={zoomLevel <= 1}
              className="p-1 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-30"
            >
              <ZoomOut className="w-4 h-4 text-cyan-400" />
            </button>
            <span className="text-sm text-cyan-400 min-w-12 text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel(Math.min(5, zoomLevel + 1))}
              disabled={zoomLevel >= 5}
              className="p-1 hover:bg-cyan-500/10 rounded transition-colors disabled:opacity-30"
            >
              <ZoomIn className="w-4 h-4 text-cyan-400" />
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {selectedView === 'grid' ? (
          <motion.div
            key="grid"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <ImageCard src={images.lr} label="LR RGB" index={0} />
            <ImageCard src={images.sr} label="SR RGB" index={1} />
            <ImageCard src={images.contrast} label="SR Contraste RGB" index={2} />
            <ImageCard src={images.hr} label="HR RGB" index={3} />
          </motion.div>
        ) : (
          <motion.div
            key="comparison"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-4 max-w-[640px] mx-auto"
          >
            {images.contrast ? (
              <>
                {images.contrast && images.lr && (
                  <div className="glass-panel rounded-xl overflow-hidden border border-cyan-500/20 image-glow">
                    <div className="p-3 glass-panel-strong border-b border-cyan-500/10">
                      <p className="text-sm text-cyan-400">SR Contraste RGB vs LR RGB</p>
                    </div>
                    <ReactCompareImage
                      leftImage={images.contrast}
                      rightImage={images.lr}
                      leftImageLabel="SR Contraste RGB"
                      rightImageLabel="LR RGB"
                      sliderLineColor="#22d3ee"
                      sliderLineWidth={3}
                    />
                  </div>
                )}

                {images.contrast && images.hr && (
                  <div className="glass-panel rounded-xl overflow-hidden border border-cyan-500/20">
                    <div className="p-3 glass-panel-strong border-b border-cyan-500/10">
                      <p className="text-sm text-cyan-400">SR Contraste RGB vs HR RGB</p>
                    </div>
                    <ReactCompareImage
                      leftImage={images.contrast}
                      rightImage={images.hr}
                      leftImageLabel="SR Contraste RGB"
                      rightImageLabel="HR RGB"
                      sliderLineColor="#f59e0b"
                      sliderLineWidth={3}
                    />
                  </div>
                )}

                {images.sr && images.contrast && (
                  <div className="glass-panel rounded-xl overflow-hidden border border-cyan-500/20">
                    <div className="p-3 glass-panel-strong border-b border-cyan-500/10">
                      <p className="text-sm text-cyan-400">SR RGB vs SR Contraste RGB</p>
                    </div>
                    <ReactCompareImage
                      leftImage={images.sr}
                      rightImage={images.contrast}
                      leftImageLabel="SR RGB"
                      rightImageLabel="SR Contraste RGB"
                      sliderLineColor="#10b981"
                      sliderLineWidth={3}
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                {images.sr && images.lr && (
                  <div className="glass-panel rounded-xl overflow-hidden border border-cyan-500/20 image-glow">
                    <div className="p-3 glass-panel-strong border-b border-cyan-500/10">
                      <p className="text-sm text-cyan-400">SR RGB vs LR RGB</p>
                    </div>
                    <ReactCompareImage
                      leftImage={images.sr}
                      rightImage={images.lr}
                      leftImageLabel="SR RGB"
                      rightImageLabel="LR RGB"
                      sliderLineColor="#22d3ee"
                      sliderLineWidth={3}
                    />
                  </div>
                )}

                {images.sr && images.hr && (
                  <div className="glass-panel rounded-xl overflow-hidden border border-cyan-500/20">
                    <div className="p-3 glass-panel-strong border-b border-cyan-500/10">
                      <p className="text-sm text-cyan-400">SR RGB vs HR RGB</p>
                    </div>
                    <ReactCompareImage
                      leftImage={images.sr}
                      rightImage={images.hr}
                      leftImageLabel="SR RGB"
                      rightImageLabel="HR RGB"
                      sliderLineColor="#10b981"
                      sliderLineWidth={3}
                    />
                  </div>
                )}

                {(!images.sr || (!images.lr && !images.hr)) && (
                  <div className="glass-panel rounded-xl p-8 border border-rose-500/20 text-center text-slate-400">
                    Aucune comparaison possible pour l'instant. Vérifie que le sample contient au moins deux des images suivantes : LR RGB, SR RGB, SR Contraste RGB, HR RGB.
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
