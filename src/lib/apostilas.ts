// ---------------------------------------------------------------------------
// Banco de Apostilas — PDFs do método de ensino, compartilhados com todas
// as professoras aprovadas (a apostila sobe uma vez só e todo mundo lê o
// mesmo material). O upload vai DIRETO do navegador para o Cloudinary
// (resource_type raw) — o arquivo NÃO passa pela função serverless, porque
// PDFs de apostila passam fácil dos 4,5 MB de limite do corpo da requisição.
// O upload é assinado pelo servidor (qualquer professora aprovada recebe
// assinatura); se as
// chaves do Cloudinary ainda não estiverem configuradas na Vercel, o
// servidor responde 503 e o cliente tenta o preset sem assinatura (o mesmo
// fallback do upload de imagens) — se o preset não aceitar PDF, o erro
// aparece para quem está enviando em vez de falhar em silêncio.
//
// O texto do PDF é extraído NO NAVEGADOR (pdfjs-dist, carregado sob demanda)
// antes do upload e gravado junto ao registro da apostila (limitado), para a
// busca funcionar por tema/semana/atividade sem abrir o PDF. PDF escaneado
// (sem texto) continua valendo — só fica marcado como "só visualização".
// ---------------------------------------------------------------------------

import { auth } from './firebase';

export const APOSTILAS_FOLDER = 'planejamento-pedagogico/apostilas';
export const MAX_APOSTILA_MB = 50;
/** Teto do texto extraído gravado no documento (o doc do Firestore tem 1 MB). */
export const MAX_SEARCH_TEXT_CHARS = 200_000;
/** Teto de páginas lidas na extração (apostila muito longa não trava o navegador). */
export const MAX_EXTRACT_PAGES = 100;

const CLOUDINARY_CLOUD_NAME = 'nfesd7vi';
const CLOUDINARY_UPLOAD_PRESET = 'planejamento_pedagogico';

export interface ExtractedPdfText {
  /** Texto extraído (limitado a MAX_SEARCH_TEXT_CHARS). Vazio se escaneado. */
  text: string;
  pageCount: number;
  /** false quando o PDF não tem texto extraível (escaneado). */
  textExtracted: boolean;
}

export interface ApostilaUploadResult {
  secureUrl: string;
  publicId: string;
  bytes: number;
}

interface ApostilaSignature {
  signature: string;
  timestamp: number;
  apiKey: string;
  cloudName: string;
  folder: string;
}

/**
 * Extrai o texto de um PDF no navegador. Carrega o pdfjs-dist sob demanda
 * (o pacote é pesado e só quem sobe apostila precisa dele). O worker vem da
 * mesma origem (chunk do Vite), dentro do CSP (worker-src 'self').
 */
export async function extractPdfText(
  file: File,
  onProgress?: (page: number, total: number) => void,
): Promise<ExtractedPdfText> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

  const data = await file.arrayBuffer();
  // Na v6, o destroy() vive na loading task (não no PDFDocumentProxy).
  const loadingTask = pdfjsLib.getDocument({
    data,
    disableFontFace: true,
  });
  const doc = await loadingTask.promise;
  try {
    const pageCount = doc.numPages;
    const pagesToRead = Math.min(pageCount, MAX_EXTRACT_PAGES);
    const parts: string[] = [];
    let totalChars = 0;
    for (let pageNum = 1; pageNum <= pagesToRead; pageNum++) {
      onProgress?.(pageNum, pageCount);
      const page = await doc.getPage(pageNum);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (!pageText) continue;
      // Guarda de onde veio o trecho, para a busca achar "semana 3", "página 12".
      parts.push(`[p. ${pageNum}] ${pageText}`);
      totalChars += pageText.length;
      if (totalChars >= MAX_SEARCH_TEXT_CHARS) break;
    }
    const text = parts.join('\n').slice(0, MAX_SEARCH_TEXT_CHARS);
    // PDF escaneado (ou só com imagens): quase nenhum texto extraível.
    const textExtracted = text.replace(/\[p\. \d+\]/g, '').trim().length >= 100;
    return { text: textExtracted ? text : '', pageCount, textExtracted };
  } finally {
    await loadingTask.destroy().catch(() => undefined);
  }
}

