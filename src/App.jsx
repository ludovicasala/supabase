import { useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router'
import { isSupabaseConfigured, supabase } from './lib/supabase.js'
import { createTodo, deleteTodo, getTodos } from './lib/todosApi.js'

function AppRoutes() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured)
  const [authError, setAuthError] = useState('')

  useEffect(() => {
    if (!supabase) {
      return undefined
    }

    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (active) {
        setSession(nextSession)
        setAuthLoading(false)
        setAuthError('')
      }
    })

    supabase.auth.getSession().then(({ data: { session: currentSession }, error }) => {
      if (!active) return

      if (error) {
        setAuthError(error.message)
      } else {
        setSession(currentSession)
      }
      setAuthLoading(false)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  async function authenticate(email, password, mode) {
    if (!supabase) throw new Error('Configura Supabase per iniziare.')

    const result = mode === 'signup'
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })

    if (result.error) throw result.error
    return result.data
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  if (authLoading) {
    return <main className="loading-screen">Caricamento…</main>
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={session ? '/todos' : '/login'} replace />}
      />
      <Route
        path="/login"
        element={(
          <LoginPage
            session={session}
            authError={authError}
            onAuthenticate={authenticate}
          />
        )}
      />
      <Route
        path="/todos"
        element={session
          ? <TodoPage session={session} onLogout={logout} />
          : <Navigate to="/login" replace />}
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function LoginPage({ session, authError, onAuthenticate }) {
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (session) navigate('/todos', { replace: true })
  }, [session, navigate])

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')

    try {
      const result = await onAuthenticate(email, password, mode)
      if (mode === 'signup' && !result.session) {
        setMessage('Controlla la tua email per confermare la registrazione.')
      }
    } catch (authFailure) {
      setError(authFailure.message)
    } finally {
      setBusy(false)
    }
  }

  function changeMode() {
    setMode((currentMode) => currentMode === 'login' ? 'signup' : 'login')
    setMessage('')
    setError('')
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark" aria-hidden="true">✓</div>
        <p className="eyebrow">IL TUO SPAZIO, IN ORDINE</p>
        <h1>{mode === 'login' ? 'Bentornato.' : 'Crea il tuo account.'}</h1>
        <p className="auth-intro">
          {mode === 'login'
            ? 'Accedi e ritrova le cose da fare, senza distrazioni.'
            : 'Bastano pochi dati per iniziare a organizzarti.'}
        </p>

        {!isSupabaseConfigured && (
          <p className="message" role="alert">
            Configura VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nel file .env.
          </p>
        )}
        {authError && <p className="message" role="alert">{authError}</p>}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="nome@esempio.it"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            placeholder="Almeno 6 caratteri"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={6}
            required
          />
          {error && <p className="message" role="alert">{error}</p>}
          {message && <p className="success-message" role="status">{message}</p>}
          <button
            className="primary-button"
            type="submit"
            disabled={busy || !isSupabaseConfigured}
          >
            {busy ? 'Un momento…' : mode === 'login' ? 'Accedi' : 'Registrati'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'login' ? 'Non hai ancora un account?' : 'Hai già un account?'}
          {' '}
          <button className="text-button" type="button" onClick={changeMode}>
            {mode === 'login' ? 'Registrati' : 'Accedi'}
          </button>
        </p>
      </section>
    </main>
  )
}

function TodoPage({ session, onLogout }) {
  const [todos, setTodos] = useState([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    getTodos(session)
      .then((items) => {
        if (active) setTodos(items)
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [session])

  async function handleCreate(event) {
    event.preventDefault()
    const todoText = text.trim()
    if (!todoText) return

    setBusy(true)
    setError('')
    try {
      const todo = await createTodo(session, todoText)
      setTodos((currentTodos) => [...currentTodos, todo])
      setText('')
    } catch (createError) {
      setError(createError.message)
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete(id) {
    setError('')
    try {
      await deleteTodo(session, id)
      setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id))
    } catch (deleteError) {
      setError(deleteError.message)
    }
  }

  async function handleLogout() {
    setError('')
    try {
      await onLogout()
    } catch (logoutError) {
      setError(logoutError.message)
    }
  }

  return (
    <main className="todo-page">
      <header className="todo-header">
        <div>
          <p className="eyebrow">IL TUO SPAZIO, IN ORDINE</p>
          <h1>Le mie cose da fare<span>.</span></h1>
          <p className="user-email">{session.user.email}</p>
        </div>
        <button className="logout-button" type="button" onClick={handleLogout}>
          Esci
        </button>
      </header>

      <form className="todo-form" onSubmit={handleCreate}>
        <label className="visually-hidden" htmlFor="new-todo">Nuova attività</label>
        <input
          id="new-todo"
          type="text"
          placeholder="Aggiungi una nuova attività…"
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={500}
          required
        />
        <button className="primary-button" type="submit" disabled={busy || !text.trim()}>
          {busy ? 'Aggiunta…' : 'Aggiungi'}
        </button>
      </form>

      {error && <p className="message page-message" role="alert">{error}</p>}

      <section className="list-section" aria-label="Lista delle attività">
        <div className="list-heading">
          <h2>Attività</h2>
          {!loading && <span>{todos.length}</span>}
        </div>
        {loading ? (
          <p className="empty-state">Caricamento delle attività…</p>
        ) : todos.length === 0 ? (
          <p className="empty-state">La lista è vuota. Aggiungi la tua prima attività.</p>
        ) : (
          <ul className="todo-list">
            {todos.map((todo) => (
              <li key={todo.id}>
                <span className="todo-dot" aria-hidden="true" />
                <span className="todo-text">{todo.text}</span>
                <button
                  className="delete-button"
                  type="button"
                  aria-label={`Elimina ${todo.text}`}
                  onClick={() => handleDelete(todo.id)}
                >
                  Elimina
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <footer className="todo-footer">Un passo alla volta.</footer>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
