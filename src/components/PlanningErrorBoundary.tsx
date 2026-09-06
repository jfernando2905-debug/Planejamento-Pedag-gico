import React from 'react';

export class PlanningErrorBoundary extends React.Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    console.error('Erro de renderização protegido no planejamento:', error.message);
  }

  render() {
    if (this.state.failed) {
      return <div className="m-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">O editor encontrou um erro inesperado. Seu rascunho local foi preservado; recarregue a página para recuperá-lo.</div>;
    }
    return this.props.children;
  }
}
