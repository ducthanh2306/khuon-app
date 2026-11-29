import { createWorker } from 'tesseract.js';
import { OcrLangMode } from '../types/app';
import {
  OcrSpatialBox,
  reconstructSmartOcrLayout,
} from '../engines/ocrLayout';

export interface OcrRunResult {
  rawText: string;
  detectedScripts: string[];
}

const WEB_LANG_MAP: Record<OcrLangMode, { codes: string; label: string }> = {
  auto: { codes: 'vie+eng+jpn+kor+chi_sim', label: 'Đa ngôn ngữ' },
  latin: { codes: 'vie+eng', label: 'Việt/Anh' },
  japanese: { codes: 'jpn+eng', label: 'Nhật' },
  korean: { codes: 'kor+eng', label: 'Hàn' },
  chinese: { codes: 'chi_sim+eng', label: 'Trung' },
};

export async function runImageOcr(
  imageUri: string,
  langMode: OcrLangMode,
  onProgress?: (status: string) => void
): Promise<OcrRunResult> {
  const cfg = WEB_LANG_MAP[langMode] ?? WEB_LANG_MAP.latin;
  onProgress?.(`Đang nạp bộ nhận diện (${cfg.label})...`);

  const worker = await createWorker(cfg.codes, 1, {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(`Đang quét chữ... ${Math.round(m.progress * 100)}%`);
      } else if (m.status && m.status.includes('loading')) {
        onProgress?.(`Đang tải gói ngôn ngữ (${cfg.label})...`);
      }
    },
  });

  try {
    const res = await worker.recognize(imageUri, undefined, {
      text: true,
      blocks: true,
    });

    const boxes: OcrSpatialBox[] = [];
    for (const block of res.data?.blocks ?? []) {
      for (const para of block.paragraphs ?? []) {
        for (const line of para.lines ?? []) {
          const text = (line.text ?? '').trim();
          if (!text) continue;
          const bb = line.bbox;
          boxes.push({
            text,
            x: bb?.x0 ?? 0,
            y: bb?.y0 ?? 0,
            width: Math.max(1, (bb?.x1 ?? 1) - (bb?.x0 ?? 0)),
            height: Math.max(8, (bb?.y1 ?? 16) - (bb?.y0 ?? 0)),
          });
        }
      }
    }

    const structured =
      boxes.length > 0
        ? reconstructSmartOcrLayout(boxes)
        : res.data?.text ?? '';

    return {
      rawText: structured,
      detectedScripts: [cfg.label],
    };
  } finally {
    await worker.terminate();
  }
}
