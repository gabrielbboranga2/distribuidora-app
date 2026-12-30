import { useRef, useState, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type TextInputProps,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { Eye, EyeOff, ArrowLeft, ArrowRight, type LucideIcon } from 'lucide-react-native'
import { colors as c } from '@/constants/cores'
import { create } from 'zustand'
export const sunlight = create(() => ({ on: false }))
export { c }
export function Line({
  children,
  size = 18,
  color = c.text,
  bold = false,
}: {
  children: ReactNode
  size?: number
  color?: string
  bold?: boolean
}) {
  const sun = sunlight((s) => s.on)
  if (sun) size = Math.max(21, size + 3)
  return (
    <Text
      style={{
        fontFamily: bold || sun ? 'Barlow_700Bold' : 'Barlow_500Medium',
        fontSize: size,
        lineHeight: Math.ceil(size * 1.27),
        letterSpacing: size >= 24 ? -0.45 : 0,
        color: sun && [c.text, c.disabled, c.primary].includes(color) ? '#000000' : color,
        flexShrink: 1,
      }}
    >
      {children}
    </Text>
  )
}
export function Row({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {children}
    </View>
  )
}
export function Card({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        padding: 16,
        gap: 12,
        backgroundColor: c.surface,
        borderRadius: 20,
        borderColor: '#DFE8F4',
        borderWidth: 1,
        boxShadow: '0 4px 14px #052C6809',
      }}
    >
      {children}
    </View>
  )
}
type Source = { loading: boolean; error: string; cached: boolean; retry: () => void }
export function Page({
  title,
  children,
  sources = [],
  home = false,
  footer,
}: {
  title: string
  children: ReactNode
  sources?: Source[]
  home?: boolean
  footer?: ReactNode
}) {
  const failure = sources.find((s) => s.error),
    wide = useWindowDimensions().width >= 600
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: wide ? 32 : 16,
          paddingBottom: 32,
          width: '100%',
          maxWidth: 800,
          alignSelf: 'center',
          gap: 16,
        }}
      >
        {!!title && (
          <Row>
            {!home && router.canGoBack() && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                onPress={() => router.back()}
                style={{ padding: 12 }}
              >
                <ArrowLeft color={c.primary} />
              </Pressable>
            )}
            <View style={{ flex: 1 }}>
              <Line size={32} bold>
                {title}
              </Line>
            </View>
          </Row>
        )}
        {failure ? (
          <Card>
            <Line color={c.error}>{failure.error}</Line>
            <Button title="Tentar novamente" onPress={failure.retry} />
          </Card>
        ) : sources.some((s) => s.loading) ? (
          <ActivityIndicator size="large" accessibilityLabel="Carregando" />
        ) : (
          <>
            {sources.some((s) => s.cached) && (
              <Line color={c.disabled}>Dados locais • aguardando sincronização</Line>
            )}
            {children}
          </>
        )}
      </ScrollView>
      {!failure && !sources.some((s) => s.loading) && footer}
    </SafeAreaView>
  )
}
export function message(e: unknown) {
  const code = String(e)
  if (/invalid-credential|wrong-password|user-not-found/.test(code))
    return 'Confira o e-mail e a senha.'
  if (code.includes('email-already-in-use'))
    return 'E-mail já cadastrado. Entre ou recupere a senha.'
  if (code.includes('too-many')) return 'Muitas tentativas. Aguarde alguns minutos.'
  if (code.includes('permission-denied')) return 'Acesso negado. Confira sua liberação.'
  if (/ZodError/.test(code)) return 'Confira os campos informados.'
  if (/firebase|firestore|auth\/|network|unavailable/i.test(code))
    return 'Não foi possível sincronizar. Confira a conexão e tente novamente.'
  return e instanceof Error ? e.message : 'Não foi possível concluir. Tente novamente.'
}
export function Button({
  title,
  onPress,
  kind = 'primary',
  disabled = false,
  icon: Icon,
  confirm,
}: {
  title: string
  onPress: () => unknown
  kind?: 'primary' | 'light' | 'accent'
  disabled?: boolean
  confirm?: string
  icon?: LucideIcon
}) {
  const sun = sunlight((s) => s.on)
  const lock = useRef(false),
    [busy, set] = useState(false)
  async function run() {
    if (lock.current) return
    lock.current = true
    set(true)
    try {
      await onPress()
    } catch (e) {
      Alert.alert('Confira os dados', message(e))
    } finally {
      lock.current = false
      set(false)
    }
  }
  const ink = disabled || kind === 'primary' ? c.surface : c.secondary
  return (
    <Pressable
      accessibilityRole="button"
      disabled={busy || disabled}
      onPress={() =>
        confirm
          ? Alert.alert('Confirmar operação', confirm, [
              { text: 'Voltar', style: 'cancel' },
              { text: 'Confirmar', onPress: () => void run() },
            ])
          : void run()
      }
      style={({ pressed }) => ({
        minHeight: sun ? 72 : 56,
        borderRadius: 16,
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: disabled
          ? c.disabled
          : kind === 'primary'
            ? pressed
              ? c.active
              : sun
                ? '#001532'
                : c.primary
            : kind === 'accent'
              ? c.accent
              : c.surface,
        borderWidth: kind === 'light' ? 1 : 0,
        borderColor: '#D3DFEF',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: Icon ? 'flex-start' : 'center',
        gap: 8,
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      {busy ? (
        <ActivityIndicator color={ink} />
      ) : (
        <>
          {Icon && <Icon color={ink} size={24} />}
          <Line bold color={ink}>
            {title}
          </Line>
          {kind !== 'light' && !Icon && <ArrowRight size={20} color={ink} />}
        </>
      )}
    </Pressable>
  )
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const sun = sunlight((s) => s.on)
  const [focus, set] = useState(false),
    [visible, reveal] = useState(false)
  return (
    <View style={{ gap: 4 }}>
      <Line bold size={16}>
        {label}
      </Line>
      <View>
        <TextInput
          accessibilityLabel={label}
          autoCapitalize="sentences"
          maxLength={240}
          {...props}
          secureTextEntry={!!props.secureTextEntry && !visible}
          onFocus={() => set(true)}
          onBlur={() => set(false)}
          style={{
            backgroundColor: c.surface,
            color: c.text,
            borderWidth: focus ? 2 : 1,
            borderColor: focus ? c.primary : c.line,
            borderRadius: 14,
            fontSize: 18,
            minHeight: sun ? 72 : 56,
            padding: 12,
            paddingRight: props.secureTextEntry ? 56 : 12,
          }}
        />
        {props.secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={(visible ? 'Ocultar ' : 'Mostrar ') + label.toLowerCase()}
            onPress={() => reveal(!visible)}
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              width: 56,
              height: 56,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            {visible ? <EyeOff color={c.primary} /> : <Eye color={c.primary} />}
          </Pressable>
        )}
      </View>
    </View>
  )
}
export function Choice<T extends string>({
  values,
  value,
  onChange,
  labels,
}: {
  values: readonly T[]
  value: T | string
  onChange: (s: T) => void
  labels: Record<T, string>
}) {
  return (
    <Row>
      {values.map((v) => (
        <Button
          key={v}
          title={labels[v]}
          kind={value === v ? 'accent' : 'light'}
          onPress={() => onChange(v)}
        />
      ))}
    </Row>
  )
}
