export interface BankLookupRequest {
  bin: string;
  accountNumber: string;
  clientId?: string;
  apiKey?: string;
  signal?: AbortSignal;
}

const MEMORY_CACHE = new Map<string, string>();

/**
 * Look up Vietnamese bank account holder name via VietQR API (`POST https://api.vietqr.io/v2/lookup`).
 * Returns normalized uppercase account holder name when successful, or `null` silently on missing credentials / offline / non-00 errors.
 */
export async function lookupBankAccountName({
  bin,
  accountNumber,
  clientId,
  apiKey,
  signal,
}: BankLookupRequest): Promise<string | null> {
  const cleanBin = bin.replace(/[^\d]/g, '');
  const cleanAcc = accountNumber.trim().replace(/\s+/g, '');
  if (cleanBin.length !== 6 || cleanAcc.length < 5) {
    return null;
  }

  const cacheKey = `${cleanBin}|${cleanAcc.toUpperCase()}`;
  const cached = MEMORY_CACHE.get(cacheKey);
  if (cached) return cached;

  const cid = (clientId ?? '').trim();
  const key = (apiKey ?? '').trim();
  if (!cid || !key) {
    // NAPAS lookup endpoints require registered VietQR credentials; silently skip network if unconfigured
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const res = await fetch('https://api.vietqr.io/v2/lookup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': cid,
        'x-api-key': key,
      },
      body: JSON.stringify({
        bin: cleanBin,
        accountNumber: cleanAcc,
      }),
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const json = (await res.json()) as {
      code?: string;
      data?: { accountName?: string } | null;
    };

    if (json?.code === '00' && json?.data?.accountName) {
      const name = json.data.accountName.trim().toUpperCase();
      if (name) {
        MEMORY_CACHE.set(cacheKey, name);
        return name;
      }
    }
    return null;
  } catch {
    // Stay completely silent on offline / timeout / network errors per user preference
    return null;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function cacheAccountHolderName(
  bin: string,
  accountNumber: string,
  accountName: string
): void {
  const cleanBin = bin.replace(/[^\d]/g, '');
  const cleanAcc = accountNumber.trim().replace(/\s+/g, '').toUpperCase();
  const cleanName = accountName.trim().toUpperCase();
  if (cleanBin && cleanAcc && cleanName) {
    MEMORY_CACHE.set(`${cleanBin}|${cleanAcc}`, cleanName);
  }
}
