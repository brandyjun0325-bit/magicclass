import FingerMath from './finger-math.js';
import RpsOrder from './rps-order.js';
import BubblePop from './bubble-pop.js';
import FlappyArms from './flappy-arms.js';
import PoseWall from './pose-wall.js';
import OxQuiz from './ox-quiz.js';
import JumpRunner from './jump-runner.js';
import CameraCheck from './camera-check.js';

export const GAMES = [FingerMath, RpsOrder, BubblePop, FlappyArms, PoseWall, OxQuiz, JumpRunner];
export const TOOLS = [CameraCheck];
export const ALL = [...GAMES, ...TOOLS];
export const byId = (id) => ALL.find((g) => g.meta.id === id);
