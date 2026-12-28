import { useToastStore } from '../store/toastStore';

export function ToastHost() {
  const message = useToastStore(state => state.message);
  return (
    <div className="toast-host" role="status" aria-live="polite">
      {message && <div className="toast" key={message}>{message}</div>}
    </div>
  );
}
