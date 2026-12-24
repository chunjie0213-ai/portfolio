import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, RotateCcw } from 'lucide-react';
import { CHAT_OPENING, type FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { loadCampusModel } from '../../lib/campusModel';
import { SPRING_TACTILE } from '../../lib/motion';
import { SceneStage } from '../SceneStage';

interface Message {
  id: number;
  from: 'visitor' | 'bot';
  text: string;
  note?: string;
}

const PROMPTS = ['where can i sing karoke', 'where to colect shopee parcel', 'play some music'];

/** The first answer plays by itself. A test checks that the model really gives it. */
const OPENING: Message[] = [
  { id: -2, from: 'visitor', text: CHAT_OPENING.question },
  { id: -1, from: 'bot', text: CHAT_OPENING.answer, note: CHAT_OPENING.note },
];

const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function ChatScene({ project, index }: { project: FeaturedProject; index: number }) {
  return (
    <SceneStage project={project} index={index} isLightField>
      {({ isInView, viewTransitionName, copyColumn }) => (
        <Chat isInView={isInView} viewTransitionName={viewTransitionName} copyColumn={copyColumn} />
      )}
    </SceneStage>
  );
}

interface ChatProps {
  isInView: boolean;
  viewTransitionName?: string;
  copyColumn: React.ReactNode;
}

function Chat({ isInView, viewTransitionName, copyColumn }: ChatProps) {
  const { reducedMotion } = useMotionPreference();
  const boxRef = useRef<HTMLDivElement | null>(null);
  const nextId = useRef(1);
  const [messages, setMessages] = useState<Message[]>(reducedMotion ? OPENING : []);
  const [thinking, setThinking] = useState(false);
  const [draft, setDraft] = useState('');
  const started = useRef(reducedMotion);

  useEffect(() => {
    if (!isInView || started.current) return;
    const timers = [
      window.setTimeout(() => {
        started.current = true;
        setMessages([OPENING[0]]);
        setThinking(true);
      }, 500),
      window.setTimeout(() => {
        setThinking(false);
        setMessages((all) => (all.length === 1 ? OPENING : all));
      }, 1500),
    ];
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      if (started.current) {
        setThinking(false);
        setMessages((all) => (all.length === 1 ? OPENING : all));
      }
    };
  }, [isInView]);

  useEffect(() => {
    const box = boxRef.current;
    box?.scrollTo({ top: box.scrollHeight, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [messages, thinking, reducedMotion]);

  const add = useCallback((message: Omit<Message, 'id'>) => {
    const id = nextId.current++;
    setMessages((all) => [...all, { ...message, id }]);
  }, []);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || thinking) return;
    started.current = true;
    setDraft('');
    add({ from: 'visitor', text });
    setThinking(true);
    try {
      const [answer] = await Promise.all([loadCampusModel(), pause(reducedMotion ? 0 : 420)]);
      const reply = answer(text);
      const fixed = reply.fixes
        .filter(({ from }) => from.length > 2)
        .map(({ from, to }) => `Fixed "${from}" to "${to}". `)
        .join('');
      const sure = `${Math.round(reply.confidence * 100)}% sure`;
      add({
        from: 'bot',
        text: reply.text,
        note: reply.sure ? `${fixed}${sure}.` : `Only ${sure}, so it asks again.`,
      });
    } catch {
      add({ from: 'bot', text: 'The model did not load. Check your connection and ask again.' });
    } finally {
      setThinking(false);
    }
  };

  return (
    <div className="page-edge-left page-edge-right relative flex min-h-[100svh] w-full items-center pt-24 pb-12 lg:h-[100svh] lg:pt-20 lg:pb-10">
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col gap-7 lg:col-span-5">
          {copyColumn}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Questions to try">
            {PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => ask(prompt)}
                onPointerEnter={() => void loadCampusModel().catch(() => undefined)}
                className="press-tactile min-h-[44px] cursor-pointer rounded-full border border-[#17171A]/20 px-4 text-[15px] text-[#17171A] hover:border-[#17171A] hover:bg-[#17171A] hover:text-white"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7" style={{ viewTransitionName }}>
          <div className="overflow-hidden rounded-2xl bg-white shadow-[0_36px_90px_-34px_rgba(23,23,26,0.28)]">
            <div className="flex min-h-[52px] items-center justify-between gap-4 border-b border-[#17171A]/10 pr-2 pl-5 sm:pl-6">
              <p className="text-[15px] font-medium text-[#17171A]">
                My real model, in your browser
              </p>
              <button
                type="button"
                onClick={() => {
                  started.current = true;
                  setMessages([]);
                }}
                aria-label="Clear the chat"
                className="press-tactile inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#524E48] hover:bg-[#17171A]/6 hover:text-[#17171A]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div
              ref={boxRef}
              aria-live="polite"
              role="log"
              aria-label="Chat"
              className="flex h-[340px] flex-col gap-4 overflow-y-auto p-5 sm:p-6 lg:h-[min(440px,50svh)]"
            >
              {messages.map((message) => {
                const mine = message.from === 'visitor';
                return (
                  <motion.div
                    key={message.id}
                    initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SPRING_TACTILE}
                    className={`max-w-[88%] sm:max-w-[80%] ${mine ? 'self-end' : 'self-start'}`}
                  >
                    <p
                      className={`rounded-[20px] px-4 py-3 text-[16px] leading-[1.5] break-words sm:px-5 ${
                        mine
                          ? 'rounded-br-[6px] bg-[#17171A] text-white'
                          : 'rounded-bl-[6px] bg-[#ECEAE4] text-[#17171A]'
                      }`}
                    >
                      {message.text}
                    </p>
                    {message.note && (
                      <p className="mt-1.5 px-1 text-[13px] text-[#226241]">{message.note}</p>
                    )}
                  </motion.div>
                );
              })}
              {thinking && (
                <div
                  className="flex h-11 w-fit items-center gap-1.5 self-start rounded-[20px] rounded-bl-[6px] bg-[#ECEAE4] px-5"
                  role="status"
                  aria-label="Typing"
                >
                  <span className="chat-dot h-2 w-2 rounded-full bg-[#226241]" />
                  <span className="chat-dot chat-dot-2 h-2 w-2 rounded-full bg-[#226241]" />
                  <span className="chat-dot chat-dot-3 h-2 w-2 rounded-full bg-[#226241]" />
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(draft);
              }}
              className="flex items-center gap-2 border-t border-[#17171A]/10 p-2.5 sm:p-3"
            >
              <label htmlFor="campus-question" className="sr-only">
                Ask about the campus
              </label>
              <input
                id="campus-question"
                type="text"
                value={draft}
                maxLength={160}
                autoComplete="off"
                onChange={(e) => setDraft(e.target.value)}
                onFocus={() => void loadCampusModel().catch(() => undefined)}
                placeholder="Ask about the campus"
                className="min-h-[48px] min-w-0 flex-1 rounded-full bg-[#ECEAE4] px-5 text-[16px] text-[#17171A] placeholder:text-[#524E48]"
              />
              <button
                type="submit"
                aria-label="Send"
                className="press-tactile inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#17171A] text-white hover:bg-[#226241]"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>
          <p className="mt-3 text-[13px] text-[#524E48]">
            Nothing you type leaves this page. Campus details may be out of date.
          </p>
        </div>
      </div>
    </div>
  );
}
