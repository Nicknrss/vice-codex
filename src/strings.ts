import { lang } from './i18n';

/** Textos do mapa, os mesmos do VIceStation. */
const STRINGS = {
  cancel: 'Cancelar',
  mapAddMarker: "Adicionar",
  mapClose: "Fechar",
  mapCustomCategory: "Meus marcadores",
  mapFilters: "Categorias e busca",
  mapFit: "Ver o mapa inteiro",
  mapHideAll: "Esconder tudo",
  mapMarkDone: "Marcar como feito",
  mapMarkedDone: "Feito",
  mapMarkerDescription: "Descrição (opcional)",
  mapMarkerName: "Nome",
  mapNamesToggle: "Mostrar nomes no mapa",
  mapNewMarker: "Novo marcador",
  mapNoResults: "Nada encontrado.",
  mapNotePlaceholder: "Anotação (opcional)",
  mapPickCategories: "Nenhuma categoria ligada. Escolha na lista o que quer ver no mapa.",
  mapRemoveMarker: "Apagar marcador",
  mapRightClickHint: "Clique direito no mapa para criar um marcador seu.",
  mapSearch: "Buscar no mapa…",
  mapShowAll: "Mostrar tudo",
  mapStatusAll: "Todos",
  mapStatusDone: "Feitos",
  mapStatusFilter: "Mostrar",
  mapStatusRemaining: "Faltando",
  mapToggleGroup: "Ligar ou desligar tudo em {group}",
  mapZoomIn: "Aproximar",
  mapZoomOut: "Afastar",
};
export type StringKey = keyof typeof STRINGS;
export const LOCALE = lang === 'en' ? 'en-US' : lang;
/** Dinheiro do jogo: $ 1.500 em português, $1,500 em inglês. */
export const money = (n: number) => (lang === 'pt-BR' ? '$\u00a0' : '$') + n.toLocaleString(LOCALE);
export const t = (key: StringKey, vars: Record<string, string | number> = {}) => STRINGS[key].replace(/\{(\w+)\}/g, (all, k) => String(vars[k] ?? all));
