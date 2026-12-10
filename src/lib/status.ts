import type { TopicStatus } from '../types'

// Significado fixo dos status, decididos pelo tutor:
// Lacuna = erro de conceito ou base frágil; Em consolidação = sabe, mas oscila; Dominado = consolidado.
export const STATUS_LABEL:Record<TopicStatus,string>={nao_iniciado:'Não visto',estudando:'Lacuna',revisando:'Em consolidação',dominado:'Dominado'}
export const STATUS_COLOR:Record<TopicStatus,string>={dominado:'#2f6b4f',revisando:'#4a6fa5',estudando:'#c98a1b',nao_iniciado:'#d6ccb3'}
export const ORIGIN_LABEL={diagnostico:'pelo diagnóstico',estudo:'por estudo'} as const
