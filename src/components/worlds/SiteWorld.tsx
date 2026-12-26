import { Plate, Stage, type WorldProps } from './Stage';

/** Nobody on duty: dusk falls on the building site and the lights stay on. That is the wasted energy. */
export function SiteWorld({ offDuty }: WorldProps & { offDuty: boolean }) {
  return (
    <Stage focus={0.62} wall={{ color: '#A5B2D4', shown: offDuty }}>
      <Plate name="site-0" />
      <Plate name="site-1" shown={offDuty} />
    </Stage>
  );
}
