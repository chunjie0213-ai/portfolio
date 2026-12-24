import { ArrowUpRight } from 'lucide-react';
import { OTHER_PROJECTS } from '../data/portfolio.config';

export function AlsoBuilt() {
  return (
    <section
      id="more"
      data-topbar-field="#FFFFFF"
      data-glass="gray"
      data-topbar-ink="#1D1D1F"
      data-topbar-theme="light"
      aria-labelledby="also-built-heading"
      className="snap-section-start page-edge-left page-edge-right relative z-20 flex flex-col justify-center overflow-x-clip bg-white pt-24 pb-16 text-[#1D1D1F] lg:min-h-[100svh] lg:pt-24 lg:pb-12"
    >

      <div className="relative z-10 w-full">
        <h2
          id="also-built-heading"
          className="font-display mb-8 text-[clamp(2.35rem,3.9vw,4.5rem)] leading-[1.08] font-light lg:mb-10"
        >
          Also built
        </h2>

        {/* Concentric Apple glass link cards with whole, uncropped 16:10 screenshots */}
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:gap-5">
          {OTHER_PROJECTS.map((project) => (
            <li key={project.slug}>
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-panel press-tactile group flex h-full flex-col overflow-hidden rounded-[22px] p-2.5 transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5"
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-[12px] bg-[#E8E8ED]">
                  <img
                    src={project.image}
                    alt=""
                    width={1440}
                    height={900}
                    loading="lazy"
                    className="block h-full w-full object-contain object-center transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col px-2.5 pt-4 pb-2.5">
                  <h3 className="flex items-start justify-between gap-3 text-[19px] leading-tight font-medium text-[#1D1D1F]">
                    {project.title}
                    <ArrowUpRight
                      className="mt-0.5 h-5 w-5 shrink-0 transition-transform duration-250 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </h3>
                  <p className="mt-2 text-[15px] leading-[1.5] text-[#515154]">{project.line}</p>
                  <p className="mt-auto pt-3.5 text-[14px] text-[#515154]">{project.stack}</p>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
