import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, unlink } from 'node:fs';
import { promises as fs } from 'node:fs';
import { createServer } from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const distDir = path.join(projectRoot, 'dist');

const defaultResultsDir = path.join(projectRoot, 'data', 'naip_pretrained_20steps', 'final');
const resultsDir = path.resolve(process.env.NAIP_RESULTS_DIR ?? defaultResultsDir);
const host = process.env.HOST ?? '127.0.0.1';
const port = Number.parseInt(process.env.PORT ?? '8787', 10);

const sampleDirPattern = /^naip_sample_(\d+)_steps(\d+)$/i;

const datasetUrl = process.env.NAIP_DATASET_URL ?? 'https://drive.google.com/uc?export=download&id=1TbHM98lCQ75GDuX3b9BqVcQ7DB65dyHs';
const datasetZipPath = path.join(projectRoot, 'data', 'naip-dataset.zip');

async function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = createWriteStream(destPath);
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }
      response.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    }).on('error', (err) => {
      unlink(destPath, () => reject(err));
    });
  });
}

async function ensureDataset() {
  if (existsSync(resultsDir)) {
    return; // Dataset already exists
  }

  console.log('Dataset not found, downloading...');
  
  // Create data directory
  await fs.mkdir(path.dirname(resultsDir), { recursive: true });
  
  try {
    // Download the dataset zip
    await downloadFile(datasetUrl, datasetZipPath);
    
    // Extract the zip
    const AdmZip = (await import('adm-zip')).default;
    const zip = new AdmZip(datasetZipPath);
    zip.extractAllTo(path.dirname(datasetZipPath), true);
    
    // Clean up zip file
    await fs.unlink(datasetZipPath);
    
    console.log('Dataset downloaded and extracted successfully.');
    
  } catch (error) {
    console.error('Failed to download/extract dataset:', error.message);
    // If download fails, create empty directory to avoid repeated attempts
    await fs.mkdir(resultsDir, { recursive: true });
    throw error;
  }
}

const assetDefinitions = [
  { key: 'lr', label: 'LR RGB', fileNames: ['lr_up_rgb.png', 'lr_rgb.png'] },
  { key: 'sr', label: 'SR RGB', fileNames: ['sr_rgb.png'] },
  { key: 'contrast', label: 'SR Contraste RGB', fileNames: ['SR_contraste.png', 'sr_contraste.png'] },
  { key: 'hr', label: 'HR RGB', fileNames: ['hr_rgb.png'] },
  { key: 'feature-space-scatter', label: 'Feature Space Scatter', fileNames: ['feature_space_scatter.png'] },
  { key: 'curve-lr-srdown', label: 'Reflectance LR vs SR downsampled', fileNames: ['reflectance_lr_vs_srdown.png'] },
  { key: 'curve-hr-sr', label: 'Reflectance HR vs SR', fileNames: ['reflectance_hr_vs_sr.png'] },
];

const assetDefinitionByKey = Object.fromEntries(
  assetDefinitions.map((definition) => [definition.key, definition])
);

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

let cache = createEmptyCache();
let refreshPromise = null;

function createEmptyCache(errorMessage = null) {
  return {
    count: 0,
    error: errorMessage,
    indexedAt: null,
    resultsDir,
    sampleMap: new Map(),
    samples: [],
    uploadHashMap: new Map(),
  };
}

function withCorsHeaders(response) {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  response.setHeader('X-Content-Type-Options', 'nosniff');
}

function sendJson(response, statusCode, payload) {
  const content = JSON.stringify(payload);
  response.statusCode = statusCode;
  withCorsHeaders(response);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.end(content);
}

function sendText(response, statusCode, content) {
  response.statusCode = statusCode;
  withCorsHeaders(response);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', 'text/plain; charset=utf-8');
  response.end(content);
}

function looksNumeric(value) {
  return /^-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?$/.test(value);
}

function readNumericMetric(metricMap, key) {
  const value = metricMap[key];
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  return null;
}

function relativeAssetUrl(sampleId, assetKey) {
  return `/api/assets/${encodeURIComponent(sampleId)}/${encodeURIComponent(assetKey)}`;
}

function inferMetricGroup(metricKey) {
  if (metricKey.endsWith('_bicubic')) {
    return 'bicubic';
  }

  if (metricKey.endsWith('_pretrained')) {
    return 'pretrained';
  }

  return 'other';
}

