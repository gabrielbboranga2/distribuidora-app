import { Line, c } from '@/components/BotaoGrande'
export function Difference({ value, label }: { value: number; label: string }) {
  return (
    <Line bold color={value ? c.error : c.success}>
      {label} •{' '}
      {value === 0 ? 'Confere' : value > 0 ? 'Sobram ' + value : 'Faltam ' + Math.abs(value)}
    </Line>
  )
}
