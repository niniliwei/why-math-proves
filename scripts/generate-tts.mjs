#!/usr/bin/env node
/**
 * Generate beat-aligned Chinese TTS narration MP3 files for all 7 acts.
 * Default engine: Volcengine `speech-cli tts` (Seed TTS 2.0, zh_female_vv_uranus_bigtts).
 * Optional fallback: `--engine edge-tts` (zh-CN-XiaoxiaoNeural) if SSO session is offline.
 *
 * Usage:
 *   node scripts/generate-tts.mjs
 *   node scripts/generate-tts.mjs --speaker zh_female_vv_uranus_bigtts --rate 0
 *   node scripts/generate-tts.mjs --engine edge-tts
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SCENES_TS = path.join(ROOT, 'src', 'story', 'scenes.ts');
const OUT_DIR = path.join(ROOT, 'public', 'audio');

const DEFAULT_SPEECH_CLI = process.env.SPEECH_CLI || 'speech-cli';

function parseArgs(argv) {
  const args = {
    engine: 'speech-cli',
    speaker: 'zh_female_vv_uranus_bigtts',
    speechRate: '0',
    force: false,
    only: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--engine' && argv[i + 1]) args.engine = argv[++i];
    else if (k === '--speaker' && argv[i + 1]) args.speaker = argv[++i];
    else if (k === '--rate' && argv[i + 1]) args.speechRate = argv[++i];
    else if (k === '--force') args.force = true;
    else if (k === '--only' && argv[i + 1]) {
      args.only = new Set(
        argv[++i]
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      );
    }
  }
  return args;
}

function extractBeats(tsSource) {
  // Match beat entries specifically (each beat has `id` immediately followed by `actId`)
  const beats = [];
  const blockRe =
    /id:\s*'([^']+)',\s*\n\s*actId:\s*'[^']+'[\s\S]*?narration:\s*(?:\n\s*)?'([^']+)'/g;
  let m;
  while ((m = blockRe.exec(tsSource)) !== null) {
    beats.push({ id: m[1], narration: m[2] });
  }
  return beats;
}

function probeDurationSec(filePath) {
  try {
    const ffprobeCandidates = [
      process.env.FFPROBE_BIN,
      'ffprobe',
    ].filter(Boolean);
    for (const bin of ffprobeCandidates) {
      try {
        const out = execFileSync(
          bin,
          [
            '-v',
            'error',
            '-show_entries',
            'format=duration',
            '-of',
            'default=nw=1:nk=1',
            filePath,
          ],
          { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
        ).trim();
        const val = Number.parseFloat(out);
        if (Number.isFinite(val) && val > 0) return Number(val.toFixed(2));
      } catch {
        // try next
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function synthesizeWithSpeechCli(beat, outFile, opts) {
  const cmdArgs = [
    'tts',
    '--text',
    beat.narration,
    '--speaker',
    opts.speaker,
    '--format',
    'mp3',
    '--speech-rate',
    opts.speechRate,
    '--output',
    outFile,
    '--force',
  ];
  execFileSync(DEFAULT_SPEECH_CLI, cmdArgs, { stdio: 'inherit' });
}

function synthesizeWithEdgeTts(beat, outFile) {
  const pyBin = process.env.PYTHON_BIN || 'python3';
  const pyCode = `
import asyncio, sys, edge_tts
async def main():
    c = edge_tts.Communicate(sys.argv[1], "zh-CN-XiaoxiaoNeural", rate="-3%")
    await c.save(sys.argv[2])
asyncio.run(main())
`;
  execFileSync(pyBin, ['-c', pyCode, beat.narration, outFile], {
    stdio: 'inherit',
  });
}

function main() {
  const opts = parseArgs(process.argv);
  const tsSource = fs.readFileSync(SCENES_TS, 'utf8');
  const beats = extractBeats(tsSource);
  if (beats.length === 0) {
    console.error('No beats found in src/story/scenes.ts');
    process.exit(1);
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log(
    `Synthesizing ${beats.length} narration beats via ${opts.engine} -> ${OUT_DIR}`,
  );

  const manifest = {
    engine: opts.engine,
    speaker: opts.engine === 'speech-cli' ? opts.speaker : 'zh-CN-XiaoxiaoNeural',
    generatedAt: new Date().toISOString(),
    tracks: {},
  };

  for (const [idx, beat] of beats.entries()) {
    const outFile = path.join(OUT_DIR, `${beat.id}.mp3`);
    const shouldRegen =
      opts.only
        ? opts.only.has(beat.id)
        : opts.force || !fs.existsSync(outFile) || fs.statSync(outFile).size < 1000;
    if (shouldRegen) {
      console.log(`[${idx + 1}/${beats.length}] ${beat.id} ...`);
      if (opts.engine === 'speech-cli') {
        synthesizeWithSpeechCli(beat, outFile, opts);
      } else {
        synthesizeWithEdgeTts(beat, outFile);
      }
      try {
        fs.chmodSync(outFile, 0o644);
      } catch {
        // ignore chmod errors
      }
    } else {
      console.log(`[${idx + 1}/${beats.length}] ${beat.id} (cached)`);
    }
    const duration = probeDurationSec(outFile);
    manifest.tracks[beat.id] = {
      file: `./audio/${beat.id}.mp3`,
      durationSec: duration,
    };
  }

  fs.writeFileSync(
    path.join(OUT_DIR, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8',
  );
  console.log('Done! Audio manifest written to public/audio/manifest.json');
}

main();
