
export enum Direction {
  NORTH = 'NORTH',
  EAST = 'EAST',
  SOUTH = 'SOUTH',
  WEST = 'WEST'
}

export enum CommandType {
  MOVE_FORWARD = 'MOVE_FORWARD',
  TURN_LEFT = 'TURN_LEFT',
  TURN_RIGHT = 'TURN_RIGHT',
  JUMP = 'JUMP',
  LIGHT_TILE = 'LIGHT_TILE'
}

export enum RobotEmotion {
  HAPPY = 'HAPPY',
  SAD = 'SAD',
  THINKING = 'THINKING',
  DEFAULT = 'DEFAULT',
  SUCCESS = 'SUCCESS'
}

export interface Position {
  x: number;
  y: number;
}

export interface RobotState {
  position: Position;
  facing: Direction;
}

export interface Level {
  id: string;
  name: string;
  story: string;
  gridSize: [number, number];
  robotStart: RobotState;
  targetTiles: Position[];
  obstacles: Position[];
  optimalCount: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Expert';
  tier?: string;
}

export interface StepExecution {
  step: number;
  command: CommandType;
  position: Position;
  facing: Direction;
  status: 'SUCCESS' | 'FAILED' | 'SOLVED';
  reason?: string;
}

export interface ValidationResult {
  status: 'SOLVED' | 'FAILED';
  steps: StepExecution[];
  totalCommands: number;
  optimalCount: number;
  starRating: number;
  feedback: string;
}
