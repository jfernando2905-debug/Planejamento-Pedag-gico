import React, { useState, useEffect } from 'react';
import { Search, Music, Plus, Star, Trash2, Edit2, ExternalLink, PlayCircle, Share2, Copy, Users } from 'lucide-react';
import { Song } from '../types';
import { loadUiValue, saveUiValue } from '../lib/uiState';
import { auth } from '../lib/firebase';
import { ConfirmModal } from './ConfirmModal';
import { PrimaryButton } from './PrimaryButton';
import { ShareModal } from './ShareModal';
import { normalizeText } from '../lib/storyUtils';

interface SongBankProps {
  songs: Song[];
  onSaveSong: (song: Song) => void;
  onDeleteSong: (id: string) => void;
  loading?: boolean;
  /** UID de quem está logado — para distinguir as próprias músicas das recebidas. */
  currentUserId?: string;
  /** Compartilha UMA música com as professoras escolhidas. */
  onShareItem?: (song: Song, recipientUids: string[]) => Promise<void>;
  /** Para de compartilhar UMA música. */
  onUnshareItem?: (song: Song) => Promise<void>;
  /** Compartilha TODAS as músicas do banco com as professoras escolhidas. */
  onShareWholeBank?: (recipientUids: string[]) => Promise<void>;
  /** Salva uma cópia editável de uma música recebida no próprio banco. */
  onCopyShared?: (song: Song) => void;
  /** Oculta os itens de exemplo do banco (controlado no App). */
  hideSamples?: boolean;
  onToggleHideSamples?: () => void;
}


