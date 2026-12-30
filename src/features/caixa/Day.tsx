import { Row, Button, Line } from '@/components/BotaoGrande'
import { day } from '@/lib/formatacao'
export default function Day({ offset, select }: { offset: number; select: (v: number) => void }) {
  return (
    <Row>
      <Button kind="light" title="Anterior" onPress={() => select(offset - 1)} />
      <Line bold>{day(undefined, offset).split('-').reverse().join('/')}</Line>
      <Button kind="light" disabled={!offset} title="Próximo" onPress={() => select(offset + 1)} />
    </Row>
  )
}