/** Assinatura do servidor para o upload da apostila (qualquer professora aprovada recebe). */
async function fetchApostilaSignature(): Promise<ApostilaSignature | null> {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return null;
    const response = await fetch('/api/cloudinary-signature-apostila', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;
    const payload = (await response.json().catch(() => ({}))) as Partial<ApostilaSignature> & { success?: boolean };
    if (!payload?.success || !payload.signature || !payload.timestamp || !payload.apiKey) return null;
    return {
      signature: payload.signature,
      timestamp: payload.timestamp,
      apiKey: payload.apiKey,
      cloudName: payload.cloudName || CLOUDINARY_CLOUD_NAME,
      folder: payload.folder || APOSTILAS_FOLDER,
    };
  } catch {
    return null;
  }
}

/**
 * Envia o PDF direto para o Cloudinary (raw/upload). Prefere o upload
 * assinado; sem assinatura (chaves do Cloudinary ainda não configuradas na
 * Vercel), tenta o preset sem assinatura. O upload é direto — nunca passa
 * pela função serverless.
 */
export async function uploadApostilaPdf(
  file: File,
  onProgress?: (stage: string) => void,
): Promise<ApostilaUploadResult> {
  onProgress?.('Pedindo assinatura de envio…');
  const signature = await fetchApostilaSignature();

  const formData = new FormData();
  formData.append('file', file, file.name);
  formData.append('resource_type', 'raw');
  if (signature) {
    formData.append('api_key', signature.apiKey);
    formData.append('timestamp', String(signature.timestamp));
    formData.append('signature', signature.signature);
    formData.append('folder', signature.folder);
  } else {
    // Fallback sem assinatura (mesmo padrão do upload de imagens): o preset
    // precisa aceitar PDF; se não aceitar, o Cloudinary devolve o erro.
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('folder', APOSTILAS_FOLDER);
  }

  const cloudName = signature?.cloudName || CLOUDINARY_CLOUD_NAME;
  onProgress?.('Enviando o PDF…');
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 180_000);
  try {
    const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    const payload = (await response.json().catch(() => ({}))) as {
      secure_url?: string;
      public_id?: string;
      bytes?: number;
      error?: { message?: string };
    };
    if (!response.ok || !payload.secure_url || !payload.public_id) {
      throw new Error(
        payload.error?.message ||
          'O Cloudinary não aceitou este PDF. Confira se o upload de apostilas está configurado (chaves do Cloudinary na Vercel).',
      );
    }
    return {
      secureUrl: payload.secure_url,
      publicId: payload.public_id,
      bytes: typeof payload.bytes === 'number' ? payload.bytes : file.size,
    };
  } catch (error: unknown) {
    if ((error as { name?: string })?.name === 'AbortError') {
      throw new Error('O envio do PDF demorou demais. Verifique sua conexão e tente novamente.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Apaga o arquivo da apostila no Cloudinary (via servidor, com a chave).
 * Best-effort: se falhar, o documento no Firestore ainda é excluído e o
 * arquivo órfão fica no Cloudinary (o admin pode apagar por lá).
 */
export async function deleteApostilaFile(publicId: string): Promise<boolean> {
  try {
    const token = await auth.currentUser?.getIdToken();
    if (!token) return false;
    const response = await fetch('/api/cloudinary-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ publicId }),
    });
    if (!response.ok) return false;
    const payload = (await response.json().catch(() => ({}))) as { cloudinaryDeleted?: boolean };
    return payload.cloudinaryDeleted === true;
  } catch {
    return false;
  }
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
