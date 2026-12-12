import jsPDF from 'jspdf';
import { WeeklyPlanning, SchoolSettings } from '../types';
import { formatIsoToBrDate } from './dateUtils';
import { parseHtmlToBlocks, parseColorToRgb } from './richTextExportUtils';

export interface ExportResult {
  /** Quantidade de imagens que não puderam ser incluídas (erro/CORS/canvas). */
  failedImages: number;
  /** Nome do arquivo gerado (já sanitizado). */
  fileName: string;
}

interface ImageDetails {
  dataUrl: string;
  width: number;
  height: number;
  format: 'JPEG' | 'PNG';
}

/**
 * Remove caracteres inválidos em nomes de arquivo no Windows/macOS/Android
 * (/, \, :, *, ?, ", <, >, | e controles) e normaliza espaços.
 */
export function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[_.]+|[_.]+$/g, '');
  return cleaned || 'Planejamento';
}

/** "27/07" -> "27/07/2026" (acrescenta o ano do planejamento quando a data não o traz). */
function formatDayDate(dateStr: string, year?: string): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  if (/^\d{1,2}\/\d{1,2}$/.test(trimmed) && year) return `${trimmed}/${year}`;
  return trimmed;
}

async function loadImageDetails(src: string): Promise<ImageDetails | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const isPng = src.startsWith('data:image/png');
          const format: 'JPEG' | 'PNG' = isPng ? 'PNG' : 'JPEG';
          const dataUrl = canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', 0.85);
          resolve({
            dataUrl,
            width: img.width,
            height: img.height,
            format,
          });
        } else {
          resolve(null);
        }
      } catch (err) {
        console.warn('Erro ao processar imagem para PDF:', err);
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function generatePlanningPDF(planning: WeeklyPlanning, settings?: SchoolSettings): Promise<ExportResult> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;
  let failedImages = 0;

  const schoolName = settings?.schoolName || 'ESCOLA DE EDUCAÇÃO INFANTIL';
  const teacherName = planning.teacher || settings?.teacherName || 'Professor(a)';
  const cityState = (settings?.city && settings?.state) ? `${settings.city} - ${settings.state}` : '';

  // Pre-load logo if present
  const logoDetails = settings?.logoUrl ? await loadImageDetails(settings.logoUrl) : null;
  if (settings?.logoUrl && !logoDetails) {
    failedImages++;
  }

  /** Quebra o texto na largura dada (máx. `maxLines` linhas; excedente é cortado com "…"). */
  const wrapLines = (text: string, maxWidth: number, fontSize: number, fontStyle: 'normal' | 'bold' = 'normal', maxLines = 2): string[] => {
    doc.setFont('helvetica', fontStyle);
    doc.setFontSize(fontSize);
    let lines = doc.splitTextToSize(text, maxWidth);
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines);
      const last = lines[maxLines - 1];
      let trimmed = last;
      while (trimmed.length > 1 && doc.getTextWidth(`${trimmed}…`) > maxWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      lines[maxLines - 1] = `${trimmed}…`;
    }
    return lines;
  };

  const addHeader = () => {
    // Logo: calcula posição/tamanho antes de medir o texto (o texto começa após o logo)
    let textXOffset = margin + 5;
    let logoBox: { x: number; y: number; w: number; h: number } | null = null;
    if (logoDetails) {
      const maxLogoDim = 18; // 18mm max
      const scale = Math.min(maxLogoDim / logoDetails.width, maxLogoDim / logoDetails.height, 1);
      const logoW = logoDetails.width * scale;
      const logoH = logoDetails.height * scale;
      const logoX = margin + 3;
      logoBox = { x: logoX, y: margin, w: logoW, h: logoH };
      textXOffset = logoX + logoW + 4;
    }

    // ~50mm reservados à direita para cidade/professor (alinhados à direita)
    const textAvailW = Math.max(40, pageWidth - margin - 5 - textXOffset - 50);

    const schoolLines = wrapLines(schoolName.toUpperCase(), textAvailW, 12, 'bold');
    const classLines = wrapLines(
      `${planning.className} – ${planning.year} | Turno: ${planning.period || settings?.defaultPeriod || 'Vespertino'}`,
      textAvailW, 10.5, 'bold'
    );
    const planLines = wrapLines(
      `Planejamento: ${planning.week} (${formatIsoToBrDate(planning.startDate || '')} a ${formatIsoToBrDate(planning.endDate || '')})`,
      textAvailW, 9.5
    );

    const lineStep = 5;
    const boxH = Math.max(24, 6 + (schoolLines.length + classLines.length + planLines.length) * lineStep + 4);

    // Top border box / Header styling
    doc.setDrawColor(200, 210, 225);
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, margin, contentWidth, boxH, 'FD');

    // Draw school logo if available
    if (logoBox && logoDetails) {
      const logoY = margin + (boxH - logoBox.h) / 2;
      try {
        doc.addImage(logoDetails.dataUrl, logoDetails.format, logoBox.x, logoY, logoBox.w, logoBox.h);
      } catch (e) {
        console.warn('Erro ao renderizar logo no PDF:', e);
        failedImages++;
      }
    }

    // Header Text (com quebra de linha e altura dinâmica — nada estoura a caixa)
    let textY = margin + 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138); // Dark Navy Blue
    for (const line of schoolLines) {
      doc.text(line, textXOffset, textY);
      textY += lineStep;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    for (const line of classLines) {
      doc.text(line, textXOffset, textY);
      textY += lineStep;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    for (const line of planLines) {
      doc.text(line, textXOffset, textY);
      textY += lineStep;
    }

    if (cityState) {
      doc.text(cityState, pageWidth - margin - 5, margin + 7, { align: 'right' });
    }
    doc.text(`Profe: ${teacherName}`, pageWidth - margin - 5, margin + 13, { align: 'right' });

    y = margin + boxH + 6;
  };

  const addPageIfNeeded = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - margin) {
      doc.addPage();
      y = margin;
      addHeader();
    }
  };

  addHeader();

  /** Desenha um texto (possivelmente com várias linhas) como link clicável. */
  const drawLinkText = (displayText: string, x: number, maxWidth: number, fontSize: number, url: string) => {
    const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(37, 99, 235);
    const lines = doc.splitTextToSize(displayText, maxWidth);
    const lineH = fontSize * 0.5;
    for (const line of lines) {
      addPageIfNeeded(lineH + 2);
      doc.text(line, x, y);
      const lineW = doc.getTextWidth(line);
      doc.setDrawColor(37, 99, 235);
      doc.setLineWidth(0.2);
      doc.line(x, y + 0.5, x + lineW, y + 0.5);
      doc.link(x, y - fontSize * 0.35, lineW, fontSize * 0.5, { url: href });
      y += lineH;
    }
    doc.setTextColor(51, 65, 85);
  };

  // Helper to render rich text blocks with full formatting into PDF
  const renderRichText = (
    htmlOrText: string,
    indentX: number,
    maxWidth: number,
    defaultFontSize = 8.5,
    defaultRgb: [number, number, number] = [51, 65, 85]
  ) => {
    if (!htmlOrText || !htmlOrText.trim()) return;
    const blocks = parseHtmlToBlocks(htmlOrText);

    for (const block of blocks) {
      addPageIfNeeded(6);

      const isListItem = block.type === 'list-item';
      const bulletWidth = isListItem ? 4 : 0;
      const blockIndent = indentX + bulletWidth;
      const effectiveWidth = maxWidth - bulletWidth;

      if (isListItem) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(defaultFontSize);
        doc.setTextColor(defaultRgb[0], defaultRgb[1], defaultRgb[2]);
        doc.text('•', indentX, y);
      }

      interface StyledToken {
        text: string;
        isNewline: boolean;
        isSpace: boolean;
        width: number;
        bold: boolean;
        italic: boolean;
        underline: boolean;
        strike: boolean;
        color: [number, number, number];
        highlight: [number, number, number] | null;
        fontSize: number;
        link?: string;
      }

      const tokens: StyledToken[] = [];

      for (const run of block.runs) {
        if (!run.text) continue;

        const isBold = !!run.bold;
        const isItalic = !!run.italic;
        const fontStyle = isBold && isItalic ? 'bolditalic' : isBold ? 'bold' : isItalic ? 'italic' : 'normal';
        const fontSize = run.fontSize || defaultFontSize;
        const color = parseColorToRgb(run.color) || defaultRgb;
        const highlight = parseColorToRgb(run.highlight);

        doc.setFont('helvetica', fontStyle);
        doc.setFontSize(fontSize);

        const rawLines = run.text.split('\n');
        for (let lIdx = 0; lIdx < rawLines.length; lIdx++) {
          if (lIdx > 0) {
            tokens.push({
              text: '',
              isNewline: true,
              isSpace: false,
              width: 0,
              bold: isBold,
              italic: isItalic,
              underline: !!run.underline,
              strike: !!run.strike,
              color,
              highlight,
              fontSize,
              link: run.link,
            });
          }

          const lineSegment = rawLines[lIdx];
          if (!lineSegment) continue;

          const parts = lineSegment.split(/(\s+)/);
          for (const part of parts) {
            if (!part) continue;
            const isSpace = /^\s+$/.test(part);
            const tokenWidth = doc.getTextWidth(part);
            tokens.push({
              text: part,
              isNewline: false,
              isSpace,
              width: tokenWidth,
              bold: isBold,
              italic: isItalic,
              underline: !!run.underline,
              strike: !!run.strike,
              color,
              highlight,
              fontSize,
              link: run.link,
            });
          }
        }
      }

      if (tokens.length === 0) continue;

      const lines: StyledToken[][] = [];
      let currentLine: StyledToken[] = [];
      let currentLineWidth = 0;

      for (const token of tokens) {
        if (token.isNewline) {
          lines.push(currentLine);
          currentLine = [];
          currentLineWidth = 0;
          continue;
        }

        if (currentLine.length === 0 && token.isSpace) {
          continue;
        }

        if (currentLineWidth + token.width <= effectiveWidth || currentLine.length === 0) {
          currentLine.push(token);
          currentLineWidth += token.width;
        } else {
          lines.push(currentLine);
          if (token.isSpace) {
            currentLine = [];
            currentLineWidth = 0;
          } else {
            currentLine = [token];
            currentLineWidth = token.width;
          }
        }
      }

      if (currentLine.length > 0) {
        lines.push(currentLine);
      }

      const lineHeight = defaultFontSize * 0.48;

      for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
        const lineTokens = lines[lineIndex];
        if (lineTokens.length === 0) {
          y += lineHeight;
          addPageIfNeeded(lineHeight + 2);
          continue;
        }

        const totalLineWidth = lineTokens.reduce((sum, t) => sum + t.width, 0);

        let startX = blockIndent;
        if (block.align === 'center') {
          startX = blockIndent + Math.max(0, (effectiveWidth - totalLineWidth) / 2);
        } else if (block.align === 'right') {
          startX = blockIndent + Math.max(0, effectiveWidth - totalLineWidth);
        }

        addPageIfNeeded(lineHeight + 2);
        let curX = startX;

        for (const token of lineTokens) {
          const fontStyle = token.bold && token.italic ? 'bolditalic' : token.bold ? 'bold' : token.italic ? 'italic' : 'normal';
          doc.setFont('helvetica', fontStyle);
          doc.setFontSize(token.fontSize);
          doc.setTextColor(token.color[0], token.color[1], token.color[2]);

          if (token.highlight) {
            doc.setFillColor(token.highlight[0], token.highlight[1], token.highlight[2]);
            doc.rect(curX, y - (token.fontSize * 0.35), token.width, token.fontSize * 0.45, 'F');
          }

          if (token.text) {
            doc.text(token.text, curX, y);
          }

          if (token.underline) {
            doc.setDrawColor(token.color[0], token.color[1], token.color[2]);
            doc.setLineWidth(0.2);
            doc.line(curX, y + 0.5, curX + token.width, y + 0.5);
          }

          if (token.strike) {
            doc.setDrawColor(token.color[0], token.color[1], token.color[2]);
            doc.setLineWidth(0.2);
            doc.line(curX, y - (token.fontSize * 0.15), curX + token.width, y - (token.fontSize * 0.15));
          }

          if (token.link && token.text) {
            doc.link(curX, y - (token.fontSize * 0.35), token.width, token.fontSize * 0.5, { url: token.link });
          }

          curX += token.width;
        }

        y += lineHeight;
      }

      y += 1.5;
    }
  };

  // General Summary Box if exists (altura dinâmica conforme o tamanho dos textos)
  if (planning.generalTheme || planning.project || planning.bookWorked) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    const summaryLines: string[] = [];
    if (planning.generalTheme) {
      summaryLines.push(...doc.splitTextToSize(`TEMA GERAL: ${planning.generalTheme}`, contentWidth - 8));
    }
    if (planning.project) {
      summaryLines.push(...doc.splitTextToSize(`PROJETO: ${planning.project}`, contentWidth - 8));
    }
    if (planning.bookWorked) {
      summaryLines.push(...doc.splitTextToSize(`LIVRO TRABALHADO: ${planning.bookWorked}`, contentWidth - 8));
    }

    const boxH = 4 + summaryLines.length * 5 + 4;
    addPageIfNeeded(boxH + 4);

    doc.setFillColor(241, 245, 249);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 58, 138);
    summaryLines.forEach((line, i) => {
      doc.text(line, margin + 4, y + 5 + i * 5);
    });
    y += boxH + 5;
  }

  // General Notes (observações gerais da semana)
  if (planning.generalNotes && planning.generalNotes.trim()) {
    addPageIfNeeded(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 58, 138);
    doc.text('Observações Gerais:', margin + 4, y);
    y += 5;
    renderRichText(planning.generalNotes, margin + 6, contentWidth - 8, 9, [51, 65, 85]);
    y += 3;
  }

  const daysList = [
    planning.days.segunda,
    planning.days.terca,
    planning.days.quarta,
    planning.days.quinta,
    planning.days.sexta
  ];

  for (const day of daysList) {
    if (!day) continue;

    // Day Section Header (altura dinâmica, com ano na data)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    const dayTitle = `${day.dayName.toUpperCase()} ${day.dateStr ? `- ${formatDayDate(day.dateStr, planning.year)}` : ''} ${day.subHeader ? `(${day.subHeader})` : ''}`;
    const dayTitleLines = doc.splitTextToSize(dayTitle, contentWidth - 8);
    const dayBarH = Math.max(8, dayTitleLines.length * 5 + 3.5);
    addPageIfNeeded(dayBarH + 4);

    doc.setFillColor(37, 99, 235); // Blue 600
    doc.rect(margin, y, contentWidth, dayBarH, 'F');

    doc.setTextColor(255, 255, 255);
    dayTitleLines.forEach((line, i) => {
      doc.text(line, margin + 4, y + 5.5 + i * 5);
    });
    y += dayBarH + 4;

    // Routine Items
    if (day.routine && day.routine.length > 0) {
      for (const r of day.routine) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        const routineTitleLines = doc.splitTextToSize(`• ${r.title} (${r.time})`, contentWidth - 8);
        addPageIfNeeded(routineTitleLines.length * 5 + 2);
        routineTitleLines.forEach((line) => {
          doc.text(line, margin + 4, y);
          y += 5;
        });

        if (r.description) {
          renderRichText(r.description, margin + 6, contentWidth - 8, 9, [51, 65, 85]);
        }

        if (r.bnccCodes && r.bnccCodes.length > 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(3, 105, 161);
          const bnccLines = doc.splitTextToSize(`BNCC: ${r.bnccCodes.join(', ')}`, contentWidth - 10);
          addPageIfNeeded(bnccLines.length * 4.5 + 2);
          bnccLines.forEach((line) => {
            doc.text(line, margin + 6, y);
            y += 4.5;
          });
        }

        // Routine Images
        if (r.images && r.images.length > 0) {
          for (const imgSrc of r.images) {
            const imgDetails = await loadImageDetails(imgSrc);
            if (!imgDetails) {
              failedImages++;
              continue;
            }
            const maxW = 100; // 100mm
            const maxH = 65;  // 65mm
            const scale = Math.min(maxW / imgDetails.width, maxH / imgDetails.height, 1);
            const finalW = imgDetails.width * scale;
            const finalH = imgDetails.height * scale;

            addPageIfNeeded(finalH + 6);
            try {
              doc.addImage(imgDetails.dataUrl, imgDetails.format, margin + 8, y, finalW, finalH);
              y += finalH + 4;
            } catch (e) {
              console.warn('Erro ao inserir imagem da rotina no PDF:', e);
              failedImages++;
            }
          }
        }

        y += 2;
      }
    }

    // Lesson Items
    if (day.lessons && day.lessons.length > 0) {
      for (const l of day.lessons) {
        // Lesson Title Bar (altura dinâmica)
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(29, 78, 216);
        const subjectText = `${l.subject}: ${l.time}${l.theme ? ` – ${l.theme}` : ''}`;
        const subjectLines = doc.splitTextToSize(subjectText, contentWidth - 8);
        const titleBarH = Math.max(7, subjectLines.length * 5 + 3);
        addPageIfNeeded(titleBarH + 4);

        doc.setFillColor(239, 246, 255); // Blue 50
        doc.setDrawColor(191, 219, 254);
        doc.rect(margin, y, contentWidth, titleBarH, 'FD');

        subjectLines.forEach((line, i) => {
          doc.text(line, margin + 4, y + 5 + i * 5);
        });
        y += titleBarH + 3;

        // Objectives & BNCC
        if (l.bnccCodes && l.bnccCodes.length > 0) {
          addPageIfNeeded(10);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          doc.text('Objetivos (BNCC):', margin + 4, y);
          y += 4.5;

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(71, 85, 105);
          l.bnccCodes.forEach((code) => {
            doc.text(`• Código BNCC: ${code}`, margin + 8, y);
            y += 4;
          });
        }

        if (l.objectives) {
          addPageIfNeeded(10);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          doc.text('Objetivos da Aula:', margin + 4, y);
          y += 4.5;

          renderRichText(l.objectives, margin + 8, contentWidth - 10, 8.5, [51, 65, 85]);
          y += 2;
        }

        // Development
        if (l.development) {
          addPageIfNeeded(10);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(30, 58, 138);
          doc.text('Desenvolvimento da Aula:', margin + 4, y);
          y += 4.5;

          renderRichText(l.development, margin + 8, contentWidth - 10, 8.5, [30, 41, 59]);
          y += 2;
        }

        // Materials
        if (l.materials && l.materials.length > 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(71, 85, 105);
          const materialsLines = doc.splitTextToSize(`Materiais: ${l.materials.join(', ')}`, contentWidth - 8);
          addPageIfNeeded(materialsLines.length * 5 + 2);
          materialsLines.forEach((line) => {
            doc.text(line, margin + 4, y);
            y += 5;
          });
        }

        // Estimated Time
        if (l.estimatedTime) {
          addPageIfNeeded(6);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.setTextColor(71, 85, 105);
          doc.text(`Tempo estimado: ${l.estimatedTime}`, margin + 4, y);
          y += 5;
        }

        // Notes (observações da aula)
        if (l.notes && l.notes.trim()) {
          addPageIfNeeded(10);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          doc.text('Observações:', margin + 4, y);
          y += 4.5;

          renderRichText(l.notes, margin + 8, contentWidth - 10, 8.5, [51, 65, 85]);
          y += 2;
        }

        // Attachments (links clicáveis)
        if (l.attachments && l.attachments.length > 0) {
          addPageIfNeeded(10);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(15, 23, 42);
          doc.text('Anexos:', margin + 4, y);
          y += 4.5;

          for (const att of l.attachments) {
            const url = (att || '').trim();
            if (!url) continue;
            if (/^(https?:\/\/|www\.)/i.test(url)) {
              drawLinkText(`• ${url}`, margin + 8, contentWidth - 10, 8.5, url);
            } else {
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(8.5);
              doc.setTextColor(51, 65, 85);
              const attLines = doc.splitTextToSize(`• ${url}`, contentWidth - 10);
              addPageIfNeeded(attLines.length * 4.5 + 2);
              attLines.forEach((line) => {
                doc.text(line, margin + 8, y);
                y += 4.5;
              });
            }
          }
          y += 2;
        }

        // Lesson Images
        if (l.images && l.images.length > 0) {
          for (const imgSrc of l.images) {
            const imgDetails = await loadImageDetails(imgSrc);
            if (!imgDetails) {
              failedImages++;
              continue;
            }
            const maxW = 120; // 120mm
            const maxH = 75;  // 75mm
            const scale = Math.min(maxW / imgDetails.width, maxH / imgDetails.height, 1);
            const finalW = imgDetails.width * scale;
            const finalH = imgDetails.height * scale;

            addPageIfNeeded(finalH + 6);
            try {
              doc.addImage(imgDetails.dataUrl, imgDetails.format, margin + 8, y, finalW, finalH);
              y += finalH + 4;
            } catch (e) {
              console.warn('Erro ao inserir imagem da aula no PDF:', e);
              failedImages++;
            }
          }
        }

        y += 4;
      }
    }

    y += 6;
  }

  // Footer Page Numbering
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Página ${i} de ${totalPages} – Gerado por Planejamento Pedagógico Infantil`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  const fileName = sanitizeFileName(`Planejamento_${planning.className}_${planning.week}.pdf`);
  doc.save(fileName);
  return { failedImages, fileName };
}
