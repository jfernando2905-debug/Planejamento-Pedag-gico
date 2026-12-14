import React, { useState, useEffect } from 'react';
import { Search, BookMarked, Plus, Star, Trash2, Edit2, X, Image as ImageIcon, Share2, Copy, Users } from 'lucide-react';
import { Story } from '../types';
import { loadUiValue, saveUiValue } from '../lib/uiState';
import { auth } from '../lib/firebase';
import { ImageUploader } from './ImageUploader';
import { ConfirmModal } from './ConfirmModal';
import { PrimaryButton } from './PrimaryButton';
import { ShareModal } from './ShareModal';
import { normalizeText } from '../lib/storyUtils';

interface StoryBankProps {
  stories: Story[];
  onSaveStory: (story: Story) => void;
  onDeleteStory: (id: string) => void;
  loading?: boolean;
  /** UID de quem está logado — para distinguir as próprias histórias das recebidas. */
  currentUserId?: string;
  /** Compartilha UMA história com as professoras escolhidas. */
  onShareItem?: (story: Story, recipientUids: string[]) => Promise<void>;
  /** Para de compartilhar UMA história. */
  onUnshareItem?: (story: Story) => Promise<void>;
  /** Compartilha TODAS as histórias do banco com as professoras escolhidas. */
  onShareWholeBank?: (recipientUids: string[]) => Promise<void>;
  /** Salva uma cópia editável de uma história recebida no próprio banco. */
  onCopyShared?: (story: Story) => void;
  /** Oculta os itens de exemplo do banco (controlado no App). */
  hideSamples?: boolean;
  onToggleHideSamples?: () => void;
}


