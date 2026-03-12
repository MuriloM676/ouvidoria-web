import { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { api, Usuario } from '../services/api'

interface AuthContextData {
  usuario: (Usuario & { token: string }) | null
  login: (email: string, senha: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData)

function loadFromStorage(): (Usuario & { token: string }) | null {
  try {
    const token = localStorage.getItem('ouvidoria:token')
    const raw = localStorage.getItem('ouvidoria:usuario')
    if (!token || !raw) return null
    return { ...JSON.parse(raw), token }
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<(Usuario & { token: string }) | null>(
    loadFromStorage
  )

  const login = useCallback(async (email: string, senha: string) => {
    const { data } = await api.post<{ token: string; usuario: Usuario }>('/auth/login', {
      email,
      senha,
    })
    localStorage.setItem('ouvidoria:token', data.token)
    localStorage.setItem('ouvidoria:usuario', JSON.stringify(data.usuario))
    setUsuario({ ...data.usuario, token: data.token })
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('ouvidoria:token')
    localStorage.removeItem('ouvidoria:usuario')
    setUsuario(null)
  }, [])

  return (
    <AuthContext.Provider value={{ usuario, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
