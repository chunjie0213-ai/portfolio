import { ArrowUpRight } from 'lucide-react';
import { OTHER_PROJECTS } from '../data/portfolio.config';

export function AlsoBuilt() {
  return (
    <section
      id="more"
      data-topbar-field="#F5F5F3"
      data-topbar-ink="#151412"
      data-topbar-theme="light"
      aria-labelledby="also-built-heading"
      className="snap-section-start page-edge-left page-edge-right relative z-20 overflow-x-clip bg-[#F5F5F3] flex flex-col justify-center pt-24 pb-20 text-[#151412] lg:min-h-[100svh]"
    >
      <div className="w-full">
        <h2
          id="also-built-heading"
          className="font-display mb-10 text-[clamp(2.4rem,4.4vw,4.75rem)] leading-[1.08] font-light lg:mb-14"
        >
          Also built
        </h2>

        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {OTHER_PROJECTS.map((project) => (
            <li key={project.slug}>
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full flex-col overflow-hidden rounded-xl bg-[#E9E9E5] transition-colors duration-300 hover:bg-white"
              >
                <div className="aspect-[16/11] w-full overflow-hidden">
                  <img
                    src={project.image}
                    alt=""
                    width={1440}
                    height={900}
                    loading="lazy"
                    className="block h-full w-full object-cover object-left-top transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="flex items-start justify-between gap-3 text-[20px] leading-tight font-medium">
                    {project.title}
                    <ArrowUpRight
                      className="mt-0.5 h-5 w-5 shrink-0 transition-transform duration-250 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="mt-2 text-[16px] leading-[1.5] text-[#524E48]">{project.line}</p>
                  <p className="mt-auto pt-4 text-[14px] text-[#524E48]">{project.stack}</p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
