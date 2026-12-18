import { useState, type FormEvent } from "react";
import { Modal } from "../Modal";

/** Conferma di ogni operazione del magazzino: senza il codice di sicurezza l'azione non parte. */
export function SecurityCodeModal({ onSubmit, onCancel }: { onSubmit: (code: string) => void; onCancel: () => void }) {
  const [code, setCode] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.trim()) onSubmit(code.trim());
  };
  return (
    <Modal title="Conferma con il codice di sicurezza" onClose={onCancel}>
      <form className="warehouse-form" onSubmit={submit}>
        <label className="form-field warehouse-form__wide">Codice di sicurezza *
          <input className="input" type="password" autoComplete="off" autoFocus required maxLength={64} value={code} onChange={(event) => setCode(event.target.value)} />
          <small>Serve per confermare aggiunte, movimenti, spostamenti e modifiche. Senza il codice l'operazione non viene eseguita.</small>
        </label>
        <div className="form-actions warehouse-form__wide">
          <button type="button" className="button button--ghost" onClick={onCancel}>Annulla</button>
          <button type="submit" className="button button--primary" disabled={!code.trim()}>Conferma operazione</button>
        </div>
      </form>
    </Modal>
  );
}
