import type { TopicStatus } from '../types'

// Significado fixo dos status, decididos pelo tutor:
// Lacuna = erro de conceito ou base frágil; Em consolidação = sabe, mas oscila; Dominado = consolidado.
export const STATUS_LABEL:Record<TopicStatus,string>={nao_iniciado:'Não visto',estudando:'Lacuna',revisando:'Em consolidação',dominado:'Dominado'}
export const STATUS_COLOR:Record<TopicStatus,string>={dominado:'#18a47c',revisando:'#4f9cf2',estudando:'#e9ad3e',nao_iniciado:'#c8d5df'}
export const ORIGIN_LABEL={diagnostico:'pelo diagnóstico',estudo:'por estudo'} as const
