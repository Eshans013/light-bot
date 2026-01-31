
import React, { useState, useEffect, useRef } from 'react';
import { 
  Level, 
  CommandType, 
  Direction, 
  RobotState, 
  ValidationResult, 
  StepExecution,
  RobotEmotion
} from './types';
import { generateLevel, getTutorHint, getOptimizationFeedback } from './services/geminiService';
import { DIRECTION_VECTORS, COMMAND_ICONS, COMMAND_COLORS } from './constants';

// --- Sub-components ---

const VictoryModal: React.FC<{ result: ValidationResult, onNext: () => void, onClose: () => void }> = ({ result, onNext, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-900/60 backdrop-blur-sm animate-in fade-in zoom-in duration-300">
    <div className="bg-white rounded-[2.5rem] p-8 max-w-sm w-full text-center shadow-2xl border-4 border-yellow-400">
      <div className="mb-4 relative h-24 flex items-center justify-center">
        <i className="fa-solid fa-crown text-yellow-500 text-7xl animate-bounce"></i>
      </div>
      
      <h2 className="text-3xl font-black text-indigo-950 mb-4 uppercase">You Won!</h2>
      
      <div className="flex justify-center gap-2 mb-6">
        {[...Array(3)].map((_, i) => (
          <i key={i} className={`fa-solid fa-star text-4xl ${i < result.starRating ? 'text-yellow-400' : 'text-gray-200'} transition-transform duration-500 hover:scale-110`}></i>
        ))}
      </div>

      <p className="text-indigo-600 font-bold mb-8">
        {result.feedback}
      </p>

      <div className="space-y-3">
        <button 
          onClick={onNext}
          className="w-full bg-green-500 hover:bg-green-600 text-white py-4 rounded-2xl font-black text-xl shadow-xl active:scale-95 transition-all"
        >
          Next!
        </button>
        <button 
          onClick={onClose}
          className="w-full bg-gray-100 text-gray-500 py-2 rounded-xl font-bold text-sm"
        >
          See Map
        </button>
      </div>
    </div>
  </div>
);

const RobotAvatar: React.FC<{ rotation: number; emotion: RobotEmotion; isMoving: boolean }> = ({ rotation, emotion, isMoving }) => {
  const getEyeIcon = () => {
    switch (emotion) {
      case RobotEmotion.HAPPY: return 'fa-circle';
      case RobotEmotion.SUCCESS: return 'fa-star';
      case RobotEmotion.SAD: return 'fa-minus';
      case RobotEmotion.THINKING: return 'fa-ellipsis';
      default: return 'fa-circle';
    }
  };

  const emotionClass = emotion === RobotEmotion.SUCCESS ? 'animate-celebrate' : 
                       emotion === RobotEmotion.THINKING ? 'animate-tilt' : 
                       emotion === RobotEmotion.SAD ? 'opacity-70 scale-95' : 'animate-float';

  return (
    <div className={`relative flex items-center justify-center group ${emotionClass} ${isMoving ? 'animate-squash' : ''}`}>
      {emotion === RobotEmotion.SUCCESS && (
        <div className="absolute -top-3 scale-110 z-0">
          <i className="fa-solid fa-lightbulb text-yellow-400 text-xl animate-pulse drop-shadow-[0_0_8px_rgba(250,204,21,1)]"></i>
        </div>
      )}

      <div className={`w-14 h-14 rounded-full shadow-2xl border-4 flex items-center justify-center relative transition-colors duration-300 ${
        emotion === RobotEmotion.SUCCESS ? 'bg-indigo-500 border-yellow-300 shadow-[0_0_25px_rgba(253,224,71,0.5)]' : 'bg-indigo-600 border-indigo-400'
      }`}>
        <div 
          className="absolute inset-0 flex items-start justify-center rotate-transition"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          <div className="w-1.5 h-4 bg-indigo-400 rounded-full -mt-3 relative">
             <div className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full ${emotion === RobotEmotion.SUCCESS ? 'bg-yellow-400 animate-ping' : 'bg-indigo-300'}`}></div>
          </div>
        </div>
        <div className={`w-[75%] h-[50%] rounded-full flex items-center justify-around px-3 border-2 shadow-inner relative z-10 transition-colors duration-300 ${
           emotion === RobotEmotion.SUCCESS ? 'bg-indigo-900 border-yellow-400/50' : 'bg-indigo-950 border-indigo-900/50'
        }`}>
          <i className={`fa-solid ${getEyeIcon()} text-[12px] ${emotion === RobotEmotion.SUCCESS ? 'text-yellow-300 animate-pulse' : 'text-blue-300'}`}></i>
          <i className={`fa-solid ${getEyeIcon()} text-[12px] ${emotion === RobotEmotion.SUCCESS ? 'text-yellow-300 animate-pulse' : 'text-blue-300'}`}></i>
        </div>
        <div className="absolute top-2 left-2 w-3 h-3 bg-white/10 rounded-full"></div>
      </div>
    </div>
  );
};

const GridTile: React.FC<{ 
  isTarget: boolean; 
  isLit: boolean; 
  isObstacle: boolean;
}> = ({ isTarget, isLit, isObstacle }) => {
  return (
    <div className={`relative w-full h-full border border-indigo-100 flex items-center justify-center transition-all duration-300 ${
      isLit ? 'bg-yellow-100 shadow-[inset_0_0_15px_rgba(253,224,71,0.4)]' : 
      isObstacle ? 'bg-indigo-100/50' : 
      isTarget ? 'bg-sky-50' : 'bg-white'
    }`}>
      {isObstacle && <i className="fa-solid fa-cube text-indigo-200 text-xl"></i>}
      {isTarget && !isLit && !isObstacle && <i className="fa-solid fa-sparkles text-sky-200 text-lg opacity-40"></i>}
      {isLit && (
        <div className="relative flex items-center justify-center animate-sparkle">
          <div className="absolute inset-0 bg-yellow-400/20 blur-md rounded-full animate-pulse"></div>
          <div className="relative z-10 text-yellow-500 scale-125 transition-transform duration-300 transform">
             <i className="fa-solid fa-lightbulb text-2xl drop-shadow-[0_2px_4px_rgba(202,138,4,0.3)]"></i>
             <i className="fa-solid fa-star text-[8px] absolute -top-1 -right-2 text-yellow-300 animate-pulse"></i>
             <i className="fa-solid fa-star text-[6px] absolute bottom-0 -left-2 text-yellow-400 animate-pulse delay-75"></i>
          </div>
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [level, setLevel] = useState<Level | null>(null);
  const [levelNumber, setLevelNumber] = useState(1);
  const [commands, setCommands] = useState<CommandType[]>([]);
  const [executing, setExecuting] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(-1);
  const [animatedRobot, setAnimatedRobot] = useState<RobotState | null>(null);
  const [robotRotation, setRobotRotation] = useState(0);
  const [isRobotMoving, setIsRobotMoving] = useState(false);
  const [robotEmotion, setRobotEmotion] = useState<RobotEmotion>(RobotEmotion.DEFAULT);
  const [litTiles, setLitTiles] = useState<string[]>([]);
  const [tutorMessage, setTutorMessage] = useState<string>("Ready!");
  const [loading, setLoading] = useState(false);
  const [executionResult, setExecutionResult] = useState<ValidationResult | null>(null);
  const [showVictory, setShowVictory] = useState(false);

  const directionToDegrees = (dir: Direction) => {
    switch (dir) {
      case Direction.NORTH: return 0;
      case Direction.EAST: return 90;
      case Direction.SOUTH: return 180;
      case Direction.WEST: return 270;
      default: return 0;
    }
  };

  const initLevel = async (num: number = levelNumber) => {
    setLoading(true);
    setRobotEmotion(RobotEmotion.THINKING);
    setShowVictory(false);
    try {
      const newLevel = await generateLevel(num);
      setLevel(newLevel);
      resetGame(newLevel);
      setTutorMessage(newLevel.story);
    } catch (error: any) {
      setRobotEmotion(RobotEmotion.SAD);
      if (error?.message === "QUOTA_EXHAUSTED" || error?.message?.includes('429')) {
        setTutorMessage("Quota reached! Wait a bit.");
      } else {
        setTutorMessage("Connection busy! Try again?");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { initLevel(1); }, []);

  const resetGame = (lvl: Level | null = level) => {
    if (!lvl) return;
    setCommands([]);
    setExecuting(false);
    setCurrentStepIndex(-1);
    setAnimatedRobot(lvl.robotStart);
    setRobotRotation(directionToDegrees(lvl.robotStart.facing));
    setRobotEmotion(RobotEmotion.HAPPY);
    setLitTiles([]);
    setExecutionResult(null);
  };

  const addCommand = (type: CommandType) => {
    if (executing) return;
    setCommands(prev => [...prev, type]);
    setRobotEmotion(RobotEmotion.HAPPY);
  };

  const removeCommand = (index: number) => {
    if (executing) return;
    setCommands(prev => prev.filter((_, i) => i !== index));
  };

  const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

  const handleRun = async () => {
    if (!level || commands.length === 0 || executing) return;
    
    setExecuting(true);
    setExecutionResult(null);
    setLitTiles([]);
    setAnimatedRobot(level.robotStart);
    setRobotRotation(directionToDegrees(level.robotStart.facing));
    setRobotEmotion(RobotEmotion.THINKING);
    
    const steps: StepExecution[] = [];
    let currentRobot = { ...level.robotStart };
    let currentLit: string[] = [];
    let failureReason: string | undefined;
    let isSolved = false;

    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i];
      const { dx, dy } = DIRECTION_VECTORS[currentRobot.facing];
      let nextPos = { ...currentRobot.position };
      let nextFacing = currentRobot.facing;

      switch (cmd) {
        case CommandType.MOVE_FORWARD: nextPos.x += dx; nextPos.y += dy; break;
        case CommandType.JUMP: nextPos.x += dx * 2; nextPos.y += dy * 2; break;
        case CommandType.TURN_LEFT:
          const leftMap: Record<Direction, Direction> = { [Direction.NORTH]: Direction.WEST, [Direction.WEST]: Direction.SOUTH, [Direction.SOUTH]: Direction.EAST, [Direction.EAST]: Direction.NORTH };
          nextFacing = leftMap[currentRobot.facing];
          break;
        case CommandType.TURN_RIGHT:
          const rightMap: Record<Direction, Direction> = { [Direction.NORTH]: Direction.EAST, [Direction.EAST]: Direction.SOUTH, [Direction.SOUTH]: Direction.WEST, [Direction.WEST]: Direction.NORTH };
          nextFacing = rightMap[currentRobot.facing];
          break;
        case CommandType.LIGHT_TILE:
          const key = `${currentRobot.position.x},${currentRobot.position.y}`;
          const isTarget = level.targetTiles.some(t => t.x === currentRobot.position.x && t.y === currentRobot.position.y);
          if (!isTarget || currentLit.includes(key)) failureReason = "Oops!";
          else currentLit.push(key);
          break;
      }

      // Check bounds and obstacles
      const isOutOfBounds = nextPos.x < 0 || nextPos.x >= level.gridSize[0] || nextPos.y < 0 || nextPos.y >= level.gridSize[1];
      const isHitObstacle = level.obstacles.some(obs => obs.x === nextPos.x && obs.y === nextPos.y);

      if (!failureReason && (isOutOfBounds || isHitObstacle)) {
        failureReason = isOutOfBounds ? "Out of bounds!" : "Ouch! Obstacle!";
      }

      if (failureReason) {
        steps.push({ step: i + 1, command: cmd, position: currentRobot.position, facing: currentRobot.facing, status: 'FAILED' });
        break;
      }
      currentRobot = { position: nextPos, facing: nextFacing };
      isSolved = level.targetTiles.every(t => currentLit.includes(`${t.x},${t.y}`));
      steps.push({ step: i + 1, command: cmd, position: currentRobot.position, facing: currentRobot.facing, status: isSolved ? 'SOLVED' : 'SUCCESS' });
      if (isSolved) break;
    }

    let currentDegrees = robotRotation;
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      setCurrentStepIndex(i);

      if (step.command === CommandType.TURN_LEFT) { currentDegrees -= 90; setRobotRotation(currentDegrees); await delay(300); }
      else if (step.command === CommandType.TURN_RIGHT) { currentDegrees += 90; setRobotRotation(currentDegrees); await delay(300); }
      else if (step.command === CommandType.MOVE_FORWARD || step.command === CommandType.JUMP) {
        setIsRobotMoving(true); setAnimatedRobot({ position: step.position, facing: step.facing });
        await delay(step.command === CommandType.JUMP ? 600 : 400); setIsRobotMoving(false);
      } else if (step.command === CommandType.LIGHT_TILE && step.status !== 'FAILED') {
        setRobotEmotion(RobotEmotion.SUCCESS); 
        setLitTiles(prev => [...new Set([...prev, `${step.position.x},${step.position.y}`])]);
        await delay(500); setRobotEmotion(RobotEmotion.HAPPY);
      }
      if (step.status === 'FAILED') break;
    }

    setExecuting(false);
    if (isSolved) {
      setRobotEmotion(RobotEmotion.SUCCESS);
      
      // Star Rating Logic
      let starRating = 1;
      if (commands.length <= level.optimalCount) starRating = 3;
      else if (commands.length <= level.optimalCount + 3) starRating = 2;

      const res: ValidationResult = { 
        status: 'SOLVED', 
        steps, 
        totalCommands: commands.length, 
        optimalCount: level.optimalCount, 
        starRating, 
        feedback: '' 
      };
      res.feedback = await getOptimizationFeedback(res);
      setExecutionResult(res);
      setTimeout(() => setShowVictory(true), 500);
    } else {
      setRobotEmotion(RobotEmotion.SAD);
      setTutorMessage(await getTutorHint(level, commands, failureReason));
    }
  };

  const handleNextLevel = () => {
    const nextNum = levelNumber + 1;
    setLevelNumber(nextNum);
    initLevel(nextNum);
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-sky-50">
      <div className="w-16 h-16 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  const gridSizeX = level?.gridSize[0] || 5;
  const gridSizeY = level?.gridSize[1] || 5;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 min-h-screen flex flex-col">
      {showVictory && executionResult && <VictoryModal result={executionResult} onNext={handleNextLevel} onClose={() => setShowVictory(false)} />}

      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-black text-indigo-950">Logic Quest</h1>
          <p className="text-sm font-bold text-indigo-400 uppercase tracking-widest">Level {levelNumber} • {level?.tier || 'Beginner'}</p>
        </div>
        <button onClick={() => initLevel()} className="p-3 bg-white rounded-full shadow-sm hover:bg-indigo-50 transition-all">
          <i className="fa-solid fa-arrows-rotate text-indigo-600"></i>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1">
        <div className="space-y-6">
          <div className="bg-indigo-950 p-6 rounded-[2.5rem] flex items-center gap-5 text-white shadow-xl">
             <div className="bg-white/10 p-4 rounded-3xl border border-white/20">
                <RobotAvatar rotation={robotRotation} emotion={robotEmotion} isMoving={isRobotMoving} />
             </div>
             <p className="font-bold text-xl leading-tight flex-1">{tutorMessage}</p>
          </div>

          <div className="bg-white p-6 rounded-[3rem] shadow-xl relative aspect-square max-w-[450px] mx-auto border-8 border-indigo-50">
             <div className="grid gap-0 h-full overflow-hidden border border-indigo-100" style={{ gridTemplateColumns: `repeat(${gridSizeX}, 1fr)`, gridTemplateRows: `repeat(${gridSizeY}, 1fr)` }}>
              {Array.from({ length: gridSizeX * gridSizeY }).map((_, i) => {
                const tx = i % gridSizeX;
                const ty = Math.floor(i / gridSizeX);
                const isTarget = level?.targetTiles.some(t => t.x === tx && t.y === ty) || false;
                const isObstacle = level?.obstacles.some(o => o.x === tx && o.y === ty) || false;
                return (
                  <GridTile 
                    key={i} 
                    isTarget={isTarget} 
                    isLit={litTiles.includes(`${tx},${ty}`)} 
                    isObstacle={isObstacle}
                  />
                );
              })}
              {animatedRobot && (
                <div className="absolute robot-layer flex items-center justify-center" style={{ width: `${100 / gridSizeX}%`, height: `${100 / gridSizeY}%`, left: `${(animatedRobot.position.x / gridSizeX) * 100}%`, top: `${(animatedRobot.position.y / gridSizeY) * 100}%` }}>
                  <RobotAvatar rotation={robotRotation} emotion={robotEmotion} isMoving={isRobotMoving} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="bg-white p-8 rounded-[3rem] shadow-xl flex-1 flex flex-col border border-indigo-50">
            <h2 className="font-black text-indigo-950 mb-4 flex justify-between uppercase tracking-tight">Plan <span className="text-indigo-400">{commands.length} / {level?.optimalCount} Target</span></h2>
            <div className="flex-1 min-h-[220px] bg-sky-50/50 rounded-[2.2rem] p-5 overflow-y-auto scrollbar-hide border-2 border-dashed border-sky-100">
              {commands.length === 0 ? <p className="text-center text-indigo-300 mt-12 font-bold uppercase tracking-widest text-sm">Add steps!</p> : (
                <div className="grid grid-cols-5 gap-3">
                  {commands.map((cmd, i) => (
                    <button key={i} onClick={() => removeCommand(i)} className={`p-4 rounded-xl text-white ${COMMAND_COLORS[cmd]} relative shadow-md hover:scale-105 transition-all ${currentStepIndex === i ? 'ring-4 ring-yellow-400' : ''}`}>
                      <i className={`fa-solid ${COMMAND_ICONS[cmd]} text-sm`}></i>
                    </button>
                  ))}
                </div>
              )}
            </div>
            
            <div className="mt-8 space-y-4">
              <div className="flex justify-between gap-2 p-3 bg-indigo-50/50 rounded-[2rem]">
                {Object.values(CommandType).map(type => (
                  <button key={type} onClick={() => addCommand(type)} disabled={executing} className={`w-12 h-12 rounded-xl text-white shadow-lg transition-all active:scale-90 ${COMMAND_COLORS[type]} disabled:opacity-40`}>
                    <i className={`fa-solid ${COMMAND_ICONS[type]}`}></i>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <button onClick={() => resetGame()} disabled={executing} className="py-4 bg-gray-100 text-gray-500 rounded-2xl font-black active:scale-95 transition-all">Clear</button>
                <button onClick={handleRun} disabled={executing || commands.length === 0} className="py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl active:scale-95 transition-all">Go!</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
