import { Card, Line } from './BotaoGrande'
export default function Empty({ text = 'Nenhum registro por aqui.' }: { text?: string }) {
  return (
    <Card>
      <Line>{text}</Line>
    </Card>
  )
}