export const StoryBank: React.FC<StoryBankProps> = ({ stories = [], onSaveStory, onDeleteStory, loading = false, currentUserId, onShareItem, onUnshareItem, onShareWholeBank, onCopyShared, hideSamples = false, onToggleHideSamples }) => {
  const [searchTerm, setSearchTerm] = useState(() => loadUiValue('pp:story-bank:search', ''));
  useEffect(() => { saveUiValue('pp:story-bank:search', searchTerm); }, [searchTerm]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStory, setEditingStory] = useState<Story | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Story | null>(null);
  const [sharingStory, setSharingStory] = useState<Story | null>(null);
  const [sharingWholeBank, setSharingWholeBank] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [description, setDescription] = useState('');
  const [objectives, setObjectives] = useState('');
  const [ageRange, setAgeRange] = useState('3 a 5 anos');
  const [imageUrl, setImageUrl] = useState('');

  const safeStories = Array.isArray(stories) ? stories : [];

  const term = normalizeText(searchTerm);
  const filtered = safeStories.filter(s =>
    s && (
      normalizeText(s.title || '').includes(term) ||
      normalizeText(s.author || '').includes(term)
    )
  );

  const openModal = (story?: Story) => {
    if (story) {
      setEditingStory(story);
      setTitle(story.title);
      setAuthor(story.author);
      setDescription(story.description);
      setObjectives(story.objectives);
      setAgeRange(story.ageRange);
      setImageUrl(story.imageUrl || '');
    } else {
      setEditingStory(null);
      setTitle('');
      setAuthor('');
      setDescription('');
      setObjectives('');
      setAgeRange('3 a 5 anos');
      setImageUrl('');
    }
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSaveStory({
      id: editingStory ? editingStory.id : `story-${crypto.randomUUID()}`,
      userId: editingStory ? editingStory.userId : (auth.currentUser?.uid || ''),
      title,
      author,
      description,
      objectives,
      ageRange,
      imageUrl,
      isFavorite: editingStory ? editingStory.isFavorite : false,
      createdAt: editingStory ? editingStory.createdAt : new Date().toISOString()
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-amber-600" />
            <span>Banco de Histórias</span>
          </h1>
          <p className="text-xs text-slate-500">Cadastre livros infantis, autores e objetivos de contação de história.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onShareWholeBank && safeStories.some(s => s && s.userId === currentUserId && !s.isSample) && (
            <button
              onClick={() => setSharingWholeBank(true)}
              className="min-h-11 px-4 py-2.5 rounded-xl border border-amber-600 text-amber-700 dark:text-amber-400 font-bold text-xs sm:text-sm flex items-center gap-2"
              title="Compartilhar todas as histórias do banco com professoras escolhidas"
            >
              <Users className="w-4 h-4" />
              <span>Compartilhar banco</span>
            </button>
          )}
          <button
            onClick={() => openModal()}
            className="min-h-11 px-4 py-2.5 rounded-xl bg-amber-600 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Nova História</span>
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
            placeholder="Pesquisar título ou autor..."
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
          Nenhuma história encontrada no banco.
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-4">
        {filtered.map(s => {
          // Recebida de outra professora: somente leitura, com o nome de quem compartilhou.
          const isSharedWithMe = !!currentUserId && s.userId !== currentUserId;
          const sharedCount = (s.sharedWith || []).length;
          return (
          <div key={s.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col justify-between space-y-3">
            <div>
              {s.imageUrl ? (
                <img src={s.imageUrl} alt={s.title} className="w-full h-36 object-cover rounded-xl mb-3" />
              ) : (
                <div className="w-full h-36 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center mb-3">
                  <BookMarked className="w-10 h-10 opacity-40" />
                </div>
              )}
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">{s.ageRange}</span>
              {isSharedWithMe && (
                <span className="ml-1 text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300">
                  Compartilhado por {s.sharedByName || 'outra professora'}
                </span>
              )}
              {!isSharedWithMe && sharedCount > 0 && (
                <span className="ml-1 text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  Compartilhado com {sharedCount === 1 ? '1 professora' : `${sharedCount} professoras`}
                </span>
              )}
              <h3 className="font-bold text-base text-slate-900 dark:text-white mt-1">{s.title}{s.isSample && <span className="ml-2 align-middle text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">Exemplo</span>}</h3>
              <p className="text-xs text-slate-500 font-medium">{s.author}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-3">{s.description}</p>
            </div>

            <div className="pt-2 border-t flex justify-end gap-1">
              {isSharedWithMe ? (
                <button
                  onClick={() => onCopyShared?.(s)}
                  className="min-h-11 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5"
                  title="Salvar uma cópia desta história no meu banco (para editar)"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salvar no meu banco</span>
                </button>
              ) : (
                <>
                  {onShareItem && !s.isSample && (
                    <button onClick={() => setSharingStory(s)} aria-label="Compartilhar história" title="Compartilhar com outra professora" className="min-h-11 min-w-11 p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg flex items-center justify-center"><Share2 className="w-4 h-4" /></button>
                  )}
                  <button onClick={() => openModal(s)} aria-label="Editar história" className="min-h-11 min-w-11 p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg flex items-center justify-center"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => setItemToDelete(s)} aria-label="Excluir história" className="min-h-11 min-w-11 p-1.5 text-slate-500 hover:text-red-600 rounded-lg flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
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
        title="Excluir História"
        message={itemToDelete ? <>Tem certeza de que deseja excluir a história <strong>"{itemToDelete.title}"</strong> do banco?</> : ''}
        onCancel={() => setItemToDelete(null)}
        onConfirm={() => {
          if (itemToDelete) onDeleteStory(itemToDelete.id);
          setItemToDelete(null);
        }}
      />

      <ShareModal
        isOpen={!!sharingStory || sharingWholeBank}
        title={sharingWholeBank ? 'Compartilhar banco de histórias' : 'Compartilhar história'}
        itemLabel={
          sharingWholeBank
            ? `Todas as ${safeStories.filter(s => s && s.userId === currentUserId && !s.isSample).length} histórias do banco`
            : sharingStory ? `"${sharingStory.title}"` : ''
        }
        initialSharedWith={sharingWholeBank ? [] : (sharingStory?.sharedWith || [])}
        currentUserId={currentUserId}
        onSave={async (uids) => {
          if (sharingWholeBank) await onShareWholeBank?.(uids);
          else if (sharingStory) await onShareItem?.(sharingStory, uids);
        }}
        onUnshare={sharingStory && !sharingWholeBank ? async () => { await onUnshareItem?.(sharingStory); } : undefined}
        onClose={() => { setSharingStory(null); setSharingWholeBank(false); }}
      />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 max-w-lg w-full space-y-4">
            <div className="flex justify-between font-bold text-base">
              <span>{editingStory ? 'Editar História' : 'Cadastrar História'}</span>
              <button onClick={() => setIsModalOpen(false)} aria-label="Fechar" className="min-h-11 min-w-11 flex items-center justify-center">✕</button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Título do livro" className="w-full p-2.5 border rounded-xl" />
              <input type="text" value={author} onChange={e => setAuthor(e.target.value)} placeholder="Autor(a)" className="w-full p-2.5 border rounded-xl" />
              <input type="text" value={ageRange} onChange={e => setAgeRange(e.target.value)} placeholder="Faixa etária ex: 3 a 5 anos" className="w-full p-2.5 border rounded-xl" />
              <ImageUploader
                imageUrl={imageUrl}
                onImageUrlChange={setImageUrl}
                multiple={false}
                label="Capa da História / Livro"
                hint="Envie uma foto da capa do livro ou ilustração"
              />
              <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Sinopse / Descrição" rows={3} className="w-full p-2.5 border rounded-xl" />
              <textarea value={objectives} onChange={e => setObjectives(e.target.value)} placeholder="Objetivos pedagógicos" rows={2} className="w-full p-2.5 border rounded-xl" />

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
