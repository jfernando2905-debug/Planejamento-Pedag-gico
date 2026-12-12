import React from 'react';

/**
 * Botão primário único do app (Top 5 — item 4): um só "Salvar",
 * mesma cor e mesmo estilo em todo o app (azul primário, altura mínima
 * de 44px). Usar para toda ação principal de salvar.
 */
interface PrimaryButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  id?: string;
}

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
  children,
  className = '',
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`min-h-11 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-blue-500/20 transition-all disabled:opacity-50 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
