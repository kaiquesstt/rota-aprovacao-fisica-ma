import type { RedacaoCriterion } from '../types'
// Grade da redação, edital Seduc-MA 2026, item 10.4 (FCC)
export const CRITERIA:Array<{id:RedacaoCriterion;label:string;group:'Tema'|'Norma-padrão';max:number;what:string}>=[
  {id:'recorte',label:'Recorte temático',group:'Tema',max:2,what:'Consistência do recorte e projeto de texto claro; tangenciar o tema prejudica todos os critérios.'},
  {id:'interpretacao',label:'Interpretação crítica dos textos de apoio',group:'Tema',max:2,what:'Discutir e problematizar as ideias dos textos de apoio, sem paráfrase.'},
  {id:'progressao',label:'Progressão textual',group:'Tema',max:3,what:'Introdução estratégica, avanço das ideias e conclusão ligada aos argumentos.'},
  {id:'vocabulario',label:'Propriedade vocabular',group:'Norma-padrão',max:.8,what:'Seleção lexical clara e objetiva.'},
  {id:'coesao',label:'Coesão textual',group:'Norma-padrão',max:1.6,what:'Conectivos, retomadas e referências que fazem a argumentação avançar.'},
  {id:'morfossintaxe',label:'Morfossintaxe',group:'Norma-padrão',max:.6,what:'Ortografia, acentuação, concordância, regência, flexão, tempos verbais e crase.'},
]
export const CRITERION_LABEL=Object.fromEntries(CRITERIA.map(c=>[c.id,c.label])) as Record<RedacaoCriterion,string>
export const REDACAO_MIN=6
