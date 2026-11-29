import type React from 'react';
import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import type Svg from 'react-native-svg';
import type { VietQrCardMeta } from '../components/VietQrFramedCard';

export async function renderQrSvgToPngBase64(
  svgRef: React.RefObject<Svg | null>,
  _payload: string,
  _vietQrMeta?: VietQrCardMeta
): Promise<string | null> {
  const node = svgRef.current as {
    toDataURL?: (cb: (b64: string) => void, opts?: object) => void;
  } | null;

  if (!node || typeof node.toDataURL !== 'function') {
    return null;
  }

  return new Promise((resolve) => {
    let finished = false;
    const timeout = setTimeout(() => {
      if (!finished) {
        finished = true;
        resolve(null);
      }
    }, 1800);

    try {
      node.toDataURL?.((b64) => {
        if (!finished) {
          finished = true;
          clearTimeout(timeout);
          resolve(b64 || null);
        }
      });
    } catch {
      clearTimeout(timeout);
      if (!finished) {
        finished = true;
        resolve(null);
      }
    }
  });
}

function writeCachePngFile(base64Png: string, filename: string): File {
  const cleanBase64 = base64Png.replace(/^data:image\/\w+;base64,/, '');
  const safeName = filename.endsWith('.png') ? filename : `${filename}.png`;
  const file = new File(Paths.cache, safeName);
  file.create({ overwrite: true });
  file.write(cleanBase64, { encoding: 'base64' });
  return file;
}

export async function saveQrPngToDevice(
  base64Png: string,
  filename: string
): Promise<'saved' | 'shared' | 'failed'> {
  try {
    const file = writeCachePngFile(base64Png, filename);
    const perm = await MediaLibrary.requestPermissionsAsync();
    if (perm.granted) {
      await MediaLibrary.saveToLibraryAsync(file.uri);
      return 'saved';
    }
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'image/png',
        dialogTitle: 'Lưu ảnh mã QR',
      });
      return 'shared';
    }
    return 'failed';
  } catch {
    return 'failed';
  }
}

export async function shareQrPng(
  base64Png: string,
  filename: string
): Promise<boolean> {
  try {
    const file = writeCachePngFile(base64Png, filename);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, {
        mimeType: 'image/png',
        dialogTitle: 'Chia sẻ mã QR',
      });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
