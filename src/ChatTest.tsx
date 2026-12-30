import { useState, type FormEvent } from 'react';
import { loadCampusModel, type CampusReply } from './campusModel';
import { QUESTIONS } from './data';

/** The real network, running in the visitor's browser */
export function ChatTest() {
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [asked, setAsked] = useState('');
  const [reply, setReply] = useState<CampusReply | null>(null);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || state === 'busy') return;
    setState('busy');
    setAsked(q);
    setReply(null);
    try {
      const model = await loadCampusModel();
      setReply(model(q, () => 0));
      setState('idle');
    } catch {
      setState('error');
    }
  };
  const send = (e: FormEvent) => { e.preventDefault(); void ask(text); };

  return (
    <section className="try chat" aria-labelledby="chat-title">
      <div className="chat-box">
        <div className="chat-head">
          <h2 id="chat-title">Try it. Spelling mistakes are fine.</h2>
        </div>
        <ul className="slips">
          {QUESTIONS.map((q) => (
            <li key={q}>
              <button type="button" disabled={state === 'busy'} data-active={asked === q || undefined} onClick={() => { setText(q); void ask(q); }}>
                {q}
              </button>
            </li>
          ))}
        </ul>
        <div className="answer" aria-live="polite">
          {state === 'idle' && !reply && (
            <p className="answer-hint">Pick a question above or type your own below.</p>
          )}
          {state === 'busy' && <p className="answer-small">Loading the model, about 2 MB.</p>}
          {state === 'error' && <p className="answer-small">The model didn’t load. Check your connection and ask again.</p>}
          {reply && (
            <div className="answer-thread" key={`${asked}-${reply.topicId}`}>
              <p className="answer-small answer-asked">You asked: {asked}</p>
              <p className="answer-text">{reply.text}</p>
              <p className="answer-small answer-meta">
                {reply.fixes.length > 0 && `It read that as “${reply.read}”. `}
                {Math.round(reply.confidence * 100)}% sure. This runs in your browser, so your question isn’t sent anywhere.
              </p>
            </div>
          )}
        </div>
        <form onSubmit={send}>
          <input
            aria-label="Your question about the campus"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => void loadCampusModel().catch(() => {})}
            placeholder="Where is the clubhouse?"
            maxLength={160}
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" className="fill" disabled={state === 'busy'}>Ask</button>
        </form>
      </div>
    </section>
  );
}
