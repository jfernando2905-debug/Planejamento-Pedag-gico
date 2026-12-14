import React, { useRef, useState } from 'react';
import { Search, FileText, Plus, Trash2, X, Download, Eye, BookOpen, Link2, Upload, AlertCircle } from 'lucide-react';
import type { Apostila } from '../types';
import { loadUiValue, saveUiValue } from '../lib/uiState';
import { auth } from '../lib/firebase';
import { ConfirmModal } from './ConfirmModal';
import { PrimaryButton } from './PrimaryButton';
import { normalizeText } from '../lib/storyUtils';
import {
  extractPdfText,
  uploadApostilaPdf,
  formatFileSize,
  MAX_APOSTILA_MB,
} from '../lib/apostilas';

interface ApostilaBankProps {
  apostilas: Apostila[];
  loading?: boolean;
  /** Excluir apostila é só do admin; subir é de qualquer professora aprovada (e do admin). */
  isAdmin?: boolean;
  /** Vincula a apostila ao planejamento (cria um novo ou anexa ao atual). */
  onUseInPlanning?: (apostila: Apostila) => void;
  /** Persiste a apostila subida (depois do upload e da extração). */
  onUploadApostila?: (apostila: Apostila) => void;
  /** Exclui a apostila (documento + arquivo no Cloudinary). */
  onDeleteApostila?: (apostila: Apostila) => void;
}

