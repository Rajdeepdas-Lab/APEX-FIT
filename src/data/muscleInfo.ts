export interface MuscleInfo {
  id: string;
  name: string;
  whatItDoes: string;
  everydayUses: string[];
  trainingTip: string;
}

export const MUSCLE_INFO: Record<string, MuscleInfo> = {
  chest: {
    id: 'chest',
    name: 'Chest (Pectorals)',
    whatItDoes:
      'Pushes your arms forward, brings them together across your torso, and helps rotate your shoulders inward.',
    everydayUses: [
      'Pushing open heavy doors or shopping carts',
      'Getting up off the floor from lying down',
      'Carrying bulky boxes or hugging objects close',
    ],
    trainingTip:
      'Keep your shoulder blades gently pulled back so your chest—not just your shoulders—does the pressing.',
  },
  shoulders: {
    id: 'shoulders',
    name: 'Shoulders (Deltoids)',
    whatItDoes:
      'Lifts your arms forward, out to the sides, and overhead while stabilizing the shoulder joint.',
    everydayUses: [
      'Reaching up to high shelves or overhead cabinets',
      'Lifting luggage or water jugs onto a counter',
      'Throwing, swimming, and keeping arms steady while typing',
    ],
    trainingTip:
      'Keep shoulders down away from your ears and avoid shrugging or using jerky momentum.',
  },
  traps: {
    id: 'traps',
    name: 'Upper Traps (Trapezius)',
    whatItDoes:
      'Elevates, pulls back, and stabilizes your shoulder blades while supporting your neck posture.',
    everydayUses: [
      'Carrying grocery bags or a heavy backpack',
      'Supporting your head during long desk or phone work',
      'Helping lift overhead items with control',
    ],
    trainingTip:
      'Relax your jaw and neck during warm-ups and let your shoulder blades glide smoothly.',
  },
  'upper-back': {
    id: 'upper-back',
    name: 'Upper & Mid Back (Rhomboids)',
    whatItDoes:
      'Pulls your shoulder blades together and keeps your chest open and upper spine upright.',
    everydayUses: [
      'Maintaining good posture when sitting or walking',
      'Pulling heavy doors, chairs, or suitcases toward you',
      'Counterbalancing forward rounding from phone use',
    ],
    trainingTip:
      'Imagine gently squeezing a pencil between your shoulder blades at the top of each pull.',
  },
  lats: {
    id: 'lats',
    name: 'Lats (Latissimus Dorsi)',
    whatItDoes:
      'Pulls your arms down toward your sides and back, giving your torso power during pulling and stabilization.',
    everydayUses: [
      'Pulling yourself up or opening stuck doors',
      'Carrying heavy bags firmly against your sides',
      'Protecting your spine during planks and reaches',
    ],
    trainingTip:
      'Think about driving your elbows down toward your back pockets rather than just pulling with your hands.',
  },
  'lower-back': {
    id: 'lower-back',
    name: 'Lower Back (Erector Spinae)',
    whatItDoes:
      'Extends and stabilizes your lower spine so your torso stays strong and upright.',
    everydayUses: [
      'Standing tall and sitting without slouching',
      'Picking up groceries or laundry baskets safely',
      'Bending forward and straightening back up cleanly',
    ],
    trainingTip:
      'Move smoothly with your core braced—never snap or over-arch your lower spine.',
  },
  biceps: {
    id: 'biceps',
    name: 'Biceps',
    whatItDoes:
      'Bends your elbows and rotates your forearms upward (palms up), while assisting shoulder stability.',
    everydayUses: [
      'Lifting and carrying shopping bags or baskets',
      'Opening jars or turning heavy handles',
      'Pulling everyday objects close to your body',
    ],
    trainingTip:
      'Keep your upper arms steady and control the lowering phase slowly for better engagement.',
  },
  triceps: {
    id: 'triceps',
    name: 'Triceps',
    whatItDoes:
      'Straightens your elbows and powers pressing movements away from your body.',
    everydayUses: [
      'Pushing yourself up out of a chair or bed',
      'Straightening your arms during push-ups or dips',
      'Reaching and pressing items onto overhead shelves',
    ],
    trainingTip:
      'Keep your elbows tucked comfortably close to your ribs on dips and close-grip presses.',
  },
  forearms: {
    id: 'forearms',
    name: 'Forearms & Grip',
    whatItDoes:
      'Controls your wrists and powers grip strength for holding, twisting, and stabilizing objects.',
    everydayUses: [
      'Holding grocery bags, dumbbells, or bike handles',
      'Opening tight jar lids and wringing clothes',
      'Typing, writing, and supporting bodyweight on your hands',
    ],
    trainingTip:
      'Spread your fingers wide during planks and push-ups to share load evenly across your palms.',
  },
  abs: {
    id: 'abs',
    name: 'Abs (Abdominals)',
    whatItDoes:
      'Flexes your torso forward and braces your midsection to transfer force between upper and lower body.',
    everydayUses: [
      'Getting out of bed or rising from the floor',
      'Protecting your back while lifting or carrying',
      'Keeping balance when walking, running, or twisting',
    ],
    trainingTip:
      'Gently exhale and draw your ribs slightly toward your hips—avoid pulling on your neck.',
  },
  obliques: {
    id: 'obliques',
    name: 'Obliques (Side Core)',
    whatItDoes:
      'Twists your torso side to side, bends laterally, and prevents unwanted hip drop or wobble.',
    everydayUses: [
      'Reaching diagonally into the back seat or across a desk',
      'Carrying a heavy bag on one side without leaning',
      'Generating rotational power when throwing or turning',
    ],
    trainingTip:
      'Focus on rotating your chest smoothly rather than just swinging your elbows.',
  },
  glutes: {
    id: 'glutes',
    name: 'Glutes',
    whatItDoes:
      'Extends your hips backward, powers jumping and standing up, and keeps your knees and pelvis aligned.',
    everydayUses: [
      'Climbing stairs, hills, and standing up from chairs',
      'Walking briskly, running, and jumping powerfully',
      'Supporting your lower back during long standing periods',
    ],
    trainingTip:
      'Press firmly through your heels and squeeze your glutes gently at the top without arching your back.',
  },
  quads: {
    id: 'quads',
    name: 'Quads (Quadriceps)',
    whatItDoes:
      'Straightens your knees and absorbs landing impact during walking, squats, lunges, and running.',
    everydayUses: [
      'Standing up from low chairs or squatting down',
      'Walking downstairs smoothly with knee control',
      'Running, cycling, kicking, and jumping',
    ],
    trainingTip:
      'Track your knees in the same direction as your toes and distribute weight evenly across your feet.',
  },
  hamstrings: {
    id: 'hamstrings',
    name: 'Hamstrings',
    whatItDoes:
      'Bends your knees and assists your glutes in extending your hips during hinges and sprints.',
    everydayUses: [
      'Bending forward to pick things up off the floor',
      'Propelling your body forward when running or walking fast',
      'Stabilizing your knee joints on uneven ground',
    ],
    trainingTip:
      'Keep a slight soft bend in your knees during stretches and hinges to feel clean tension behind the thighs.',
  },
  calves: {
    id: 'calves',
    name: 'Calves',
    whatItDoes:
      'Points your feet downward and lifts your heels, acting like springs for every step and jump.',
    everydayUses: [
      'Walking, running, skipping, and jumping cleanly',
      'Standing on tiptoes to reach high objects',
      'Supporting ankle balance and lower-leg blood flow',
    ],
    trainingTip:
      'Pause briefly at the top of each raise and lower slowly instead of bouncing through reps.',
  },
};
