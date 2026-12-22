import axios from 'axios'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

const api = supabaseUrl && supabaseAnonKey
  ? axios.create({
    baseURL: `${supabaseUrl}/rest/v1`,
    headers: { apikey: supabaseAnonKey },
  })
  : null

function getApi() {
  if (!api) throw new Error('Configura Supabase per gestire le attività.')
  return api
}

function getRequestError(error) {
  const details = error.response?.data
  return new Error(details?.message || details?.details || error.message)
}

export async function getTodos(session) {
  try {
    const { data } = await getApi().get('/todos', {
      params: {
        select: 'id,text',
        user_id: `eq.${session.user.id}`,
        order: 'created_at.asc',
      },
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
    return data
  } catch (error) {
    throw getRequestError(error)
  }
}

export async function createTodo(session, text) {
  try {
    const { data } = await getApi().post('/todos', {
      user_id: session.user.id,
      text,
    }, {
      params: { select: 'id,text' },
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        Prefer: 'return=representation',
      },
    })
    if (!data[0]) throw new Error('Supabase non ha restituito l’attività creata.')
    return data[0]
  } catch (error) {
    throw getRequestError(error)
  }
}

export async function deleteTodo(session, id) {
  try {
    await getApi().delete('/todos', {
      params: {
        id: `eq.${id}`,
        user_id: `eq.${session.user.id}`,
      },
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
  } catch (error) {
    throw getRequestError(error)
  }
}
