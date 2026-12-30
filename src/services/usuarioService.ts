import { serverTimestamp } from '@react-native-firebase/firestore'
import { z } from 'zod'
import { auth, ensure, ref, stamp, transact } from '@/lib/firebase'
import type { Permit, Role } from '@/types'
export function savePermit(
  address: string,
  name: string,
  perfil: Role,
  ativo: boolean,
  telefone = '',
) {
  const email = address.trim().toLowerCase()
  ensure(
    z.string().email().safeParse(email).success && !email.includes('/') && name.trim(),
    'Informe nome e e-mail válidos.',
  )
  ensure(
    email !== auth.currentUser?.email || (ativo && perfil === 'ADMINISTRACAO'),
    'Outro administrador deve alterar seu acesso.',
  )
  return transact(async (tx) => {
    const contact = ref('contatos', email),
      prior = (await tx.get(contact)).data()
    const r = ref('emailsPermitidos', email),
      exists = (await tx.get(r)).exists()
    tx.set(
      contact,
      {
        ...(prior ? {} : stamp()),
        email,
        telefone,
        nome: name.trim(),
        perfil,
        ativo,
        ...(!ativo || prior?.perfil !== perfil ? { pushToken: '' } : {}),
      },
      { merge: true },
    )
    tx.set(
      r,
      {
        ...(exists ? {} : stamp()),
        email,
        nome: name.trim(),
        perfil,
        ativo,
        telefone,
        atualizadoEm: serverTimestamp(),
      },
      { merge: true },
    )
  })
}
export function syncUser(p: Permit) {
  const uid = auth.currentUser!.uid
  return transact(async (tx) => {
    const r = ref('usuarios', uid),
      old = (await tx.get(r)).data()
    const contact = ref('contatos', p.email)
    if (!(await tx.get(contact)).exists())
      tx.set(contact, {
        ...stamp(),
        email: p.email,
        nome: p.nome,
        telefone: p.telefone || '',
        perfil: p.perfil,
        ativo: true,
        pushToken: old?.pushToken || '',
      })
    tx.set(
      r,
      {
        ...(old ? {} : stamp()),
        uid,
        email: p.email,
        nome: p.nome,
        ativo: p.ativo,
        perfil: p.perfil,
        pushToken: old?.pushToken ?? '',
        ultimoLoginEm: serverTimestamp(),
      },
      { merge: true },
    )
  })
}
