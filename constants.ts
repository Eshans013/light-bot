
import { Direction, CommandType } from './types';

export const DIRECTION_VECTORS: Record<Direction, { dx: number; dy: number }> = {
  [Direction.NORTH]: { dx: 0, dy: -1 },
  [Direction.EAST]: { dx: 1, dy: 0 },
  [Direction.SOUTH]: { dx: 0, dy: 1 },
  [Direction.WEST]: { dx: -1, dy: 0 },
};

export const COMMAND_ICONS: Record<CommandType, string> = {
  [CommandType.MOVE_FORWARD]: 'fa-arrow-up',
  [CommandType.TURN_LEFT]: 'fa-rotate-left',
  [CommandType.TURN_RIGHT]: 'fa-rotate-right',
  [CommandType.JUMP]: 'fa-angles-up',
  [CommandType.LIGHT_TILE]: 'fa-lightbulb',
};

export const COMMAND_COLORS: Record<CommandType, string> = {
  [CommandType.MOVE_FORWARD]: 'bg-blue-500',
  [CommandType.TURN_LEFT]: 'bg-purple-500',
  [CommandType.TURN_RIGHT]: 'bg-purple-500',
  [CommandType.JUMP]: 'bg-orange-500',
  [CommandType.LIGHT_TILE]: 'bg-yellow-400',
};
