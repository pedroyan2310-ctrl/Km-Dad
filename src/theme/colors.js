// Tema visual do app: escuro, alto contraste, com detalhes em laranja/amarelo
// (estilo "estrada à noite"). Mantido em um único lugar para ser fácil de
// ajustar sem mexer nas telas.

export const colors = {
  // Fundos
  background: '#0B0E14', // quase preto, com leve tom azulado (céu de estrada à noite)
  backgroundElevated: '#151A24', // cards e superfícies elevadas
  backgroundCard: '#1C2330',

  // Marca / destaque
  orange: '#FF8A00', // laranja principal (botões, destaques)
  orangeDark: '#CC6E00',
  yellow: '#FFC400', // amarelo (linha da estrada, marcos/milestones)

  // Texto
  textPrimary: '#FFFFFF',
  textSecondary: '#AEB6C4',
  textMuted: '#6B7280',

  // Estados
  success: '#2ECC71', // rastreando
  warning: '#FFC400', // pausado
  danger: '#FF4D4D', // erro / permissão negada
  info: '#3DA9FC',

  // Linhas e bordas
  border: '#262E3D',

  // Overlay (modais)
  overlay: 'rgba(0,0,0,0.75)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const typography = {
  // Fontes GRANDES de propósito: o app precisa ser lido em 5 segundos,
  // de relance, com o celular no painel do caminhão.
  huge: 72, // número principal (KM total)
  big: 40, // números secundários (hoje / semana / mês)
  title: 26,
  subtitle: 20,
  body: 18,
  label: 15,
  small: 13,
};

export default colors;
