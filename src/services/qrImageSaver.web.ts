import type React from 'react';
import QRCode from 'qrcode';
import type Svg from 'react-native-svg';
import type { VietQrCardMeta } from '../components/VietQrFramedCard';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderQrSvgToPngBase64(
  _svgRef: React.RefObject<Svg | null>,
  payload: string,
  vietQrMeta?: VietQrCardMeta
): Promise<string | null> {
  if (typeof document === 'undefined' || !payload.trim()) return null;

  try {
    const qr = QRCode.create(payload.trim(), { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const canvas = document.createElement('canvas');

    if (!vietQrMeta) {
      const size = 640;
      const pad = 40;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, size, size);
      const cell = (size - pad * 2) / count;
      ctx.fillStyle = '#111110';
      for (let r = 0; r < count; r += 1) {
        for (let c = 0; c < count; c += 1) {
          if (qr.modules.data[r * count + c]) {
            ctx.fillRect(pad + c * cell, pad + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }
      return canvas.toDataURL('image/png');
    }

    // 2x high-DPI VietQR framed card (720 x 912) matching VietQrFramedCard
    const scale = 2;
    const W = 360 * scale;
    const H = 456 * scale;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(scale, scale);

    // Card background
    drawRoundedRect(ctx, 0, 0, 360, 456, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Header band
    ctx.fillStyle = '#F2F6FC';
    drawRoundedRect(ctx, 0, 0, 360, 86, 16);
    ctx.fill();
    ctx.fillRect(0, 70, 360, 16);
    ctx.strokeStyle = '#E2E8F2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 86);
    ctx.lineTo(360, 86);
    ctx.stroke();

    // Bank emblem circle
    ctx.beginPath();
    ctx.arc(44, 43, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#D8E3F2';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const rays = [
      [44, 29, 46, 37],
      [44, 57, 42, 49],
      [30, 43, 38, 41],
      [58, 43, 50, 45],
      [34, 33, 40, 39],
      [54, 53, 48, 47],
      [54, 33, 48, 39],
      [34, 53, 40, 47],
    ];
    for (const [x1, y1, x2, y2] of rays) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(44, 43, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#1C3D7A';
    ctx.fill();

    const holder = vietQrMeta.accountName?.trim().toUpperCase() || '';
    const line1 = holder || `${vietQrMeta.bankShort} · ${vietQrMeta.bankName}`;
    ctx.fillStyle = '#1B366B';
    ctx.font = '700 14.5px sans-serif';
    ctx.fillText(line1.slice(0, 28), 78, 38);

    ctx.fillStyle = '#273142';
    ctx.font = '600 16px monospace';
    ctx.fillText(vietQrMeta.accountNumber.trim() || '---', 78, 60);

    if (holder) {
      ctx.fillStyle = '#64748B';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(vietQrMeta.bankShort.slice(0, 10), 338, 59);
      ctx.textAlign = 'left';
    }

    // QR modules
    const qrBoxSize = 236;
    const qrX = (360 - qrBoxSize) / 2;
    const qrY = 108;
    const cell = qrBoxSize / count;
    ctx.fillStyle = '#1B2538';
    for (let r = 0; r < count; r += 1) {
      for (let c = 0; c < count; c += 1) {
        if (qr.modules.data[r * count + c]) {
          ctx.fillRect(
            qrX + c * cell,
            qrY + r * cell,
            cell + 0.08,
            cell + 0.08
          );
        }
      }
    }

    // Amount & purpose badge
    const cleanAmt = (vietQrMeta.amount ?? '').replace(/[^\d]/g, '');
    const formattedAmt = cleanAmt
      ? `${Number(cleanAmt).toLocaleString('vi-VN')} VND`
      : '';
    const subLabel = [formattedAmt, vietQrMeta.purpose?.trim() ?? '']
      .filter(Boolean)
      .join(' · ')
      .slice(0, 42);
    if (subLabel) {
      drawRoundedRect(ctx, 28, 356, 304, 24, 6);
      ctx.fillStyle = '#F4F7FB';
      ctx.fill();
      ctx.strokeStyle = '#E2E8F2';
      ctx.stroke();
      ctx.fillStyle = '#1E3A70';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(subLabel, 180, 372);
      ctx.textAlign = 'left';
    }

    // Footer divider
    ctx.strokeStyle = '#EDF1F7';
    ctx.beginPath();
    ctx.moveTo(26, 392);
    ctx.lineTo(334, 392);
    ctx.stroke();

    // VietQR mark
    ctx.save();
    ctx.translate(34, 406);
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.moveTo(2, 2);
    ctx.lineTo(12, 22);
    ctx.lineTo(22, 2);
    ctx.lineTo(16.5, 2);
    ctx.lineTo(12, 11.5);
    ctx.lineTo(7.5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1C3D7A';
    ctx.font = '800 18px sans-serif';
    ctx.fillText('IETQR', 27, 19);
    ctx.restore();

    // napas 247 mark
    ctx.save();
    ctx.translate(216, 406);
    ctx.fillStyle = '#1C3D7A';
    ctx.font = 'italic 800 18px sans-serif';
    ctx.fillText('napas', 0, 19);
    ctx.font = '800 18px sans-serif';
    ctx.fillText('24', 68, 19);
    ctx.fillStyle = '#4CB848';
    ctx.font = '900 18px sans-serif';
    ctx.fillText('7', 92, 19);
    ctx.restore();

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export async function saveQrPngToDevice(
  base64Png: string,
  filename: string
): Promise<'saved' | 'shared' | 'failed'> {
  if (typeof document === 'undefined') return 'failed';
  try {
    const dataUri = base64Png.startsWith('data:')
      ? base64Png
      : `data:image/png;base64,${base64Png}`;
    const link = document.createElement('a');
    link.href = dataUri;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return 'saved';
  } catch {
    return 'failed';
  }
}

export async function shareQrPng(
  base64Png: string,
  filename: string
): Promise<boolean> {
  const res = await saveQrPngToDevice(base64Png, filename);
  return res !== 'failed';
}
