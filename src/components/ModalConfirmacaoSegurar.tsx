import { useState, useRef } from 'react'
import { Modal, Pressable, Animated, View, Alert, ScrollView } from 'react-native'
import type { Counts, Row } from '@/types'
import { money } from '@/lib/formatacao'
import { report } from '@/services/entregaService'
import { Card, Line, Button, c, message } from './BotaoGrande'
import { Step } from './SeletorQuantidade'
export default function Hold({ order, done }: { order: Row<'rotas'>; done: () => void }) {
  const [open, show] = useState(false),
    [values, set] = useState<Counts>({}),
    [busy, wait] = useState(false)
  const progress = useRef(new Animated.Value(0)).current
  const sum = money(order.totalCentavos)
  const questions = {
    DINHEIRO: 'Você recebeu ' + sum + ' em dinheiro?',
    PIX: 'O Pix de ' + sum + ' foi confirmado?',
    CARTAO: 'O cartão aprovou ' + sum + '?',
    MARCOU: 'O cliente marcou ' + sum + ' na conta?',
  }
  return (
    <>
      <Button title="Entreguei" onPress={() => show(true)} />
      <Modal visible={open} transparent onRequestClose={() => !busy && show(false)}>
        <View
          style={{ flex: 1, backgroundColor: '#102B48CC', justifyContent: 'center', padding: 16 }}
        >
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
            <Card>
              <Line bold size={24}>
                Tem certeza? {questions[order.formaPagamento]}
              </Line>
              {order.itens
                .filter((i) => i.temVasilhame)
                .map((i) => {
                  const n = values[i.produtoId] || 0
                  return (
                    <View key={i.produtoId}>
                      <Line bold>{i.nome} • vazios recolhidos</Line>
                      <Step
                        value={n}
                        onChange={(v) => set({ ...values, [i.produtoId]: v })}
                        max={i.quantidade}
                      />
                      <Line>Ficam devendo {i.quantidade - n}</Line>
                    </View>
                  )
                })}
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                delayLongPress={2000}
                onPressIn={() =>
                  Animated.timing(progress, {
                    toValue: 1,
                    duration: 2000,
                    useNativeDriver: false,
                  }).start()
                }
                onPressOut={() => {
                  progress.stopAnimation()
                  progress.setValue(0)
                }}
                onLongPress={async () => {
                  wait(true)
                  try {
                    await report(order.id, values)
                    show(false)
                    done()
                  } catch (e) {
                    Alert.alert('Falha na confirmação', message(e))
                  } finally {
                    wait(false)
                  }
                }}
                style={{ padding: 16, backgroundColor: c.primary, borderRadius: 12, gap: 8 }}
              >
                <Line bold color={c.surface}>
                  {busy ? 'Confirmando…' : 'Segure por 2 segundos'}
                </Line>
                <Animated.View
                  style={{
                    height: 8,
                    backgroundColor: c.accent,
                    width: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  }}
                />
              </Pressable>
              <Button disabled={busy} kind="light" title="Voltar" onPress={() => show(false)} />
            </Card>
          </ScrollView>
        </View>
      </Modal>
    </>
  )
}
