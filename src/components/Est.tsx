// Número estimado: a faixa de incerteza aparece só ao passar o mouse (pedido do Kaique)
export function Est({children,tip}:{children:React.ReactNode;tip?:string|null}){
  if(!tip)return <>{children}</>
  return <span className="est" data-tip={tip} tabIndex={0}>{children}</span>
}
export const ciTip=(ci:[number,number]|null,n:number)=>ci?`Faixa provável: ${ci[0]}% a ${ci[1]}% (95%), com ${n} questão${n===1?'':'ões'}. Estreita conforme você faz mais.`:null
