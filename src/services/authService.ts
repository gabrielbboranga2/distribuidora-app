import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut,
  reload,
  getIdToken,
} from '@react-native-firebase/auth'
import { auth, ensure, checkProject } from '@/lib/firebase'
import { exit, useSession } from '@/stores/sessaoStore'
export async function logout() {
  exit()
  await signOut(auth)
}
export async function login(email: string, password: string, create: boolean) {
  checkProject()
  const { user } = await (create ? createUserWithEmailAndPassword : signInWithEmailAndPassword)(
    auth,
    email,
    password,
  )
  useSession.setState({ waiting: true })
  if (create) await sendEmailVerification(user)
}
export async function verify() {
  const u = auth.currentUser
  ensure(u, 'Entre novamente.')
  await reload(u)
  ensure(auth.currentUser?.emailVerified, 'Abra o link de verificação enviado ao seu e-mail.')
  await getIdToken(auth.currentUser, true)
  useSession.setState({ revision: Date.now() })
}
export async function resend() {
  if (auth.currentUser) await sendEmailVerification(auth.currentUser)
}
export const recover = (email: string) => sendPasswordResetEmail(auth, email)
