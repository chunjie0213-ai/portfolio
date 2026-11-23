import type { ProjectRecord } from '../data/portfolio.config';
import { HripcbYoloHud } from './showcases/HripcbYoloHud';
import { MySumberIphoneShowcase } from './showcases/MySumberIphoneShowcase';
import { RealScreenshotTabShowcase } from './showcases/RealScreenshotTabShowcase';
import { KineticArrowUpRight } from './TactileButton';

interface ProjectMediaFrameProps {
  project: ProjectRecord;
  imageScaleClassName?: string;
  /** Show minimal frosted bottom-right CTA capsule on hover/focus (enabled on Homepage Selected Work) */
  showHoverCue?: boolean;
}

/**
 * Unified Showcase Stage (Section 1):
 * - Enforces ONE identical dark-glass architectural container across ALL Selected Work projects:
 *   strict `aspect-[16/10]`, `rounded-2xl`, `border-white/10`, `1px` top inner specular highlight,
 *   and project-adaptive bottom ambient glow.
 * - Pure, control-free muted auto-looping live showcase inside (`MYLawatan` & `ConstructGuard` MP4 loops,
 *   `HRIPCB` laser YOLO scan, `mySumber` 3D iPhone video stage).
 * - Hover brightens the outer edge and slides in a minimal frosted-glass `Open Case Study ↗` pill.
 */
export function ProjectMediaFrame({
  project,
  imageScaleClassName = '',
  showHoverCue = false,
}: ProjectMediaFrameProps) {
  const renderShowcase = () => {
    switch (project.slug) {
      case 'hripcb-lab':
        return <HripcbYoloHud />;
      case 'mysumber':
        return <MySumberIphoneShowcase />;
      default:
        return <RealScreenshotTabShowcase project={project} />;
    }
  };

  return (
    <div className={`group/stage relative ${imageScaleClassName}`}>
      {/* Project-Adaptive Ambient Glow softly radiating beneath the unified stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -bottom-8 h-40 rounded-full opacity-75 blur-3xl transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/stage:opacity-100"
        style={{
          background: `radial-gradient(65% 80% at 50% 90%, ${project.ambientGlow}, transparent 80%)`,
        }}
      />

      {/* Unified Dark-Glass Showcase Container */}
      <div className="relative z-10 overflow-hidden rounded-2xl border border-white/10 bg-[#0B0E14]/92 p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_72px_rgba(0,0,0,0.75)] transition-[border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/stage:border-white/24 group-hover/stage:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_32px_84px_rgba(0,0,0,0.82)] sm:p-2.5">
        {/* Strictly Locked 16:10 Inner Viewport across all 4 Flagship Systems */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-[#090A0D] ring-1 ring-inset ring-white/10">
          {renderShowcase()}

          {/* Subtle inner hairline ring for consistent light/dark UI integration */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 rounded-xl ring-1 ring-inset ring-black/20"
          />

          {/* Hover Micro-Interaction: Frosted-glass bottom-right Open Case Study capsule (R06 viewfinder verb principle) */}
          {showHoverCue && (
            <div className="pointer-events-none absolute right-2.5 bottom-2.5 z-30 translate-y-2 opacity-0 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover/stage:translate-y-0 group-hover/stage:opacity-100 group-focus-visible/stage:translate-y-0 group-focus-visible/stage:opacity-100 max-md:translate-y-0 max-md:opacity-90 sm:right-4 sm:bottom-4">
              <span className="group inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-[#0B0E14]/82 px-3 py-1 text-[12px] font-medium text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_12px_32px_rgba(0,0,0,0.55)] backdrop-blur-md sm:gap-2 sm:px-4 sm:py-2 sm:text-[13px]">
                <span>Open Case Study</span>
                <KineticArrowUpRight className="h-3.5 w-3.5 text-[#FF5500]" />
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
