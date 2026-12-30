import { Help } from '@/components/Help'
import { Card, Line, Button } from '@/components/BotaoGrande'
import { exportAll, useBackup } from '@/lib/backup'
export default function Screen() {
  const { message } = useBackup()
  return (
    <Help office>
      <Card>
        <Line bold>{message}</Line>
        <Line>
          A cópia diária fica neste aparelho. Se desinstalar ou perder o celular, poderá perder as
          cópias. Guarde a planilha em local privado.
        </Line>
        <Button
          title="Exportar dados em planilha"
          confirm="Gerar CSV com dados pessoais e financeiros? Compartilhe somente com pessoas autorizadas."
          onPress={exportAll}
        />
      </Card>
    </Help>
  )
}
