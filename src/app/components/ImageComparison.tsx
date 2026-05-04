import { useState } from 'react';
import { ZoomIn, Maximize2 } from 'lucide-react';
import ReactCompareImage from 'react-compare-image';
import { motion } from 'motion/react';

interface ImageComparisonProps {
  images: {
    lr: string | null;
    sr: string | null;
    enhanced: string | null;
    hr: string | null;
  };
}

export function ImageComparison({ images }: ImageComparisonProps) {
  const [selectedComparison, setSelectedComparison] = useState<'sr' | 'enhanced'>('enhanced');
  const [zoomLevel, setZoomLevel] = useState(1);

  if (!images.lr && !images.sr && !images.enhanced && !images.hr) {
    return (
      <div className="flex items-center justify-center h-96 border border-dashed border-border rounded-lg">
        <div className="text-center space-y-2">
          <Maximize2 className="w-12 h-12 mx-auto text-muted-foreground" />
          <p className="text-muted-foreground">
            Upload an image and run the pipeline to see results
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedComparison('sr')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              selectedComparison === 'sr'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            }`}
          >
            SR vs HR
          </button>
          <button
            onClick={() => setSelectedComparison('enhanced')}
            className={`px-3 py-1.5 rounded-md transition-colors ${
              selectedComparison === 'enhanced'
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-accent'
            }`}
          >
            Enhanced vs HR
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoomLevel(Math.max(1, zoomLevel - 0.25))}
            className="p-2 rounded-md bg-muted hover:bg-accent transition-colors"
            disabled={zoomLevel <= 1}
          >
            <ZoomIn className="w-4 h-4 scale-75" />
          </button>
          <span className="text-sm text-muted-foreground min-w-12 text-center">
            {Math.round(zoomLevel * 100)}%
          </span>
          <button
            onClick={() => setZoomLevel(Math.min(3, zoomLevel + 0.25))}
            className="p-2 rounded-md bg-muted hover:bg-accent transition-colors"
            disabled={zoomLevel >= 3}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <motion.div
          layout
          className="space-y-2"
        >
          <h4 className="text-sm text-muted-foreground">LR Input</h4>
          <div className="relative rounded-lg overflow-hidden border border-border bg-card aspect-square">
            {images.lr ? (
              <img
                src={images.lr}
                alt="Low Resolution"
                className="w-full h-full object-contain"
                style={{ transform: `scale(${zoomLevel})` }}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                No image
              </div>
            )}
          </div>
        </motion.div>

        <motion.div
          layout
          className="space-y-2"
        >
          <h4 className="text-sm text-muted-foreground">
            {selectedComparison === 'sr' ? 'SR Output' : 'Enhanced Output'}
          </h4>
          <div className="relative rounded-lg overflow-hidden border border-border bg-card aspect-square">
            {(selectedComparison === 'sr' ? images.sr : images.enhanced) ? (
              <img
                src={selectedComparison === 'sr' ? images.sr! : images.enhanced!}
                alt={selectedComparison === 'sr' ? 'Super Resolution' : 'Enhanced'}
                className="w-full h-full object-contain"
                style={{ transform: `scale(${zoomLevel})` }}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                No image
              </div>
            )}
          </div>
        </motion.div>

        {images.hr && (images.sr || images.enhanced) && (
          <motion.div
            layout
            className="lg:col-span-2 space-y-2"
          >
            <h4 className="text-sm text-muted-foreground">
              Before/After Comparison (Drag slider)
            </h4>
            <div className="rounded-lg overflow-hidden border border-border">
              <ReactCompareImage
                leftImage={
                  selectedComparison === 'sr' && images.sr
                    ? images.sr
                    : images.enhanced || ''
                }
                rightImage={images.hr}
                leftImageLabel={selectedComparison === 'sr' ? 'SR' : 'Enhanced'}
                rightImageLabel="Ground Truth"
                sliderLineColor="#fff"
                sliderLineWidth={2}
              />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
