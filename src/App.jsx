import { useState } from 'react'

function App() {
  const [count, setCount] = useState(0)

  return (

    <div>
      <p>Hello React World</p>

      <button
        type="button"
        className="counter"
        onClick={() => setCount((count) => count + 1)}
      >
        Count is {count}
      </button>

    </div>

  )
}

export default App