export const ApostilaBank: React.FC<ApostilaBankProps> = ({
  apostilas = [],
  loading = false,
  isAdmin = false,
  onUseInPlanning,
  onUploadApostila,
  onDeleteApostila,
}) => {
  const [searchTerm, setSearchTerm] = useState(() => loadUiValue('pp:apostila-bank:search', ''));
  React.useEffect(() => { saveUiValue('pp:apostila-bank:search', searchTerm); }, [searchTerm]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Apostila | null>(null);

  const [name, setName] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const safeApostilas = Array.isArray(apostilas) ? apostilas : [];

  // Busca no nome E no texto extraído do PDF (tema, semana, atividade), sem acento.
  const term = normalizeText(searchTerm);
  const filtered = term
    ? safeApostilas.filter((a) => {
        if (!a) return false;
        if (normalizeText(a.name || '').includes(term)) return true;
        if (normalizeText(a.searchText || '').includes(term)) return true;
        return false;
      })
    : safeApostilas;

  const openUploadModal = () => {
    setName('');
    setFile(null);
    setErrorMessage(null);
    setNoticeMessage(null);
    setUploadStage('');
    setIsModalOpen(true);
  };

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const selected = files[0];
    setErrorMessage(null);
    if (selected.type !== 'application/pdf' && !selected.name.toLowerCase().endsWith('.pdf')) {
      setErrorMessage(`O arquivo "${selected.name}" não é um PDF.`);
      return;
    }
    if (selected.size > MAX_APOSTILA_MB * 1024 * 1024) {
      setErrorMessage(`O arquivo "${selected.name}" ultrapassa o limite de ${MAX_APOSTILA_MB} MB.`);
      return;
    }
    setFile(selected);
    if (!name.trim()) {
      setName(selected.name.replace(/\.pdf$/i, ''));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !name.trim() || isUploading) return;
    const user = auth.currentUser;
    if (!user) {
      setErrorMessage('Entre novamente antes de enviar a apostila.');
      return;
    }
    setIsUploading(true);
    setErrorMessage(null);
    setNoticeMessage(null);
    try {
      // 1. Extrai o texto do PDF no navegador (para a busca).
      setUploadStage('Lendo o texto do PDF…');
      const extracted = await extractPdfText(file, (page, total) => {
        setUploadStage(`Lendo o texto do PDF… (página ${page} de ${total})`);
      });
      if (!extracted.textExtracted) {
        setNoticeMessage('Este PDF parece escaneado (sem texto): a apostila vai ficar disponível para ver e baixar, mas a busca por dentro do texto não vai funcionar.');
      }
      // 2. Envia o PDF direto para o Cloudinary (sem passar pelo servidor).
      const uploaded = await uploadApostilaPdf(file, (stage) => setUploadStage(stage));
      // 3. Grava o registro no banco compartilhado.
      setUploadStage('Salvando no banco…');
      const now = new Date().toISOString();
      onUploadApostila?.({
        id: `apostila-${crypto.randomUUID()}`,
        name: name.trim(),
        fileUrl: uploaded.secureUrl,
        publicId: uploaded.publicId,
        uploadedBy: user.uid,
        uploadedByName: user.displayName || 'Professor(a)',
        createdAt: now,
        updatedAt: now,
        pageCount: extracted.pageCount,
        fileSize: uploaded.bytes,
        textExtracted: extracted.textExtracted,
        searchText: extracted.text,
      });
      setIsModalOpen(false);
    } catch (err: unknown) {
      console.error('Erro ao subir apostila:', err);
      setErrorMessage((err as Error)?.message || 'Não foi possível enviar a apostila. Tente novamente.');
    } finally {
      setIsUploading(false);
      setUploadStage('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-teal-600" />
            <span>Banco de Apostilas</span>
          </h1>
          <p className="text-xs text-slate-500">
            Apostilas do método de ensino, compartilhadas com todas as professoras aprovadas. Suba uma vez só — todo mundo usa o mesmo material.
          </p>
        </div>

        {/* Qualquer professora aprovada (e o admin) pode subir apostila;
            só o admin exclui. A tela do banco só é alcançada por usuário
            aprovado — pendente vê "Aguardando aprovação". */}
        <button
          onClick={openUploadModal}
          className="min-h-11 px-4 py-2.5 rounded-xl bg-teal-600 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Apostila</span>
        </button>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Pesquisar por nome, tema, semana ou atividade dentro das apostilas…"
          className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-900 outline-none"
        />
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-sm animate-pulse">
          Carregando…
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-sm">
          {safeApostilas.length === 0
            ? 'Nenhuma apostila no banco ainda. Suba a primeira apostila do método.'
            : 'Nenhuma apostila encontrada para essa busca.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filtered.map((a) => (
            <div key={a.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between space-y-3">
              <div>
                <div className="w-full h-24 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 flex items-center justify-center mb-3">
                  <FileText className="w-10 h-10 opacity-40" />
                </div>
                {a.textExtracted ? (
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Texto extraído — dá para buscar</span>
                ) : (
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">Só visualização (PDF escaneado)</span>
                )}
                <h3 className="font-bold text-base text-slate-900 dark:text-white mt-1">{a.name}</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {a.pageCount ? `${a.pageCount} página(s)` : ''}{a.pageCount && a.fileSize ? ' • ' : ''}{a.fileSize ? formatFileSize(a.fileSize) : ''}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Enviada por {a.uploadedByName || 'Professor(a)'}{a.createdAt ? ` em ${formatDate(a.createdAt)}` : ''}
                </p>
              </div>

              <div className="pt-2 border-t flex flex-wrap justify-end gap-1">
                <a
                  href={a.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-11 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5"
                  title="Abrir o PDF em uma nova aba"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Ver</span>
                </a>
                <a
                  href={a.fileUrl}
                  download={a.name}
                  className="min-h-11 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center gap-1.5"
                  title="Baixar o PDF"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar</span>
                </a>
                {onUseInPlanning && (
                  <button
                    onClick={() => onUseInPlanning(a)}
                    className="min-h-11 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5"
                    title="Vincular esta apostila a um planejamento"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Usar no planejamento</span>
                  </button>
                )}
                {isAdmin && (
                  <button
                    onClick={() => setItemToDelete(a)}
                    aria-label="Excluir apostila"
                    className="min-h-11 min-w-11 p-1.5 text-slate-500 hover:text-red-600 rounded-lg flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={!!itemToDelete}
        title="Excluir Apostila"
        message={itemToDelete ? <>Tem certeza de que deseja excluir a apostila <strong>"{itemToDelete.name}"</strong> do banco? O arquivo também será apagado e nenhuma professora vai ver mais essa apostila.</> : ''}
        onCancel={() => setItemToDelete(null)}
        onConfirm={() => {
          if (itemToDelete) onDeleteApostila?.(itemToDelete);
          setItemToDelete(null);
        }}
      />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 max-w-lg w-full space-y-4">
            <div className="flex justify-between font-bold text-base">
              <span>Nova Apostila</span>
              <button onClick={() => !isUploading && setIsModalOpen(false)} aria-label="Fechar" className="min-h-11 min-w-11 flex items-center justify-center">✕</button>
            </div>

            <form onSubmit={handleUpload} className="space-y-3 text-xs">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome da apostila (ex: Apostila Método — 1º semestre)"
                className="w-full p-2.5 border rounded-xl"
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all border-slate-300 dark:border-slate-700 hover:border-teal-400 bg-slate-50/60 dark:bg-slate-800/40"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => handleFileSelect(e.target.files)}
                  className="hidden"
                />
                <div className="flex flex-col items-center justify-center space-y-1.5">
                  <div className="w-10 h-10 rounded-xl bg-teal-100 dark:bg-teal-900/60 text-teal-600 dark:text-teal-300 flex items-center justify-center">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {file ? file.name : 'Clique para escolher o PDF da apostila'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Somente PDF, até {MAX_APOSTILA_MB} MB. O texto do PDF é extraído para a busca funcionar.
                  </p>
                </div>
              </div>

              {noticeMessage && (
                <div className="text-xs text-amber-700 dark:text-amber-300 font-semibold bg-amber-50 dark:bg-amber-950/40 p-2 rounded-xl border border-amber-200 dark:border-amber-900 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{noticeMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="text-xs text-red-600 dark:text-red-400 font-semibold bg-red-50 dark:bg-red-950/40 p-2 rounded-xl border border-red-200 dark:border-red-900">
                  {errorMessage}
                </div>
              )}

              {isUploading && (
                <div className="text-xs text-teal-700 dark:text-teal-300 font-semibold flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
                  <span>{uploadStage || 'Enviando…'}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => !isUploading && setIsModalOpen(false)} className="min-h-11 px-4 py-2 font-semibold">Cancelar</button>
                <PrimaryButton type="submit" disabled={!file || !name.trim() || isUploading}>
                  {isUploading ? 'Enviando…' : 'Enviar apostila'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