function parseMetricFile(content) {
  const metrics = [];
  const metricMap = {};

  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.includes('=')) {
      continue;
    }

    const separatorIndex = line.indexOf('=');
    const key = line.slice(0, separatorIndex).trim();
    const rawValue = line.slice(separatorIndex + 1).trim();
    const numericValue = looksNumeric(rawValue) ? Number.parseFloat(rawValue) : null;
    const parsedValue = numericValue ?? rawValue;

    metrics.push({
      displayValue: rawValue,
      group: inferMetricGroup(key),
      key,
      numericValue,
      value: parsedValue,
    });

    metricMap[key] = parsedValue;
  }

  return { metricMap, metrics };
}

async function hashFile(filePath) {
  const content = await fs.readFile(filePath);
  return createHash('sha256').update(content).digest('hex');
}

function buildMetricSummary(metricMap) {
  return {
    ergasBicubic: readNumericMetric(metricMap, 'ergas_bicubic'),
    ergasPretrained: readNumericMetric(metricMap, 'ergas_pretrained'),
    psnrBicubic: readNumericMetric(metricMap, 'psnr_bicubic'),
    psnrPretrained: readNumericMetric(metricMap, 'psnr_pretrained'),
    samBicubic: readNumericMetric(metricMap, 'sam_bicubic'),
    samPretrained: readNumericMetric(metricMap, 'sam_pretrained'),
    ssimBicubic: readNumericMetric(metricMap, 'ssim_bicubic'),
    ssimPretrained: readNumericMetric(metricMap, 'ssim_pretrained'),
  };
}

async function buildSampleRecord(directoryEntry) {
  const sampleMatch = directoryEntry.name.match(sampleDirPattern);
  if (!sampleMatch) {
    return null;
  }

  const [, indexToken, stepsToken] = sampleMatch;
  const sampleDirectory = path.join(resultsDir, directoryEntry.name);
  const fileEntries = await fs.readdir(sampleDirectory, { withFileTypes: true });
  const fileMap = new Map(
    fileEntries
      .filter((entry) => entry.isFile())
      .map((entry) => [entry.name.toLowerCase(), entry.name])
  );

  const resolvedAssets = {};

  for (const definition of assetDefinitions) {
    const matchedFileName = definition.fileNames
      .map((candidate) => fileMap.get(candidate.toLowerCase()))
      .find(Boolean);

    if (matchedFileName) {
      resolvedAssets[definition.key] = path.join(sampleDirectory, matchedFileName);
    }
  }

  const metricsPath = path.join(sampleDirectory, 'metrics.txt');
  let metrics = [];
  let metricMap = {};

  if (existsSync(metricsPath)) {
    const metricsContent = await fs.readFile(metricsPath, 'utf8');
    const parsedMetrics = parseMetricFile(metricsContent);
    metrics = parsedMetrics.metrics;
    metricMap = parsedMetrics.metricMap;
  }

  const index = Number.parseInt(indexToken, 10);
  const sampleId = directoryEntry.name;
  const summary = buildMetricSummary(metricMap);

  return {
    availableAssets: Object.keys(resolvedAssets),
    featureSpaceScatterUrl: resolvedAssets['feature-space-scatter']
      ? relativeAssetUrl(sampleId, 'feature-space-scatter')
      : null,
    folderName: directoryEntry.name,
    id: sampleId,
    images: {
      contrast: resolvedAssets.contrast ? relativeAssetUrl(sampleId, 'contrast') : null,
      hr: resolvedAssets.hr ? relativeAssetUrl(sampleId, 'hr') : null,
      lr: resolvedAssets.lr ? relativeAssetUrl(sampleId, 'lr') : null,
      sr: resolvedAssets.sr ? relativeAssetUrl(sampleId, 'sr') : null,
    },
    index,
    metricMap,
    metrics,
    metricsSummary: summary,
    name: `NAIP Sample ${indexToken}`,
    previewUrl: resolvedAssets.lr
      ? relativeAssetUrl(sampleId, 'lr')
      : resolvedAssets.sr
        ? relativeAssetUrl(sampleId, 'sr')
        : null,
    reflectanceCurves: {
      hrVsSr: resolvedAssets['curve-hr-sr']
        ? relativeAssetUrl(sampleId, 'curve-hr-sr')
        : null,
      lrVsSrDown: resolvedAssets['curve-lr-srdown']
        ? relativeAssetUrl(sampleId, 'curve-lr-srdown')
        : null,
    },
    resolvedAssets,
    samplingSteps: Number.parseInt(stepsToken, 10),
  };
}

function buildSampleSummary(sample) {
  return {
    availableAssets: sample.availableAssets,
    folderName: sample.folderName,
    id: sample.id,
    index: sample.index,
    metricsSummary: sample.metricsSummary,
    name: sample.name,
    previewUrl: sample.previewUrl,
    samplingSteps: sample.samplingSteps,
  };
}

