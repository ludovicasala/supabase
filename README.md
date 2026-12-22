# ToDo List

Applicazione React con autenticazione Supabase e gestione delle attività tramite API REST di Supabase.

## Configurazione

1. Crea un progetto Supabase e copia URL e chiave anonima.
2. Duplica `.env.example` in `.env` e inserisci i valori del progetto:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
3. Esegui il contenuto di `db.sql` nell’SQL Editor di Supabase.
4. Avvia l’applicazione:

   ```sh
   npm install
   npm run dev
   ```

La pagina di accesso consente anche la registrazione. Se la conferma email è attiva nel progetto Supabase, conferma l’indirizzo prima di accedere.
