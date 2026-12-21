import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import api, { errorMessage } from '../api/client.js';
import { useTitle } from '../utils/useTitle.js';

function Scanner() {
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null); // { ok, text, sub }
  const scannerRef = useRef(null);
  const busyRef = useRef(false);
  useTitle('Scan Tickets');

  const submit = async (code) => {
    if (busyRef.current) return; // ignore repeat reads of the same QR
    busyRef.current = true;
    try {
      const { data } = await api.post('/registrations/checkin', { code });
      setResult({
        ok: true,
        text: `${data.student} checked in`,
        sub: `${data.event} · ${[data.program, data.batch].filter(Boolean).join(' ')} · ${data.ticketId}`,
      });
    } catch (err) {
      setResult({ ok: false, text: errorMessage(err) });
    } finally {
      setTimeout(() => { busyRef.current = false; }, 2500);
    }
  };

  const start = async () => {
    setResult(null);
    const scanner = new Html5Qrcode('qr-reader');
    scannerRef.current = scanner;
    try {
      await scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 240 }, submit, () => {});
      setScanning(true);
    } catch {
      setResult({ ok: false, text: 'Could not open the camera. Allow camera access (HTTPS or localhost is required).' });
    }
  };

  const stop = async () => {
    try { await scannerRef.current?.stop(); } catch { /* already stopped */ }
    setScanning(false);
  };

  useEffect(() => () => {
    const s = scannerRef.current;
    if (s?.isScanning) s.stop().catch(() => {});
  }, []);

  return (
    <div className="container section">
      <h1 className="page-title">Scan Tickets</h1>
      <p className="muted">Point the camera at a student's QR code to check them in.</p>

      <div className="card scan-card">
        <div id="qr-reader" className="qr-reader" />
        {!scanning ? (
          <button type="button" className="btn btn-wide" onClick={start}>Start Scanner</button>
        ) : (
          <button type="button" className="btn btn-outline btn-wide" onClick={stop}>Stop Scanner</button>
        )}
        {result && (
          <div className={result.ok ? 'notice-success' : 'form-error'} role={result.ok ? 'status' : 'alert'}>
            <strong>{result.text}</strong>
            {result.sub && <p className="small">{result.sub}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

export default Scanner;