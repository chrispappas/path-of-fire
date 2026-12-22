// The opening cutscene, in place of the title screen's picture. Loaded with import() by the title screen.
import opening from '../cinema/opening';
import { Movie } from './Movie';

export const Opening = ({ audio, onDone }: { audio: AudioContext; onDone: () => void }) =>
  <Movie animation={opening} title="Path of Fire: dusk over the forest, the Clan at rest, and Firepaw" audio={audio} onDone={onDone} />;