async function rebuildCache() {
  const directoryEntries = await fs.readdir(resultsDir, { withFileTypes: true });
  const sampleDirectories = directoryEntries.filter((entry) => entry.isDirectory());
  const sampleRecords = [];

  for (const directoryEntry of sampleDirectories) {
    const sample = await buildSampleRecord(directoryEntry);
    if (sample) {
      sampleRecords.push(sample);
    }
  }

  sampleRecords.sort((left, right) => left.index - right.index);

  const sampleMap = new Map();
  const uploadHashMap = new Map();

  for (const sample of sampleRecords) {
    sampleMap.set(sample.id, sample);

    for (const assetKey of ['lr', 'sr', 'contrast', 'hr']) {
      const assetPath = sample.resolvedAssets[assetKey];
      if (!assetPath) {
        continue;
      }

      const assetHash = await hashFile(assetPath);
      uploadHashMap.set(assetHash, {
        assetKey,
        assetLabel: assetDefinitionByKey[assetKey].label,
        sampleId: sample.id,
      });
    }
  }

  cache = {
    count: sampleRecords.length,
    error: null,
    indexedAt: new Date().toISOString(),
    resultsDir,
    sampleMap,
    samples: sampleRecords,
    uploadHashMap,
  };

  return cache;
}

async function ensureCache(forceRefresh = false) {
  // Ensure dataset is downloaded if needed
  await ensureDataset();

  if (!forceRefresh && cache.indexedAt && !cache.error) {
    return cache;
  }

  if (!refreshPromise) {
    refreshPromise = rebuildCache()
      .catch((error) => {
        cache = createEmptyCache(error instanceof Error ? error.message : String(error));
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

function describeMatchFromFilename(fileName) {
  const sampleHint = fileName.match(/sample[_-]?(\d{1,3})/i);
  if (!sampleHint) {
    return null;
  }

  const sampleIndex = sampleHint[1].padStart(3, '0');
  return `naip_sample_${sampleIndex}_steps20`;
}

function sanitizePathWithin(rootDir, requestedPath) {
  const normalized = path.normalize(requestedPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidatePath = path.join(rootDir, normalized);
  const relativePath = path.relative(rootDir, candidatePath);

  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    return null;
  }

  return candidatePath;
}

async function readJsonBody(request, limitBytes = 64 * 1024 * 1024) {
  let size = 0;
  const chunks = [];

  for await (const chunk of request) {
    size += chunk.length;
    if (size > limitBytes) {
      throw new Error('Payload too large. Please upload a smaller image or reduce the image size.');
    }

    chunks.push(chunk);
  }

  const bodyText = Buffer.concat(chunks).toString('utf8');
  if (!bodyText) {
    return {};
  }

  try {
    return JSON.parse(bodyText);
  } catch (error) {
    throw new Error('Invalid JSON payload.');
  }
}

function decodeDataUrl(dataUrl) {
  const match = dataUrl.match(/^data:.*?;base64,(.+)$/);
  if (!match) {
    throw new Error('Unsupported upload payload.');
  }

  return Buffer.from(match[1], 'base64');
}

async function serveFile(response, filePath) {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = mimeTypes[extension] ?? 'application/octet-stream';

  response.statusCode = 200;
  withCorsHeaders(response);
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Type', contentType);

  const stream = createReadStream(filePath);
  stream.on('error', () => {
    if (!response.headersSent) {
      sendText(response, 500, 'Unable to read file.');
    } else {
      response.destroy();
    }
  });
  stream.pipe(response);
}

function serializeSample(sample) {
  return {
    availableAssets: sample.availableAssets,
    featureSpaceScatterUrl: sample.featureSpaceScatterUrl,
    folderName: sample.folderName,
    id: sample.id,
    images: sample.images,
    index: sample.index,
    metricMap: sample.metricMap,
    metrics: sample.metrics,
    metricsSummary: sample.metricsSummary,
    name: sample.name,
    previewUrl: sample.previewUrl,
    reflectanceCurves: sample.reflectanceCurves,
    samplingSteps: sample.samplingSteps,
  };
}

const server = createServer(async (request, response) => {
  try {
    if (!request.url) {
      sendJson(response, 400, { error: 'Invalid request URL.' });
      return;
    }

    if (request.method === 'OPTIONS') {
      response.statusCode = 204;
      withCorsHeaders(response);
      response.end();
      return;
    }

    const url = new URL(request.url, `http://${request.headers.host ?? `${host}:${port}`}`);
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/api/health' && request.method === 'GET') {
      await ensureCache();
      sendJson(response, 200, {
        count: cache.count,
        indexedAt: cache.indexedAt,
        resultsDir: cache.resultsDir,
        status: cache.error ? 'error' : 'ok',
      });
      return;
    }

    if (pathname === '/api/samples' && request.method === 'GET') {
      await ensureCache(url.searchParams.get('refresh') === '1');
      sendJson(response, 200, {
        count: cache.count,
        indexedAt: cache.indexedAt,
        resultsDir: cache.resultsDir,
        samples: cache.samples.map(buildSampleSummary),
      });
      return;
    }

    if (pathname === '/api/reindex' && request.method === 'POST') {
      await ensureCache(true);
      sendJson(response, 200, {
        count: cache.count,
        indexedAt: cache.indexedAt,
        message: 'Result index refreshed successfully.',
        resultsDir: cache.resultsDir,
      });
      return;
    }

    if (pathname.startsWith('/api/samples/') && request.method === 'GET') {
      await ensureCache();
      const sampleId = pathname.replace('/api/samples/', '');
      const sample = cache.sampleMap.get(sampleId);

      if (!sample) {
        sendJson(response, 404, { error: `Sample "${sampleId}" not found.` });
        return;
      }

      sendJson(response, 200, {
        indexedAt: cache.indexedAt,
        resultsDir: cache.resultsDir,
        sample: serializeSample(sample),
      });
      return;
    }

    if (pathname.startsWith('/api/assets/') && request.method === 'GET') {
      await ensureCache();
      const pathTokens = pathname.split('/').filter(Boolean);
      const sampleId = pathTokens[2];
      const assetKey = pathTokens[3];
      const sample = cache.sampleMap.get(sampleId);

      if (!sample) {
        sendText(response, 404, 'Sample not found.');
        return;
      }

      const assetPath = sample.resolvedAssets[assetKey];
      if (!assetPath) {
        sendText(response, 404, 'Asset not found.');
        return;
      }

      await serveFile(response, assetPath);
      return;
    }

    if (pathname === '/api/upload-match' && request.method === 'POST') {
      await ensureCache();
      const body = await readJsonBody(request);
      const fileName = typeof body.fileName === 'string' ? body.fileName : 'uploaded-image';
      const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl : '';
      const uploadBuffer = decodeDataUrl(dataUrl);
      const uploadHash = createHash('sha256').update(uploadBuffer).digest('hex');
      const directMatch = cache.uploadHashMap.get(uploadHash);

      if (directMatch) {
        const matchedSample = cache.sampleMap.get(directMatch.sampleId);
        sendJson(response, 200, {
          confidence: 'exact',
          matched: true,
          matchedAssetKey: directMatch.assetKey,
          matchedAssetLabel: directMatch.assetLabel,
          matchType: 'sha256',
          message: `${fileName} matched ${directMatch.assetLabel} for ${matchedSample?.name ?? directMatch.sampleId}.`,
          sampleId: directMatch.sampleId,
          sampleName: matchedSample?.name ?? directMatch.sampleId,
        });
        return;
      }

      const filenameGuess = describeMatchFromFilename(fileName);
      if (filenameGuess && cache.sampleMap.has(filenameGuess)) {
        const matchedSample = cache.sampleMap.get(filenameGuess);
        sendJson(response, 200, {
          confidence: 'medium',
          matched: true,
          matchedAssetKey: 'lr',
          matchedAssetLabel: assetDefinitionByKey.lr.label,
          matchType: 'filename',
          message: `${fileName} was associated with ${matchedSample?.name ?? filenameGuess} using its filename.`,
          sampleId: filenameGuess,
          sampleName: matchedSample?.name ?? filenameGuess,
        });
        return;
      }

      sendJson(response, 200, {
        confidence: 'none',
        matched: false,
        message:
          'No exact precomputed match was found. You can still inspect the dataset manually from the sample list.',
      });
      return;
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      const requestedPath = pathname === '/' ? 'index.html' : pathname.slice(1);
      const staticCandidate = sanitizePathWithin(distDir, requestedPath);

      if (staticCandidate && existsSync(staticCandidate)) {
        await serveFile(response, staticCandidate);
        return;
      }

      const spaIndexPath = path.join(distDir, 'index.html');
      if (existsSync(spaIndexPath)) {
        await serveFile(response, spaIndexPath);
        return;
      }
    }

    sendJson(response, 404, { error: 'Route not found.' });
  } catch (error) {
    console.error('Request handler error:', error);
    const message = error instanceof Error ? error.message : 'Unexpected server error.';
    sendJson(response, 500, { error: message });
  }
});

await ensureCache().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Initial indexing failed: ${message}`);
});

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Port ${port} is already in use. Stop the process using it or set PORT to a different port before restarting.`);
  } else {
    console.error('Server error:', error);
  }
  process.exit(1);
});

server.listen(port, host, () => {
  console.log(`Dashboard API running on http://${host}:${port}`);
  console.log(`Indexing results from ${resultsDir}`);
});
