type Field = {
  integerValue?: string
  stringValue?: string
  booleanValue?: boolean
  mapValue?: { fields?: Record<string, Field> }
}
type DocRow = { name: string; fields: Record<string, Field>; updateTime: string }
type Api = {
  get: (path: string) => Promise<{ body: { documents?: DocRow[]; nextPageToken?: string } }>
  post: (path: string, data: unknown) => Promise<{ body: { transaction: string } }>
}
async function migrate(api: Api, project: string, apply = false) {
  const base = '/projects/' + project + '/databases/(default)/documents'
  const {
    body: { transaction },
  } = await api.post(base + ':beginTransaction', {})
  let committed = false
  try {
    async function rows(k: string) {
      const response = await api.post(base + ':runQuery', {
        transaction,
        structuredQuery: { from: [{ collectionId: k }], limit: 1001 },
      })
      const result = response.body as unknown as { document?: DocRow }[]
      if (!Array.isArray(result) || result.length > 1000) throw Error('Conferir coleção')
      return result.flatMap((x) => (x.document ? [x.document] : []))
    }
    const marker = base.slice(1) + '/eventos/pilhas-v2'
    if ((await rows('eventos')).some((r) => r.name === marker)) return { status: 'já aplicada' }
    for (const table of ['entregas', 'rotas']) {
      if (
        (await rows(table)).some(
          (o) =>
            !['CANCELADA', 'FINALIZADA', 'ENTREGUE_AGUARDANDO_DINHEIRO'].includes(
              o.fields.status.stringValue || '',
            ) ||
            (table === 'entregas' &&
              o.fields.status.stringValue !== 'CANCELADA' &&
              !o.fields.processada?.booleanValue),
        )
      )
        throw Error('Pedido antigo em aberto')
    }
    const products = await rows('produtos'),
      clients = await rows('clientes')
    const product = (id: string) => products.find((p) => p.name.endsWith('/' + id))!
    const count = (v?: Field) => {
      const n = Number(v?.integerValue ?? (v ? NaN : 0))
      if (!Number.isSafeInteger(n) || n < 0) throw Error('Saldo inválido')
      return n
    }
    const a = product('base-1'),
      b = product('base-2')
    if (
      !a.fields.estoqueVazios ||
      !b.fields.estoqueVazios ||
      !a.fields.temVasilhame.booleanValue ||
      !b.fields.temVasilhame.booleanValue
    )
      throw Error('Verificar marcas')
    const first = count(a.fields.estoqueVazios),
      second = count(b.fields.estoqueVazios)
    const writes: unknown[] = [],
      backup: Record<string, Field> = {}
    function patch(row: DocRow, fields: Record<string, Field>) {
      const keys = Object.keys(fields)
      backup[row.name.split('/').slice(-2).join('/')] = {
        mapValue: {
          fields: Object.fromEntries(
            keys.filter((k) => row.fields[k]).map((k) => [k, row.fields[k]]),
          ),
        },
      }
      writes.push({
        update: { name: row.name, fields },
        updateMask: { fieldPaths: keys },
        currentDocument: { updateTime: row.updateTime },
      })
    }
    patch(a, { estoqueVazios: { integerValue: String(first + second) } })
    patch(b, { estoqueVazios: { integerValue: '0' } })
    for (const r of clients) {
      const map = r.fields.vasilhamesDevendo?.mapValue?.fields || {}
      const fields: Record<string, Field> = {}
      if (count(map['base-2']))
        fields.vasilhamesDevendo = {
          mapValue: {
            fields: {
              ...map,
              'base-1': { integerValue: String(count(map['base-1']) + count(map['base-2'])) },
              'base-2': { integerValue: '0' },
            },
          },
        }
      if (r.fields.nome?.stringValue?.trim().toLowerCase() === 'vendas no estabelecimento')
        fields.ativo = { booleanValue: false }
      if (Object.keys(fields).length) patch(r, fields)
    }
    writes.push({
      update: {
        name: marker,
        fields: {
          tipo: { stringValue: 'MIGRAÇÃO' },
          descricao: { stringValue: 'Vazios por tamanho' },
          criadoPor: { stringValue: 'migracao-v2' },
          anterior: { mapValue: { fields: backup } },
        },
      },
      updateTransforms: [{ fieldPath: 'criadoEm', setToServerValue: 'REQUEST_TIME' }],
      currentDocument: { exists: false },
    })
    if (apply) {
      await api.post(base + ':commit', { transaction, writes })
      committed = true
    }
    return {
      first,
      second,
      total: first + second,
      clients: clients.length,
      changed: writes.length - 3,
      committed,
    }
  } finally {
    if (!committed) await api.post(base + ':rollback', { transaction })
  }
}
module.exports = { migrate }
