import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../../api/auth'
import './App.css'

function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      await login({ email, password })
      navigate('/')
    } catch (err: any) {
      setError(err?.message || 'Login failed')
    }
  }

  return (
    <div className="pt-28 flex items-center justify-center min-h-screen">
      <form onSubmit={handleSubmit} className="bg-[#1a1629] p-8 rounded-lg shadow-md w-full max-w-md">
        <h2 className="text-2xl font-bold mb-4 text-[#a78bfa]">Login</h2>
        {error && <div className="text-red-400 mb-2">{error}</div>}
        <label className="block mb-2">
          <span className="text-sm text-gray-300">Email</span>
          <input className="mt-1 block w-full rounded-md p-2" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block mb-4">
          <span className="text-sm text-gray-300">Password</span>
          <input type="password" className="mt-1 block w-full rounded-md p-2" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button type="submit" className="w-full bg-[#a78bfa] text-[#271E37] font-medium px-4 py-2 rounded-lg">Log in</button>
      </form>
    </div>
  )
}

export default Login
