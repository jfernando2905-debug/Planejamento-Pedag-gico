import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Sparkles,
  Settings,
  CalendarPlus,
  ListOrdered,
  Library,
  Bot,
  Share2,
  FileDown,
  Cloud,
  ShieldCheck,
  PartyPopper,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';

interface TourStep {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  text: string;
}

interface WelcomeTourProps {
  isOpen: boolean;
  isAdmin: boolean;
  userName?: string;
  onClose: () => void;
}

export const WelcomeTour: React.FC<WelcomeTourProps> = ({ isOpen, isAdmin, userName, onClose }) => {
  const [step, setStep] = useState(0);

  const steps: TourStep[] = useMemo(() => {
    const firstName = (userName || 'Professor(a)').split(' ')[0];
    const base: TourStep[] = [
      {
        icon: <Sparkles className="w-7 h-7" />,
        iconBg: 'bg-blue-600',
        title: `Bem-vinda(o), ${firstName}!`,
        text: 'Aqui você cria, organiza e exporta seus planejamentos pedagógicos — tudo salvo na nuvem, seguro e sempre com você. Vamos conhecer o app em poucos passos.',
      },
      {
        icon: <Settings className="w-7 h-7" />,
        iconBg: 'bg-slate-600',
        title: 'Primeiro, suas configurações',
        text: 'Em Configurações, preencha escola, seu nome, telefone e turma padrão. Essas informações aparecem no cabeçalho dos documentos PDF e Word.',
      },
      {
        icon: <CalendarPlus className="w-7 h-7" />,
        iconBg: 'bg-emerald-600',
        title: 'Novo Planejamento',
        text: 'No menu, toque em “Novo Planejamento” para montar o planejamento semanal, de segunda a sexta, com a rotina do dia e as aulas de cada dia.',
      },
      {
        icon: <ListOrdered className="w-7 h-7" />,
        iconBg: 'bg-indigo-600',
        title: 'Meus Planejamentos',
        text: 'Em “Meus Planejamentos” ficam todos os seus planejamentos salvos. Toque em um para abrir e continuar editando, duplicar ou excluir.',
      },
      {
        icon: <Library className="w-7 h-7" />,
        iconBg: 'bg-purple-600',
        title: 'Bancos Pedagógicos',
        text: 'Planos de Aula, Histórias Infantil, Músicas e Cantigas, Brincadeiras e Jogos, Aulas Bíblicas e Consulta BNCC: guarde seus materiais e reutilize em qualquer planejamento.',
      },
      {
        icon: <Bot className="w-7 h-7" />,
        iconBg: 'bg-amber-600',
        title: 'Assistente IA',
        text: 'O botão “Gerar com IA”, no topo da tela, cria uma aula para o dia em edição ou um planejamento semanal — sempre como rascunho, para você conferir as datas antes de salvar. Dentro do editor, “Preencher com IA” sugere o conteúdo de cada bloco.',
      },
      {
        icon: <Share2 className="w-7 h-7" />,
        iconBg: 'bg-pink-600',
        title: 'Compartilhar com outra professora',
        text: 'No botão Compartilhar de uma história, música ou planejamento, escolha com qual professora compartilhar. Quem recebe vê com o selo “Compartilhado por…” e pode salvar uma cópia no próprio banco.',
      },
      {
        icon: <FileDown className="w-7 h-7" />,
        iconBg: 'bg-cyan-600',
        title: 'Exportar PDF e Word',
        text: 'Dentro do editor do planejamento, os botões PDF e Word geram o documento formatado, pronto para imprimir ou enviar para a escola.',
      },
      {
        icon: <Cloud className="w-7 h-7" />,
        iconBg: 'bg-sky-600',
        title: 'Seus dados estão seguros',
        text: 'Tudo é salvo na nuvem e só você vê os seus dados. Sem internet, o app continua funcionando: o rascunho fica salvo neste aparelho e sincroniza quando a conexão voltar.',
      },
    ];
    if (isAdmin) {
      base.push({
        icon: <ShieldCheck className="w-7 h-7" />,
        iconBg: 'bg-purple-700',
        title: 'Gestão de Acessos (administrador)',
        text: 'Como administrador, você aprova ou recusa os pedidos de acesso em “Gestão de Acessos”, no menu. Lá você também vê os dados de cada professora.',
      });
    }
    base.push({
      icon: <PartyPopper className="w-7 h-7" />,
      iconBg: 'bg-emerald-600',
      title: 'Tudo pronto!',
      text: 'É isso! Se precisar rever este tour depois, é só abrir Configurações e tocar em “Ver tour novamente”. Bom planejamento!',
    });
    return base;
  }, [isAdmin, userName]);

  // Sempre recomeça do primeiro passo ao abrir.
  useEffect(() => {
    if (isOpen) setStep(0);
  }, [isOpen]);

  if (!isOpen) return null;

  const current = steps[step];
  const isLast = step === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Tour de primeiro acesso"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6">
          <div className={`w-14 h-14 rounded-2xl ${current.iconBg} text-white flex items-center justify-center shadow-lg`}>
            {current.icon}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pular tour"
            className="min-h-11 min-w-11 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pt-4 pb-2 min-h-[132px]">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{current.title}</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{current.text}</p>
        </div>

        {/* Progresso */}
        <div className="px-6 pt-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5" aria-label={`Passo ${step + 1} de ${steps.length}`}>
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-2 rounded-full transition-all ${
                  i === step ? 'w-6 bg-blue-600' : i < step ? 'w-2 bg-blue-300 dark:bg-blue-800' : 'w-2 bg-slate-200 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Passo {step + 1} de {steps.length}
          </span>
        </div>

        {/* Footer */}
        <div className="px-6 py-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Pular
          </button>
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(s => Math.max(0, s - 1))}
                className="min-h-11 px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Voltar
              </button>
            )}
            <button
              type="button"
              onClick={() => (isLast ? onClose() : setStep(s => Math.min(steps.length - 1, s + 1)))}
              className="min-h-11 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors shadow-md shadow-blue-500/20 flex items-center gap-1"
            >
              {isLast ? (
                <>
                  <Check className="w-4 h-4" />
                  Finalizar
                </>
              ) : (
                <>
                  Próximo
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
