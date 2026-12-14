import React, { useEffect, useState } from 'react';
import { X, Share2, Search, Check } from 'lucide-react';
import { loadApprovedTeachers, type ShareRecipient } from '../lib/sharing';
import { normalizeText } from '../lib/storyUtils';
import { PrimaryButton } from './PrimaryButton';

interface ShareModalProps {
  isOpen: boolean;
  title: string;
  /** O que está sendo compartilhado, ex.: a história "A menina e o barquinho". */
  itemLabel: string;
  /** UIDs que já recebem este item (pré-selecionados). Vazio no modo banco. */
  initialSharedWith: string[];
  currentUserId?: string;
  /** Salva a lista de destinatárias escolhidas. */
  onSave: (recipientUids: string[]) => Promise<void>;
  /** Para de compartilhar (só aparece quando já há destinatárias). */
  onUnshare?: () => Promise<void>;
  onClose: () => void;
}

/**
 * Escolher com qual professora compartilhar. A lista vem das professoras
 * aprovadas (não é "todas de uma vez": a professora marca uma a uma).
 */
export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  title,
  itemLabel,
  initialSharedWith,
  currentUserId,
  onSave,
  onUnshare,
  onClose,
}) => {
  const [recipients, setRecipients] = useState<ShareRecipient[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSharedWith));
  const [saving, setSaving] = useState(false);
  const [unsharing, setUnsharing] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelected(new Set(initialSharedWith));
    setSearch('');
    setLoadError('');
    setLoading(true);
    loadApprovedTeachers()
      .then(list => setRecipients(list.filter(r => r.uid !== currentUserId)))
      .catch(() => setLoadError('Não foi possível carregar a lista de professoras. Verifique a conexão e tente novamente.'))
      .finally(() => setLoading(false));
    // Carrega só ao abrir; initialSharedWith é o estado do item naquele momento.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!isOpen) return null;

  const term = normalizeText(search);
  const filtered = recipients.filter(r =>
    normalizeText(r.displayName || '').includes(term) ||
    normalizeText(r.email || '').includes(term),
  );

  const toggle = (uid: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

  const handleSave = async () => {
    if (selected.size === 0 || saving) return;
    setSaving(true);
    try {
      await onSave([...selected]);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleUnshare = async () => {
    if (!onUnshare || unsharing) return;
    setUnsharing(true);
    try {
      await onUnshare();
      onClose();
    } finally {
      setUnsharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Share2 className="w-4 h-4 text-blue-600" />
              <span>{title}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{itemLabel}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Escolha com qual professora compartilhar. Quem receber só visualiza — para editar, ela salva uma cópia no próprio banco.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="min-h-11 min-w-11 p-1.5 rounded-lg text-slate-500 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Pesquisar professora..."
              className="w-full pl-9 pr-3 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {loading ? (
            <p className="text-sm text-slate-500 text-center py-8 animate-pulse">Carregando professoras…</p>
          ) : loadError ? (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400 text-center py-6">{loadError}</p>
          ) : filtered.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">
              {recipients.length === 0
                ? 'Nenhuma outra professora aprovada por enquanto.'
                : 'Nenhuma professora encontrada com esse nome.'}
            </p>
          ) : (
            <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
              {filtered.map(r => {
                const checked = selected.has(r.uid);
                return (
                  <button
                    key={r.uid}
                    type="button"
                    onClick={() => toggle(r.uid)}
                    className={`w-full flex items-center gap-3 min-h-11 px-3 py-2 rounded-xl border text-left transition-colors ${
                      checked
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                      checked ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-600'
                    }`}>
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">{r.displayName}</span>
                      {r.email && <span className="block text-xs text-slate-500 truncate">{r.email}</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {initialSharedWith.length > 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Já compartilhado com {initialSharedWith.length === 1 ? '1 professora' : `${initialSharedWith.length} professoras`}.
            </p>
          )}
        </div>

        <div className="p-5 pt-0 flex flex-wrap items-center justify-between gap-2">
          {onUnshare && initialSharedWith.length > 0 ? (
            <button
              type="button"
              onClick={handleUnshare}
              disabled={unsharing || saving}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50"
            >
              {unsharing ? 'Parando…' : 'Parar de compartilhar'}
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || unsharing}
              className="min-h-11 px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
            >
              Cancelar
            </button>
            <PrimaryButton onClick={handleSave} disabled={selected.size === 0 || saving || loading}>
              {saving ? 'Compartilhando…' : selected.size === 0 ? 'Compartilhar' : `Compartilhar com ${selected.size}`}
            </PrimaryButton>
          </div>
        </div>
      </div>
    </div>
  );
};
