import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, RotateCcw } from 'lucide-react';
import { CHAT_OPENING, type FeaturedProject } from '../../data/portfolio.config';
import { useMotionPreference } from '../../hooks/useReducedMotionPreference';
import { loadCampusModel } from '../../lib/campusModel';
import { SPRING_TACTILE } from '../../lib/motion';
import { SceneStage } from '../SceneStage';
import { TopicWorld } from '../worlds/TopicWorld';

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

interface Topic {
  id: number;
  name: string;
}

/** "facility_citc_discussion_room" reads as "CITC discussion room" */
const topicName = (raw: string) =>
  raw
    .replace(/^facility_/, '')
    .replace(/_/g, ' ')
    .replace(/citc/, 'CITC')
    .replace(/gym(\d)/, 'gym $1');

const pause = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export function ChatScene({ project, index }: { project: FeaturedProject; index: number }) {
  return (
    <SceneStage project={project} index={index}>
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
  const [topic, setTopic] = useState<Topic | null>(reducedMotion ? CHAT_OPENING.topic : null);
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
        setTopic(CHAT_OPENING.topic);
      }, 1500),
    ];
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      if (started.current) {
        setThinking(false);
        setMessages((all) => (all.length === 1 ? OPENING : all));
        setTopic((now) => now ?? CHAT_OPENING.topic);
      }
    };
  }, [isInView]);

  useEffect(() => {
    const box = boxRef.current;
    // Keep the latest question at the top, so a long answer never pushes it out of sight
    const asked = box?.querySelectorAll<HTMLElement>('[data-from="visitor"]');
    const latest = asked?.[asked.length - 1];
    if (!box) return;
    const top = latest
      ? latest.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 14
      : 0;
    box.scrollTo({ top, behavior: reducedMotion ? 'auto' : 'smooth' });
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
    setTopic(null);
    setThinking(true);
    try {
      const [answer] = await Promise.all([loadCampusModel(), pause(reducedMotion ? 0 : 420)]);
      const reply = answer(text);
      const fixed = reply.fixes
        .filter(({ from }) => from.length > 2)
        .map(({ from, to }) => `Fixed "${from}" to "${to}". `)
        .join('');
      setTopic(reply.sure ? { id: reply.topicId, name: topicName(reply.topic) } : null);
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
    <div className="page-edge-left page-edge-right relative flex min-h-[100svh] w-full items-center pt-24 pb-[62vw] sm:pb-[52vw] lg:h-[100svh] lg:pt-22 lg:pb-[14vw]">
      <TopicWorld active={isInView} still={reducedMotion} picked={topic?.id ?? null} />
      <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left column: shared baseline grid, single-line title from 1280 up */}
        <div className="flex flex-col gap-7 lg:col-span-5 lg:gap-8">
          {copyColumn}
          {/* The 50 balls on this page are the 50 topics the model chooses from */}
          <p className="flex min-h-[3em] max-w-[34ch] items-start gap-2.5 text-[15px] leading-[1.5] text-[#515154]">
            <span
              aria-hidden="true"
              className={`mt-[0.45em] h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-500 ${
                topic ? 'bg-[#6A4BA3]' : 'bg-[#6A4BA3]/25'
              }`}
            />
            <span>
              {topic
                ? `The model picked topic ${topic.id + 1} of 50: ${topic.name}.`
                : '50 balls, 50 topics. Ask, and one lights up.'}
            </span>
          </p>
        </div>

        {/* Right column: conversation, then suggestions, then the box to type in */}
        <div className="flex flex-col gap-3.5 lg:col-span-7" style={{ viewTransitionName }}>
          <div className="glass-panel overflow-hidden rounded-[24px]">
            <div className="flex min-h-[52px] items-center justify-between gap-4 border-b border-[#1D1D1F]/10 pr-2.5 pl-5 sm:pl-6">
              <div className="py-2.5">
                <p className="text-[15px] font-medium text-[#1D1D1F]">
                  My real model, in your browser
                </p>
                <p className="text-[13px] leading-snug text-[#515154]">
                  Nothing you type leaves this page. Campus details may be out of date.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  started.current = true;
                  setMessages([]);
                  setTopic(null);
                }}
                aria-label="Clear the chat"
                className="glass-inset press-tactile inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#515154] hover:text-[#1D1D1F] lg:h-9 lg:w-9"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Sharp readable conversation log */}
            <div
              ref={boxRef}
              aria-live="polite"
              role="log"
              aria-label="Chat"
              className="flex h-[300px] flex-col gap-4 overflow-y-auto bg-white p-5 sm:p-6 lg:h-[min(330px,34svh)] short:gap-2.5 short:px-5 short:py-3.5"
            >
              {messages.map((message) => {
                const mine = message.from === 'visitor';
                return (
                  <motion.div
                    key={message.id}
                    data-from={message.from}
                    initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={SPRING_TACTILE}
                    className={`max-w-[88%] sm:max-w-[80%] short:max-w-[90%] ${mine ? 'self-end' : 'self-start'}`}
                  >
                    <p
                      className={`rounded-[20px] px-4 py-3 text-[15px] leading-[1.5] break-words sm:px-5 sm:text-[16px] short:py-2.5 short:text-[15px] ${
                        mine
                          ? 'rounded-br-[6px] bg-[#6A4BA3] text-white'
                          : 'rounded-bl-[6px] bg-[#E9E9EB] text-[#1D1D1F]'
                      }`}
                    >
                      {message.text}
                    </p>
                    {message.note && (
                      <p className="mt-1.5 px-1 text-[13px] text-[#553A88]">{message.note}</p>
                    )}
                  </motion.div>
                );
              })}
              {thinking && (
                <div
                  className="flex h-11 w-fit items-center gap-1.5 self-start rounded-[20px] rounded-bl-[6px] bg-[#E9E9EB] px-5"
                  role="status"
                  aria-label="Typing"
                >
                  <span className="chat-dot h-2 w-2 rounded-full bg-[#553A88]" />
                  <span className="chat-dot chat-dot-2 h-2 w-2 rounded-full bg-[#553A88]" />
                  <span className="chat-dot chat-dot-3 h-2 w-2 rounded-full bg-[#553A88]" />
                </div>
              )}
            </div>

            {/* Suggestions sit right above the box you type in */}
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-[#1D1D1F]/10 px-2.5 pt-2.5 sm:px-3 sm:flex-wrap sm:overflow-visible sm:pt-3" role="group" aria-label="Questions to try">
              {PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => ask(prompt)}
                  onPointerEnter={() => void loadCampusModel().catch(() => undefined)}
                  className="glass-inset press-tactile min-h-[44px] shrink-0 cursor-pointer rounded-full px-3.5 text-[14px] font-medium text-[#1D1D1F] lg:min-h-[38px]"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void ask(draft);
              }}
              className="flex items-center gap-2 p-2.5 sm:p-3"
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
                className="glass-inset min-h-[46px] min-w-0 flex-1 rounded-full px-4 text-[15px] text-[#1D1D1F] placeholder:text-[#515154] sm:px-5 sm:text-[16px]"
              />
              <button
                type="submit"
                aria-label="Send"
                className="press-tactile inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#6A4BA3] text-white hover:bg-[#553A88]"
              >
                <ArrowUp className="h-5 w-5" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