export const SongBank: React.FC<SongBankProps> = ({ songs = [], onSaveSong, onDeleteSong, loading = false, currentUserId, onShareItem, onUnshareItem, onShareWholeBank, onCopyShared, hideSamples = false, onToggleHideSamples }) => {
  const [searchTerm, setSearchTerm] = useState(() => loadUiValue('pp:song-bank:search', ''));
  useEffect(() => { saveUiValue('pp:song-bank:search', searchTerm); }, [searchTerm]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Song | null>(null);
  const [sharingSong, setSharingSong] = useState<Song | null>(null);
  const [sharingWholeBank, setSharingWholeBank] = useState(false);

  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [objective, setObjective] = useState('');
  const [notes, setNotes] = useState('');

  const safeSongs = Array.isArray(songs) ? songs : [];

  const term = normalizeText(searchTerm);
  const filtered = safeSongs.filter(s =>
    s && (
      normalizeText(s.name || '').includes(term) ||
      (s.author && normalizeText(s.author).includes(term))
    )
  );

  const openModal = (song?: Song) => {
    if (song) {
      setEditingSong(song);
      setName(song.name);
      setAuthor(song.author || '');
      setYoutubeUrl(song.youtubeUrl || '');
      setObjective(song.objective);
      setNotes(song.notes || '');
    } else {
      setEditingSong(null);
      setName('');
      setAuthor('');
      setYoutubeUrl('');
      setObjective('');
      setNotes('');
    }
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSaveSong({
      id: editingSong ? editingSong.id : `song-${crypto.randomUUID()}`,
      userId: editingSong ? editingSong.userId : (auth.currentUser?.uid || ''),
      name,
      author,
      youtubeUrl,
      objective,
      notes,
      isFavorite: editingSong ? editingSong.isFavorite : false,
      createdAt: editingSong ? editingSong.createdAt : new Date().toISOString()
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Music className="w-5 h-5 text-pink-600" />
            <span>Banco de Músicas</span>
          </h1>
          <p className="text-xs text-slate-500">Cadastre cantigas, vídeos do YouTube e objetivos musicais.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onShareWholeBank && safeSongs.some(s => s && s.userId === currentUserId && !s.isSample) && (
            <button
              onClick={() => setSharingWholeBank(true)}
              className="min-h-11 px-4 py-2.5 rounded-xl border border-pink-600 text-pink-700 dark:text-pink-400 font-bold text-xs sm:text-sm flex items-center gap-2"
              title="Compartilhar todas as músicas do banco com professoras escolhidas"
            >
              <Users className="w-4 h-4" />
              <span>Compartilhar banco</span>
            </button>
          )}
          <button
            onClick={() => openModal()}
            className="min-h-11 px-4 py-2.5 rounded-xl bg-pink-600 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Música</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar música..."
            className="w-full pl-9 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border bg-white dark:bg-slate-900 outline-none"
          />
        </div>
        {onToggleHideSamples && (
          <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={hideSamples}
              onChange={onToggleHideSamples}
              className="h-4 w-4 accent-blue-600"
            />
            Ocultar exemplos
          </label>
        )}
      </div>

      {loading ? (
<div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-sm animate-pulse">
          Carregando…
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-slate-500 text-sm">
          Nenhuma música encontrada no banco.
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-4">
        {filtered.map(s => {
          // Recebida de outra professora: somente leitura, com o nome de quem compartilhou.
          const isSharedWithMe = !!currentUserId && s.userId !== currentUserId;
          const sharedCount = (s.sharedWith || []).length;
          return (
          <div key={s.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">{s.name}{s.isSample && <span className="ml-2 align-middle text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">Exemplo</span>}</h3>
                  <p className="text-xs text-slate-500">{s.author || 'Domínio Público'}</p>
                </div>
                <Music className="w-5 h-5 text-pink-500 shrink-0" />
              </div>

              {isSharedWithMe && (
                <span className="mt-2 inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                  Compartilhado por {s.sharedByName || 'outra professora'}
                </span>
              )}
              {!isSharedWithMe && sharedCount > 0 && (
                <span className="mt-2 inline-block text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  Compartilhado com {sharedCount === 1 ? '1 professora' : `${sharedCount} professoras`}
                </span>
              )}

              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{s.objective}</p>

              {s.youtubeUrl && (
                <a
                  href={s.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Assistir no YouTube</span>
                </a>
              )}
            </div>

            <div className="pt-2 border-t flex justify-end gap-1">
              {isSharedWithMe ? (
                <button
                  onClick={() => onCopyShared?.(s)}
                  className="min-h-11 px-3 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs flex items-center gap-1.5"
                  title="Salvar uma cópia desta música no meu banco (para editar)"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salvar no meu banco</span>
                </button>
              ) : (
                <>
                  {onShareItem && !s.isSample && (
                    <button onClick={() => setSharingSong(s)} aria-label="Compartilhar música" title="Compartilhar com outra professora" className="min-h-11 min-w-11 p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg flex items-center justify-center"><Share2 className="w-4 h-4" /></button>
                  )}
                  <button onClick={() => openModal(s)} aria-label="Editar música" className="min-h-11 min-w-11 p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg flex items-center justify-center"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => setItemToDelete(s)} aria-label="Excluir música" className="min-h-11 min-w-11 p-1.5 text-slate-500 hover:text-red-600 rounded-lg flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
                </>
              )}
            </div>
          </div>
          );
        })}
      </div>
      )}

      <ConfirmModal
        isOpen={!!itemToDelete}
        title="Excluir Música"
        message={itemToDelete ? <>Tem certeza de que deseja excluir a música <strong>"{itemToDelete.name}"</strong> do banco?</> : ''}
        onCancel={() => setItemToDelete(null)}
        onConfirm={() => {
          if (itemToDelete) onDeleteSong(itemToDelete.id);
          setItemToDelete(null);
        }}
      />

      <ShareModal
        isOpen={!!sharingSong || sharingWholeBank}
        title={sharingWholeBank ? 'Compartilhar banco de músicas' : 'Compartilhar música'}
        itemLabel={
          sharingWholeBank
            ? `Todas as ${safeSongs.filter(s => s && s.userId === currentUserId && !s.isSample).length} músicas do banco`
            : sharingSong ? `"${sharingSong.name}"` : ''
        }
        initialSharedWith={sharingWholeBank ? [] : (sharingSong?.sharedWith || [])}
        currentUserId={currentUserId}
        onSave={async (uids) => {
          if (sharingWholeBank) await onShareWholeBank?.(uids);
          else if (sharingSong) await onShareItem?.(sharingSong, uids);
        }}
        onUnshare={sharingSong && !sharingWholeBank ? async () => { await onUnshareItem?.(sharingSong); } : undefined}
        onClose={() => { setSharingSong(null); setSharingWholeBank(false); }}
      />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 max-w-lg w-full space-y-4">
            <div className="flex justify-between font-bold text-base">
              <span>{editingSong ? 'Editar Música' : 'Cadastrar Música'}</span>
              <button onClick={() => setIsModalOpen(false)} aria-label="Fechar" className="min-h-11 min-w-11 flex items-center justify-center">✕</button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Nome da música" className="w-full p-2.5 border rounded-xl" />
              <input type="text" value={author} onChange={e => setAuthor(e.target.value)} placeholder="Autor / Grupo (ex: Palavra Cantada)" className="w-full p-2.5 border rounded-xl" />
              <input type="text" value={youtubeUrl} onChange={e => setYoutubeUrl(e.target.value)} placeholder="Link do YouTube (opcional)" className="w-full p-2.5 border rounded-xl" />
              <textarea value={objective} onChange={e => setObjective(e.target.value)} placeholder="Objetivo pedagógico musical" rows={3} className="w-full p-2.5 border rounded-xl" />

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="min-h-11 px-4 py-2 font-semibold">Cancelar</button>
                <PrimaryButton type="submit">Salvar</PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
