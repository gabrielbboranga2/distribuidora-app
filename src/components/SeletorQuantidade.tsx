import { Button, Row, Line } from './BotaoGrande'
export function Step({
  value,
  onChange,
  max = 9999,
}: {
  value: number
  onChange: (n: number) => void
  max?: number
}) {
  return (
    <Row>
      <Button title="−" kind="light" disabled={!value} onPress={() => onChange(value - 1)} />
      <Line bold size={24}>
        {value}
      </Line>
      <Button title="+" kind="light" disabled={value >= max} onPress={() => onChange(value + 1)} />
    </Row>
  )
}
