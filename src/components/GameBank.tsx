import React, { useState, useEffect } from 'react';
import { Search, Gamepad2, Plus, Star, Trash2, Edit2, X } from 'lucide-react';
import { Game } from '../types';
import { loadUiValue, saveUiValue } from '../lib/uiState';
import { auth } from '../lib/firebase';
import { ConfirmModal } from './ConfirmModal';
import { PrimaryButton } from './PrimaryButton';
import { normalizeText } from '../lib/storyUtils';

interface GameBankProps {
  games: Game[];
  onSaveGame: (game: Game) => void;
  onDeleteGame: (id: string) => void;
  loading?: boolean;
  /** Oculta os itens de exemplo do banco (controlado no App). */
  hideSamples?: boolean;
  onToggleHideSamples?: () => void;
}


export const GameBank: React.FC<GameBankProps> = ({ games = [], onSaveGame, onDeleteGame, loading = false, hideSamples = false, onToggleHideSamples }) => {
  const [searchTerm, setSearchTerm] = useState(() => loadUiValue('pp:game-bank:search', ''));
  useEffect(() => { saveUiValue('pp:game-bank:search', searchTerm); }, [searchTerm]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [itemToDelete, setItemToDelete] = useState<Game | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Circuito Motor');
  const [materials, setMaterials] = useState('');
  const [description, setDescription] = useState('');
  const [objectives, setObjectives] = useState('');
  const [ageRange, setAgeRange] = useState('4 a 5 anos');

  const safeGames = Array.isArray(games) ? games : [];

  const term = normalizeText(searchTerm);
  const filtered = safeGames.filter(g =>
    g && (
      normalizeText(g.name || '').includes(term) ||
      normalizeText(g.category || '').includes(term)
    )
  );

  const openModal = (game?: Game) => {
    if (game) {
      setEditingGame(game);
      setName(game.name);
      setCategory(game.category);
      setMaterials(game.materials);
      setDescription(game.description);
      setObjectives(game.objectives);
      setAgeRange(game.ageRange);
    } else {
      setEditingGame(null);
      setName('');
      setCategory('Circuito Motor');
      setMaterials('');
      setDescription('');
      setObjectives('');
      setAgeRange('4 a 5 anos');
    }
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSaveGame({
      id: editingGame ? editingGame.id : `game-${crypto.randomUUID()}`,
      userId: editingGame ? editingGame.userId : (auth.currentUser?.uid || ''),
      name,
      category,
      materials,
      description,
      objectives,
      ageRange,
      isFavorite: editingGame ? editingGame.isFavorite : false,
      createdAt: editingGame ? editingGame.createdAt : new Date().toISOString()
    });
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-indigo-600" />
            <span>Banco de Brincadeiras e Jogos</span>
          </h1>
          <p className="text-xs text-slate-500">Cadastre circuitos motores, brincadeiras de roda e dinâmicas.</p>
        </div>

        <button
          onClick={() => openModal()}
          className="min-h-11 px-4 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Brincadeira</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar brincadeira ou categoria..."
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
          Nenhuma brincadeira encontrada no banco.
        </div>
      ) : (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-4">
        {filtered.map(g => (
          <div key={g.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">{g.category}</span>
                <span className="text-xs text-slate-500">{g.ageRange}</span>
              </div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">{g.name}{g.isSample && <span className="ml-2 align-middle text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">Exemplo</span>}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-4">{g.description}</p>
              {g.materials && <p className="text-xs text-slate-500 mt-2"><strong>Materiais:</strong> {g.materials}</p>}
            </div>

            <div className="pt-2 border-t flex justify-end gap-1">
              <button onClick={() => openModal(g)} aria-label="Editar brincadeira" className="min-h-11 min-w-11 p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg flex items-center justify-center"><Edit2 className="w-4 h-4" /></button>
              <button onClick={() => setItemToDelete(g)} aria-label="Excluir brincadeira" className="min-h-11 min-w-11 p-1.5 text-slate-500 hover:text-red-600 rounded-lg flex items-center justify-center"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
        ))}
      </div>
      )}

      <ConfirmModal
        isOpen={!!itemToDelete}
        title="Excluir Brincadeira"
        message={itemToDelete ? <>Tem certeza de que deseja excluir a brincadeira <strong>"{itemToDelete.name}"</strong> do banco?</> : ''}
        onCancel={() => setItemToDelete(null)}
        onConfirm={() => {
          if (itemToDelete) onDeleteGame(itemToDelete.id);
          setItemToDelete(null);
        }}
      />

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="bg-white dark:bg-slate-900 border rounded-2xl p-5 max-w-lg w-full space-y-4">
            <div className="flex justify-between font-bold text-base">
              <span>{editingGame ? 'Editar Brincadeira' : 'Cadastrar Brincadeira'}</span>
              <button onClick={() => setIsModalOpen(false)} aria-label="Fechar" className="min-h-11 min-w-11 flex items-center justify-center">✕</button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Nome da brincadeira" className="w-full p-2.5 border rounded-xl" />
              <input type="text" value={category} onChange={e => setCategory(e.target.value)} placeholder="Categoria (ex: Circuito Motor, Roda)" className="w-full p-2.5 border rounded-xl" />
              <input type="text" value={ageRange} onChange={e => setAgeRange(e.target.value)} placeholder="Faixa etária ex: 4 a 5 anos" className="w-full p-2.5 border rounded-xl" />
              <input type="text" value={materials} onChange={e => setMaterials(e.target.value)} placeholder="Materiais necessários" className="w-full p-2.5 border rounded-xl" />
              <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Regras e explicação da brincadeira" rows={4} className="w-full p-2.5 border rounded-xl" />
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
