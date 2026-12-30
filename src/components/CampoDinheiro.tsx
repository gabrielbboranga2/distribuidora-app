import { Field } from './BotaoGrande'
import { money } from '@/lib/formatacao'
export function Amount({
  label,
  value,
  onChange,
  quantity = false,
}: {
  label: string
  value?: number
  onChange: (v: number) => void
  quantity?: boolean
}) {
  return (
    <Field
      label={label}
      keyboardType="number-pad"
      value={value === undefined ? '' : quantity ? String(value) : money(value)}
      onChangeText={(s) =>
        onChange(
          Number(
            s
              .replace(/\D/g, '')
              .replace(/^0+/, '')
              .slice(0, quantity ? 5 : 9),
          ),
        )
      }
    />
  )
}
