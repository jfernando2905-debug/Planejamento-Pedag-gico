import React from 'react';
import { FileDown, FileText, Printer } from 'lucide-react';

/**
 * Botão único de exportação (Top 5 — item 4).
 * Mesmo rótulo, mesma ordem e mesmo tamanho em todo o app:
 * PDF, Word e Imprimir. Os handlers de geração (PDF/DOCX) continuam
 * sendo os de cada tela — este componente só padroniza os botões.
 */
interface ExportButtonsProps {
  onExportPdf: () => void;
  onExportDocx: () => void;
  /** Ação de imprimir: abre a pré-visualização de impressão da tela. */
  onPrint: () => void;
  isGeneratingPdf?: boolean;
  isGeneratingDocx?: boolean;
  /** Prefixo dos ids (ex.: "planning-export" -> "planning-export-pdf-btn"). */
  idPrefix?: string;
}

const baseClass =
  'min-h-11 px-3 py-2 rounded-xl text-white font-semibold text-xs flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50';

export const ExportButtons: React.FC<ExportButtonsProps> = ({
  onExportPdf,
  onExportDocx,
  onPrint,
  isGeneratingPdf = false,
  isGeneratingDocx = false,
  idPrefix = 'export',
}) => {
  return (
    <div className="flex items-center flex-wrap gap-2">
      <button
        id={`${idPrefix}-pdf-btn`}
        type="button"
        onClick={onExportPdf}
        disabled={isGeneratingPdf}
        className={`${baseClass} bg-red-600 hover:bg-red-700`}
        title="Exportar PDF"
        aria-label="Exportar PDF"
      >
        <FileDown className="w-4 h-4" />
        <span>{isGeneratingPdf ? 'Gerando...' : 'PDF'}</span>
      </button>

      <button
        id={`${idPrefix}-docx-btn`}
        type="button"
        onClick={onExportDocx}
        disabled={isGeneratingDocx}
        className={`${baseClass} bg-blue-600 hover:bg-blue-700`}
        title="Exportar Word"
        aria-label="Exportar Word"
      >
        <FileText className="w-4 h-4" />
        <span>{isGeneratingDocx ? 'Gerando...' : 'Word'}</span>
      </button>

      <button
        id={`${idPrefix}-print-btn`}
        type="button"
        onClick={onPrint}
        className={`${baseClass} bg-slate-700 hover:bg-slate-600`}
        title="Imprimir"
        aria-label="Imprimir"
      >
        <Printer className="w-4 h-4" />
        <span>Imprimir</span>
      </button>
    </div>
  );
};
