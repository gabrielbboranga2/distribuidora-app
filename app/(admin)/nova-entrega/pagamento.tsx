import { Options } from '@/features/entregas/Options'
import { Alert } from 'react-native'
import { useState } from 'react'
import { router } from 'expo-router'
import { Page, Card, Button, Line, Choice, c } from '@/components/BotaoGrande'
import { Amount } from '@/components/CampoDinheiro'
import { Items } from '@/components/CardEntrega'
import { Pix } from '@/components/Pix'
import { useRows } from '@/lib/firebase'
import { money, labels } from '@/lib/formatacao'
import { methods, type Parts, type Item } from '@/types'
import { buildItems, total, sumMap, inventory, denominations } from '@/lib/calculos'
import { pix } from '@/lib/pix'
import { useCart, reset } from '@/features/entregas/cart'
import { counterSale } from '@/lib/offline'
import { dispatch } from '@/services/entregaService'
import { notify } from '@/lib/notificacoes'
const choices = [...methods, 'VALE'] as const
export default function Payment() {
  const events = useRows('eventos'),
    [offer, selectOffer] = useState('')
  const [method, choose] = useState<keyof Parts>('DINHEIRO'),
    [paid, set] = useState(0),
    [driver, assign] = useState(''),
    [split, divide] = useState(false),
    [values, fill] = useState<Parts>({}),
    [returned, bring] = useState('Sim'),
    [card, type] = useState('Débito'),
    [fee, tax] = useState(0),
    [defect, exchange] = useState(false)
  const { cart, client, counter, edit } = useCart(),
    clients = useRows('clientes'),
    products = useRows('produtos'),
    users = useRows('emailsPermitidos'),
    settings = useRows('ajustes')
  const customer = clients.rows.find((r) => r.id === client),
    drivers = users.rows.filter((p) => p.ativo && p.perfil === 'ENTREGADOR'),
    selected =
      drivers.find((d) => d.email === driver) ?? (drivers.length === 1 ? drivers[0] : undefined)
  let items: Item[] = []
  try {
    items = buildItems(
      products.rows,
      cart,
      customer?.precosEspeciais,
      !defect && (split ? !!values.MARCOU : method === 'MARCOU'),
    )
  } catch {
    items = []
  }
  const offers = events.rows.filter(
    (e) =>
      e.tipo === 'OFERTA' &&
      !events.rows.some((x) => x.id === 'fim-' + e.id) &&
      Object.entries(e.dados || {}).every(([k, n]) => (cart[k] || 0) >= n) &&
      (e.valor || 0) < total(items),
  )
  const promo = !defect ? offers.find((o) => o.id === offer) : undefined
  const sum = defect ? 0 : total(items) - (promo?.valor || 0),
    payments: Parts = defect ? {} : split ? values : { [method]: sum },
    cash = payments.DINHEIRO || 0,
    given = cash ? paid : 0,
    diff = sum - sumMap(payments),
    over = !!(
      payments.MARCOU &&
      customer?.limite &&
      customer.totalDevendoCentavos + payments.MARCOU > customer.limite
    )
  const config = settings.rows.find((r) => r.id === 'loja')
  const code =
    payments.PIX && config?.chave ? pix(config.chave, config.nome, config.cidade, payments.PIX) : ''
  const allowed = choices.filter((k) => customer || !['MARCOU', 'VALE'].includes(k))
  const sale = {
    cart,
    client,
    counter,
    edit,
    review: items,
    driver: selected?.email || '',
    address: customer?.endereco || '',
    payments,
    paid: given,
    returned: returned === 'Sim',
    card,
    fee: payments.CARTAO ? fee : 0,
    pix: code,
    override: over,
    defect,
    offer: promo?.id || '',
    discount: promo?.valor || 0,
  }
  return (
    <Page title="Pagamento" sources={[clients, products, users, settings]}>
      <Card>
        <Line bold size={24}>
          {customer?.nome || 'Balcão'}
        </Line>
        <Line>{customer?.endereco}</Line>
        <Line color={c.error}>{customer?.avisoEspecial}</Line>
        <Items items={items} />
        {!defect &&
          offers.map((o) => (
            <Button
              key={o.id}
              title={
                (o.id === offer ? 'Remover ' : 'Aplicar ') +
                o.descricao +
                ' − ' +
                money(o.valor || 0)
              }
              kind={o.id === offer ? 'accent' : 'light'}
              onPress={() => selectOffer(o.id === offer ? '' : o.id)}
            />
          ))}
        <Line size={26} bold>
          Total {money(sum)}
        </Line>
      </Card>
      {!items.length && <Line>Revise os produtos e as marcas antes de continuar.</Line>}
      {items.length > 0 && items.every((i) => i.temVasilhame) && (
        <Button
          title={defect ? 'Voltar à venda' : 'Troca por defeito • sem cobrar'}
          kind="light"
          onPress={() => exchange(!defect)}
        />
      )}
      {!defect && (
        <>
          <Button
            kind="light"
            title={split ? 'Pagamento único' : 'Dividir pagamento'}
            onPress={() => divide(!split)}
          />
          {split ? (
            <>
              {allowed.map((k) => (
                <Amount
                  key={k}
                  label={labels[k]}
                  value={values[k] || 0}
                  onChange={(v) => fill({ ...values, [k]: v })}
                />
              ))}
              <Line bold color={diff ? c.error : c.success}>
                {diff < 0 ? 'Excede ' : 'Falta '}
                {money(Math.abs(diff))}
              </Line>
            </>
          ) : (
            <Choice values={allowed} labels={labels} value={method} onChange={choose} />
          )}
        </>
      )}
      {!!payments.VALE &&
        Object.entries(customer?.vales || {}).map(([k, v]) => (
          <Line key={k}>
            {products.rows.find((p) => p.id === k)?.nome || 'Crédito'} •{' '}
            {k === 'credito' ? money(v) : v}
          </Line>
        ))}
      {cash > 0 && (
        <>
          <Amount label="Troco para quanto? Zero se exato" value={paid} onChange={set} />
          <Line bold>
            {given && given < cash
              ? 'Dinheiro insuficiente'
              : 'Troco ' + money(Math.max(0, given - cash))}
          </Line>
          <Line>
            {Object.entries(denominations(given - cash))
              .reverse()
              .map(([k, n]) => n + ' × ' + money(Number(k)))
              .join(' • ')}
          </Line>
        </>
      )}
      {!!payments.CARTAO && (
        <>
          <Choice
            values={['Débito', 'Crédito']}
            labels={{ Débito: 'Débito', Crédito: 'Crédito' }}
            value={card}
            onChange={type}
          />
          <Amount label="Taxa da máquina em reais" value={fee} onChange={tax} />
        </>
      )}
      {!!payments.PIX &&
        (code ? (
          <Pix code={code} phone={customer?.telefone} />
        ) : (
          <Line>Configure a chave Pix em Usuários para gerar o QR.</Line>
        ))}
      {over && (
        <Line bold color={c.error}>
          Acima do limite de fiado
        </Line>
      )}
      {counter ? (
        !!sumMap(inventory(items).returns) &&
        !defect && (
          <>
            <Line>Cliente trouxe vazio?</Line>
            <Choice
              values={['Sim', 'Não']}
              labels={{ Sim: 'Sim', Não: 'Não' }}
              value={returned}
              onChange={bring}
            />
          </>
        )
      ) : (
        <>
          <Line bold>Quem leva?</Line>
          {!drivers.length && <Line>Libere o entregador em Usuários.</Line>}
          {drivers.map((d) => (
            <Button
              key={d.id}
              title={d.nome}
              kind={selected?.id === d.id ? 'accent' : 'light'}
              onPress={() => assign(d.email)}
            />
          ))}
        </>
      )}
      <Button
        title={counter ? 'Concluir venda' : 'Confirmar e enviar'}
        disabled={
          !items.length ||
          (!counter && (!customer || !selected)) ||
          !!diff ||
          (given > 0 && given < cash)
        }
        confirm={
          (over ? 'Autorizar acima do limite? ' : '') +
          money(sum) +
          ' • ' +
          (defect ? 'Troca por defeito' : customer?.nome || 'Balcão') +
          ' • atualizar estoque?'
        }
        onPress={async () => {
          const id = counter
            ? await counterSale(sale, clients.cached || products.cached || events.cached)
            : await dispatch(sale)
          const deferred = !id
          reset()
          if (router.canDismiss()) router.dismissAll()
          if (deferred)
            Alert.alert(
              'Venda salva neste aparelho',
              'Acompanhe o aviso de pendências até sincronizar. Não repita a venda.',
            )
          router.replace(counter && !deferred ? '/(admin)/entrega/' + id : '/(admin)/inicio')
          if (!counter && selected)
            try {
              await notify(selected.email)
            } catch {
              Alert.alert('Entrega salva sem alerta', 'Reenvie o alerta pela fila.')
            }
        }}
      />
      {!edit && !defect && !!items.length && (
        <Options
          sale={sale}
          phone={customer?.telefone}
          name={customer?.nome || 'Balcão'}
          valid={!over && !diff && !!selected && (!given || given >= cash)}
        />
      )}
    </Page>
  )
}
