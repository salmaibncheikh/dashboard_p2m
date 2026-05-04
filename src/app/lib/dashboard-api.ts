export interface MetricEntry {
  displayValue: string;
  group: 'bicubic' | 'pretrained' | 'other';
  key: string;
  numericValue: number | null;
  value: number | string;
}

export interface MetricSummary {
  ergasBicubic: number | null;
  ergasPretrained: number | null;
  psnrBicubic: number | null;
  psnrPretrained: number | null;
  samBicubic: number | null;
  samPretrained: number | null;
  ssimBicubic: number | null;
  ssimPretrained: number | null;
}

export interface SampleSummary {
  availableAssets: string[];
  folderName: string;
  id: string;
  index: number;
  metricsSummary: MetricSummary;
  name: string;
  previewUrl: string | null;
  samplingSteps: number;
}

export interface SampleDetail extends SampleSummary {
  featureSpaceScatterUrl: string | null;
  images: {
    contrast: string | null;
    hr: string | null;
    lr: string | null;
    sr: string | null;
  };
  metricMap: Record<string, number | string>;
  metrics: MetricEntry[];
  reflectanceCurves: {
    hrVsSr: string | null;
    lrVsSrDown: string | null;
  };
}

export interface SamplesResponse {
  count: number;
  indexedAt: string | null;
  resultsDir: string;
  samples: SampleSummary[];
}

export interface SampleResponse {
  indexedAt: string | null;
  resultsDir: string;
  sample: SampleDetail;
}

export interface UploadMatchResponse {
  confidence: 'exact' | 'medium' | 'none';
  matched: boolean;
  matchedAssetKey?: string;
  matchedAssetLabel?: string;
  matchType?: 'sha256' | 'filename';
  message: string;
  sampleId?: string;
  sampleName?: string;
}

const apiBase = import.meta.env.VITE_API_BASE ?? '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, init);

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errorPayload?.error ?? `Request failed with status ${response.status}.`);
  }

  return response.json() as Promise<T>;
}

export function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }

      reject(new Error('Unable to read the selected file.'));
    };

    reader.onerror = () => {
      reject(reader.error ?? new Error('Unable to read the selected file.'));
    };

    reader.readAsDataURL(file);
  });
}

export function fetchSamples(refresh = false) {
  const suffix = refresh ? '?refresh=1' : '';
  return requestJson<SamplesResponse>(`/api/samples${suffix}`);
}

export function fetchSample(sampleId: string) {
  return requestJson<SampleResponse>(`/api/samples/${encodeURIComponent(sampleId)}`);
}

export function reindexSamples() {
  return requestJson<{ count: number; indexedAt: string | null; message: string; resultsDir: string }>(
    '/api/reindex',
    {
      method: 'POST',
    }
  );
}

export function uploadAndMatch(payload: {
  dataUrl: string;
  fileName: string;
  mimeType: string;
}) {
  return requestJson<UploadMatchResponse>('/api/upload-match', {
    body: JSON.stringify(payload),
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'POST',
  });
}
