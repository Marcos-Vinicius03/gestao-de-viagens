import { useEffect, useState } from 'react';
import { getHealth } from '../../services/health';
import styles from './HomePage.module.css';

type ApiStatus = 'verificando' | 'online' | 'indisponível';

/** Página provisória: confirma a comunicação frontend ↔ backend. */
export function HomePage() {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('verificando');

  useEffect(() => {
    const controller = new AbortController();
    getHealth(controller.signal)
      .then(() => setApiStatus('online'))
      .catch(() => {
        if (!controller.signal.aborted) setApiStatus('indisponível');
      });
    return () => controller.abort();
  }, []);

  return (
    <section>
      <h1>Sistema de Agendamento de Viagens Municipais</h1>
      <p className={styles.status}>
        API: <strong data-status={apiStatus}>{apiStatus}</strong>
      </p>
    </section>
  );
}
