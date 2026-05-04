import { CheckCircle2 } from 'lucide-react';

export interface SampleImage {
  id: string;
  name: string;
  lr: string;
  sr: string;
  enhanced: string;
  hr: string;
}

interface SampleSelectorProps {
  samples: SampleImage[];
  selectedSample: string | null;
  onSelectSample: (sample: SampleImage) => void;
}

export function SampleSelector({ samples, selectedSample, onSelectSample }: SampleSelectorProps) {
  return (
    <div className="space-y-3">
      <h4 className="text-sm text-muted-foreground">Or select a sample image:</h4>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {samples.map((sample) => (
          <button
            key={sample.id}
            onClick={() => onSelectSample(sample)}
            className={`relative group rounded-lg overflow-hidden border-2 transition-all ${
              selectedSample === sample.id
                ? 'border-primary ring-2 ring-primary/20'
                : 'border-border hover:border-primary/50'
            }`}
          >
            <img
              src={sample.lr}
              alt={sample.name}
              className="w-full aspect-square object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="absolute bottom-2 left-2 right-2">
                <p className="text-xs truncate">{sample.name}</p>
              </div>
            </div>
            {selectedSample === sample.id && (
              <div className="absolute top-2 right-2">
                <CheckCircle2 className="w-5 h-5 text-primary fill-background" />
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
